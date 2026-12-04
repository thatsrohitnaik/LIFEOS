import type { EntityInput } from '../../../core/types';
import type { FoodStaple, HealthProtocol, NutritionTargets } from '../types';

export const DEFAULT_NUTRITION_TARGETS: NutritionTargets = {
  calories: 2000,
  proteinG: 130,
  carbsG: 220,
  fatsG: 65,
};

export interface BiomarkerDefinition {
  markerCode: string;
  markerLabel: string;
  unit: string;
  refMin?: number;
  refMax?: number;
}

/**
 * Reference definitions for common markers. Used to prefill the Medical Vault
 * form and to keep marker codes normalized across reports.
 */
export const COMMON_BIOMARKER_DEFINITIONS: readonly BiomarkerDefinition[] = [
  { markerCode: 'HBA1C', markerLabel: 'HbA1c', unit: '%', refMin: 4, refMax: 5.6 },
  { markerCode: 'LDL', markerLabel: 'LDL Cholesterol', unit: 'mg/dL', refMin: 0, refMax: 100 },
  { markerCode: 'HDL', markerLabel: 'HDL Cholesterol', unit: 'mg/dL', refMin: 40, refMax: 60 },
  { markerCode: 'VIT_D', markerLabel: 'Vitamin D (25-OH)', unit: 'ng/mL', refMin: 30, refMax: 100 },
  { markerCode: 'TSH', markerLabel: 'TSH', unit: 'mIU/L', refMin: 0.4, refMax: 4 },
  { markerCode: 'FERRITIN', markerLabel: 'Ferritin', unit: 'ng/mL', refMin: 30, refMax: 300 },
  { markerCode: 'HGB', markerLabel: 'Hemoglobin', unit: 'g/dL', refMin: 13, refMax: 17 },
  { markerCode: 'CREATININE', markerLabel: 'Creatinine', unit: 'mg/dL', refMin: 0.7, refMax: 1.3 },
];

/** Optional sample staples loaded only when the user taps the button. */
export const DEFAULT_FOOD_STAPLES: readonly EntityInput<FoodStaple>[] = [
  {
    name: 'Grilled chicken breast',
    servingLabel: '150 g',
    calories: 248,
    proteinG: 46,
    carbsG: 0,
    fatsG: 5,
    isFavorite: true,
  },
  {
    name: 'Greek yogurt',
    servingLabel: '170 g cup',
    calories: 100,
    proteinG: 17,
    carbsG: 6,
    fatsG: 0,
    isFavorite: true,
  },
  {
    name: 'Eggs',
    servingLabel: '2 large',
    calories: 143,
    proteinG: 13,
    carbsG: 1,
    fatsG: 10,
    isFavorite: true,
  },
  {
    name: 'Oatmeal with milk',
    servingLabel: '1 bowl',
    calories: 320,
    proteinG: 12,
    carbsG: 52,
    fatsG: 7,
    isFavorite: false,
  },
  {
    name: 'Whey protein shake',
    servingLabel: '1 scoop + water',
    calories: 120,
    proteinG: 24,
    carbsG: 3,
    fatsG: 1,
    isFavorite: true,
  },
];

/** Optional starter habits loaded only when the user taps the button. */
export const DEFAULT_HEALTH_PROTOCOLS: readonly EntityInput<HealthProtocol>[] = [
  {
    category: 'supplement',
    title: 'Vitamin D3',
    scheduleRule: 'Daily with breakfast',
    instructions: 'Take with a meal containing fat. Adjust the dose with your clinician.',
    isActive: true,
  },
  {
    category: 'habit',
    title: 'Morning hydration',
    scheduleRule: 'Daily on waking',
    instructions: 'Drink 500 ml of water before coffee or breakfast.',
    isActive: true,
  },
  {
    category: 'guideline',
    title: '10-minute post-meal walk',
    scheduleRule: 'After lunch and dinner',
    instructions: 'A short easy walk to support digestion and steady energy.',
    isActive: true,
  },
];
