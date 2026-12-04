import { useEffect, useState } from 'react';
import { Card } from '../../../core/components/ui/Card';
import { useOSStore } from '../../../core/store/useOSStore';
import { seedDefaultStaplesIfEmpty } from '../data/seed';
import { useHealthStore } from '../store/useHealthStore';
import { NutritionView } from './NutritionView';
import { ProtocolsView } from './ProtocolsView';
import { RecordsView } from './RecordsView';
import { VitalsView } from './VitalsView';

type HealthTab = 'vitals' | 'nutrition' | 'records' | 'protocols';

const TABS: ReadonlyArray<{ id: HealthTab; label: string }> = [
  { id: 'vitals', label: 'Body & Vitals' },
  { id: 'nutrition', label: 'Nutrition & Macros' },
  { id: 'records', label: 'Medical Vault' },
  { id: 'protocols', label: 'Protocols & Notes' },
];

export function HealthModule() {
  const hydrate = useHealthStore((state) => state.hydrate);
  const isHydrated = useHealthStore((state) => state.isHydrated);
  const quickAddIntent = useOSStore((state) => state.quickAddIntent);
  const clearQuickAddIntent = useOSStore((state) => state.clearQuickAddIntent);
  const dataRevision = useOSStore((state) => state.dataRevision);

  const [tab, setTab] = useState<HealthTab>('vitals');

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      try {
        await seedDefaultStaplesIfEmpty();
        if (!cancelled) {
          await hydrate();
        }
      } catch (error) {
        console.error('Health bootstrap failed', error);
      }
    }

    void boot();
    return () => {
      cancelled = true;
    };
  }, [hydrate, dataRevision]);

  useEffect(() => {
    if (!quickAddIntent) {
      return;
    }
    if (quickAddIntent === 'health.vital') {
      setTab('vitals');
    }
    if (quickAddIntent === 'health.meal') {
      setTab('nutrition');
    }
    clearQuickAddIntent();
  }, [quickAddIntent, clearQuickAddIntent]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Health</h2>
          <p className="text-sm text-ink-soft">Four focused sub-modules. Nothing leaves this device.</p>
        </div>
        <span className="rounded-full bg-surface px-3 py-1 text-xs uppercase tracking-wide text-ink-soft shadow-neu-sm">
          Local only
        </span>
      </div>

      <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="Health sub-modules">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            aria-current={tab === item.id ? 'page' : undefined}
            className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-medium transition ${
              tab === item.id
                ? 'bg-accent text-white shadow-neu-sm'
                : 'bg-surface text-ink-soft shadow-neu-sm hover:text-ink'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {!isHydrated ? (
        <Card>
          <p className="text-sm text-ink-soft">Loading local health data…</p>
        </Card>
      ) : (
        <>
          {tab === 'vitals' && <VitalsView />}
          {tab === 'nutrition' && <NutritionView />}
          {tab === 'records' && <RecordsView />}
          {tab === 'protocols' && <ProtocolsView />}
        </>
      )}
    </div>
  );
}
