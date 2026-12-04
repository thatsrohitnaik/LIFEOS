import { useEffect, useState } from 'react';
import { Card } from '../../../core/components/ui/Card';
import { useOSStore } from '../../../core/store/useOSStore';
import { computeDailyNutritionSummary } from '../data/compute';
import { useHealthStore } from '../store/useHealthStore';
import { formatNumber, localDateKey, todayDateString } from '../utils/format';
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

interface FocusCardProps {
  label: string;
  value: string;
  detail: string;
  onClick: () => void;
}

function FocusCard({ label, value, detail, onClick }: FocusCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="neu-card p-4 text-left transition hover:-translate-y-0.5 hover:shadow-neu focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    >
      <span className="text-xs font-medium uppercase tracking-wide text-ink-soft">
        {label}
      </span>
      <span className="mt-2 block text-lg font-semibold text-ink">{value}</span>
      <span className="mt-1 block text-sm text-ink-soft">{detail}</span>
    </button>
  );
}

export function HealthModule() {
  const hydrate = useHealthStore((state) => state.hydrate);
  const isHydrated = useHealthStore((state) => state.isHydrated);
  const vitals = useHealthStore((state) => state.vitals);
  const meals = useHealthStore((state) => state.meals);
  const protocols = useHealthStore((state) => state.protocols);
  const protocolLogs = useHealthStore((state) => state.protocolLogs);
  const quickAddIntent = useOSStore((state) => state.quickAddIntent);
  const clearQuickAddIntent = useOSStore((state) => state.clearQuickAddIntent);
  const dataRevision = useOSStore((state) => state.dataRevision);

  const [tab, setTab] = useState<HealthTab>('vitals');

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      try {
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

  const today = todayDateString();
  const todayVitals = vitals.filter((vital) => localDateKey(vital.recordedAt) === today);
  const todayWeights = todayVitals
    .filter((vital) => vital.weightKg !== undefined)
    .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));
  const latestTodayWeight = todayWeights[todayWeights.length - 1];
  const todayWeight = latestTodayWeight?.weightKg ?? null;
  const todayWaterMl = todayVitals.reduce((total, vital) => total + (vital.waterMl ?? 0), 0);
  const nutrition = computeDailyNutritionSummary(meals, today);
  const activeProtocols = protocols.filter((protocol) => protocol.isActive);
  const completedProtocolIds = new Set(
    protocolLogs
      .filter((log) => log.completedDate === today)
      .map((log) => log.protocolId),
  );
  const completedProtocols = activeProtocols.filter((protocol) =>
    completedProtocolIds.has(protocol.id),
  ).length;

  const vitalsValue =
    todayWeight !== null
      ? `${formatNumber(todayWeight)} kg`
      : todayWaterMl > 0
        ? `${formatNumber(todayWaterMl, 0)} ml water`
        : 'Not logged yet • Tap to log';
  const vitalsDetail =
    todayWeight !== null
      ? `${formatNumber(todayWaterMl, 0)} ml water today`
      : todayWaterMl > 0
        ? 'Tap to log weight or sleep'
        : 'Weight, water, sleep or resting HR';

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Health</h2>
          <p className="text-sm text-ink-soft">
            Four focused sub-modules. Nothing leaves this device.
          </p>
        </div>
        <span className="rounded-full bg-surface px-3 py-1 text-xs uppercase tracking-wide text-ink-soft shadow-neu-sm">
          Local only
        </span>
      </div>

      <section aria-labelledby="today-focus-heading">
        <div className="mb-2 flex items-baseline justify-between gap-3">
          <h3 id="today-focus-heading" className="text-sm font-medium text-ink">
            Today&apos;s Focus
          </h3>
          <span className="text-xs text-ink-soft">What should I log today?</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <FocusCard
            label="Vitals"
            value={vitalsValue}
            detail={vitalsDetail}
            onClick={() => setTab('vitals')}
          />
          <FocusCard
            label="Nutrition"
            value={`${formatNumber(nutrition.calories, 0)} kcal • ${formatNumber(nutrition.proteinG)} g protein`}
            detail="+ Log Meal"
            onClick={() => setTab('nutrition')}
          />
          <FocusCard
            label="Protocols"
            value={`${completedProtocols} / ${activeProtocols.length}`}
            detail={
              activeProtocols.length === 0
                ? 'Add a protocol to get started'
                : `${completedProtocols} of ${activeProtocols.length} check-ins today`
            }
            onClick={() => setTab('protocols')}
          />
        </div>
      </section>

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
