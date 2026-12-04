import { useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';
import { BackupReminderDot, LocalTrustBadge } from './LocalTrustBadge';
import { ToastContainer } from './ToastContainer';
import { Button } from './ui/Button';
import { Card } from './ui/Card';
import { Field } from './ui/Field';
import { Modal } from './ui/Modal';
import { Select } from './ui/Select';
import { useOSStore } from '../store/useOSStore';
import { downloadBackupFile, exportFullBackup, importFullBackup } from '../storage';
import type { ImportMode } from '../storage';
import { HealthModule, healthModule } from '../../modules/health';

function ModuleGlyph({ icon }: { icon: string }) {
  if (icon === 'heart') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6">
        <path
          d="M12 21s-7.2-4.7-9.4-9.1A5.5 5.5 0 0 1 12 6.3a5.5 5.5 0 0 1 9.4 5.6C19.2 16.3 12 21 12 21Z"
          fill="currentColor"
        />
      </svg>
    );
  }
  return <span aria-hidden="true">◈</span>;
}

/**
 * Neumorphic OS shell: top bar, module launcher, unified quick-add and the
 * local JSON backup/restore workflows. Module internals stay behind their
 * registration manifest.
 */
export function AppShell() {
  const modules = useOSStore((state) => state.modules);
  const activeModuleId = useOSStore((state) => state.activeModuleId);
  const registerModules = useOSStore((state) => state.registerModules);
  const setActiveModule = useOSStore((state) => state.setActiveModule);
  const isQuickAddOpen = useOSStore((state) => state.isQuickAddOpen);
  const openQuickAdd = useOSStore((state) => state.openQuickAdd);
  const closeQuickAdd = useOSStore((state) => state.closeQuickAdd);
  const requestQuickAdd = useOSStore((state) => state.requestQuickAdd);
  const isBackupOpen = useOSStore((state) => state.isBackupOpen);
  const openBackup = useOSStore((state) => state.openBackup);
  const closeBackup = useOSStore((state) => state.closeBackup);
  const notifyDataChanged = useOSStore((state) => state.notifyDataChanged);
  const markBackupCompleted = useOSStore((state) => state.markBackupCompleted);
  const showToast = useOSStore((state) => state.showToast);

  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [importMode, setImportMode] = useState<ImportMode>('merge');
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    registerModules([healthModule]);
  }, [registerModules]);

  const activeModule = modules.find((module) => module.id === activeModuleId) ?? null;
  const enabledModules = modules.filter((module) => module.enabled);

  async function handleExport() {
    setIsBusy(true);
    setBackupMessage(null);
    try {
      const json = await exportFullBackup();
      downloadBackupFile(json);
      markBackupCompleted();
      setBackupMessage('Backup downloaded to this device.');
      showToast('Backup exported locally');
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
      await importFullBackup(await file.text(), importMode);
      notifyDataChanged();
      setBackupMessage(
        importMode === 'replace'
          ? 'Local data replaced from backup.'
          : 'Backup merged into local data.',
      );
      showToast(
        importMode === 'replace'
          ? 'Backup restored locally'
          : 'Backup merged locally',
      );
    } catch (error) {
      setBackupMessage(error instanceof Error ? error.message : 'Import failed.');
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface px-4 py-6 sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="neu-card flex h-12 w-12 items-center justify-center text-accent">
              <ModuleGlyph icon="heart" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight">Life OS</h1>
              <p className="text-sm text-ink-soft">
                Local-first. Your data never leaves this device.
              </p>
              <div className="mt-2">
                <LocalTrustBadge />
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Button onClick={openBackup}>Backup / Restore</Button>
              <BackupReminderDot />
            </div>
            <Button variant="primary" onClick={openQuickAdd}>
              + Quick Add
            </Button>
          </div>
        </header>

        {activeModule ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <Button variant="ghost" onClick={() => setActiveModule(null)}>
                ← All modules
              </Button>
              <span className="text-xs uppercase tracking-wide text-ink-soft">
                On-device storage
              </span>
            </div>
            {activeModule.id === 'health' ? (
              <HealthModule />
            ) : (
              <Card>
                <p className="text-sm text-ink-soft">This module is not available yet.</p>
              </Card>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <Card>
              <h2 className="text-lg font-medium">Modules</h2>
              <p className="mt-1 text-sm text-ink-soft">
                Launch a focused mini-app. Each module owns its data.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {enabledModules.map((module) => (
                  <button
                    key={module.id}
                    type="button"
                    onClick={() => setActiveModule(module.id)}
                    className="neu-button flex flex-col items-start gap-2 p-5 text-left"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface text-accent shadow-neu-inset">
                      <ModuleGlyph icon={module.icon} />
                    </span>
                    <span className="text-base font-medium">{module.name}</span>
                    <span className="text-sm text-ink-soft">{module.route}</span>
                  </button>
                ))}
              </div>
            </Card>

            <Card>
              <h2 className="text-lg font-medium">Local-first guarantees</h2>
              <ul className="mt-3 grid gap-2 text-sm text-ink-soft sm:grid-cols-2">
                <li>• Data is stored under lifeos:* on this device.</li>
                <li>• One-click JSON backup and restore.</li>
                <li>• No accounts, analytics or cloud sync.</li>
                <li>• SQLite can replace localStorage without UI changes.</li>
              </ul>
            </Card>
          </div>
        )}
      </div>

      <Modal open={isQuickAddOpen} title="Quick Add" onClose={closeQuickAdd}>
        <p className="text-sm text-ink-soft">Jump straight into a Health action.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            className="neu-button p-4 text-left"
            onClick={() => {
              setActiveModule('health');
              requestQuickAdd('health.vital');
            }}
          >
            <span className="font-medium">Log a vital</span>
            <span className="mt-1 block text-sm text-ink-soft">
              Weight, water, sleep or resting HR.
            </span>
          </button>
          <button
            type="button"
            className="neu-button p-4 text-left"
            onClick={() => {
              setActiveModule('health');
              requestQuickAdd('health.meal');
            }}
          >
            <span className="font-medium">Log a meal</span>
            <span className="mt-1 block text-sm text-ink-soft">
              Snapshot macros from a saved staple.
            </span>
          </button>
        </div>
      </Modal>

      <Modal
        open={isBackupOpen}
        title="Backup & Restore"
        onClose={closeBackup}
        footer={
          <>
            <Button variant="primary" onClick={handleExport} disabled={isBusy}>
              {isBusy ? 'Working…' : 'Export JSON'}
            </Button>
            <Button variant="ghost" onClick={closeBackup} disabled={isBusy}>
              Close
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-soft">
          Backups bundle every lifeos:* collection into one local JSON file.
        </p>
        <Field label="Restore mode" className="mt-4">
          <Select
            value={importMode}
            onChange={(event) => setImportMode(event.target.value as ImportMode)}
          >
            <option value="merge">Merge (keep newer records)</option>
            <option value="replace">Replace all local data</option>
          </Select>
        </Field>
        <div className="mt-4">
          <label className="neu-button inline-flex cursor-pointer items-center px-4 py-2 text-sm font-medium text-ink">
            Import JSON
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImport}
              disabled={isBusy}
            />
          </label>
        </div>
        {backupMessage && <p className="mt-3 text-sm text-ink-soft">{backupMessage}</p>}
      </Modal>

      <ToastContainer />
    </div>
  );
}
