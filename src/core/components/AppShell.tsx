import { useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { useOsStore } from '../store/useOsStore';
import { createBackup, downloadBackup, importBackup, parseBackup } from '../storage';
import { healthModule } from '../../modules/health';

/**
 * Minimal OS shell for the foundation build. It proves out module
 * registration, the launcher contract and the local backup engine. Feature
 * views will render in place of the sub-module list.
 */
export function AppShell() {
  const modules = useOsStore((state) => state.modules);
  const activeModuleId = useOsStore((state) => state.activeModuleId);
  const registerModules = useOsStore((state) => state.registerModules);
  const setActiveModule = useOsStore((state) => state.setActiveModule);
  const isQuickAddOpen = useOsStore((state) => state.isQuickAddOpen);
  const openQuickAdd = useOsStore((state) => state.openQuickAdd);
  const closeQuickAdd = useOsStore((state) => state.closeQuickAdd);
  const isBackupOpen = useOsStore((state) => state.isBackupOpen);
  const openBackup = useOsStore((state) => state.openBackup);
  const closeBackup = useOsStore((state) => state.closeBackup);

  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    registerModules([healthModule]);
  }, [registerModules]);

  const backupSources = modules.flatMap((module) => module.backupSources ?? []);
  const activeModule = modules.find((module) => module.id === activeModuleId) ?? null;

  async function handleExport() {
    setIsBusy(true);
    setBackupMessage(null);
    try {
      const backup = await createBackup(backupSources);
      downloadBackup(backup);
      setBackupMessage(`Exported ${Object.keys(backup.collections).length} collections.`);
    } catch (error) {
      setBackupMessage(error instanceof Error ? error.message : 'Export failed.');
    } finally {
      setIsBusy(false);
    }
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    setIsBusy(true);
    setBackupMessage(null);
    try {
      const backup = parseBackup(await file.text());
      const restored = await importBackup(backup, backupSources);
      setBackupMessage(`Restored ${restored.length} collections from backup.`);
    } catch (error) {
      setBackupMessage(error instanceof Error ? error.message : 'Import failed.');
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface px-4 py-6 sm:px-8">
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Life OS</h1>
            <p className="text-sm text-ink-soft">Local-first. Your data never leaves this device.</p>
          </div>
          <div className="flex gap-3">
            <Button onClick={openBackup}>Backup</Button>
            <Button variant="primary" onClick={openQuickAdd}>
              Quick Add
            </Button>
          </div>
        </header>

        <Card>
          <h2 className="text-lg font-medium">Modules</h2>
          <p className="mt-1 text-sm text-ink-soft">Open a module to work inside it.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {modules.map((module) => (
              <button
                key={module.id}
                type="button"
                onClick={() => setActiveModule(module.id)}
                className={`neu-button flex flex-col items-start gap-1 p-4 text-left ${
                  activeModuleId === module.id ? 'ring-2 ring-accent/40' : ''
                }`}
              >
                <span className="font-medium">{module.name}</span>
                <span className="text-sm text-ink-soft">{module.description}</span>
                <span className="mt-2 text-xs uppercase tracking-wide text-ink-soft">
                  {module.subModules.length} sub-modules · v{module.version}
                </span>
              </button>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-medium">
            {activeModule ? activeModule.name : 'Getting started'}
          </h2>
          {activeModule ? (
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {activeModule.subModules
                .slice()
                .sort((a, b) => a.order - b.order)
                .map((subModule) => (
                  <li key={subModule.id} className="neu-card p-4">
                    <p className="font-medium">{subModule.name}</p>
                    <p className="mt-1 text-sm text-ink-soft">{subModule.description}</p>
                    <p className="mt-2 text-xs uppercase tracking-wide text-ink-soft">
                      Foundation ready
                    </p>
                  </li>
                ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-ink-soft">
              Foundation build complete: strict types, repository contracts, a local storage
              adapter and the JSON backup engine are wired up. Feature views land next.
            </p>
          )}
        </Card>
      </div>

      {isQuickAddOpen && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-ink/20 p-4">
          <Card className="w-full max-w-sm">
            <h2 className="text-lg font-medium">Quick Add</h2>
            <p className="mt-2 text-sm text-ink-soft">The unified quick-add bar will live here.</p>
            <Button className="mt-4" onClick={closeQuickAdd}>
              Close
            </Button>
          </Card>
        </div>
      )}

      {isBackupOpen && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-ink/20 p-4">
          <Card className="w-full max-w-md">
            <h2 className="text-lg font-medium">Backup &amp; Restore</h2>
            <p className="mt-2 text-sm text-ink-soft">
              Export every collection to a single JSON file, or restore from a previous local
              backup.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button variant="primary" onClick={handleExport} disabled={isBusy}>
                {isBusy ? 'Working…' : 'Export JSON'}
              </Button>
              <label className="neu-button cursor-pointer px-4 py-2 text-sm font-medium text-ink">
                Import JSON
                <input
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={handleImport}
                  disabled={isBusy}
                />
              </label>
              <Button variant="ghost" onClick={closeBackup} disabled={isBusy}>
                Close
              </Button>
            </div>
            {backupMessage && <p className="mt-3 text-sm text-ink-soft">{backupMessage}</p>}
          </Card>
        </div>
      )}
    </div>
  );
}
