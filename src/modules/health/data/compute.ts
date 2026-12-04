import type { BiomarkerEntry, HealthReport, MealLog, VitalLog } from '../types';
import { localDateKey } from '../utils/format';

export interface DailyNutritionSummary {
  date: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  mealCount: number;
}

export interface BiomarkerTrendPoint {
  reportDate: string;
  value: number;
  unit: string;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Sums snapshotted meal macros for a local calendar day (`YYYY-MM-DD`). */
export function computeDailyNutritionSummary(
  meals: readonly MealLog[],
  date: string,
): DailyNutritionSummary {
  const summary: DailyNutritionSummary = {
    date,
    calories: 0,
    proteinG: 0,
    carbsG: 0,
    fatsG: 0,
    mealCount: 0,
  };

  for (const meal of meals) {
    if (localDateKey(meal.eatenAt) !== date) {
      continue;
    }
    summary.calories += meal.calories;
    summary.proteinG += meal.proteinG;
    summary.carbsG += meal.carbsG;
    summary.fatsG += meal.fatsG;
    summary.mealCount += 1;
  }

  summary.calories = round1(summary.calories);
  summary.proteinG = round1(summary.proteinG);
  summary.carbsG = round1(summary.carbsG);
  summary.fatsG = round1(summary.fatsG);

  return summary;
}

/** Most recent weight entry, or null when none has been recorded. */
export function computeLatestWeight(vitals: readonly VitalLog[]): number | null {
  let latest: VitalLog | null = null;

  for (const vital of vitals) {
    if (typeof vital.weightKg !== 'number') {
      continue;
    }
    if (!latest || vital.recordedAt > latest.recordedAt) {
      latest = vital;
    }
  }

  return latest?.weightKg ?? null;
}

/** Biomarker values for one marker code, ordered oldest → newest by report date. */
export function computeBiomarkerTrend(
  biomarkers: readonly BiomarkerEntry[],
  reports: readonly HealthReport[],
  markerCode: string,
): BiomarkerTrendPoint[] {
  const reportDates = new Map(reports.map((report) => [report.id, report.reportDate]));
  const points: BiomarkerTrendPoint[] = [];

  for (const biomarker of biomarkers) {
    if (biomarker.markerCode !== markerCode) {
      continue;
    }
    const reportDate = reportDates.get(biomarker.reportId);
    if (!reportDate) {
      continue;
    }
    points.push({ reportDate, value: biomarker.value, unit: biomarker.unit });
  }

  return points.sort((a, b) => a.reportDate.localeCompare(b.reportDate));
}
