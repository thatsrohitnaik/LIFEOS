import type { ReactNode } from 'react';
import { Button } from './ui/Button';

export interface EmptyStateCardProps {
  title: string;
  description: string;
  helperTip?: ReactNode;
  primaryActionLabel: string;
  onPrimaryAction: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
}

export function EmptyStateCard({
  title,
  description,
  helperTip,
  primaryActionLabel,
  onPrimaryAction,
  secondaryActionLabel,
  onSecondaryAction,
}: EmptyStateCardProps) {
  return (
    <section className="rounded-2xl bg-surface p-6 shadow-neu-inset">
      <div className="mx-auto max-w-xl text-center">
        <h3 className="text-lg font-semibold tracking-tight text-ink">{title}</h3>
        <p className="mt-2 text-sm leading-6 text-ink-soft">{description}</p>
        {helperTip && (
          <p className="mt-3 rounded-xl bg-surface-deep/40 px-3 py-2 text-xs text-ink-soft">
            {helperTip}
          </p>
        )}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <Button variant="primary" onClick={onPrimaryAction}>
            {primaryActionLabel}
          </Button>
          {secondaryActionLabel && onSecondaryAction && (
            <Button onClick={onSecondaryAction}>{secondaryActionLabel}</Button>
          )}
        </div>
      </div>
    </section>
  );
}
