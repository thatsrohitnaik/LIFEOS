import { useEffect, useState } from 'react';

export type InfoBannerVariant = 'info' | 'privacy' | 'reminder';

export interface InfoBannerProps {
  id: string;
  title: string;
  message: string;
  variant?: InfoBannerVariant;
}

const STORAGE_PREFIX = 'lifeos-ui:dismissed:';

const VARIANT_CLASSES: Record<InfoBannerVariant, string> = {
  info: 'border-accent/40',
  privacy: 'border-emerald-500/40',
  reminder: 'border-amber-500/50',
};

function storageKey(id: string): string {
  return `${STORAGE_PREFIX}${id}`;
}

function readDismissed(id: string): boolean {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    return false;
  }
  return window.localStorage.getItem(storageKey(id)) === '1';
}

export function InfoBanner({
  id,
  title,
  message,
  variant = 'info',
}: InfoBannerProps) {
  const [isDismissed, setIsDismissed] = useState(() => readDismissed(id));

  useEffect(() => {
    setIsDismissed(readDismissed(id));
  }, [id]);

  if (isDismissed) {
    return null;
  }

  function handleDismiss() {
    if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
      window.localStorage.setItem(storageKey(id), '1');
    }
    setIsDismissed(true);
  }

  return (
    <aside
      className={`rounded-2xl border-l-4 bg-surface px-4 py-3 shadow-neu-sm ${VARIANT_CLASSES[variant]}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-ink">{title}</p>
          <p className="mt-1 text-sm leading-6 text-ink-soft">{message}</p>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label={`Dismiss ${title}`}
          className="rounded-full px-2 py-0.5 text-lg leading-none text-ink-soft transition hover:text-ink"
        >
          ×
        </button>
      </div>
    </aside>
  );
}
