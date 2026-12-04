/**
 * Shared contracts for the Life OS shell. Modules depend only on these types
 * and the storage interfaces — never on another module's internal state.
 */

/** Every persisted entity carries a stable id, audit timestamps and a soft-delete marker. */
export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
}

/** Registration manifest the OS launcher consumes. */
export interface ModuleManifest {
  id: string;
  name: string;
  icon: string;
  route: string;
  enabled: boolean;
  order: number;
}

export type ToastType = 'success' | 'info' | 'warning' | 'error';

/** Short-lived OS-level confirmation message. */
export interface ToastMessage {
  id: string;
  message: string;
  type: ToastType;
}

/** Core-owned relation between entities in different modules. */
export interface CrossModuleLink {
  id: string;
  sourceModule: string;
  sourceId: string;
  targetModule: string;
  targetId: string;
  relationType: string;
  createdAt: string;
}

/** Fields accepted when creating an entity. `id` may be supplied, otherwise generated. */
export type EntityInput<T extends BaseEntity> = Omit<T, keyof BaseEntity> & {
  id?: string;
};

/** Fields accepted when patching an existing entity. */
export type EntityPatch<T extends BaseEntity> = Partial<Omit<T, keyof BaseEntity>>;
