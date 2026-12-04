import { useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { EmptyStateCard } from '../../../core/components/EmptyStateCard';
import { Button } from '../../../core/components/ui/Button';
import { Card } from '../../../core/components/ui/Card';
import { Field } from '../../../core/components/ui/Field';
import { Input } from '../../../core/components/ui/Input';
import { Textarea } from '../../../core/components/ui/Textarea';
import { useHealthStore } from '../store/useHealthStore';
import {
  formatDate,
  formatNumber,
  formatTime,
  localDateKey,
  parseOptionalNumber,
  toDateTimeInputValue,
  todayDateString,
} from '../utils/format';
import { StatTile } from './StatTile';
import { TrendChart } from './TrendChart';

interface VitalsFormState {
  recordedAt: string;
  weightKg: string;
  waterMl: string;
  sleepHours: string;
  waistCm: string;
  restingHr: string;
  notes: string;
}

function emptyForm(): VitalsFormState {
  return {
    recordedAt: toDateTimeInputValue(new Date()),
    weightKg: '',
    waterMl: '',
    sleepHours: '',
    waistCm: '',
    restingHr: '',
    notes: '',
  };
}

function MetricChip({ label }: { label: string }) {
  return (
    <span className="rounded-full bg-surface px-3 py-1 text-ink-soft shadow-neu-sm">{label}</span>
  );
}

export function VitalsView() {
  const vitals = useHealthStore((state) => state.vitals);
  const logVital = useHealthStore((state) => state.logVital);
  const getLatestWeight = useHealthStore((state) => state.getLatestWeight);

  const [form, setForm] = useState<VitalsFormState>(emptyForm);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const weightInputRef = useRef<HTMLInputElement>(null);

  const sortedVitals = useMemo(
    () => [...vitals].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt)),
    [vitals],
  );

  const latestWeight = getLatestWeight();
  const latestSleep =
    sortedVitals.find((vital) => typeof vital.sleepHours === 'number')?.sleepHours ?? null;
  const latestRestingHr =
    sortedVitals.find((vital) => typeof vital.restingHr === 'number')?.restingHr ?? null;
  const today = todayDateString();
  const todayWater = vitals.reduce(
    (total, vital) => (localDateKey(vital.recordedAt) === today ? total + (vital.waterMl ?? 0) : total),
    0,
  );

  const weightPoints = useMemo(
    () =>
      [...vitals]
        .filter((vital) => typeof vital.weightKg === 'number')
        .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt))
        .slice(-14)
        .map((vital) => ({
          label: formatDate(localDateKey(vital.recordedAt)),
          value: vital.weightKg as number,
        })),
    [vitals],
  );

  function updateField<K extends keyof VitalsFormState>(key: K, value: VitalsFormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function addWater(amountMl: number) {
    const current = parseOptionalNumber(form.waterMl) ?? 0;
    updateField('waterMl', String(current + amountMl));
  }

  function handleStartVitals() {
    weightInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    weightInputRef.current?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const input = {
      recordedAt: new Date(form.recordedAt).toISOString(),
      weightKg: parseOptionalNumber(form.weightKg),
      waterMl: parseOptionalNumber(form.waterMl),
      sleepHours: parseOptionalNumber(form.sleepHours),
      waistCm: parseOptionalNumber(form.waistCm),
      restingHr: parseOptionalNumber(form.restingHr),
      notes: form.notes.trim() || undefined,
    };

    const hasMetric = [
      input.weightKg,
      input.waterMl,
      input.sleepHours,
      input.waistCm,
      input.restingHr,
    ].some((value) => value !== undefined);

    if (!hasMetric && !input.notes) {
      setMessage('Add at least one metric or a note.');
      return;
    }

    setIsSaving(true);
    setMessage(null);
    try {
      await logVital(input);
      setForm(emptyForm());
      setMessage('Vital entry saved locally.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save this entry.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="flex flex-col gap-4 lg:col-span-2">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatTile
            label="Latest weight"
            value={latestWeight === null ? '—' : `${formatNumber(latestWeight)} kg`}
          />
          <StatTile label="Water today" value={`${formatNumber(todayWater, 0)} ml`} />
          <StatTile
            label="Sleep"
            value={latestSleep === null ? '—' : `${formatNumber(latestSleep)} h`}
          />
          <StatTile
            label="Resting HR"
            value={latestRestingHr === null ? '—' : `${formatNumber(latestRestingHr, 0)} bpm`}
          />
        </div>

        <Card>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h3 className="font-medium">Weight trend</h3>
              <p className="text-sm text-ink-soft">Last {weightPoints.length} weigh-ins</p>
            </div>
          </div>
          <div className="mt-4">
            <TrendChart points={weightPoints} unit="kg" />
          </div>
        </Card>

        <Card>
          <h3 className="font-medium">Recent entries</h3>
          {sortedVitals.length === 0 ? (
            <div className="mt-3">
              <EmptyStateCard
                title="Start your baseline vitals"
                description="Log your weight, daily water intake, or sleep hours. Everything stays privately on this device and builds your trend chart over time."
                primaryActionLabel="+ Log First Vitals"
                onPrimaryAction={handleStartVitals}
              />
            </div>
          ) : (
            <ul className="mt-3 flex flex-col gap-3">
              {sortedVitals.slice(0, 10).map((vital) => (
                <li key={vital.id} className="rounded-xl bg-surface-deep/30 p-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-medium">{formatDate(localDateKey(vital.recordedAt))}</p>
                    <p className="text-xs text-ink-soft">{formatTime(vital.recordedAt)}</p>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs">
                    {vital.weightKg !== undefined && (
                      <MetricChip label={`${formatNumber(vital.weightKg)} kg`} />
                    )}
                    {vital.waterMl !== undefined && (
                      <MetricChip label={`${formatNumber(vital.waterMl, 0)} ml`} />
                    )}
                    {vital.sleepHours !== undefined && (
                      <MetricChip label={`${formatNumber(vital.sleepHours)} h sleep`} />
                    )}
                    {vital.waistCm !== undefined && (
                      <MetricChip label={`${formatNumber(vital.waistCm)} cm waist`} />
                    )}
                    {vital.restingHr !== undefined && (
                      <MetricChip label={`${formatNumber(vital.restingHr, 0)} bpm`} />
                    )}
                  </div>
                  {vital.notes && <p className="mt-2 text-sm text-ink-soft">{vital.notes}</p>}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card>
        <h3 className="font-medium">Log vitals</h3>
        <p className="mt-1 text-sm text-ink-soft">All values stay on this device.</p>
        <form className="mt-4 flex flex-col gap-3" onSubmit={handleSubmit}>
          <Field label="Recorded at">
            <Input
              type="datetime-local"
              value={form.recordedAt}
              onChange={(event) => updateField('recordedAt', event.target.value)}
              required
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field label="Weight (kg)">
              <Input
                ref={weightInputRef}
                inputMode="decimal"
                placeholder="e.g., 74.5"
                value={form.weightKg}
                onChange={(event) => updateField('weightKg', event.target.value)}
              />
            </Field>
            <Field label="Water (ml)">
              <div className="flex flex-col gap-1.5">
                <Input
                  inputMode="numeric"
                  placeholder="e.g., 2500"
                  value={form.waterMl}
                  onChange={(event) => updateField('waterMl', event.target.value)}
                />
                <div className="flex gap-1.5">
                  <Button
                    className="px-2 py-1 text-xs"
                    onClick={() => addWater(250)}
                  >
                    +250 ml
                  </Button>
                  <Button
                    className="px-2 py-1 text-xs"
                    onClick={() => addWater(500)}
                  >
                    +500 ml
                  </Button>
                </div>
              </div>
            </Field>
            <Field label="Sleep (hours)">
              <Input
                inputMode="decimal"
                placeholder="e.g., 7.5"
                value={form.sleepHours}
                onChange={(event) => updateField('sleepHours', event.target.value)}
              />
            </Field>
            <Field label="Waist (cm)">
              <Input
                inputMode="decimal"
                placeholder="84"
                value={form.waistCm}
                onChange={(event) => updateField('waistCm', event.target.value)}
              />
            </Field>
            <Field label="Resting HR (bpm)">
              <Input
                inputMode="numeric"
                placeholder="62"
                value={form.restingHr}
                onChange={(event) => updateField('restingHr', event.target.value)}
              />
            </Field>
          </div>

          <Field label="Notes">
            <Textarea
              placeholder="How are you feeling?"
              value={form.notes}
              onChange={(event) => updateField('notes', event.target.value)}
            />
          </Field>

          {message && <p className="text-sm text-ink-soft">{message}</p>}

          <Button type="submit" variant="primary" disabled={isSaving}>
            {isSaving ? 'Saving…' : 'Save entry'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
