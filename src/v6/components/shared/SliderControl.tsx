interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (value: number) => void;
  format?: (val: number) => string;
}

export function SliderControl({
  label,
  value,
  min,
  max,
  step = 1,
  suffix = '',
  onChange,
  format,
}: SliderControlProps) {
  const display = format ? format(value) : `${value > 0 && min < 0 ? '+' : ''}${value}${suffix}`;
  return (
    <label className="block space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-[var(--v6-ink)]">{label}</span>
        <span className="font-mono text-[11px] tabular-nums text-[var(--v6-ink-muted)]">
          {display}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="v6-slider"
      />
    </label>
  );
}
