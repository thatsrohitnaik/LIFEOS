import { create } from 'zustand';
import type { ModuleDefinition } from '../types';

interface OsState {
  modules: ModuleDefinition[];
  activeModuleId: string | null;
  isQuickAddOpen: boolean;
  isBackupOpen: boolean;
  registerModules: (modules: readonly ModuleDefinition[]) => void;
  setActiveModule: (moduleId: string | null) => void;
  openQuickAdd: () => void;
  closeQuickAdd: () => void;
  openBackup: () => void;
  closeBackup: () => void;
}

export const useOsStore = create<OsState>((set) => ({
  modules: [],
  activeModuleId: null,
  isQuickAddOpen: false,
  isBackupOpen: false,

  registerModules: (modules) =>
    set((state) => {
      const byId = new Map(state.modules.map((module) => [module.id, module]));
      for (const module of modules) {
        byId.set(module.id, module);
      }
      return { modules: Array.from(byId.values()) };
    }),

  setActiveModule: (activeModuleId) => set({ activeModuleId }),
  openQuickAdd: () => set({ isQuickAddOpen: true }),
  closeQuickAdd: () => set({ isQuickAddOpen: false }),
  openBackup: () => set({ isBackupOpen: true }),
  closeBackup: () => set({ isBackupOpen: false }),
}));
