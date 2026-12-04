import type { BaseEntity } from '../types';
import { STORAGE_NAMESPACE } from './LocalStorageAdapter';

export const BACKUP_SCHEMA_VERSION = 1;
export type ImportMode = 'merge' | 'replace';

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
  collections: Record<string, BaseEntity[]>;
}

const KEY_PREFIX = `${STORAGE_NAMESPACE}:`;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function browserStorageAvailable(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function listBackupKeys(): string[] {
  if (!browserStorageAvailable()) {
    return [];
  }

  const keys: string[] = [];
  for (let index = 0; index < window.localStorage.length; index += 1) {
    const key = window.localStorage.key(index);
    if (key && key.startsWith(KEY_PREFIX)) {
      keys.push(key);
    }
  }
  return keys;
}

function parseStoredArray(raw: string | null): BaseEntity[] {
  if (!raw) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const entities: BaseEntity[] = [];
    for (const item of parsed as unknown[]) {
      if (isRecord(item) && typeof item.id === 'string') {
        entities.push(item as unknown as BaseEntity);
      }
    }
    return entities;
  } catch {
    return [];
  }
}

function assertEntity(item: unknown, collection: string): asserts item is BaseEntity {
  if (!isRecord(item)) {
    throw new Error(`Backup collection "${collection}" contains a non-object item.`);
  }
  if (typeof item.id !== 'string') {
    throw new Error(`Backup collection "${collection}" contains an item without a valid id.`);
  }
  if (typeof item.createdAt !== 'string' || typeof item.updatedAt !== 'string') {
    throw new Error(`Backup collection "${collection}" contains an item without valid timestamps.`);
  }
}

/** Validates untrusted JSON text before any local data is written. */
export function parseBackupPayload(jsonString: string): BackupPayload {
  let value: unknown;
  try {
    value = JSON.parse(jsonString);
  } catch {
    throw new Error('Backup file is not valid JSON.');
  }

  if (!isRecord(value)) {
    throw new Error('Invalid backup format.');
  }

  if (value.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    throw new Error(
      `Unsupported backup schema version: ${String(value.schemaVersion)}. Expected ${BACKUP_SCHEMA_VERSION}.`,
    );
  }

  if (typeof value.exportedAt !== 'string') {
    throw new Error('Backup is missing an exportedAt timestamp.');
  }

  if (!isRecord(value.collections)) {
    throw new Error('Backup is missing a valid collections map.');
  }

  const collections: Record<string, BaseEntity[]> = {};
  for (const [collection, rawItems] of Object.entries(value.collections)) {
    if (!Array.isArray(rawItems)) {
      throw new Error(`Backup collection "${collection}" is not an array.`);
    }

    const entities: BaseEntity[] = [];
    for (const item of rawItems as unknown[]) {
      assertEntity(item, collection);
      entities.push(item);
    }
    collections[collection] = entities;
  }

  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: value.exportedAt,
    collections,
  };
}

/** Counts locally stored records without exposing module internals to the shell. */
export function countLocalRecords(): number {
  if (!browserStorageAvailable()) {
    return 0;
  }

  return listBackupKeys().reduce(
    (total, key) =>
      total + parseStoredArray(window.localStorage.getItem(key)).length,
    0,
  );
}

/** Bundles every `lifeos:*` collection into a downloadable JSON string. */
export async function exportFullBackup(): Promise<string> {
  if (!browserStorageAvailable()) {
    throw new Error('Local storage is not available in this environment.');
  }

  const collections: Record<string, BaseEntity[]> = {};
  for (const key of listBackupKeys()) {
    collections[key.slice(KEY_PREFIX.length)] = parseStoredArray(window.localStorage.getItem(key));
  }

  const payload: BackupPayload = {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    collections,
  };

  return JSON.stringify(payload, null, 2);
}

/**
 * Restores local collections from a backup.
 * - `replace` wipes every `lifeos:*` key first, then writes the backup exactly.
 * - `merge` upserts by id and keeps whichever record has the newer `updatedAt`.
 */
export async function importFullBackup(jsonString: string, mode: ImportMode): Promise<void> {
  if (!browserStorageAvailable()) {
    throw new Error('Local storage is not available in this environment.');
  }

  const payload = parseBackupPayload(jsonString);

  if (mode === 'replace') {
    for (const key of listBackupKeys()) {
      window.localStorage.removeItem(key);
    }
    for (const [collection, entities] of Object.entries(payload.collections)) {
      window.localStorage.setItem(`${KEY_PREFIX}${collection}`, JSON.stringify(entities));
    }
    return;
  }

  for (const [collection, entities] of Object.entries(payload.collections)) {
    const key = `${KEY_PREFIX}${collection}`;
    const byId = new Map(
      parseStoredArray(window.localStorage.getItem(key)).map((item) => [item.id, item]),
    );

    for (const entity of entities) {
      const current = byId.get(entity.id);
      if (current && current.updatedAt.localeCompare(entity.updatedAt) > 0) {
        continue;
      }
      byId.set(entity.id, entity);
    }

    window.localStorage.setItem(key, JSON.stringify(Array.from(byId.values())));
  }
}

/** Triggers a local file download. No data leaves the device. */
export function downloadBackupFile(json: string, filename?: string): void {
  const name = filename ?? `life-os-backup-${new Date().toISOString().slice(0, 10)}.json`;
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
