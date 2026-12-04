import { create } from 'zustand';
import type { EntityInput } from '../../../core/types';
import {
  computeBiomarkerTrend,
  computeDailyNutritionSummary,
  computeLatestWeight,
  type BiomarkerTrendPoint,
  type DailyNutritionSummary,
} from '../data/compute';
import { DEFAULT_NUTRITION_TARGETS } from '../data/defaults';
import { healthRepositories } from '../data/repositories';
import type {
  BiomarkerEntry,
  FoodStaple,
  HealthProtocol,
  HealthReport,
  HealthSettings,
  MealLog,
  MealSlot,
  NutritionTargets,
  ProtocolLog,
  VitalLog,
} from '../types';

export interface LogMealInput {
  eatenAt: string;
  mealSlot: MealSlot;
  title: string;
  quantityMultiplier: number;
  stapleId?: string;
  notes?: string;
  /** Required only when logging without a saved staple. */
  calories?: number;
  proteinG?: number;
  carbsG?: number;
  fatsG?: number;
}

export interface AddReportInput {
  report: EntityInput<HealthReport>;
  biomarkers: ReadonlyArray<Omit<EntityInput<BiomarkerEntry>, 'reportId'>>;
}

interface HealthState {
  vitals: VitalLog[];
  staples: FoodStaple[];
  meals: MealLog[];
  reports: HealthReport[];
  biomarkers: BiomarkerEntry[];
  protocols: HealthProtocol[];
  protocolLogs: ProtocolLog[];
  settings: HealthSettings | null;
  isHydrated: boolean;
  hydrate: () => Promise<void>;
  logVital: (input: EntityInput<VitalLog>) => Promise<VitalLog>;
  addFoodStaple: (input: EntityInput<FoodStaple>) => Promise<FoodStaple>;
  toggleStapleFavorite: (stapleId: string) => Promise<FoodStaple | null>;
  logMeal: (input: LogMealInput) => Promise<MealLog>;
  addReportWithBiomarkers: (
    input: AddReportInput,
  ) => Promise<{ report: HealthReport; biomarkers: BiomarkerEntry[] }>;
  addHealthProtocol: (input: EntityInput<HealthProtocol>) => Promise<HealthProtocol>;
  toggleProtocolForDate: (protocolId: string, completedDate: string) => Promise<boolean>;
  updateNutritionTargets: (targets: NutritionTargets) => Promise<void>;
  getDailyNutritionSummary: (date: string) => DailyNutritionSummary;
  getLatestWeight: () => number | null;
  getBiomarkerTrend: (markerCode: string) => BiomarkerTrendPoint[];
  getNutritionTargets: () => NutritionTargets;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Isolated store slice for the Health module. It reads and writes only through
 * Health repositories; cross-module communication must go through core.
 */
export const useHealthStore = create<HealthState>((set, get) => ({
  vitals: [],
  staples: [],
  meals: [],
  reports: [],
  biomarkers: [],
  protocols: [],
  protocolLogs: [],
  settings: null,
  isHydrated: false,

  hydrate: async () => {
    const [vitals, staples, meals, reports, biomarkers, protocols, protocolLogs, settingsList] =
      await Promise.all([
        healthRepositories.vitals.getAll(),
        healthRepositories.foodStaples.getAll(),
        healthRepositories.meals.getAll(),
        healthRepositories.reports.getAll(),
        healthRepositories.biomarkers.getAll(),
        healthRepositories.protocols.getAll(),
        healthRepositories.protocolLogs.getAll(),
        healthRepositories.settings.getAll(),
      ]);

    set({
      vitals,
      staples,
      meals,
      reports,
      biomarkers,
      protocols,
      protocolLogs,
      settings: settingsList[0] ?? null,
      isHydrated: true,
    });
  },

  logVital: async (input) => {
    const created = await healthRepositories.vitals.create(input);
    set((state) => ({ vitals: [...state.vitals, created] }));
    return created;
  },

  addFoodStaple: async (input) => {
    const created = await healthRepositories.foodStaples.create(input);
    set((state) => ({ staples: [...state.staples, created] }));
    return created;
  },

  toggleStapleFavorite: async (stapleId) => {
    const existing = get().staples.find((staple) => staple.id === stapleId);
    if (!existing) {
      return null;
    }

    const updated = await healthRepositories.foodStaples.update(stapleId, {
      isFavorite: !existing.isFavorite,
    });
    if (!updated) {
      return null;
    }

    set((state) => ({
      staples: state.staples.map((staple) => (staple.id === updated.id ? updated : staple)),
    }));
    return updated;
  },

  logMeal: async (input) => {
    let base = {
      calories: input.calories ?? 0,
      proteinG: input.proteinG ?? 0,
      carbsG: input.carbsG ?? 0,
      fatsG: input.fatsG ?? 0,
    };

    if (input.stapleId) {
      const staple = await healthRepositories.foodStaples.getById(input.stapleId);
      if (!staple) {
        throw new Error('Saved staple not found.');
      }
      base = {
        calories: staple.calories,
        proteinG: staple.proteinG,
        carbsG: staple.carbsG,
        fatsG: staple.fatsG,
      };
    } else if (
      input.calories === undefined ||
      input.proteinG === undefined ||
      input.carbsG === undefined ||
      input.fatsG === undefined
    ) {
      throw new Error('Enter calories and macros, or pick a saved staple.');
    }

    const multiplier = input.quantityMultiplier > 0 ? input.quantityMultiplier : 1;
    const created = await healthRepositories.meals.create({
      eatenAt: input.eatenAt,
      mealSlot: input.mealSlot,
      stapleId: input.stapleId,
      title: input.title.trim() || 'Meal',
      quantityMultiplier: multiplier,
      calories: round1(base.calories * multiplier),
      proteinG: round1(base.proteinG * multiplier),
      carbsG: round1(base.carbsG * multiplier),
      fatsG: round1(base.fatsG * multiplier),
      notes: input.notes,
    });

    set((state) => ({ meals: [...state.meals, created] }));
    return created;
  },

  addReportWithBiomarkers: async (input) => {
    const report = await healthRepositories.reports.create(input.report);
    const biomarkers = await Promise.all(
      input.biomarkers.map((biomarker) =>
        healthRepositories.biomarkers.create({ ...biomarker, reportId: report.id }),
      ),
    );

    set((state) => ({
      reports: [...state.reports, report],
      biomarkers: [...state.biomarkers, ...biomarkers],
    }));

    return { report, biomarkers };
  },

  addHealthProtocol: async (input) => {
    const created = await healthRepositories.protocols.create(input);
    set((state) => ({ protocols: [...state.protocols, created] }));
    return created;
  },

  toggleProtocolForDate: async (protocolId, completedDate) => {
    const existing = get().protocolLogs.find(
      (log) => log.protocolId === protocolId && log.completedDate === completedDate,
    );

    if (existing) {
      await healthRepositories.protocolLogs.softDelete(existing.id);
      set((state) => ({
        protocolLogs: state.protocolLogs.filter((log) => log.id !== existing.id),
      }));
      return false;
    }

    const created = await healthRepositories.protocolLogs.create({
      protocolId,
      completedDate,
      completedAt: new Date().toISOString(),
    });
    set((state) => ({ protocolLogs: [...state.protocolLogs, created] }));
    return true;
  },

  updateNutritionTargets: async (targets) => {
    const existing = get().settings;
    const saved = existing
      ? await healthRepositories.settings.update(existing.id, { nutritionTargets: targets })
      : await healthRepositories.settings.create({ nutritionTargets: targets });

    if (saved) {
      set({ settings: saved });
    }
  },

  getDailyNutritionSummary: (date) => computeDailyNutritionSummary(get().meals, date),
  getLatestWeight: () => computeLatestWeight(get().vitals),
  getBiomarkerTrend: (markerCode) =>
    computeBiomarkerTrend(get().biomarkers, get().reports, markerCode),
  getNutritionTargets: () => get().settings?.nutritionTargets ?? DEFAULT_NUTRITION_TARGETS,
}));
