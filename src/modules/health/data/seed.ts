import type { EntityInput } from '../../../core/types';
import type { FoodStaple } from '../types';
import { healthRepositories } from './repositories';

/**
 * A small starter set of staples so the nutrition module has something useful
 * to log on first run. Values are per serving and fully editable by the user.
 */
export const DEFAULT_FOOD_STAPLES: readonly EntityInput<FoodStaple>[] = [
  {
    name: 'Oatmeal with milk',
    servingLabel: '1 bowl',
    calories: 320,
    proteinG: 12,
    carbsG: 52,
    fatsG: 7,
    isFavorite: true,
  },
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
    name: 'Paneer bhurji',
    servingLabel: '1 serving',
    calories: 290,
    proteinG: 18,
    carbsG: 8,
    fatsG: 21,
    isFavorite: false,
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
    name: 'Brown rice',
    servingLabel: '1 cup cooked',
    calories: 216,
    proteinG: 5,
    carbsG: 45,
    fatsG: 2,
    isFavorite: false,
  },
];

/** Idempotent: only seeds when the staples collection is completely empty. */
export async function seedDefaultStaplesIfEmpty(): Promise<void> {
  const existing = await healthRepositories.foodStaples.getAll();
  if (existing.length > 0) {
    return;
  }

  for (const staple of DEFAULT_FOOD_STAPLES) {
    await healthRepositories.foodStaples.create(staple);
  }
}
