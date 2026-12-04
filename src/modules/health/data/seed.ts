import { DEFAULT_FOOD_STAPLES } from './defaults';
import { healthRepositories } from './repositories';

let seedPromise: Promise<void> | null = null;

async function runSeed(): Promise<void> {
  const existing = await healthRepositories.foodStaples.getAll();
  if (existing.length > 0) {
    return;
  }

  for (const staple of DEFAULT_FOOD_STAPLES) {
    await healthRepositories.foodStaples.create(staple);
  }
}

/**
 * Idempotent and StrictMode-safe: concurrent callers share one seed run, and a
 * failed run is retried on the next call.
 */
export function seedDefaultStaplesIfEmpty(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((error: unknown) => {
      seedPromise = null;
      throw error;
    });
  }
  return seedPromise;
}
