import React, { useMemo, useState } from 'react';
import { formatDurationCompact, toLocalDateKey } from '../../utils/format';

export const CalendarHeatmap: React.FC<{
  year: number;
  dailyMap: Map<string, { ms: number; plays: number }>;
  selectedDate: string | null;
  onSelectDate: (dateKey: string) => void;
}> = ({ year, dailyMap, selectedDate, onSelectDate }) => {
  const [hovered, setHovered] = useState<{ date: string; ms: number; plays: number } | null>(null);

  const { cells, monthLabels, maxMs } = useMemo(() => {
    const start = new Date(year, 0, 1);
    const startOffset = start.getDay(); // 0=Sun..6=Sat
    const end = new Date(year, 11, 31);
    const out: Array<{ dateKey: string; week: number; dow: number; ms: number; plays: number }> = [];
    const mLabels: Array<{ label: string; week: number }> = [];
    let lastMonth = -1;
    let peak = 1;

    const cursor = new Date(start);
    let idx = 0;
    while (cursor <= end) {
      const key = toLocalDateKey(cursor.getTime());
      const entry = dailyMap.get(key) ?? { ms: 0, plays: 0 };
      if (entry.ms > peak) peak = entry.ms;
      const week = Math.floor((idx + startOffset) / 7);
      const dow = cursor.getDay();
      if (cursor.getMonth() !== lastMonth) {
        lastMonth = cursor.getMonth();
        mLabels.push({
          label: cursor.toLocaleDateString('en-US', { month: 'short' }),
          week,
        });
      }
      out.push({ dateKey: key, week, dow, ms: entry.ms, plays: entry.plays });
      cursor.setDate(cursor.getDate() + 1);
      idx += 1;
    }
    return { cells: out, monthLabels: mLabels, maxMs: peak };
  }, [year, dailyMap]);

  const cellSize = 12;
  const gap = 3;
  const leftPad = 28;
  const topPad = 22;
  const totalWeeks = (cells[cells.length - 1]?.week ?? 52) + 1;
  const svgW = leftPad + totalWeeks * (cellSize + gap) + 8;
  const svgH = topPad + 7 * (cellSize + gap) + 4;

  const getStepColor = (ms: number) => {
    if (ms <= 0) return 'var(--heat-0)';
    const ratio = ms / maxMs;
    if (ratio < 0.25) return 'var(--heat-1)';
    if (ratio < 0.5) return 'var(--heat-2)';
    if (ratio < 0.75) return 'var(--heat-3)';
    return 'var(--heat-4)';
  };

  return (
    <div>
      <div style={{ overflowX: 'auto', paddingBottom: 4 }}>
        <svg
          width={svgW}
          height={svgH}
          viewBox={`0 0 ${svgW} ${svgH}`}
          role="grid"
          aria-label={`Listening calendar heatmap for ${year}`}
          style={{ display: 'block', minWidth: 680 }}
        >
          {monthLabels.map((m) => (
            <text
              key={`${m.label}-${m.week}`}
              x={leftPad + m.week * (cellSize + gap)}
              y={13}
              fontSize={11}
              fill="var(--text-muted)"
            >
              {m.label}
            </text>
          ))}
          {[
            { dow: 1, label: 'Mon' },
            { dow: 3, label: 'Wed' },
            { dow: 5, label: 'Fri' },
          ].map((d) => (
            <text
              key={d.label}
              x={0}
              y={topPad + d.dow * (cellSize + gap) + 10}
              fontSize={10}
              fill="var(--text-muted)"
            >
              {d.label}
            </text>
          ))}

          {cells.map((c) => {
            const isSelected = selectedDate === c.dateKey;
            return (
              <rect
                key={c.dateKey}
                x={leftPad + c.week * (cellSize + gap)}
                y={topPad + c.dow * (cellSize + gap)}
                width={cellSize}
                height={cellSize}
                rx={2.5}
                fill={getStepColor(c.ms)}
                stroke={isSelected ? 'var(--text-primary)' : 'none'}
                strokeWidth={isSelected ? 1.5 : 0}
                style={{ cursor: 'pointer' }}
                tabIndex={0}
                aria-label={`${c.dateKey}: ${formatDurationCompact(c.ms)}, ${c.plays} plays`}
                onClick={() => onSelectDate(c.dateKey)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectDate(c.dateKey);
                  }
                }}
                onMouseEnter={() => setHovered({ date: c.dateKey, ms: c.ms, plays: c.plays })}
                onMouseLeave={() => setHovered(null)}
              />
            );
          })}
        </svg>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: 10,
          fontSize: 12,
          color: 'var(--text-secondary)',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <span className="tabular">
          {hovered
            ? `${hovered.date}: ${formatDurationCompact(hovered.ms)} (${hovered.plays} qualified plays)`
            : 'Click any day to inspect tracks played'}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((step) => (
            <span
              key={step}
              style={{
                width: 11,
                height: 11,
                borderRadius: 2,
                background: `var(--heat-${step})`,
                display: 'inline-block',
              }}
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
};
