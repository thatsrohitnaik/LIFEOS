export interface TrendPoint {
  label: string;
  value: number;
}

export interface TrendChartProps {
  points: readonly TrendPoint[];
  unit?: string;
  height?: number;
}

const WIDTH = 640;
const PADDING = 28;

export function TrendChart({ points, unit, height = 180 }: TrendChartProps) {
  if (points.length < 2) {
    return (
      <p className="rounded-xl bg-surface-deep/40 px-4 py-6 text-center text-sm text-ink-soft">
        Log at least two entries to see a trend.
      </p>
    );
  }

  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const innerHeight = height - PADDING * 2;
  const stepX = (WIDTH - PADDING * 2) / (points.length - 1);

  const coordinates = points.map((point, index) => ({
    x: PADDING + index * stepX,
    y: PADDING + innerHeight * (1 - (point.value - min) / span),
    point,
  }));

  const polyline = coordinates.map((coordinate) => `${coordinate.x},${coordinate.y}`).join(' ');
  const last = coordinates[coordinates.length - 1];
  const first = coordinates[0];

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${WIDTH} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Trend chart with ${points.length} points`}
      >
        <line
          x1={PADDING}
          y1={height - PADDING}
          x2={WIDTH - PADDING}
          y2={height - PADDING}
          stroke="#c5c9d1"
          strokeWidth="1.5"
        />
        <polyline
          points={polyline}
          fill="none"
          stroke="#4f7cff"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {coordinates.map((coordinate, index) => (
          <circle
            key={`${coordinate.point.label}-${index}`}
            cx={coordinate.x}
            cy={coordinate.y}
            r={index === coordinates.length - 1 ? 5 : 3.5}
            fill={index === coordinates.length - 1 ? '#4f7cff' : '#ffffff'}
            stroke="#4f7cff"
            strokeWidth="2"
          />
        ))}
      </svg>
      <div className="mt-1 flex items-center justify-between text-xs text-ink-soft">
        <span>{first?.point.label}</span>
        <span>
          {last ? `${last.point.value}${unit ? ` ${unit}` : ''}` : ''}
        </span>
        <span>{last?.point.label}</span>
      </div>
    </div>
  );
}
