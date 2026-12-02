interface ProgressBarProps {
  value: number;
  label?: string;
  showPercentage?: boolean;
  height?: 'sm' | 'md';
}

export function ProgressBar({
  value,
  label,
  showPercentage = true,
  height = 'md',
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const hClass = height === 'sm' ? 'h-1.5' : 'h-2.5';

  return (
    <div className="w-full">
      {(label || showPercentage) && (
        <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400">
          <span>{label || 'Progress'}</span>
          {showPercentage && <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-200">{clamped}%</span>}
        </div>
      )}
      <div
        className={`w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800 ${hClass}`}
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full rounded-full bg-orange-500 transition-all duration-300"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
}
