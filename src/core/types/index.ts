/**
 * Shared contracts for the Life OS shell. Modules depend on these types —
 * never on each other's internal state.
 */

/** Every persisted entity carries a stable id and audit timestamps. */
export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

/** Fields accepted when creating an entity. `id` may be supplied, otherwise generated. */
export type EntityInput<T extends BaseEntity> = Omit<T, keyof BaseEntity> & {
  id?: string;
};

/** Fields accepted when patching an existing entity. */
export type EntityPatch<T extends BaseEntity> = Partial<Omit<T, keyof BaseEntity>>;

/** A collection that can be snapshotted and restored by the backup engine. */
export interface BackupSource {
  readonly name: string;
  snapshot(): Promise<BaseEntity[]>;
  replaceAll(items: readonly BaseEntity[]): Promise<void>;
}

export interface SubModuleDefinition {
  id: string;
  name: string;
  description: string;
  moduleId: string;
  /** Display priority inside the module (1 = first). */
  order: number;
}

/** Registration manifest that a module exposes to the OS launcher. */
export interface ModuleDefinition {
  id: string;
  name: string;
  description: string;
  /** Icon key resolved by the shell (kept as a string for portability). */
  icon: string;
  version: string;
  subModules: readonly SubModuleDefinition[];
  /** Local collections this module includes in a whole-OS backup. */
  backupSources?: readonly BackupSource[];
}

/** Cross-module relations live in core so modules never import each other. */
export interface CrossModuleLink extends BaseEntity {
  sourceModuleId: string;
  sourceEntityType: string;
  sourceEntityId: string;
  targetModuleId: string;
  targetEntityType: string;
  targetEntityId: string;
  label?: string;
}
