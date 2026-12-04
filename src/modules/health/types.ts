import type { BaseEntity } from '../../core/types';

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type ReportCategory = 'blood_work' | 'prescription' | 'imaging' | 'consultation';
export type ProtocolCategory = 'supplement' | 'habit' | 'guideline';

/** Priority 1 — Body & Vitals. */
export interface VitalLog extends BaseEntity {
  recordedAt: string;
  weightKg?: number;
  waterMl?: number;
  sleepHours?: number;
  waistCm?: number;
  restingHr?: number;
  notes?: string;
}

/** Priority 2 — Nutrition: reusable saved items. */
export interface FoodStaple extends BaseEntity {
  name: string;
  servingLabel: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  isFavorite: boolean;
}

/**
 * Priority 2 — Nutrition: daily meal entries.
 * Macro values are snapshotted at creation so editing a staple later never
 * rewrites historical logs.
 */
export interface MealLog extends BaseEntity {
  eatenAt: string;
  mealSlot: MealSlot;
  stapleId?: string;
  title: string;
  quantityMultiplier: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  notes?: string;
}

/** Priority 3 — Medical Vault: stored reports. */
export interface HealthReport extends BaseEntity {
  reportDate: string;
  category: ReportCategory;
  title: string;
  doctorOrLab?: string;
  /** Local-only file reference (e.g. IndexedDB/OPFS key). Never a remote URL. */
  localFileRef?: string;
  summaryNotes?: string;
}

/** Priority 3 — Medical Vault: extracted biomarker values. */
export interface BiomarkerEntry extends BaseEntity {
  reportId: string;
  /** Normalized key, e.g. "VIT_D", "HBA1C", "LDL". */
  markerCode: string;
  markerLabel: string;
  value: number;
  unit: string;
  refMin?: number;
  refMax?: number;
}

/** Priority 4 — Protocols & Notes: routines, stacks and guidelines. */
export interface HealthProtocol extends BaseEntity {
  category: ProtocolCategory;
  title: string;
  scheduleRule: string;
  instructions: string;
  isActive: boolean;
}

/** Priority 4 — Protocols & Notes: daily completion logs. */
export interface ProtocolLog extends BaseEntity {
  protocolId: string;
  /** Calendar day, `YYYY-MM-DD`. */
  completedDate: string;
  /** Exact completion timestamp, ISO 8601. */
  completedAt: string;
}

/** Editable daily nutrition goals (single local settings row). */
export interface NutritionTargets {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
}

export interface HealthSettings extends BaseEntity {
  nutritionTargets: NutritionTargets;
}
