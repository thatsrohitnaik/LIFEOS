import { create } from 'zustand';
import type {
  Biomarker,
  FoodStaple,
  HealthReport,
  MealLog,
  Protocol,
  ProtocolLog,
  VitalRecord,
} from '../types';
import { healthRepositories } from '../data/repositories';

interface HealthState {
  vitals: VitalRecord[];
  staples: FoodStaple[];
  meals: MealLog[];
  reports: HealthReport[];
  biomarkers: Biomarker[];
  protocols: Protocol[];
  protocolLogs: ProtocolLog[];
  isHydrated: boolean;
  /** Loads every health collection from the repository layer into this slice. */
  hydrate: () => Promise<void>;
}

/**
 * Isolated store slice for the health module. It reads only from its own
 * repositories; other modules must communicate through core contracts.
 */
export const useHealthStore = create<HealthState>((set) => ({
  vitals: [],
  staples: [],
  meals: [],
  reports: [],
  biomarkers: [],
  protocols: [],
  protocolLogs: [],
  isHydrated: false,

  hydrate: async () => {
    const [vitals, staples, meals, reports, biomarkers, protocols, protocolLogs] =
      await Promise.all([
        healthRepositories.vitals.getAll(),
        healthRepositories.foodStaples.getAll(),
        healthRepositories.meals.getAll(),
        healthRepositories.reports.getAll(),
        healthRepositories.biomarkers.getAll(),
        healthRepositories.protocols.getAll(),
        healthRepositories.protocolLogs.getAll(),
      ]);

    set({
      vitals,
      staples,
      meals,
      reports,
      biomarkers,
      protocols,
      protocolLogs,
      isHydrated: true,
    });
  },
}));
