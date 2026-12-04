import { createId } from '../utils/id';
import type { BaseEntity, EntityInput, EntityPatch } from '../types';
import type { StorageRepository } from './StorageRepository';

export const STORAGE_NAMESPACE = 'lifeos';

export function storageKeyFor(collection: string): string {
  return `${STORAGE_NAMESPACE}:${collection}`;
}

function browserStorageAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

/**
 * Phase 1 adapter: each collection is persisted as a JSON array under
 * `lifeos:<collection>`. Soft-deleted rows stay on disk so backups and future
 * sync remain lossless, but normal reads hide them.
 */
export class LocalStorageAdapter<T extends BaseEntity> implements StorageRepository<T> {
  readonly collection: string;

  constructor(collection: string) {
    this.collection = collection;
  }

  private get key(): string {
    return storageKeyFor(this.collection);
  }

  private readAll(): T[] {
    if (!browserStorageAvailable()) {
      return [];
    }

    const raw = window.localStorage.getItem(this.key);
    if (!raw) {
      return [];
    }

    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }

  private writeAll(items: readonly T[]): void {
    if (!browserStorageAvailable()) {
      return;
    }
    window.localStorage.setItem(this.key, JSON.stringify(items));
  }

  private static isActive(item: BaseEntity): boolean {
    return item.deletedAt === undefined || item.deletedAt === null;
  }

  async getAll(): Promise<T[]> {
    return this.readAll().filter((item) => LocalStorageAdapter.isActive(item));
  }

  async getById(id: string): Promise<T | null> {
    const found = this.readAll().find((item) => item.id === id);
    return found && LocalStorageAdapter.isActive(found) ? found : null;
  }

  async query(predicate: (item: T) => boolean): Promise<T[]> {
    return this.readAll().filter(
      (item) => LocalStorageAdapter.isActive(item) && predicate(item),
    );
  }

  async create(input: EntityInput<T>): Promise<T> {
    const now = new Date().toISOString();
    const entity = {
      ...input,
      id: input.id ?? createId(),
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    } as unknown as T;

    this.writeAll([...this.readAll(), entity]);
    return entity;
  }

  async update(id: string, patch: EntityPatch<T>): Promise<T | null> {
    const items = this.readAll();
    const index = items.findIndex((item) => item.id === id);
    const existing = index === -1 ? undefined : items[index];
    if (!existing || !LocalStorageAdapter.isActive(existing)) {
      return null;
    }

    const updated = {
      ...existing,
      ...patch,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
      deletedAt: existing.deletedAt ?? null,
    } as unknown as T;

    items[index] = updated;
    this.writeAll(items);
    return updated;
  }

  async softDelete(id: string): Promise<boolean> {
    const items = this.readAll();
    const index = items.findIndex((item) => item.id === id);
    const existing = index === -1 ? undefined : items[index];
    if (!existing) {
      return false;
    }

    if (!LocalStorageAdapter.isActive(existing)) {
      return true;
    }

    const now = new Date().toISOString();
    items[index] = { ...existing, deletedAt: now, updatedAt: now };
    this.writeAll(items);
    return true;
  }

  async bulkUpsert(items: readonly T[]): Promise<T[]> {
    const now = new Date().toISOString();
    const byId = new Map(this.readAll().map((item) => [item.id, item]));
    const upserted: T[] = [];

    for (const item of items) {
      const normalized = {
        ...item,
        id: item.id || createId(),
        createdAt: item.createdAt || now,
        updatedAt: item.updatedAt || now,
        deletedAt: item.deletedAt ?? null,
      } as unknown as T;

      byId.set(normalized.id, normalized);
      upserted.push(normalized);
    }

    this.writeAll(Array.from(byId.values()));
    return upserted;
  }
}
