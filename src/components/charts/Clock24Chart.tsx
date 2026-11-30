import React, { useMemo, useState } from 'react';
import { arc } from 'd3-shape';
import { formatDurationCompact, formatHourLabel } from '../../utils/format';

export const Clock24Chart: React.FC<{
  hourlyMs: number[];
  hourlyPlays?: number[];
  comparisonMs?: number[] | null;
  size?: number;
}> = ({ hourlyMs, hourlyPlays, comparisonMs = null, size = 300 }) => {
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);
  const cx = size / 2;
  const cy = size / 2;
  const innerR = size * 0.2;
  const maxR = size * 0.36;

  const peakHour = useMemo(() => {
    let best = 0;
    for (let i = 1; i < 24; i += 1) {
      if ((hourlyMs[i] ?? 0) > (hourlyMs[best] ?? 0)) best = i;
    }
    return best;
  }, [hourlyMs]);

  const maxVal = Math.max(1, ...hourlyMs, ...(comparisonMs ?? []));

  const wedges = useMemo(() => {
    const gen = arc<{ index: number; outer: number }>();
    const step = (Math.PI * 2) / 24;
    return Array.from({ length: 24 }, (_, hour) => {
      const val = hourlyMs[hour] ?? 0;
      const compVal = comparisonMs ? (comparisonMs[hour] ?? 0) : 0;
      const ratio = val / maxVal;
      const outer = innerR + Math.max(4, ratio * (maxR - innerR));
      const compOuter = comparisonMs
        ? innerR + Math.max(3, (compVal / maxVal) * (maxR - innerR))
        : innerR;
      const startAngle = hour * step + 0.018;
      const endAngle = (hour + 1) * step - 0.018;

      const d =
        gen({
          index: hour,
          outer,
          innerRadius: innerR,
          outerRadius: outer,
          startAngle,
          endAngle,
        } as never) ?? '';

      const dComp = comparisonMs
        ? gen({
            index: hour,
            outer: compOuter,
            innerRadius: innerR,
            outerRadius: compOuter,
            startAngle: hour * step + 0.06,
            endAngle: (hour + 1) * step - 0.06,
          } as never) ?? ''
        : '';

      return { hour, val, compVal, d, dComp, isPeak: hour === peakHour };
    });
  }, [hourlyMs, comparisonMs, maxVal, innerR, maxR, peakHour]);

  const displayHour = hoveredHour ?? peakHour;
  const displayMs = hourlyMs[displayHour] ?? 0;
  const displayPlays = hourlyPlays ? (hourlyPlays[displayHour] ?? 0) : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label="24-hour listening clock"
        style={{ maxWidth: '100%', height: 'auto' }}
      >
        <g transform={`translate(${cx},${cy})`}>
          {/* Outer guide ring */}
          <circle r={maxR + 4} fill="none" stroke="var(--border-subtle)" strokeDasharray="2 4" />
          <circle r={innerR - 2} fill="var(--bg-surface)" stroke="var(--border-subtle)" />

          {/* Cardinal hour labels */}
          {[
            { h: 0, label: '12AM', x: 0, y: -(maxR + 14) },
            { h: 6, label: '6AM', x: maxR + 24, y: 4 },
            { h: 12, label: '12PM', x: 0, y: maxR + 20 },
            { h: 18, label: '6PM', x: -(maxR + 24), y: 4 },
          ].map((tick) => (
            <text
              key={tick.h}
              x={tick.x}
              y={tick.y}
              textAnchor="middle"
              fontSize={11}
              fontWeight={500}
              fill="var(--text-muted)"
            >
              {tick.label}
            </text>
          ))}

          {wedges.map((w) => {
            const active = hoveredHour === w.hour || (hoveredHour === null && w.isPeak);
            return (
              <g key={w.hour}>
                {comparisonMs && w.dComp && (
                  <path d={w.dComp} fill="var(--chart-secondary)" opacity={0.34} pointerEvents="none" />
                )}
                <path
                  d={w.d}
                  fill={active ? 'var(--accent-primary)' : 'var(--text-primary)'}
                  opacity={w.val === 0 ? 0.1 : active ? 0.96 : 0.34 + 0.5 * (w.val / maxVal)}
                  style={{ cursor: 'pointer', transition: 'opacity 150ms ease' }}
                  tabIndex={0}
                  aria-label={`${formatHourLabel(w.hour)}: ${formatDurationCompact(w.val)}`}
                  onMouseEnter={() => setHoveredHour(w.hour)}
                  onMouseLeave={() => setHoveredHour(null)}
                  onFocus={() => setHoveredHour(w.hour)}
                  onBlur={() => setHoveredHour(null)}
                />
              </g>
            );
          })}

          <text
            y={-8}
            textAnchor="middle"
            fontSize={11}
            fontWeight={500}
            fill="var(--text-secondary)"
          >
            {hoveredHour !== null ? formatHourLabel(displayHour) : 'Peak Hour'}
          </text>
          <text
            y={12}
            textAnchor="middle"
            fontFamily="var(--font-display)"
            fontSize={18}
            fontWeight={700}
            fill="var(--text-primary)"
            className="tabular"
          >
            {hoveredHour !== null ? formatDurationCompact(displayMs) : formatHourLabel(peakHour)}
          </text>
          {displayPlays !== null && (
            <text y={28} textAnchor="middle" fontSize={11} fill="var(--text-muted)" className="tabular">
              {displayPlays} plays
            </text>
          )}
        </g>
      </svg>
    </div>
  );
};
