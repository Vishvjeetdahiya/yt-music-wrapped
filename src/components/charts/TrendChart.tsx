import React, { useMemo, useState } from 'react';
import { scaleBand, scaleLinear } from 'd3-scale';
import { area, curveMonotoneX, line } from 'd3-shape';
import { formatDurationCompact } from '../../utils/format';

export interface TrendPoint {
  key: string;
  label: string;
  ms: number;
  plays: number;
}

export const TrendChart: React.FC<{
  data: TrendPoint[];
  metric: 'ms' | 'plays';
  height?: number;
  mode?: 'area' | 'bar';
}> = ({ data, metric, height = 240, mode = 'area' }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const width = 760;
  const pad = { top: 16, right: 14, bottom: 28, left: 48 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const values = useMemo(
    () => data.map((d) => (metric === 'ms' ? d.ms / 60000 : d.plays)),
    [data, metric],
  );
  const maxVal = Math.max(1, ...values);

  const xBand = useMemo(
    () =>
      scaleBand<number>()
        .domain(data.map((_, i) => i))
        .range([0, innerW])
        .padding(0.28),
    [data, innerW],
  );

  const yScale = useMemo(
    () => scaleLinear().domain([0, maxVal * 1.12]).range([innerH, 0]).nice(),
    [maxVal, innerH],
  );

  const areaPath = useMemo(() => {
    if (data.length === 0) return '';
    const gen = area<TrendPoint>()
      .x((_, i) => (xBand(i) ?? 0) + xBand.bandwidth() / 2)
      .y0(innerH)
      .y1((d) => yScale(metric === 'ms' ? d.ms / 60000 : d.plays))
      .curve(curveMonotoneX);
    return gen(data) ?? '';
  }, [data, xBand, yScale, innerH, metric]);

  const linePath = useMemo(() => {
    if (data.length === 0) return '';
    const gen = line<TrendPoint>()
      .x((_, i) => (xBand(i) ?? 0) + xBand.bandwidth() / 2)
      .y((d) => yScale(metric === 'ms' ? d.ms / 60000 : d.plays))
      .curve(curveMonotoneX);
    return gen(data) ?? '';
  }, [data, xBand, yScale, metric]);

  const yTicks = yScale.ticks(4);
  const labelStride = Math.max(1, Math.ceil(data.length / 8));
  const activePoint = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
        role="img"
        aria-label="Listening trend chart"
      >
        <defs>
          <linearGradient id="ytmTrendGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.32" />
            <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        <g transform={`translate(${pad.left},${pad.top})`}>
          {yTicks.map((t) => (
            <g key={t} transform={`translate(0,${yScale(t)})`}>
              <line x1={0} x2={innerW} stroke="var(--border-subtle)" strokeDasharray="3 4" />
              <text
                x={-8}
                y={4}
                textAnchor="end"
                fontSize={11}
                fill="var(--text-muted)"
                className="tabular"
              >
                {metric === 'ms' ? `${Math.round(t)}m` : Math.round(t)}
              </text>
            </g>
          ))}

          {mode === 'area' && data.length > 1 && (
            <>
              <path d={areaPath} fill="url(#ytmTrendGrad)" />
              <path d={linePath} fill="none" stroke="var(--accent-primary)" strokeWidth={2.25} />
            </>
          )}

          {mode === 'bar' &&
            data.map((d, i) => {
              const v = metric === 'ms' ? d.ms / 60000 : d.plays;
              const x = xBand(i) ?? 0;
              const y = yScale(v);
              const h = Math.max(2, innerH - y);
              const isHover = hoverIdx === i;
              return (
                <rect
                  key={d.key}
                  x={x}
                  y={y}
                  width={Math.max(4, xBand.bandwidth())}
                  height={h}
                  rx={3}
                  fill={isHover ? 'var(--accent-primary-hover)' : 'var(--accent-primary)'}
                  opacity={hoverIdx === null || isHover ? 0.92 : 0.45}
                />
              );
            })}

          {data.map((d, i) => {
            const cx = (xBand(i) ?? 0) + xBand.bandwidth() / 2;
            const v = metric === 'ms' ? d.ms / 60000 : d.plays;
            const cy = yScale(v);
            const showLabel = i % labelStride === 0 || i === data.length - 1;
            const isHover = hoverIdx === i;

            return (
              <g key={d.key}>
                {showLabel && (
                  <text
                    x={cx}
                    y={innerH + 20}
                    textAnchor="middle"
                    fontSize={11}
                    fill="var(--text-muted)"
                  >
                    {d.label}
                  </text>
                )}
                {isHover && (
                  <>
                    <line
                      x1={cx}
                      x2={cx}
                      y1={0}
                      y2={innerH}
                      stroke="var(--border-strong)"
                      strokeWidth={1}
                    />
                    <circle
                      cx={cx}
                      cy={cy}
                      r={4.5}
                      fill="var(--accent-primary)"
                      stroke="var(--bg-canvas)"
                      strokeWidth={2}
                    />
                  </>
                )}
                <rect
                  x={xBand(i) ?? 0}
                  y={0}
                  width={Math.max(8, xBand.bandwidth() + 4)}
                  height={innerH}
                  fill="transparent"
                  tabIndex={0}
                  aria-label={`${d.label}: ${formatDurationCompact(d.ms)}, ${d.plays} plays`}
                  onMouseEnter={() => setHoverIdx(i)}
                  onMouseLeave={() => setHoverIdx(null)}
                  onFocus={() => setHoverIdx(i)}
                  onBlur={() => setHoverIdx(null)}
                />
              </g>
            );
          })}
        </g>
      </svg>

      {activePoint && (
        <div
          style={{
            position: 'absolute',
            top: 8,
            right: 12,
            background: 'var(--bg-overlay)',
            border: '1px solid var(--border-strong)',
            borderRadius: 8,
            padding: '6px 10px',
            fontSize: 12,
            boxShadow: 'var(--shadow-popover)',
            pointerEvents: 'none',
          }}
        >
          <div style={{ fontWeight: 600 }}>{activePoint.label}</div>
          <div className="tabular" style={{ color: 'var(--text-secondary)' }}>
            {formatDurationCompact(activePoint.ms)} • {activePoint.plays} plays
          </div>
        </div>
      )}
    </div>
  );
};
