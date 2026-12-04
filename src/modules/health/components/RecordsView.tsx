import { useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { EmptyStateCard } from '../../../core/components/EmptyStateCard';
import { Button } from '../../../core/components/ui/Button';
import { Card } from '../../../core/components/ui/Card';
import { Field } from '../../../core/components/ui/Field';
import { Input } from '../../../core/components/ui/Input';
import { Select } from '../../../core/components/ui/Select';
import { Textarea } from '../../../core/components/ui/Textarea';
import { createId } from '../../../core/utils/id';
import { computeBiomarkerTrend } from '../data/compute';
import { COMMON_BIOMARKER_DEFINITIONS } from '../data/defaults';
import { useHealthStore } from '../store/useHealthStore';
import type { ReportCategory } from '../types';
import { formatDate, formatNumber, parseOptionalNumber, todayDateString } from '../utils/format';
import { StatTile } from './StatTile';
import { TrendChart } from './TrendChart';

const REPORT_CATEGORIES: readonly ReportCategory[] = [
  'blood_work',
  'prescription',
  'imaging',
  'consultation',
];

const CATEGORY_LABELS: Record<ReportCategory, string> = {
  blood_work: 'Blood work',
  prescription: 'Prescription',
  imaging: 'Imaging',
  consultation: 'Consultation',
};

interface BiomarkerRow {
  rowId: string;
  markerCode: string;
  markerLabel: string;
  unit: string;
  value: string;
  refMin: string;
  refMax: string;
}

type BiomarkerRowPatch = Partial<Omit<BiomarkerRow, 'rowId'>>;

function isOutOfRange(value: number, min?: number, max?: number): boolean {
  return (min !== undefined && value < min) || (max !== undefined && value > max);
}

export function RecordsView() {
  const reports = useHealthStore((state) => state.reports);
  const biomarkers = useHealthStore((state) => state.biomarkers);
  const addReportWithBiomarkers = useHealthStore((state) => state.addReportWithBiomarkers);

  const [form, setForm] = useState({
    reportDate: todayDateString(),
    category: 'blood_work' as ReportCategory,
    title: '',
    doctorOrLab: '',
    summaryNotes: '',
  });
  const [rows, setRows] = useState<BiomarkerRow[]>([]);
  const [selectedDefinition, setSelectedDefinition] = useState('');
  const [selectedMarker, setSelectedMarker] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const reportTitleRef = useRef<HTMLInputElement>(null);

  const sortedReports = useMemo(
    () => [...reports].sort((a, b) => b.reportDate.localeCompare(a.reportDate)),
    [reports],
  );

  const markerOptions = useMemo(() => {
    const labels = new Map<string, string>();
    for (const biomarker of biomarkers) {
      if (!labels.has(biomarker.markerCode)) {
        labels.set(biomarker.markerCode, biomarker.markerLabel);
      }
    }
    return Array.from(labels, ([code, label]) => ({ code, label })).sort((a, b) =>
      a.label.localeCompare(b.label),
    );
  }, [biomarkers]);

  const activeMarker = selectedMarker || markerOptions[0]?.code || '';
  const trend = useMemo(
    () => (activeMarker ? computeBiomarkerTrend(biomarkers, reports, activeMarker) : []),
    [activeMarker, biomarkers, reports],
  );
  const latestTrend = trend[trend.length - 1];

  function addDefinitionRow(markerCode: string) {
    const definition = COMMON_BIOMARKER_DEFINITIONS.find(
      (item) => item.markerCode === markerCode,
    );
    if (!definition) {
      return;
    }

    setRows((current) => [
      ...current,
      {
        rowId: createId(),
        markerCode: definition.markerCode,
        markerLabel: definition.markerLabel,
        unit: definition.unit,
        value: '',
        refMin: definition.refMin !== undefined ? String(definition.refMin) : '',
        refMax: definition.refMax !== undefined ? String(definition.refMax) : '',
      },
    ]);
    setSelectedDefinition('');
  }

  function addCustomRow() {
    setRows((current) => [
      ...current,
      {
        rowId: createId(),
        markerCode: '',
        markerLabel: '',
        unit: '',
        value: '',
        refMin: '',
        refMax: '',
      },
    ]);
  }

  function handleAddReport() {
    reportTitleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    reportTitleRef.current?.focus();
  }

  function updateRow(rowId: string, patch: BiomarkerRowPatch) {
    setRows((current) =>
      current.map((row) => (row.rowId === rowId ? { ...row, ...patch } : row)),
    );
  }

  function removeRow(rowId: string) {
    setRows((current) => current.filter((row) => row.rowId !== rowId));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.title.trim()) {
      setMessage('Give the report a title.');
      return;
    }

    const biomarkerInputs: Array<{
      markerCode: string;
      markerLabel: string;
      value: number;
      unit: string;
      refMin?: number;
      refMax?: number;
    }> = [];

    for (const row of rows) {
      if (!row.value.trim()) {
        continue;
      }
      const value = parseOptionalNumber(row.value);
      if (value === undefined) {
        setMessage(`Enter a numeric value for ${row.markerLabel || row.markerCode || 'a biomarker'}.`);
        return;
      }
      const code = (row.markerCode.trim() || row.markerLabel.trim())
        .toUpperCase()
        .replace(/\s+/g, '_');
      if (!code) {
        setMessage('Each biomarker needs a marker code or label.');
        return;
      }
      biomarkerInputs.push({
        markerCode: code,
        markerLabel: row.markerLabel.trim() || code,
        value,
        unit: row.unit.trim() || '—',
        refMin: parseOptionalNumber(row.refMin),
        refMax: parseOptionalNumber(row.refMax),
      });
    }

    setIsSaving(true);
    setMessage(null);
    try {
      await addReportWithBiomarkers({
        report: {
          reportDate: form.reportDate,
          category: form.category,
          title: form.title.trim(),
          doctorOrLab: form.doctorOrLab.trim() || undefined,
          summaryNotes: form.summaryNotes.trim() || undefined,
        },
        biomarkers: biomarkerInputs,
      });
      setForm({
        reportDate: todayDateString(),
        category: 'blood_work',
        title: '',
        doctorOrLab: '',
        summaryNotes: '',
      });
      setRows([]);
      setMessage('Report saved locally.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save this report.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <h3 className="font-medium">Add a report</h3>
        <p className="mt-1 text-sm text-ink-soft">
          Attach biomarker values now or leave them for later. Files stay on this device.
        </p>
        <form className="mt-4 flex flex-col gap-3" onSubmit={handleSubmit}>
          <div className="grid gap-3 sm:grid-cols-4">
            <Field label="Report date">
              <Input
                type="date"
                value={form.reportDate}
                onChange={(event) => setForm((current) => ({ ...current, reportDate: event.target.value }))}
                required
              />
            </Field>
            <Field label="Category">
              <Select
                value={form.category}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    category: event.target.value as ReportCategory,
                  }))
                }
              >
                {REPORT_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {CATEGORY_LABELS[category]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Title">
              <Input
                ref={reportTitleRef}
                placeholder="Annual blood panel"
                value={form.title}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              />
            </Field>
            <Field label="Doctor or lab">
              <Input
                placeholder="Optional"
                value={form.doctorOrLab}
                onChange={(event) =>
                  setForm((current) => ({ ...current, doctorOrLab: event.target.value }))
                }
              />
            </Field>
          </div>

          <Field label="Summary notes">
            <Textarea
              placeholder="Key takeaways, follow-ups…"
              value={form.summaryNotes}
              onChange={(event) =>
                setForm((current) => ({ ...current, summaryNotes: event.target.value }))
              }
            />
          </Field>

          <div className="rounded-xl bg-surface-deep/30 p-3">
            <div className="flex flex-wrap items-end gap-3">
              <Field label="Add common marker" className="min-w-[220px] flex-1">
                <Select
                  value={selectedDefinition}
                  onChange={(event) => addDefinitionRow(event.target.value)}
                >
                  <option value="">Select a marker…</option>
                  {COMMON_BIOMARKER_DEFINITIONS.map((definition) => (
                    <option key={definition.markerCode} value={definition.markerCode}>
                      {definition.markerLabel} ({definition.unit})
                    </option>
                  ))}
                </Select>
              </Field>
              <Button onClick={addCustomRow}>Add custom row</Button>
            </div>

            {rows.length > 0 && (
              <div className="mt-3 flex flex-col gap-3">
                {rows.map((row) => (
                  <div key={row.rowId} className="rounded-xl bg-surface p-3 shadow-neu-sm">
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
                      <Field
                        label="Code"
                        hint="Use short standard codes like VIT_D, HBA1C, LDL, or TSH so future tests automatically group into one trend chart."
                      >
                        <Input
                          placeholder="LDL"
                          value={row.markerCode}
                          onChange={(event) =>
                            updateRow(row.rowId, { markerCode: event.target.value })
                          }
                        />
                      </Field>
                      <Field label="Label">
                        <Input
                          placeholder="LDL cholesterol"
                          value={row.markerLabel}
                          onChange={(event) =>
                            updateRow(row.rowId, { markerLabel: event.target.value })
                          }
                        />
                      </Field>
                      <Field label="Value">
                        <Input
                          inputMode="decimal"
                          placeholder="95"
                          value={row.value}
                          onChange={(event) => updateRow(row.rowId, { value: event.target.value })}
                        />
                      </Field>
                      <Field label="Unit">
                        <Input
                          placeholder="mg/dL"
                          value={row.unit}
                          onChange={(event) => updateRow(row.rowId, { unit: event.target.value })}
                        />
                      </Field>
                      <Field label="Ref min">
                        <Input
                          inputMode="decimal"
                          value={row.refMin}
                          onChange={(event) => updateRow(row.rowId, { refMin: event.target.value })}
                        />
                      </Field>
                      <Field label="Ref max">
                        <Input
                          inputMode="decimal"
                          value={row.refMax}
                          onChange={(event) => updateRow(row.rowId, { refMax: event.target.value })}
                        />
                      </Field>
                    </div>
                    <div className="mt-2 text-right">
                      <Button
                        variant="ghost"
                        className="px-2 py-1"
                        onClick={() => removeRow(row.rowId)}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {message && <p className="text-sm text-ink-soft">{message}</p>}

          <Button type="submit" variant="primary" disabled={isSaving}>
            {isSaving ? 'Saving…' : 'Save report'}
          </Button>
        </form>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h3 className="font-medium">Reports</h3>
          {sortedReports.length === 0 ? (
            <div className="mt-3">
              <EmptyStateCard
                title="Your private medical vault"
                description="Store blood test results, prescriptions, and doctor notes locally. Add key biomarkers to compare values across future reports."
                primaryActionLabel="+ Add Health Report"
                onPrimaryAction={handleAddReport}
              />
            </div>
          ) : (
            <ul className="mt-3 flex flex-col gap-3">
              {sortedReports.map((report) => {
                const entries = biomarkers.filter(
                  (biomarker) => biomarker.reportId === report.id,
                );
                return (
                  <li key={report.id} className="rounded-xl bg-surface-deep/30 p-3">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <span className="mr-2 rounded-full bg-surface px-2 py-0.5 text-xs uppercase tracking-wide text-ink-soft shadow-neu-sm">
                          {CATEGORY_LABELS[report.category]}
                        </span>
                        <span className="font-medium">{report.title}</span>
                      </div>
                      <span className="text-xs text-ink-soft">
                        {formatDate(report.reportDate)}
                      </span>
                    </div>
                    {report.doctorOrLab && (
                      <p className="mt-1 text-sm text-ink-soft">{report.doctorOrLab}</p>
                    )}
                    {report.summaryNotes && (
                      <p className="mt-1 text-sm text-ink-soft">{report.summaryNotes}</p>
                    )}
                    {entries.length > 0 && (
                      <div className="mt-2 grid gap-1 sm:grid-cols-2">
                        {entries.map((entry) => (
                          <div
                            key={entry.id}
                            className="flex items-center justify-between rounded-lg bg-surface px-3 py-1.5 text-sm"
                          >
                            <span className="text-ink-soft">{entry.markerLabel}</span>
                            <span
                              className={
                                isOutOfRange(entry.value, entry.refMin, entry.refMax)
                                  ? 'font-medium text-rose-600'
                                  : 'font-medium'
                              }
                            >
                              {formatNumber(entry.value, 2)} {entry.unit}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-medium">Biomarker trend</h3>
            <Select
              value={activeMarker}
              onChange={(event) => setSelectedMarker(event.target.value)}
              className="w-auto"
              disabled={markerOptions.length === 0}
              aria-label="Biomarker"
            >
              {markerOptions.length === 0 ? (
                <option value="">No markers yet</option>
              ) : (
                markerOptions.map((option) => (
                  <option key={option.code} value={option.code}>
                    {option.label}
                  </option>
                ))
              )}
            </Select>
          </div>

          {activeMarker && latestTrend ? (
            <div className="mt-4">
              <div className="grid grid-cols-2 gap-3">
                <StatTile
                  label="Latest"
                  value={`${formatNumber(latestTrend.value, 2)} ${latestTrend.unit}`}
                  hint={formatDate(latestTrend.reportDate)}
                />
                <StatTile label="Readings" value={String(trend.length)} />
              </div>
              <div className="mt-4">
                <TrendChart
                  points={trend.map((point) => ({
                    label: formatDate(point.reportDate),
                    value: point.value,
                  }))}
                  unit={latestTrend.unit}
                />
              </div>
            </div>
          ) : (
            <p className="mt-3 text-sm text-ink-soft">
              Add a report with biomarker values to start a trend.
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}
