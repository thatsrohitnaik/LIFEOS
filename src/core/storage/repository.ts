import type { BackupSource, BaseEntity, EntityInput, EntityPatch } from '../types';

/**
 * Repository contract used by every module. All methods are async so the
 * LocalStorage adapter can be swapped for SQLite (OPFS / Capacitor) without
 * changing any caller.
 */
export interface Repository<T extends BaseEntity> extends BackupSource {
  getAll(): Promise<T[]>;
  getById(id: string): Promise<T | null>;
  create(input: EntityInput<T>): Promise<T>;
  update(id: string, patch: EntityPatch<T>): Promise<T | null>;
  remove(id: string): Promise<boolean>;
  clear(): Promise<void>;
}
