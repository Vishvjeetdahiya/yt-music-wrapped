import React from 'react';
import { formatDurationCompact, formatMonthLabel } from '../../utils/format';

export const SplitRatioChart: React.FC<{
  discoveryPercent: number;
  comfortPercent: number;
  discoveryMs: number;
  comfortMs: number;
  monthlySeries: Array<{ month: string; discoveryMs: number; comfortMs: number }>;
}> = ({ discoveryPercent, comfortPercent, discoveryMs, comfortMs, monthlySeries }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginBottom: 8,
            fontSize: 13,
            fontWeight: 500,
          }}
        >
          <span>
            <span style={{ color: 'var(--chart-secondary)' }}>Discovery</span>{' '}
            <span className="tabular">{discoveryPercent.toFixed(1)}%</span>{' '}
            <span style={{ color: 'var(--text-secondary)' }}>({formatDurationCompact(discoveryMs)})</span>
          </span>
          <span>
            <span style={{ color: 'var(--text-secondary)' }}>({formatDurationCompact(comfortMs)})</span>{' '}
            <span className="tabular">{comfortPercent.toFixed(1)}%</span>{' '}
            <span style={{ color: 'var(--accent-primary)' }}>Comfort</span>
          </span>
        </div>

        <div
          style={{
            height: 14,
            borderRadius: 9999,
            overflow: 'hidden',
            display: 'flex',
            background: 'var(--bg-elevated)',
          }}
          role="img"
          aria-label={`Discovery ${discoveryPercent.toFixed(1)}% vs Comfort ${comfortPercent.toFixed(1)}%`}
        >
          <div style={{ width: `${discoveryPercent}%`, background: 'var(--chart-secondary)' }} />
          <div style={{ width: `${comfortPercent}%`, background: 'var(--accent-primary)' }} />
        </div>
      </div>

      {monthlySeries.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(12, monthlySeries.length)}, minmax(0, 1fr))`, gap: 8, alignItems: 'end', height: 130 }}>
          {monthlySeries.slice(-12).map((m) => {
            const total = Math.max(1, m.discoveryMs + m.comfortMs);
            const discPct = (m.discoveryMs / total) * 100;
            const comfPct = (m.comfortMs / total) * 100;
            return (
              <div
                key={m.month}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%' }}
                title={`${formatMonthLabel(m.month)}: ${discPct.toFixed(0)}% discovery, ${comfPct.toFixed(0)}% comfort`}
              >
                <div
                  style={{
                    flex: 1,
                    width: '100%',
                    maxWidth: 28,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                    borderRadius: 4,
                    overflow: 'hidden',
                    background: 'var(--bg-elevated)',
                  }}
                >
                  <div style={{ height: `${comfPct}%`, background: 'var(--accent-primary)' }} />
                  <div style={{ height: `${discPct}%`, background: 'var(--chart-secondary)' }} />
                </div>
                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                  {formatMonthLabel(m.month).split(' ')[0]}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const SessionHistogram: React.FC<{
  sessions: Array<{ totalListenedMs: number }>;
}> = ({ sessions }) => {
  const buckets = [
    { label: '< 10m', count: 0 },
    { label: '10–25m', count: 0 },
    { label: '25–45m', count: 0 },
    { label: '45–90m', count: 0 },
    { label: '90m+', count: 0 },
  ];
  for (const s of sessions) {
    const mins = s.totalListenedMs / 60000;
    const idx = mins < 10 ? 0 : mins < 25 ? 1 : mins < 45 ? 2 : mins < 90 ? 3 : 4;
    const target = buckets[idx];
    if (target) target.count += 1;
  }
  const maxC = Math.max(1, ...buckets.map((b) => b.count));

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 12, alignItems: 'end', height: 150, paddingTop: 12 }}>
      {buckets.map((b) => (
        <div key={b.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%' }}>
          <span className="tabular" style={{ fontSize: 12, fontWeight: 600 }}>
            {b.count}
          </span>
          <div style={{ flex: 1, width: '100%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
            <div
              style={{
                width: '68%',
                height: `${Math.max(6, (b.count / maxC) * 100)}%`,
                background: 'var(--accent-primary)',
                borderRadius: '4px 4px 2px 2px',
              }}
            />
          </div>
          <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{b.label}</span>
        </div>
      ))}
    </div>
  );
};
