import { create } from 'zustand';
import type { ModuleManifest } from '../types';

interface OSState {
  modules: ModuleManifest[];
  activeModuleId: string | null;
  isQuickAddOpen: boolean;
  isBackupOpen: boolean;
  /** Generic hand-off intent so core never encodes module internals. */
  quickAddIntent: string | null;
  /** Bumped after a backup restore so modules rehydrate their stores. */
  dataRevision: number;
  registerModules: (modules: readonly ModuleManifest[]) => void;
  setActiveModule: (moduleId: string | null) => void;
  openQuickAdd: () => void;
  closeQuickAdd: () => void;
  requestQuickAdd: (intent: string) => void;
  clearQuickAddIntent: () => void;
  openBackup: () => void;
  closeBackup: () => void;
  notifyDataChanged: () => void;
}

export const useOSStore = create<OSState>((set) => ({
  modules: [],
  activeModuleId: null,
  isQuickAddOpen: false,
  isBackupOpen: false,
  quickAddIntent: null,
  dataRevision: 0,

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
  notifyDataChanged: () => set((state) => ({ dataRevision: state.dataRevision + 1 })),
}));
