import type { FoodStaple, HealthProtocol } from '../types';
import { DEFAULT_FOOD_STAPLES, DEFAULT_HEALTH_PROTOCOLS } from './defaults';
import { healthRepositories } from './repositories';

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

/**
 * Explicitly loads the sample staples. Existing staples are never overwritten;
 * only names that are not already present are added.
 */
export async function loadSampleFoodStaples(): Promise<FoodStaple[]> {
  const existing = await healthRepositories.foodStaples.getAll();
  const existingNames = new Set(existing.map((staple) => normalize(staple.name)));

  const created: FoodStaple[] = [];
  for (const staple of DEFAULT_FOOD_STAPLES) {
    if (existingNames.has(normalize(staple.name))) {
      continue;
    }
    created.push(await healthRepositories.foodStaples.create(staple));
  }

  return created;
}

/**
 * Explicitly loads the starter protocols. Existing protocols are never
 * overwritten; only titles that are not already present are added.
 */
export async function loadSampleProtocols(): Promise<HealthProtocol[]> {
  const existing = await healthRepositories.protocols.getAll();
  const existingTitles = new Set(
    existing.map((protocol) => normalize(protocol.title)),
  );

  const created: HealthProtocol[] = [];
  for (const protocol of DEFAULT_HEALTH_PROTOCOLS) {
    if (existingTitles.has(normalize(protocol.title))) {
      continue;
    }
    created.push(await healthRepositories.protocols.create(protocol));
  }

  return created;
}
