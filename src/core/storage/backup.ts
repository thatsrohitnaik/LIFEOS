import type { BackupSource, BaseEntity } from '../types';

export const BACKUP_SCHEMA_VERSION = 1;
export const BACKUP_APP_ID = 'life-os';

export interface BackupFile {
  app: typeof BACKUP_APP_ID;
  schemaVersion: number;
  exportedAt: string;
  collections: Record<string, BaseEntity[]>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Snapshots every registered collection into a single portable object. */
export async function createBackup(sources: readonly BackupSource[]): Promise<BackupFile> {
  const collections: Record<string, BaseEntity[]> = {};

  for (const source of sources) {
    collections[source.name] = await source.snapshot();
  }

  return {
    app: BACKUP_APP_ID,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    collections,
  };
}

export function serializeBackup(backup: BackupFile): string {
  return JSON.stringify(backup, null, 2);
}

/** Validates untrusted JSON text before any data is written locally. */
export function parseBackup(text: string): BackupFile {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error('Backup file is not valid JSON.');
  }

  if (!isRecord(value)) {
    throw new Error('Invalid backup format.');
  }

  if (value.app !== BACKUP_APP_ID) {
    throw new Error('This backup does not belong to Life OS.');
  }

  if (value.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    throw new Error(
      `Unsupported backup schema version: ${String(value.schemaVersion)}. Expected ${BACKUP_SCHEMA_VERSION}.`,
    );
  }

  if (!isRecord(value.collections)) {
    throw new Error('Backup is missing a valid collections map.');
  }

  for (const [name, items] of Object.entries(value.collections)) {
    if (!Array.isArray(items)) {
      throw new Error(`Collection "${name}" is not an array.`);
    }

    for (const item of items) {
      if (!isRecord(item) || typeof item.id !== 'string') {
        throw new Error(`Collection "${name}" contains an item without a valid id.`);
      }
    }
  }

  return value as unknown as BackupFile;
}

/** Triggers a local file download. The data never leaves the device. */
export function downloadBackup(backup: BackupFile, filename?: string): void {
  const name = filename ?? `life-os-backup-${backup.exportedAt.slice(0, 10)}.json`;
  const blob = new Blob([serializeBackup(backup)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

/**
 * Replaces the contents of every collection present in both the backup and
 * the registered sources. Unknown collections are ignored so imports from a
 * newer/older module set stay safe. Returns the restored collection names.
 */
export async function importBackup(
  backup: BackupFile,
  sources: readonly BackupSource[],
): Promise<string[]> {
  const byName = new Map(sources.map((source) => [source.name, source]));
  const restored: string[] = [];

  for (const [name, items] of Object.entries(backup.collections)) {
    const source = byName.get(name);
    if (!source) {
      continue;
    }

    await source.replaceAll(items);
    restored.push(name);
  }

  return restored;
}
