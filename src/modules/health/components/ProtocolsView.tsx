import { useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { EmptyStateCard } from '../../../core/components/EmptyStateCard';
import { Button } from '../../../core/components/ui/Button';
import { Card } from '../../../core/components/ui/Card';
import { Field } from '../../../core/components/ui/Field';
import { Input } from '../../../core/components/ui/Input';
import { Select } from '../../../core/components/ui/Select';
import { Textarea } from '../../../core/components/ui/Textarea';
import { useHealthStore } from '../store/useHealthStore';
import type { ProtocolCategory } from '../types';
import { addDays, todayDateString } from '../utils/format';
import { StatTile } from './StatTile';

const PROTOCOL_CATEGORIES: readonly ProtocolCategory[] = ['supplement', 'habit', 'guideline'];

const CATEGORY_LABELS: Record<ProtocolCategory, string> = {
  supplement: 'Supplement',
  habit: 'Habit',
  guideline: 'Guideline',
};

function weekdayLetter(dateStr: string): string {
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return '·';
  }
  return date.toLocaleDateString(undefined, { weekday: 'narrow' });
}

export function ProtocolsView() {
  const protocols = useHealthStore((state) => state.protocols);
  const protocolLogs = useHealthStore((state) => state.protocolLogs);
  const addHealthProtocol = useHealthStore((state) => state.addHealthProtocol);
  const loadStarterProtocols = useHealthStore((state) => state.loadStarterProtocols);
  const toggleProtocolForDate = useHealthStore((state) => state.toggleProtocolForDate);

  const [form, setForm] = useState({
    category: 'supplement' as ProtocolCategory,
    title: '',
    scheduleRule: '',
    instructions: '',
    isActive: true,
  });
  const [message, setMessage] = useState<string | null>(null);
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [isLoadingStarters, setIsLoadingStarters] = useState(false);
  const protocolTitleRef = useRef<HTMLInputElement>(null);

  const today = todayDateString();
  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, index) => addDays(today, index - 6)),
    [today],
  );

  const completedByProtocol = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const log of protocolLogs) {
      const completed = map.get(log.protocolId) ?? new Set<string>();
      completed.add(log.completedDate);
      map.set(log.protocolId, completed);
    }
    return map;
  }, [protocolLogs]);

  const activeProtocols = protocols.filter((protocol) => protocol.isActive);
  const completedToday = activeProtocols.filter((protocol) =>
    completedByProtocol.get(protocol.id)?.has(today),
  ).length;
  const weekCompleted = activeProtocols.reduce((total, protocol) => {
    const completed = completedByProtocol.get(protocol.id);
    if (!completed) {
      return total;
    }
    return total + weekDays.filter((day) => completed.has(day)).length;
  }, 0);
  const weekPossible = activeProtocols.length * weekDays.length;
  const adherence = weekPossible > 0 ? Math.round((weekCompleted / weekPossible) * 100) : 0;

  function handleAddProtocol() {
    protocolTitleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    protocolTitleRef.current?.focus();
  }

  async function handleLoadStarters() {
    if (isLoadingStarters) {
      return;
    }
    setIsLoadingStarters(true);
    try {
      await loadStarterProtocols();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'Could not load starter habits.',
      );
    } finally {
      setIsLoadingStarters(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.title.trim()) {
      setMessage('Give the protocol a title.');
      return;
    }

    setMessage(null);
    try {
      await addHealthProtocol({
        category: form.category,
        title: form.title.trim(),
        scheduleRule: form.scheduleRule.trim() || 'Daily',
        instructions: form.instructions.trim(),
        isActive: form.isActive,
      });
      setForm({
        category: 'supplement',
        title: '',
        scheduleRule: '',
        instructions: '',
        isActive: true,
      });
      setMessage('Protocol saved.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save this protocol.');
    }
  }

  async function handleToggle(protocolId: string, date: string) {
    const key = `${protocolId}:${date}`;
    setPendingKey(key);
    setMessage(null);
    try {
      await toggleProtocolForDate(protocolId, date);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not update this check-in.');
    } finally {
      setPendingKey(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatTile label="Active protocols" value={String(activeProtocols.length)} />
        <StatTile
          label="Done today"
          value={`${completedToday} / ${activeProtocols.length}`}
          hint={today}
        />
        <StatTile
          label="7-day adherence"
          value={`${adherence}%`}
          hint={`${weekCompleted} of ${weekPossible} check-ins`}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Card>
            <h3 className="font-medium">Protocols</h3>
            {protocols.length === 0 ? (
              <div className="mt-3">
                <EmptyStateCard
                  title="Build your daily health checklist"
                  description="Add supplements, hydration rules, or daily habits you want to check off each day."
                  primaryActionLabel="+ Add Protocol"
                  onPrimaryAction={handleAddProtocol}
                  secondaryActionLabel={
                    isLoadingStarters ? 'Loading…' : 'Load Starter Habits'
                  }
                  onSecondaryAction={() => void handleLoadStarters()}
                />
              </div>
            ) : (
              <ul className="mt-3 flex flex-col gap-3">
                {protocols.map((protocol) => {
                  const completed = completedByProtocol.get(protocol.id) ?? new Set<string>();
                  return (
                    <li key={protocol.id} className="rounded-xl bg-surface-deep/30 p-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-surface px-2 py-0.5 text-xs uppercase tracking-wide text-ink-soft shadow-neu-sm">
                              {CATEGORY_LABELS[protocol.category]}
                            </span>
                            <span
                              className={`text-xs font-medium ${
                                protocol.isActive ? 'text-emerald-600' : 'text-ink-soft'
                              }`}
                            >
                              {protocol.isActive ? 'Active' : 'Paused'}
                            </span>
                          </div>
                          <p className="mt-1 font-medium">{protocol.title}</p>
                          <p className="text-sm text-ink-soft">{protocol.scheduleRule}</p>
                          {protocol.instructions && (
                            <p className="mt-1 text-sm text-ink-soft">{protocol.instructions}</p>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {weekDays.map((day) => {
                          const done = completed.has(day);
                          const isPending = pendingKey === `${protocol.id}:${day}`;
                          return (
                            <button
                              key={day}
                              type="button"
                              disabled={isPending}
                              onClick={() => void handleToggle(protocol.id, day)}
                              aria-pressed={done}
                              aria-label={`Toggle ${protocol.title} for ${day}`}
                              className={`flex h-11 w-11 flex-col items-center justify-center rounded-xl text-xs font-medium transition disabled:opacity-50 ${
                                done
                                  ? 'bg-accent text-white shadow-neu-sm'
                                  : 'bg-surface text-ink-soft shadow-neu-sm hover:text-ink'
                              }`}
                            >
                              <span>{weekdayLetter(day)}</span>
                              <span className="text-[10px]">{day.slice(8)}</span>
                            </button>
                          );
                        })}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <Card>
          <h3 className="font-medium">New protocol</h3>
          <form className="mt-3 flex flex-col gap-3" onSubmit={handleSubmit}>
            <Field label="Category">
              <Select
                value={form.category}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    category: event.target.value as ProtocolCategory,
                  }))
                }
              >
                {PROTOCOL_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {CATEGORY_LABELS[category]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Title">
              <Input
                ref={protocolTitleRef}
                placeholder="Vitamin D with breakfast"
                value={form.title}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              />
            </Field>
            <Field label="Schedule">
              <Input
                placeholder="Daily after breakfast"
                value={form.scheduleRule}
                onChange={(event) =>
                  setForm((current) => ({ ...current, scheduleRule: event.target.value }))
                }
              />
            </Field>
            <Field label="Instructions">
              <Textarea
                placeholder="Dose, timing or notes"
                value={form.instructions}
                onChange={(event) =>
                  setForm((current) => ({ ...current, instructions: event.target.value }))
                }
              />
            </Field>
            <label className="flex items-center gap-2 text-sm text-ink-soft">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(event) =>
                  setForm((current) => ({ ...current, isActive: event.target.checked }))
                }
              />
              Active
            </label>
            {message && <p className="text-sm text-ink-soft">{message}</p>}
            <Button type="submit" variant="primary">
              Save protocol
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
