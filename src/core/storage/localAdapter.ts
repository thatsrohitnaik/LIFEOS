import { createId } from '../utils/id';
import type { BaseEntity, EntityInput, EntityPatch } from '../types';
import type { Repository } from './repository';

export const LOCAL_STORAGE_PREFIX = 'lifeos';

function storageKey(collection: string): string {
  return `${LOCAL_STORAGE_PREFIX}:${collection}`;
}

function isBrowserStorageAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

/**
 * Phase 1 adapter: persists each collection as a JSON array in localStorage.
 * Replace with a SQLite adapter behind the same `Repository` interface later.
 */
export class LocalRepository<T extends BaseEntity> implements Repository<T> {
  readonly name: string;

  constructor(name: string) {
    this.name = name;
  }

  private read(): T[] {
    if (!isBrowserStorageAvailable()) {
      return [];
    }

    const raw = window.localStorage.getItem(storageKey(this.name));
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

  private write(items: readonly T[]): void {
    if (!isBrowserStorageAvailable()) {
      return;
    }
    window.localStorage.setItem(storageKey(this.name), JSON.stringify(items));
  }

  async getAll(): Promise<T[]> {
    return this.read();
  }

  async getById(id: string): Promise<T | null> {
    return this.read().find((item) => item.id === id) ?? null;
  }

  async create(input: EntityInput<T>): Promise<T> {
    const now = new Date().toISOString();
    const entity = {
      ...input,
      id: input.id ?? createId(),
      createdAt: now,
      updatedAt: now,
    } as unknown as T;

    this.write([...this.read(), entity]);
    return entity;
  }

  async update(id: string, patch: EntityPatch<T>): Promise<T | null> {
    const items = this.read();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) {
      return null;
    }

    const existing = items[index];
    const updated = {
      ...existing,
      ...patch,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    } as unknown as T;

    items[index] = updated;
    this.write(items);
    return updated;
  }

  async remove(id: string): Promise<boolean> {
    const items = this.read();
    const next = items.filter((item) => item.id !== id);
    if (next.length === items.length) {
      return false;
    }

    this.write(next);
    return true;
  }

  async clear(): Promise<void> {
    this.write([]);
  }

  async snapshot(): Promise<BaseEntity[]> {
    return this.read();
  }

  async replaceAll(items: readonly BaseEntity[]): Promise<void> {
    this.write(items as unknown as T[]);
  }
}
