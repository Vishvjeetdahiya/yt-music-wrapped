import React, { useMemo, useState } from 'react';
import { scaleBand, scaleLinear } from 'd3-scale';
import { curveMonotoneX, line } from 'd3-shape';
import type { ArtistEntity } from '../../types/domain';
import { formatDurationCompact, formatMonthLabel, getDisplayArtistName } from '../../utils/format';

const SERIES_COLORS = [
  '#FF0033',
  '#3EA6FF',
  '#A78BFA',
  '#2BA640',
  '#F59E0B',
  '#EC4899',
];

export const EvolutionChart: React.FC<{
  months: string[];
  series: Array<{ artist: ArtistEntity; points: Array<{ month: string; ms: number }> }>;
}> = ({ months, series }) => {
  const [isolatedId, setIsolatedId] = useState<string | null>(null);
  const width = 760;
  const height = 250;
  const pad = { top: 14, right: 16, bottom: 28, left: 48 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const maxMinutes = useMemo(() => {
    let mx = 10;
    for (const s of series) {
      if (isolatedId && s.artist.artistId !== isolatedId) continue;
      for (const p of s.points) {
        mx = Math.max(mx, p.ms / 60000);
      }
    }
    return mx;
  }, [series, isolatedId]);

  const xBand = useMemo(
    () => scaleBand<string>().domain(months).range([0, innerW]).padding(0.2),
    [months, innerW],
  );
  const yScale = useMemo(
    () => scaleLinear().domain([0, maxMinutes * 1.1]).range([innerH, 0]).nice(),
    [maxMinutes, innerH],
  );

  const lineGen = useMemo(
    () =>
      line<{ month: string; ms: number }>()
        .x((d) => (xBand(d.month) ?? 0) + xBand.bandwidth() / 2)
        .y((d) => yScale(d.ms / 60000))
        .curve(curveMonotoneX),
    [xBand, yScale],
  );

  const labelStride = Math.max(1, Math.ceil(months.length / 8));

  return (
    <div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 'auto', display: 'block' }}
        role="img"
        aria-label="Monthly artist evolution chart"
      >
        <g transform={`translate(${pad.left},${pad.top})`}>
          {yScale.ticks(4).map((t) => (
            <g key={t} transform={`translate(0,${yScale(t)})`}>
              <line x1={0} x2={innerW} stroke="var(--border-subtle)" strokeDasharray="3 4" />
              <text x={-8} y={4} textAnchor="end" fontSize={11} fill="var(--text-muted)" className="tabular">
                {Math.round(t)}m
              </text>
            </g>
          ))}

          {months.map((m, idx) =>
            idx % labelStride === 0 || idx === months.length - 1 ? (
              <text
                key={m}
                x={(xBand(m) ?? 0) + xBand.bandwidth() / 2}
                y={innerH + 20}
                textAnchor="middle"
                fontSize={11}
                fill="var(--text-muted)"
              >
                {formatMonthLabel(m)}
              </text>
            ) : null,
          )}

          {series.map((s, idx) => {
            const color = SERIES_COLORS[idx % SERIES_COLORS.length];
            const dimmed = isolatedId !== null && isolatedId !== s.artist.artistId;
            return (
              <g key={s.artist.artistId} opacity={dimmed ? 0.14 : 1}>
                <path d={lineGen(s.points) ?? ''} fill="none" stroke={color} strokeWidth={dimmed ? 1.5 : 2.5} />
                {s.points.map((p) => (
                  <circle
                    key={p.month}
                    cx={(xBand(p.month) ?? 0) + xBand.bandwidth() / 2}
                    cy={yScale(p.ms / 60000)}
                    r={isolatedId === s.artist.artistId ? 4 : 2.5}
                    fill={color}
                  >
                    <title>{`${getDisplayArtistName(s.artist)} (${formatMonthLabel(p.month)}): ${formatDurationCompact(p.ms)}`}</title>
                  </circle>
                ))}
              </g>
            );
          })}
        </g>
      </svg>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
        {series.map((s, idx) => {
          const color = SERIES_COLORS[idx % SERIES_COLORS.length];
          const active = isolatedId === s.artist.artistId;
          return (
            <button
              key={s.artist.artistId}
              type="button"
              className={`ytm-chip ${active ? 'ytm-chip--active' : ''}`}
              onClick={() => setIsolatedId((prev) => (prev === s.artist.artistId ? null : s.artist.artistId))}
            >
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, display: 'inline-block' }} />
              <span>{getDisplayArtistName(s.artist)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
