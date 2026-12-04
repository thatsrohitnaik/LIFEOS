import type { BaseEntity, EntityInput, EntityPatch } from '../types';

/**
 * The single storage contract used by every module. Every method is async so
 * the Phase 1 localStorage adapter can be replaced by SQLite (OPFS on web,
 * Capacitor SQLite on native) without changing stores or UI code.
 */
export interface StorageRepository<T extends BaseEntity> {
  getAll(): Promise<T[]>;
  getById(id: string): Promise<T | null>;
  query(predicate: (item: T) => boolean): Promise<T[]>;
  create(item: EntityInput<T>): Promise<T>;
  update(id: string, patch: EntityPatch<T>): Promise<T | null>;
  softDelete(id: string): Promise<boolean>;
  bulkUpsert(items: readonly T[]): Promise<T[]>;
}
