export interface ProgressBarProps {
  value: number;
  max: number;
  className?: string;
  barClassName?: string;
}

export function ProgressBar({ value, max, className = '', barClassName = 'bg-accent' }: ProgressBarProps) {
  const percent = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;

  return (
    <div className={`h-2 w-full overflow-hidden rounded-full bg-surface-deep ${className}`}>
      <div
        className={`h-full rounded-full transition-all ${barClassName}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
