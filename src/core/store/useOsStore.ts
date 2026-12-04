import { create } from 'zustand';
import type { ModuleManifest, ToastMessage, ToastType } from '../types';
import { createId } from '../utils/id';

const LAST_BACKUP_KEY = 'lifeos-ui:lastBackupAt';

function readLastBackupAt(): string | null {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return null;
  }
  return window.localStorage.getItem(LAST_BACKUP_KEY);
}

function persistLastBackupAt(value: string): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return;
  }
  window.localStorage.setItem(LAST_BACKUP_KEY, value);
}

interface OSState {
  modules: ModuleManifest[];
  activeModuleId: string | null;
  isQuickAddOpen: boolean;
  isBackupOpen: boolean;
  /** Generic hand-off intent so core never encodes module internals. */
  quickAddIntent: string | null;
  /** Bumped after a backup restore so modules rehydrate their stores. */
  dataRevision: number;
  /** Bumped whenever any module writes data, for lightweight shell indicators. */
  recordsRevision: number;
  /** Local-only metadata: when the user last exported a backup. */
  lastBackupAt: string | null;
  toasts: ToastMessage[];
  registerModules: (modules: readonly ModuleManifest[]) => void;
  setActiveModule: (moduleId: string | null) => void;
  openQuickAdd: () => void;
  closeQuickAdd: () => void;
  requestQuickAdd: (intent: string) => void;
  clearQuickAddIntent: () => void;
  openBackup: () => void;
  closeBackup: () => void;
  notifyDataChanged: () => void;
  notifyRecordsChanged: () => void;
  markBackupCompleted: () => void;
  showToast: (message: string, type?: ToastType) => void;
  dismissToast: (toastId: string) => void;
}

export const useOSStore = create<OSState>((set) => ({
  modules: [],
  activeModuleId: null,
  isQuickAddOpen: false,
  isBackupOpen: false,
  quickAddIntent: null,
  dataRevision: 0,
  recordsRevision: 0,
  lastBackupAt: readLastBackupAt(),
  toasts: [],

  registerModules: (modules) =>
    set((state) => {
      const byId = new Map(state.modules.map((module) => [module.id, module]));
      for (const module of modules) {
        byId.set(module.id, module);
      }
      return {
        modules: Array.from(byId.values()).sort((a, b) => a.order - b.order),
      };
    }),

  setActiveModule: (activeModuleId) => set({ activeModuleId }),
  openQuickAdd: () => set({ isQuickAddOpen: true }),
  closeQuickAdd: () => set({ isQuickAddOpen: false }),
  requestQuickAdd: (quickAddIntent) => set({ quickAddIntent, isQuickAddOpen: false }),
  clearQuickAddIntent: () => set({ quickAddIntent: null }),
  openBackup: () => set({ isBackupOpen: true }),
  closeBackup: () => set({ isBackupOpen: false }),
  notifyDataChanged: () =>
    set((state) => ({
      dataRevision: state.dataRevision + 1,
      recordsRevision: state.recordsRevision + 1,
    })),
  notifyRecordsChanged: () =>
    set((state) => ({ recordsRevision: state.recordsRevision + 1 })),
  markBackupCompleted: () => {
    const completedAt = new Date().toISOString();
    persistLastBackupAt(completedAt);
    set({ lastBackupAt: completedAt });
  },

  showToast: (message, type = 'success') =>
    set((state) => ({
      toasts: [
        ...state.toasts.slice(-2),
        { id: createId(), message, type },
      ],
    })),

  dismissToast: (toastId) =>
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== toastId),
    })),
}));
