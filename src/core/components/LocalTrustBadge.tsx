import { useMemo } from 'react';
import { countLocalRecords } from '../storage';
import { useOSStore } from '../store/useOSStore';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const BACKUP_TOOLTIP =
  'Export a JSON backup to keep a safe copy off this browser.';

export function LocalTrustBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs text-ink-soft shadow-neu-sm">
      <span
        aria-hidden="true"
        className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.65)]"
      />
      <span>On-Device</span>
      <span aria-hidden="true">•</span>
      <span>100% Local</span>
    </span>
  );
}

/**
 * Shows a quiet reminder only once there is enough local data to be worth
 * backing up, or when the last export is more than seven days old.
 */
export function BackupReminderDot() {
  const lastBackupAt = useOSStore((state) => state.lastBackupAt);
  const dataRevision = useOSStore((state) => state.dataRevision);
  const recordsRevision = useOSStore((state) => state.recordsRevision);

  const shouldRemind = useMemo(() => {
    if (countLocalRecords() <= 5) {
      return false;
    }
    if (!lastBackupAt) {
      return true;
    }
    const lastBackupTime = Date.parse(lastBackupAt);
    if (Number.isNaN(lastBackupTime)) {
      return true;
    }
    return Date.now() - lastBackupTime > SEVEN_DAYS_MS;
  }, [dataRevision, lastBackupAt, recordsRevision]);

  if (!shouldRemind) {
    return null;
  }

  return (
    <span
      role="status"
      aria-label={BACKUP_TOOLTIP}
      title={BACKUP_TOOLTIP}
      className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-surface"
    />
  );
}
