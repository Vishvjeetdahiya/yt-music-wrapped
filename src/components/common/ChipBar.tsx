import './common.css';

export interface ChipOption<T extends string> {
  value: T;
  label: string;
  count?: number;
}

export function ChipBar<T extends string>({
  options,
  value,
  onChange,
  ariaLabel = 'Filter options',
}: {
  options: Array<ChipOption<T>>;
  value: T;
  onChange: (next: T) => void;
  ariaLabel?: string;
}) {
  return (
    <div className="ytm-chip-bar" role="tablist" aria-label={ariaLabel}>
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={selected}
            className={`ytm-chip ${selected ? 'ytm-chip--active' : ''}`}
            onClick={() => onChange(opt.value)}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span className="tabular" style={{ opacity: selected ? 0.72 : 0.65, fontSize: 12 }}>
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
