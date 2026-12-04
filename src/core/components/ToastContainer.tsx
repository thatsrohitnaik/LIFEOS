import { useEffect } from 'react';
import type { ToastMessage, ToastType } from '../types';
import { useOSStore } from '../store/useOSStore';

const AUTO_DISMISS_MS = 2500;

const DOT_CLASSES: Record<ToastType, string> = {
  success: 'bg-emerald-500',
  info: 'bg-accent',
  warning: 'bg-amber-500',
  error: 'bg-rose-500',
};

const TYPE_LABELS: Record<ToastType, string> = {
  success: 'Saved',
  info: 'Notice',
  warning: 'Warning',
  error: 'Error',
};

function ToastPill({ toast }: { toast: ToastMessage }) {
  const dismissToast = useOSStore((state) => state.dismissToast);

  useEffect(() => {
    const timer = window.setTimeout(() => dismissToast(toast.id), AUTO_DISMISS_MS);
    return () => window.clearTimeout(timer);
  }, [dismissToast, toast.id]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-auto flex items-center gap-2 rounded-full bg-surface/95 px-4 py-2 text-sm text-ink shadow-neu-sm backdrop-blur"
    >
      <span
        aria-hidden="true"
        className={`h-2 w-2 shrink-0 rounded-full ${DOT_CLASSES[toast.type]}`}
      />
      <span className="sr-only">{TYPE_LABELS[toast.type]}: </span>
      <span className="max-w-xs truncate">{toast.message}</span>
    </div>
  );
}

export function ToastContainer() {
  const toasts = useOSStore((state) => state.toasts);

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[calc(100%-2rem)] max-w-xs flex-col items-end gap-2">
      {toasts.map((toast) => (
        <ToastPill key={toast.id} toast={toast} />
      ))}
    </div>
  );
}
