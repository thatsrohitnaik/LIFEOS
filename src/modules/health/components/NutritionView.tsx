import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { EmptyStateCard } from '../../../core/components/EmptyStateCard';
import { InfoBanner } from '../../../core/components/InfoBanner';
import { Button } from '../../../core/components/ui/Button';
import { Card } from '../../../core/components/ui/Card';
import { Field } from '../../../core/components/ui/Field';
import { Input } from '../../../core/components/ui/Input';
import { ProgressBar } from '../../../core/components/ui/ProgressBar';
import { Select } from '../../../core/components/ui/Select';
import { Textarea } from '../../../core/components/ui/Textarea';
import { computeDailyNutritionSummary } from '../data/compute';
import { DEFAULT_NUTRITION_TARGETS } from '../data/defaults';
import { useHealthStore } from '../store/useHealthStore';
import type { MealSlot, NutritionTargets } from '../types';
import {
  dateTimeInputToIso,
  formatNumber,
  formatTime,
  localDateKey,
  parseOptionalNumber,
  toDateTimeInputValue,
  todayDateString,
} from '../utils/format';
import { StatTile } from './StatTile';

const MEAL_SLOTS: readonly MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];

const SLOT_LABELS: Record<MealSlot, string> = {
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  snack: 'Snack',
};

interface MealFormState {
  eatenAt: string;
  mealSlot: MealSlot;
  stapleId: string;
  title: string;
  quantityMultiplier: string;
  notes: string;
  calories: string;
  proteinG: string;
  carbsG: string;
  fatsG: string;
}

interface StapleFormState {
  name: string;
  servingLabel: string;
  calories: string;
  proteinG: string;
  carbsG: string;
  fatsG: string;
  isFavorite: boolean;
}

function emptyMealForm(): MealFormState {
  return {
    eatenAt: toDateTimeInputValue(new Date()),
    mealSlot: 'lunch',
    stapleId: '',
    title: '',
    quantityMultiplier: '1',
    notes: '',
    calories: '',
    proteinG: '',
    carbsG: '',
    fatsG: '',
  };
}

function emptyStapleForm(): StapleFormState {
  return {
    name: '',
    servingLabel: '1 serving',
    calories: '',
    proteinG: '',
    carbsG: '',
    fatsG: '',
    isFavorite: false,
  };
}

export function NutritionView() {
  const meals = useHealthStore((state) => state.meals);
  const staples = useHealthStore((state) => state.staples);
  const logMeal = useHealthStore((state) => state.logMeal);
  const addFoodStaple = useHealthStore((state) => state.addFoodStaple);
  const toggleStapleFavorite = useHealthStore((state) => state.toggleStapleFavorite);
  const loadSampleStaples = useHealthStore((state) => state.loadSampleStaples);
  const updateNutritionTargets = useHealthStore((state) => state.updateNutritionTargets);
  const storedTargets = useHealthStore((state) => state.settings?.nutritionTargets ?? null);

  const [date, setDate] = useState(todayDateString);
  const [mealForm, setMealForm] = useState<MealFormState>(emptyMealForm);
  const [stapleForm, setStapleForm] = useState<StapleFormState>(emptyStapleForm);
  const [targets, setTargets] = useState<NutritionTargets>(
    storedTargets ?? DEFAULT_NUTRITION_TARGETS,
  );
  const [mealMessage, setMealMessage] = useState<string | null>(null);
  const [stapleMessage, setStapleMessage] = useState<string | null>(null);
  const [targetMessage, setTargetMessage] = useState<string | null>(null);
  const [isSavingMeal, setIsSavingMeal] = useState(false);
  const [isSavingStaple, setIsSavingStaple] = useState(false);
  const [isSavingTargets, setIsSavingTargets] = useState(false);
  const [isLoadingSamples, setIsLoadingSamples] = useState(false);

  const initializedStaple = useRef(false);
  const stapleNameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (storedTargets) {
      setTargets(storedTargets);
    }
  }, [storedTargets]);

  useEffect(() => {
    if (initializedStaple.current || staples.length === 0) {
      return;
    }
    initializedStaple.current = true;
    const first = staples[0];
    if (first) {
      setMealForm((current) => ({ ...current, stapleId: first.id, title: first.name }));
    }
  }, [staples]);

  const sortedStaples = useMemo(
    () =>
      [...staples].sort(
        (a, b) => Number(b.isFavorite) - Number(a.isFavorite) || a.name.localeCompare(b.name),
      ),
    [staples],
  );

  const dayMeals = useMemo(
    () =>
      meals
        .filter((meal) => localDateKey(meal.eatenAt) === date)
        .sort((a, b) => b.eatenAt.localeCompare(a.eatenAt)),
    [meals, date],
  );

  const summary = computeDailyNutritionSummary(meals, date);
  const selectedStaple = staples.find((staple) => staple.id === mealForm.stapleId) ?? null;
  const multiplier = parseOptionalNumber(mealForm.quantityMultiplier) ?? 1;

  const preview = selectedStaple
    ? {
        calories: selectedStaple.calories * multiplier,
        proteinG: selectedStaple.proteinG * multiplier,
        carbsG: selectedStaple.carbsG * multiplier,
        fatsG: selectedStaple.fatsG * multiplier,
      }
    : {
        calories: parseOptionalNumber(mealForm.calories) ?? 0,
        proteinG: parseOptionalNumber(mealForm.proteinG) ?? 0,
        carbsG: parseOptionalNumber(mealForm.carbsG) ?? 0,
        fatsG: parseOptionalNumber(mealForm.fatsG) ?? 0,
      };

  function updateMealField<K extends keyof MealFormState>(key: K, value: MealFormState[K]) {
    setMealForm((current) => ({ ...current, [key]: value }));
  }

  function handleStapleChange(stapleId: string) {
    const staple = staples.find((item) => item.id === stapleId);
    setMealForm((current) => ({
      ...current,
      stapleId,
      title: staple ? staple.name : current.title,
    }));
  }

  function handleCreateFirstStaple() {
    stapleNameRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    stapleNameRef.current?.focus();
  }

  async function handleLoadSamples() {
    if (isLoadingSamples) {
      return;
    }
    setIsLoadingSamples(true);
    try {
      await loadSampleStaples();
    } catch (error) {
      setStapleMessage(
        error instanceof Error ? error.message : 'Could not load sample staples.',
      );
    } finally {
      setIsLoadingSamples(false);
    }
  }

  async function handleMealSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedStaple) {
      const macros = [
        mealForm.calories,
        mealForm.proteinG,
        mealForm.carbsG,
        mealForm.fatsG,
      ].map(parseOptionalNumber);
      if (macros.some((value) => value === undefined)) {
        setMealMessage('Enter calories and all macros, or pick a saved staple.');
        return;
      }
    }

    setIsSavingMeal(true);
    setMealMessage(null);
    const stapleName = selectedStaple?.name ?? '';
    try {
      await logMeal({
        eatenAt: dateTimeInputToIso(mealForm.eatenAt),
        mealSlot: mealForm.mealSlot,
        stapleId: mealForm.stapleId || undefined,
        title: mealForm.title,
        quantityMultiplier: multiplier,
        notes: mealForm.notes.trim() || undefined,
        calories: parseOptionalNumber(mealForm.calories),
        proteinG: parseOptionalNumber(mealForm.proteinG),
        carbsG: parseOptionalNumber(mealForm.carbsG),
        fatsG: parseOptionalNumber(mealForm.fatsG),
      });
      setMealForm((current) => ({
        ...current,
        eatenAt: toDateTimeInputValue(new Date()),
        title: stapleName,
        quantityMultiplier: '1',
        notes: '',
        calories: '',
        proteinG: '',
        carbsG: '',
        fatsG: '',
      }));
      setDate(localDateKey(new Date()));
      setMealMessage('Meal saved with snapshot macros.');
    } catch (error) {
      setMealMessage(error instanceof Error ? error.message : 'Could not save this meal.');
    } finally {
      setIsSavingMeal(false);
    }
  }

  async function handleStapleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const calories = parseOptionalNumber(stapleForm.calories);

    if (!stapleForm.name.trim() || calories === undefined) {
      setStapleMessage('A name and calorie value are required.');
      return;
    }

    setIsSavingStaple(true);
    setStapleMessage(null);
    try {
      await addFoodStaple({
        name: stapleForm.name.trim(),
        servingLabel: stapleForm.servingLabel.trim() || '1 serving',
        calories,
        proteinG: parseOptionalNumber(stapleForm.proteinG) ?? 0,
        carbsG: parseOptionalNumber(stapleForm.carbsG) ?? 0,
        fatsG: parseOptionalNumber(stapleForm.fatsG) ?? 0,
        isFavorite: stapleForm.isFavorite,
      });
      setStapleForm(emptyStapleForm());
      setStapleMessage('Staple saved.');
    } catch (error) {
      setStapleMessage(error instanceof Error ? error.message : 'Could not save this staple.');
    } finally {
      setIsSavingStaple(false);
    }
  }

  async function handleFavorite(stapleId: string) {
    try {
      await toggleStapleFavorite(stapleId);
    } catch (error) {
      setStapleMessage(error instanceof Error ? error.message : 'Could not update this staple.');
    }
  }

  async function handleSaveTargets() {
    setIsSavingTargets(true);
    setTargetMessage(null);
    try {
      await updateNutritionTargets(targets);
      setTargetMessage('Targets saved.');
    } catch (error) {
      setTargetMessage(error instanceof Error ? error.message : 'Could not save targets.');
    } finally {
      setIsSavingTargets(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <InfoBanner
        id="health-nutrition-staples"
        title="Staples make meal logging fast"
        message="Save meals you eat often as Staples once, then log them in a single tap. Past meal logs keep their original macros even if you edit a staple later."
        variant="info"
      />

      {staples.length === 0 && meals.length === 0 && (
        <EmptyStateCard
          title="Track meals without tedious typing"
          description="Create reusable meal staples with your target protein and calories, or load sample meals to see how quick logging works."
          primaryActionLabel="+ Create First Staple"
          onPrimaryAction={handleCreateFirstStaple}
          secondaryActionLabel={isLoadingSamples ? 'Loading…' : 'Load Sample Staples'}
          onSecondaryAction={() => void handleLoadSamples()}
        />
      )}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-medium">Daily summary</h3>
            <p className="text-sm text-ink-soft">{dayMeals.length} meals logged</p>
          </div>
          <Input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className="w-auto"
            aria-label="Summary date"
          />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatTile
            label="Calories"
            value={formatNumber(summary.calories, 0)}
            hint={`of ${formatNumber(targets.calories, 0)} kcal`}
          />
          <StatTile
            label="Protein"
            value={`${formatNumber(summary.proteinG)} g`}
            hint={`of ${formatNumber(targets.proteinG)} g`}
          />
          <StatTile
            label="Carbs"
            value={`${formatNumber(summary.carbsG)} g`}
            hint={`of ${formatNumber(targets.carbsG)} g`}
          />
          <StatTile
            label="Fats"
            value={`${formatNumber(summary.fatsG)} g`}
            hint={`of ${formatNumber(targets.fatsG)} g`}
          />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between text-xs text-ink-soft">
              <span>Calories</span>
              <span>
                {formatNumber(summary.calories, 0)} / {formatNumber(targets.calories, 0)}
              </span>
            </div>
            <ProgressBar className="mt-1" value={summary.calories} max={targets.calories} />
          </div>
          <div>
            <div className="flex items-center justify-between text-xs text-ink-soft">
              <span>Protein</span>
              <span>
                {formatNumber(summary.proteinG)} / {formatNumber(targets.proteinG)} g
              </span>
            </div>
            <ProgressBar
              className="mt-1"
              value={summary.proteinG}
              max={targets.proteinG}
              barClassName="bg-emerald-400"
            />
          </div>
          <div>
            <div className="flex items-center justify-between text-xs text-ink-soft">
              <span>Carbs</span>
              <span>
                {formatNumber(summary.carbsG)} / {formatNumber(targets.carbsG)} g
              </span>
            </div>
            <ProgressBar
              className="mt-1"
              value={summary.carbsG}
              max={targets.carbsG}
              barClassName="bg-amber-400"
            />
          </div>
          <div>
            <div className="flex items-center justify-between text-xs text-ink-soft">
              <span>Fats</span>
              <span>
                {formatNumber(summary.fatsG)} / {formatNumber(targets.fatsG)} g
              </span>
            </div>
            <ProgressBar
              className="mt-1"
              value={summary.fatsG}
              max={targets.fatsG}
              barClassName="bg-rose-400"
            />
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Card>
            <h3 className="font-medium">Log a meal</h3>
            <form className="mt-4 flex flex-col gap-3" onSubmit={handleMealSubmit}>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Eaten at">
                  <Input
                    type="datetime-local"
                    value={mealForm.eatenAt}
                    onChange={(event) => updateMealField('eatenAt', event.target.value)}
                    required
                  />
                </Field>
                <Field label="Meal slot">
                  <Select
                    value={mealForm.mealSlot}
                    onChange={(event) =>
                      updateMealField('mealSlot', event.target.value as MealSlot)
                    }
                  >
                    {MEAL_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {SLOT_LABELS[slot]}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <Field label="Saved staple" hint="Pick a staple to snapshot its macros automatically.">
                <Select
                  value={mealForm.stapleId}
                  onChange={(event) => handleStapleChange(event.target.value)}
                >
                  <option value="">Custom entry</option>
                  {sortedStaples.map((staple) => (
                    <option key={staple.id} value={staple.id}>
                      {staple.isFavorite ? '★ ' : ''}
                      {staple.name} · {formatNumber(staple.calories, 0)} kcal
                    </option>
                  ))}
                </Select>
              </Field>

              <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
                <Field label="Title">
                  <Input
                    placeholder="Meal name"
                    value={mealForm.title}
                    onChange={(event) => updateMealField('title', event.target.value)}
                  />
                </Field>
                <Field label="Servings">
                  <Input
                    type="number"
                    min="0.25"
                    step="0.25"
                    value={mealForm.quantityMultiplier}
                    onChange={(event) =>
                      updateMealField('quantityMultiplier', event.target.value)
                    }
                  />
                </Field>
              </div>

              {!selectedStaple && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Field label="Calories">
                    <Input
                      inputMode="numeric"
                      value={mealForm.calories}
                      onChange={(event) => updateMealField('calories', event.target.value)}
                    />
                  </Field>
                  <Field label="Protein (g)">
                    <Input
                      inputMode="decimal"
                      value={mealForm.proteinG}
                      onChange={(event) => updateMealField('proteinG', event.target.value)}
                    />
                  </Field>
                  <Field label="Carbs (g)">
                    <Input
                      inputMode="decimal"
                      value={mealForm.carbsG}
                      onChange={(event) => updateMealField('carbsG', event.target.value)}
                    />
                  </Field>
                  <Field label="Fats (g)">
                    <Input
                      inputMode="decimal"
                      value={mealForm.fatsG}
                      onChange={(event) => updateMealField('fatsG', event.target.value)}
                    />
                  </Field>
                </div>
              )}

              <Field label="Notes">
                <Textarea
                  placeholder="Optional notes"
                  value={mealForm.notes}
                  onChange={(event) => updateMealField('notes', event.target.value)}
                />
              </Field>

              <div className="rounded-xl bg-surface-deep/30 px-4 py-3 text-sm text-ink-soft">
                Snapshot: {formatNumber(preview.calories, 0)} kcal ·{' '}
                {formatNumber(preview.proteinG)} g protein · {formatNumber(preview.carbsG)} g carbs ·{' '}
                {formatNumber(preview.fatsG)} g fats
              </div>

              {mealMessage && <p className="text-sm text-ink-soft">{mealMessage}</p>}

              <Button type="submit" variant="primary" disabled={isSavingMeal}>
                {isSavingMeal ? 'Saving…' : 'Log meal'}
              </Button>
            </form>
          </Card>

          <Card>
            <h3 className="font-medium">Meals on {date}</h3>
            {dayMeals.length === 0 ? (
              <p className="mt-3 text-sm text-ink-soft">No meals logged for this day yet.</p>
            ) : (
              <ul className="mt-3 flex flex-col gap-3">
                {dayMeals.map((meal) => (
                  <li key={meal.id} className="rounded-xl bg-surface-deep/30 p-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <span className="mr-2 rounded-full bg-surface px-2 py-0.5 text-xs uppercase tracking-wide text-ink-soft shadow-neu-sm">
                          {SLOT_LABELS[meal.mealSlot]}
                        </span>
                        <span className="font-medium">{meal.title}</span>
                      </div>
                      <span className="text-xs text-ink-soft">{formatTime(meal.eatenAt)}</span>
                    </div>
                    <p className="mt-2 text-sm text-ink-soft">
                      {formatNumber(meal.calories, 0)} kcal · {formatNumber(meal.proteinG)} g protein ·{' '}
                      {formatNumber(meal.carbsG)} g carbs · {formatNumber(meal.fatsG)} g fats
                      {meal.quantityMultiplier !== 1 && ` · ×${formatNumber(meal.quantityMultiplier)}`}
                    </p>
                    {meal.notes && <p className="mt-1 text-sm text-ink-soft">{meal.notes}</p>}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card>
            <h3 className="font-medium">Daily targets</h3>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Field label="Calories">
                <Input
                  type="number"
                  min="0"
                  value={targets.calories}
                  onChange={(event) =>
                    setTargets({ ...targets, calories: Number(event.target.value) || 0 })
                  }
                />
              </Field>
              <Field label="Protein (g)">
                <Input
                  type="number"
                  min="0"
                  value={targets.proteinG}
                  onChange={(event) =>
                    setTargets({ ...targets, proteinG: Number(event.target.value) || 0 })
                  }
                />
              </Field>
              <Field label="Carbs (g)">
                <Input
                  type="number"
                  min="0"
                  value={targets.carbsG}
                  onChange={(event) =>
                    setTargets({ ...targets, carbsG: Number(event.target.value) || 0 })
                  }
                />
              </Field>
              <Field label="Fats (g)">
                <Input
                  type="number"
                  min="0"
                  value={targets.fatsG}
                  onChange={(event) =>
                    setTargets({ ...targets, fatsG: Number(event.target.value) || 0 })
                  }
                />
              </Field>
            </div>
            <Button className="mt-3" onClick={handleSaveTargets} disabled={isSavingTargets}>
              {isSavingTargets ? 'Saving…' : 'Save targets'}
            </Button>
            {targetMessage && <p className="mt-2 text-sm text-ink-soft">{targetMessage}</p>}
          </Card>

          <Card>
            <h3 className="font-medium">Saved staples</h3>
            <ul className="mt-3 flex max-h-64 flex-col gap-2 overflow-y-auto pr-1">
              {sortedStaples.map((staple) => (
                <li
                  key={staple.id}
                  className="flex items-start justify-between gap-2 rounded-xl bg-surface-deep/30 p-3"
                >
                  <div>
                    <p className="text-sm font-medium">{staple.name}</p>
                    <p className="text-xs text-ink-soft">
                      {staple.servingLabel} · {formatNumber(staple.calories, 0)} kcal ·{' '}
                      {formatNumber(staple.proteinG)} g protein
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleFavorite(staple.id)}
                    className="rounded-full px-2 py-1 text-lg leading-none text-accent"
                    aria-label={staple.isFavorite ? 'Remove favorite' : 'Mark favorite'}
                  >
                    {staple.isFavorite ? '★' : '☆'}
                  </button>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <h3 className="font-medium">Add a staple</h3>
            <form className="mt-3 flex flex-col gap-3" onSubmit={handleStapleSubmit}>
              <Field label="Name">
                <Input
                  ref={stapleNameRef}
                  placeholder="Chicken salad"
                  value={stapleForm.name}
                  onChange={(event) =>
                    setStapleForm((current) => ({ ...current, name: event.target.value }))
                  }
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Serving">
                  <Input
                    value={stapleForm.servingLabel}
                    onChange={(event) =>
                      setStapleForm((current) => ({ ...current, servingLabel: event.target.value }))
                    }
                  />
                </Field>
                <Field label="Calories">
                  <Input
                    inputMode="numeric"
                    value={stapleForm.calories}
                    onChange={(event) =>
                      setStapleForm((current) => ({ ...current, calories: event.target.value }))
                    }
                  />
                </Field>
                <Field label="Protein (g)">
                  <Input
                    inputMode="decimal"
                    value={stapleForm.proteinG}
                    onChange={(event) =>
                      setStapleForm((current) => ({ ...current, proteinG: event.target.value }))
                    }
                  />
                </Field>
                <Field label="Carbs (g)">
                  <Input
                    inputMode="decimal"
                    value={stapleForm.carbsG}
                    onChange={(event) =>
                      setStapleForm((current) => ({ ...current, carbsG: event.target.value }))
                    }
                  />
                </Field>
                <Field label="Fats (g)">
                  <Input
                    inputMode="decimal"
                    value={stapleForm.fatsG}
                    onChange={(event) =>
                      setStapleForm((current) => ({ ...current, fatsG: event.target.value }))
                    }
                  />
                </Field>
              </div>
              <label className="flex items-center gap-2 text-sm text-ink-soft">
                <input
                  type="checkbox"
                  checked={stapleForm.isFavorite}
                  onChange={(event) =>
                    setStapleForm((current) => ({ ...current, isFavorite: event.target.checked }))
                  }
                />
                Favorite
              </label>
              {stapleMessage && <p className="text-sm text-ink-soft">{stapleMessage}</p>}
              <Button type="submit" disabled={isSavingStaple}>
                {isSavingStaple ? 'Saving…' : 'Save staple'}
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
