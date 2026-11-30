import React, { useMemo, useState } from 'react';
import { Calendar as CalendarIcon, Flame, Radio, Sparkles } from 'lucide-react';
import { CalendarHeatmap } from '../../components/charts/CalendarHeatmap';
import { Clock24Chart } from '../../components/charts/Clock24Chart';
import { EvolutionChart } from '../../components/charts/EvolutionChart';
import { SessionHistogram, SplitRatioChart } from '../../components/charts/SplitRatioChart';
import { TrendChart } from '../../components/charts/TrendChart';
import { Artwork } from '../../components/common/Artwork';
import { ChipBar } from '../../components/common/ChipBar';
import { TrackRow } from '../../components/common/TrackRow';
import {
  computeArtistEvolution,
  computeDiscoveryMetrics,
  computeHourlyDistribution,
  computeSessions,
  computeStreaks,
  computeTrackRankings,
  getVisibleEvents,
} from '../../data/analyticsSelectors';
import { useData } from '../../data/dataProvider';
import type { DashboardRoute, TimePeriod } from '../../types/domain';
import {
  formatDateShort,
  formatDateTimeShort,
  formatDurationCompact,
  formatHourLabel,
  formatMonthLabel,
  getDisplayArtistName,
  getDisplayTrackTitle,
} from '../../utils/format';

export const TrendsPage: React.FC = () => {
  const data = useData();
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly'>('daily');
  const [metric, setMetric] = useState<'ms' | 'plays'>('ms');
  const [chartMode, setChartMode] = useState<'area' | 'bar'>('area');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const events = useMemo(
    () =>
      getVisibleEvents(
        data,
        'all',
        startDate && endDate ? { startDate, endDate } : null,
      ),
    [data, startDate, endDate],
  );

  const series = useMemo(() => {
    const map = new Map<string, { label: string; ms: number; plays: number }>();
    for (const ev of events) {
      let key = ev.localDate;
      let label = ev.localDate.slice(5);
      if (granularity === 'monthly') {
        key = ev.localDate.slice(0, 7);
        label = formatMonthLabel(key);
      } else if (granularity === 'weekly') {
        const d = new Date(`${ev.localDate}T12:00:00`);
        const day = d.getDay();
        const diff = day === 0 ? 6 : day - 1;
        d.setDate(d.getDate() - diff);
        key = d.toISOString().slice(0, 10);
        label = `Wk ${key.slice(5)}`;
      }
      const cur = map.get(key) ?? { label, ms: 0, plays: 0 };
      cur.ms += ev.actualListenedMs;
      if (ev.isQualifiedPlay) cur.plays += 1;
      map.set(key, cur);
    }
    const entries = Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([k, v]) => ({ key: k, ...v }));
    return granularity === 'daily' ? entries.slice(-60) : entries;
  }, [events, granularity]);

  const totalMs = series.reduce((acc, p) => acc + p.ms, 0);
  const totalPlays = series.reduce((acc, p) => acc + p.plays, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="ytm-section-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="ytm-section-eyebrow">Time Series</div>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 28 }}>Listening Trends</h1>
        </div>
        <div className="tabular" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          {formatDurationCompact(totalMs)} • {totalPlays} plays in view
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <ChipBar
          options={[
            { value: 'daily', label: 'Daily' },
            { value: 'weekly', label: 'Weekly' },
            { value: 'monthly', label: 'Monthly' },
          ]}
          value={granularity}
          onChange={setGranularity}
        />

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <ChipBar
            options={[
              { value: 'ms', label: 'Time' },
              { value: 'plays', label: 'Plays' },
            ]}
            value={metric}
            onChange={setMetric}
          />
          <ChipBar
            options={[
              { value: 'area', label: 'Area' },
              { value: 'bar', label: 'Bars' },
            ]}
            value={chartMode}
            onChange={setChartMode}
          />
        </div>
      </div>

      <div className="ytm-panel" style={{ padding: 20 }}>
        <TrendChart data={series} metric={metric} mode={chartMode} height={290} />
      </div>

      {/* Custom Date Range Filter */}
      <div className="ytm-panel" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <CalendarIcon size={16} color="var(--text-secondary)" />
        <span style={{ fontSize: 13, fontWeight: 500 }}>Custom Date Range:</span>
        <input
          type="date"
          aria-label="Start date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="ytm-search-input"
          style={{ width: 155, height: 34, padding: '0 10px' }}
        />
        <span style={{ color: 'var(--text-muted)' }}>to</span>
        <input
          type="date"
          aria-label="End date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="ytm-search-input"
          style={{ width: 155, height: 34, padding: '0 10px' }}
        />
        {(startDate || endDate) && (
          <button
            type="button"
            className="ytm-pill-btn ytm-pill-btn--secondary"
            style={{ height: 32, padding: '0 12px', fontSize: 12 }}
            onClick={() => {
              setStartDate('');
              setEndDate('');
            }}
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
};

export const CalendarPage: React.FC<{ onNavigate: (r: DashboardRoute) => void }> = ({ onNavigate }) => {
  const data = useData();
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const allEvents = useMemo(() => getVisibleEvents(data, 'all'), [data]);
  const streaks = useMemo(() => computeStreaks(allEvents), [allEvents]);

  const yearOptions = Array.from(
    new Set([currentYear, currentYear - 1, ...allEvents.map((e) => Number(e.localDate.slice(0, 4)))]),
  )
    .filter((y) => !Number.isNaN(y))
    .sort((a, b) => b - a);

  const selectedDayEvents = useMemo(() => {
    if (!selectedDate) return [];
    const trackMap = new Map(data.tracks.map((t) => [t.trackId, t]));
    const artistMap = new Map(data.artists.map((a) => [a.artistId, a]));
    const albumMap = new Map(data.albums.map((a) => [a.albumId, a]));
    return allEvents
      .filter((e) => e.localDate === selectedDate)
      .sort((a, b) => b.startedAt - a.startedAt)
      .map((ev) => {
        const track = trackMap.get(ev.trackId)!;
        return {
          event: ev,
          track,
          artists: track.artistIds.map((aid) => artistMap.get(aid)!).filter(Boolean),
          album: track.albumId ? (albumMap.get(track.albumId) ?? null) : null,
        };
      });
  }, [selectedDate, allEvents, data.tracks, data.artists, data.albums]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="ytm-section-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="ytm-section-eyebrow">Daily Habits</div>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 28 }}>Listening Calendar</h1>
        </div>

        <ChipBar
          options={yearOptions.map((y) => ({ value: String(y), label: String(y) }))}
          value={String(year)}
          onChange={(v) => setYear(Number(v))}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <div className="ytm-panel" style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Current Streak</div>
          <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, marginTop: 4 }}>
            {streaks.currentStreak} days
          </div>
        </div>
        <div className="ytm-panel" style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Longest Streak</div>
          <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, marginTop: 4 }}>
            {streaks.longestStreak} days
          </div>
        </div>
        <div className="ytm-panel" style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Active Listening Days</div>
          <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, marginTop: 4 }}>
            {streaks.activeDaysCount}
          </div>
        </div>
      </div>

      <div className="ytm-panel" style={{ padding: 20 }}>
        <CalendarHeatmap
          year={year}
          dailyMap={streaks.dailyMap}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
        />
      </div>

      {selectedDate && (
        <div className="ytm-panel" style={{ padding: 18 }}>
          <div className="ytm-section-header" style={{ marginBottom: 10 }}>
            <div>
              <div className="ytm-section-eyebrow">Day Breakdown</div>
              <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 18 }}>{selectedDate}</h3>
            </div>
            <button
              type="button"
              className="ytm-pill-btn ytm-pill-btn--secondary"
              style={{ height: 30, fontSize: 12 }}
              onClick={() => setSelectedDate(null)}
            >
              Close
            </button>
          </div>
          {selectedDayEvents.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>No listening captures recorded on {selectedDate}.</p>
          ) : (
            selectedDayEvents.map(({ event, track, artists, album }) => (
              <TrackRow
                key={event.eventId}
                item={{
                  track,
                  artists,
                  album,
                  totalListenedMs: event.actualListenedMs,
                  qualifiedPlays: event.isQualifiedPlay ? 1 : 0,
                  totalEvents: 1,
                  skipCount: event.isQualifiedPlay ? 0 : 1,
                  completedCount: event.endedNaturally ? 1 : 0,
                  avgCompletionRatio: event.completionRatio,
                  medianSkipMs: null,
                  obsessionScore: 0,
                  obsessionBreakdown: {
                    trackId: track.trackId,
                    score: 0,
                    repeatComponent: 0,
                    consecutiveComponent: 0,
                    densityComponent: 0,
                    sessionComponent: 0,
                    qualifiedPlays: 0,
                    maxConsecutiveStreak: 0,
                    peak7DayPlays: 0,
                    maxSessionShare: 0,
                  },
                }}
                onInspectTrack={(id) => onNavigate({ page: 'track-detail', id })}
                onInspectArtist={(id) => onNavigate({ page: 'artist-detail', id })}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
};

export const TimeOfDayPage: React.FC<{
  period: TimePeriod;
  onPeriodChange: (p: TimePeriod) => void;
}> = ({ period, onPeriodChange }) => {
  const data = useData();
  const [overlayMode, setOverlayMode] = useState<'none' | 'weekend'>('weekend');
  const events = useMemo(() => getVisibleEvents(data, period), [data, period]);
  const dist = useMemo(() => computeHourlyDistribution(events), [events]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="ytm-section-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="ytm-section-eyebrow">Circadian Rhythm (Local Timezone)</div>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 28 }}>24-Hour Listening Clock</h1>
        </div>
        <button
          type="button"
          className={`ytm-chip ${overlayMode === 'weekend' ? 'ytm-chip--active' : ''}`}
          onClick={() => setOverlayMode((m) => (m === 'weekend' ? 'none' : 'weekend'))}
        >
          {overlayMode === 'weekend' ? 'Weekend Overlay: On' : 'Weekend Overlay: Off'}
        </button>
      </div>

      <ChipBar
        options={[
          { value: 'today', label: 'Today' },
          { value: 'week', label: 'This Week' },
          { value: 'month', label: 'This Month' },
          { value: 'year', label: 'This Year' },
          { value: 'all', label: 'All-Time' },
        ]}
        value={period}
        onChange={onPeriodChange}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
        <div className="ytm-panel" style={{ padding: 24, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <Clock24Chart
            hourlyMs={dist.hourlyMs}
            hourlyPlays={dist.hourlyPlays}
            comparisonMs={overlayMode === 'weekend' ? dist.weekendMs : null}
            size={320}
          />
          {overlayMode === 'weekend' && (
            <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--text-secondary)', marginTop: 10 }}>
              <span><strong style={{ color: 'var(--accent-primary)' }}>●</strong> Overall / Peak</span>
              <span><strong style={{ color: 'var(--chart-secondary)' }}>●</strong> Weekend Overlay</span>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="ytm-panel" style={{ padding: 20 }}>
            <div className="ytm-section-eyebrow">Listening Persona</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, marginTop: 4 }}>
              {dist.persona}
            </div>
            <div style={{ display: 'flex', gap: 24, marginTop: 12, fontSize: 13, color: 'var(--text-secondary)' }}>
              <div>
                <div>Peak Hour</div>
                <strong className="tabular" style={{ color: 'var(--text-primary)', fontSize: 16 }}>
                  {formatHourLabel(dist.peakHour)} ({formatDurationCompact(dist.hourlyMs[dist.peakHour] ?? 0)})
                </strong>
              </div>
              <div>
                <div>Quietest Hour</div>
                <strong className="tabular" style={{ color: 'var(--text-primary)', fontSize: 16 }}>
                  {formatHourLabel(dist.leastHour)} ({formatDurationCompact(dist.hourlyMs[dist.leastHour] ?? 0)})
                </strong>
              </div>
            </div>
          </div>

          <div className="ytm-panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="ytm-section-eyebrow">Daypart Breakdown</div>
            {dist.dayparts.map((dp) => (
              <div key={dp.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 5 }}>
                  <span>{dp.label}</span>
                  <span className="tabular" style={{ color: 'var(--text-secondary)' }}>
                    {formatDurationCompact(dp.ms)} ({dp.share.toFixed(0)}%)
                  </span>
                </div>
                <div style={{ height: 6, borderRadius: 4, background: 'var(--bg-elevated)', overflow: 'hidden' }}>
                  <div style={{ width: `${dp.share}%`, height: '100%', background: 'var(--accent-primary)' }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const SessionsPage: React.FC<{ onNavigate: (r: DashboardRoute) => void }> = ({ onNavigate }) => {
  const data = useData();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const events = useMemo(() => getVisibleEvents(data, 'all'), [data]);
  const sessions = useMemo(
    () => computeSessions(events, data.settings.sessionGapMinutes),
    [events, data.settings.sessionGapMinutes],
  );
  const streaks = useMemo(() => computeStreaks(events), [events]);

  const trackMap = useMemo(() => new Map(data.tracks.map((t) => [t.trackId, t])), [data.tracks]);
  const eventMap = useMemo(() => new Map(events.map((e) => [e.eventId, e])), [events]);

  const avgMs =
    sessions.length > 0
      ? sessions.reduce((acc, s) => acc + s.totalListenedMs, 0) / sessions.length
      : 0;
  const longest = useMemo(
    () => [...sessions].sort((a, b) => b.totalListenedMs - a.totalListenedMs)[0] ?? null,
    [sessions],
  );
  const mostReplayedInSession = useMemo(
    () => [...sessions].sort((a, b) => b.topTrackPlays - a.topTrackPlays)[0] ?? null,
    [sessions],
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="ytm-section-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="ytm-section-eyebrow">Gap Threshold: {data.settings.sessionGapMinutes} Minutes</div>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 28 }}>Listening Sessions</h1>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
        <div className="ytm-panel" style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Total Sessions</div>
          <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, marginTop: 4 }}>
            {sessions.length}
          </div>
        </div>
        <div className="ytm-panel" style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Average Duration</div>
          <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, marginTop: 4 }}>
            {formatDurationCompact(avgMs)}
          </div>
        </div>
        <div className="ytm-panel" style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Longest Marathon</div>
          <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, marginTop: 4 }}>
            {longest ? formatDurationCompact(longest.totalListenedMs) : '0m'}
          </div>
        </div>
        <div className="ytm-panel" style={{ padding: 16 }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Longest Streak</div>
          <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, marginTop: 4 }}>
            {streaks.longestStreak} days
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
        <div className="ytm-panel" style={{ padding: 20 }}>
          <div className="ytm-section-eyebrow">Duration Distribution</div>
          <SessionHistogram sessions={sessions} />
        </div>

        {mostReplayedInSession && (
          <div className="ytm-panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 10 }}>
            <div className="ytm-section-eyebrow">Most Replayed in One Sitting</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Radio size={20} color="var(--accent-primary)" />
              <div>
                <div style={{ fontWeight: 600, fontSize: 16 }}>
                  {getDisplayTrackTitle(trackMap.get(mostReplayedInSession.topTrackId)!)}
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  Played <strong style={{ color: 'var(--text-primary)' }}>{mostReplayedInSession.topTrackPlays}×</strong> in a single session on{' '}
                  {formatDateShort(mostReplayedInSession.startedAt)}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <section>
        <h2 className="ytm-section-title" style={{ marginBottom: 12 }}>Marathon &amp; Recent Sessions</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[...sessions]
            .sort((a, b) => b.totalListenedMs - a.totalListenedMs)
            .slice(0, 15)
            .map((sess) => {
              const isExpanded = expandedId === sess.sessionId;
              const topTrk = trackMap.get(sess.topTrackId);
              return (
                <div key={sess.sessionId} className="ytm-panel" style={{ padding: '12px 16px' }}>
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : sess.sessionId)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      textAlign: 'left',
                      gap: 12,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>
                        {formatDateTimeShort(sess.startedAt)} — {formatDateTimeShort(sess.endedAt)}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                        {sess.qualifiedPlayCount} plays • Top: {topTrk ? getDisplayTrackTitle(topTrk) : 'Track'}
                      </div>
                    </div>
                    <div className="tabular" style={{ fontWeight: 700, fontSize: 15 }}>
                      {formatDurationCompact(sess.totalListenedMs)}
                    </div>
                  </button>

                  {isExpanded && (
                    <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {sess.eventIds.map((eid) => {
                        const ev = eventMap.get(eid);
                        const trk = ev ? trackMap.get(ev.trackId) : null;
                        if (!ev || !trk) return null;
                        return (
                          <div key={eid} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                            <button
                              type="button"
                              className="ytm-link-btn"
                              onClick={() => onNavigate({ page: 'track-detail', id: trk.trackId })}
                            >
                              {getDisplayTrackTitle(trk)}
                            </button>
                            <span className="tabular" style={{ color: 'var(--text-secondary)' }}>
                              {formatDurationCompact(ev.actualListenedMs)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      </section>
    </div>
  );
};

export const DiscoveryPage: React.FC<{ onNavigate: (r: DashboardRoute) => void }> = ({ onNavigate }) => {
  const data = useData();
  const events = useMemo(() => getVisibleEvents(data, 'all'), [data]);
  const discovery = useMemo(() => computeDiscoveryMetrics(data, events), [data, events]);
  const artistMap = useMemo(() => new Map(data.artists.map((a) => [a.artistId, a])), [data.artists]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="ytm-section-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="ytm-section-eyebrow">Window: {data.settings.discoveryWindowDays} Days from First Listen</div>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 28 }}>Discovery vs. Comfort Ratio</h1>
        </div>
        <ChipBar
          options={[
            { value: '7', label: '7d' },
            { value: '14', label: '14d' },
            { value: '30', label: '30d' },
            { value: '90', label: '90d' },
          ]}
          value={String(data.settings.discoveryWindowDays)}
          onChange={(v) => data.updateSettings({ discoveryWindowDays: Number(v) })}
        />
      </div>

      <div className="ytm-panel" style={{ padding: 20 }}>
        <SplitRatioChart
          discoveryPercent={discovery.discoveryPercent}
          comfortPercent={discovery.comfortPercent}
          discoveryMs={discovery.discoveryMs}
          comfortMs={discovery.comfortMs}
          monthlySeries={discovery.monthlySeries}
        />
        <p style={{ margin: '14px 0 0', fontSize: 12, color: 'var(--text-muted)' }}>
          Discovery listens count tracks played within {data.settings.discoveryWindowDays} days of their first recorded timestamp.
        </p>
      </div>

      <section>
        <h2 className="ytm-section-title" style={{ marginBottom: 12 }}>Freshly Discovered Tracks</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 10 }}>
          {discovery.freshTracks.map((t) => (
            <button
              key={t.trackId}
              type="button"
              className="ytm-panel"
              onClick={() => onNavigate({ page: 'track-detail', id: t.trackId })}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: 10,
                textAlign: 'left',
              }}
            >
              <Artwork src={t.artworkUrl} alt={getDisplayTrackTitle(t)} size={48} variant="square" />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="truncate" style={{ fontWeight: 500 }}>{getDisplayTrackTitle(t)}</div>
                <div className="truncate" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {t.artistIds.map((id) => artistMap.get(id)).filter(Boolean).map((a) => getDisplayArtistName(a!)).join(', ')}
                </div>
                <div style={{ fontSize: 11, color: 'var(--chart-secondary)', marginTop: 2 }}>
                  First heard {formatDateShort(t.firstListenedAt)}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};

export const SkipObsessionPage: React.FC<{
  period: TimePeriod;
  onPeriodChange: (p: TimePeriod) => void;
  onNavigate: (r: DashboardRoute) => void;
}> = ({ period, onPeriodChange, onNavigate }) => {
  const data = useData();
  const events = useMemo(() => getVisibleEvents(data, period), [data, period]);
  const rankings = useMemo(() => computeTrackRankings(data, events, period), [data, events, period]);

  const eventsWithDuration = events.filter((e) => e.trackDurationMs && e.trackDurationMs > 0);
  const avgCompletion =
    eventsWithDuration.length > 0
      ? (eventsWithDuration.reduce((acc, e) => acc + (e.completionRatio ?? 0), 0) / eventsWithDuration.length) * 100
      : 0;
  const quickSkips = events.filter(
    (e) => !e.isQualifiedPlay || (e.completionRatio !== null && e.completionRatio < 0.3),
  ).length;
  const skipRate = events.length > 0 ? (quickSkips / events.length) * 100 : 0;

  const obsessed = [...rankings]
    .filter((r) => r.qualifiedPlays >= 3)
    .sort((a, b) => b.obsessionScore - a.obsessionScore);
  const fastestSkipped = [...rankings]
    .filter((r) => r.skipCount >= 2 && r.medianSkipMs !== null)
    .sort((a, b) => (a.medianSkipMs ?? 999999) - (b.medianSkipMs ?? 999999));
  const mostCompleted = [...rankings]
    .filter((r) => r.totalEvents >= 4 && r.avgCompletionRatio !== null)
    .sort((a, b) => (b.avgCompletionRatio ?? 0) - (a.avgCompletionRatio ?? 0));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="ytm-section-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="ytm-section-eyebrow">Engagement &amp; Replay Intensity</div>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 28 }}>
            Skip Rate, Completion &amp; Obsession Score
          </h1>
        </div>
      </div>

      <ChipBar
        options={[
          { value: 'today', label: 'Today' },
          { value: 'week', label: 'This Week' },
          { value: 'month', label: 'This Month' },
          { value: 'year', label: 'This Year' },
          { value: 'all', label: 'All-Time' },
        ]}
        value={period}
        onChange={onPeriodChange}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
        <div className="ytm-panel" style={{ padding: 18 }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Average Completion</div>
          <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 700, marginTop: 4 }}>
            {avgCompletion.toFixed(1)}%
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
            Based on {eventsWithDuration.length}/{events.length} events with duration
          </div>
        </div>

        <div className="ytm-panel" style={{ padding: 18 }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Skip Rate</div>
          <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 700, marginTop: 4 }}>
            {skipRate.toFixed(1)}%
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
            {quickSkips} quick skips out of {events.length} captures
          </div>
        </div>

        <div className="ytm-panel" style={{ padding: 18 }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Top Obsession Score</div>
          <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 30, fontWeight: 700, marginTop: 4, color: 'var(--accent-primary)' }}>
            {obsessed[0] ? `${obsessed[0].obsessionScore}/100` : '—'}
          </div>
          <div className="truncate" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
            {obsessed[0] ? getDisplayTrackTitle(obsessed[0].track) : 'Need 3+ qualified plays'}
          </div>
        </div>
      </div>

      {/* Obsession Leaderboard with Transparent 4-Factor Bars */}
      <section>
        <div className="ytm-section-header" style={{ marginBottom: 10 }}>
          <div>
            <div className="ytm-section-eyebrow">Repeat + Consecutive Streak + Burst + Session Dominance</div>
            <h2 className="ytm-section-title">Obsession Score Leaderboard</h2>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {obsessed.slice(0, 6).map((item, idx) => (
            <button
              key={item.track.trackId}
              type="button"
              className="ytm-panel"
              onClick={() => onNavigate({ page: 'track-detail', id: item.track.trackId })}
              style={{ padding: 14, textAlign: 'left', display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}
            >
              <span className="tabular" style={{ fontWeight: 700, width: 20, color: idx === 0 ? 'var(--accent-primary)' : 'var(--text-secondary)' }}>
                {idx + 1}
              </span>
              <Artwork src={item.track.artworkUrl} alt={getDisplayTrackTitle(item.track)} size={46} variant="square" />
              <div style={{ flex: 1, minWidth: 180 }}>
                <div style={{ fontWeight: 600 }}>{getDisplayTrackTitle(item.track)}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {item.artists.map(getDisplayArtistName).join(', ')} • Streak {item.obsessionBreakdown.maxConsecutiveStreak}× •{' '}
                  {item.obsessionBreakdown.peak7DayPlays} plays in burst window
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Flame size={15} color="var(--accent-primary)" />
                <span className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700 }}>
                  {item.obsessionScore}
                </span>
              </div>
            </button>
          ))}
          {obsessed.length === 0 && (
            <div className="ytm-panel" style={{ padding: 20, fontSize: 13, color: 'var(--text-secondary)' }}>
              Obsession scores require at least 3 qualified plays on a track within this time window.
            </div>
          )}
        </div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
        <div className="ytm-panel" style={{ padding: 18 }}>
          <h3 style={{ margin: '0 0 12px', fontFamily: 'var(--font-display)', fontSize: 18 }}>Fastest Skipped Tracks</h3>
          {fastestSkipped.slice(0, 5).map((item) => (
            <div key={item.track.trackId} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: 13 }}>
              <button
                type="button"
                className="ytm-link-btn truncate"
                style={{ maxWidth: '65%' }}
                onClick={() => onNavigate({ page: 'track-detail', id: item.track.trackId })}
              >
                {getDisplayTrackTitle(item.track)}
              </button>
              <span className="tabular" style={{ color: 'var(--status-paused)' }}>
                {formatDurationCompact(item.medianSkipMs ?? 0)} median ({item.skipCount} skips)
              </span>
            </div>
          ))}
          {fastestSkipped.length === 0 && (
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Need 2+ skips on a track to rank median skip speed.</div>
          )}
        </div>

        <div className="ytm-panel" style={{ padding: 18 }}>
          <h3 style={{ margin: '0 0 12px', fontFamily: 'var(--font-display)', fontSize: 18 }}>Most Consistently Completed</h3>
          {mostCompleted.slice(0, 5).map((item) => (
            <div key={item.track.trackId} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: 13 }}>
              <button
                type="button"
                className="ytm-link-btn truncate"
                style={{ maxWidth: '68%' }}
                onClick={() => onNavigate({ page: 'track-detail', id: item.track.trackId })}
              >
                {getDisplayTrackTitle(item.track)}
              </button>
              <span className="tabular" style={{ color: 'var(--status-active)' }}>
                {Math.round((item.avgCompletionRatio ?? 0) * 100)}% avg
              </span>
            </div>
          ))}
          {mostCompleted.length === 0 && (
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Need 4+ events with known duration to calculate completion consistency.</div>
          )}
        </div>
      </div>
    </div>
  );
};

export const EvolutionPage: React.FC<{ onNavigate: (r: DashboardRoute) => void }> = ({ onNavigate }) => {
  const data = useData();
  const events = useMemo(() => getVisibleEvents(data, 'all'), [data]);
  const evo = useMemo(() => computeArtistEvolution(data, events), [data, events]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="ytm-section-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="ytm-section-eyebrow">Monthly Taste Shifts</div>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 28 }}>
            Artist Evolution &amp; Rabbit Holes
          </h1>
        </div>
      </div>

      <div className="ytm-panel" style={{ padding: 20 }}>
        <div className="ytm-section-eyebrow" style={{ marginBottom: 10 }}>
          Top 6 Artists Monthly Trajectory (Click an artist chip to isolate)
        </div>
        <EvolutionChart months={evo.months} series={evo.series} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
        <div className="ytm-panel" style={{ padding: 18 }}>
          <div className="ytm-section-eyebrow">Rabbit Hole Surges</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
            {evo.surges.map((s) => (
              <button
                key={s.artist.artistId}
                type="button"
                onClick={() => onNavigate({ page: 'artist-detail', id: s.artist.artistId })}
                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 8, borderRadius: 8, background: 'var(--bg-elevated)', border: 'none', textAlign: 'left' }}
              >
                <Artwork src={s.artist.avatarUrl} alt={getDisplayArtistName(s.artist)} size={42} variant="circle" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="truncate" style={{ fontWeight: 600 }}>{getDisplayArtistName(s.artist)}</div>
                  <div className="tabular" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {formatDurationCompact(s.recentMs)} recent • <strong style={{ color: 'var(--status-active)' }}>{s.multiplier}× surge</strong>
                  </div>
                </div>
                <Sparkles size={16} color="var(--accent-primary)" />
              </button>
            ))}
          </div>
        </div>

        <div className="ytm-panel" style={{ padding: 18 }}>
          <div className="ytm-section-eyebrow">Faded Favorites</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
            {evo.faded.map((f) => (
              <button
                key={f.artist.artistId}
                type="button"
                onClick={() => onNavigate({ page: 'artist-detail', id: f.artist.artistId })}
                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 8, borderRadius: 8, background: 'var(--bg-elevated)', border: 'none', textAlign: 'left' }}
              >
                <Artwork src={f.artist.avatarUrl} alt={getDisplayArtistName(f.artist)} size={42} variant="circle" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="truncate" style={{ fontWeight: 600 }}>{getDisplayArtistName(f.artist)}</div>
                  <div className="tabular" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    Peak {formatDurationCompact(f.peakMs)}/mo • -{f.dropPercent}% recently
                  </div>
                </div>
              </button>
            ))}
            {evo.faded.length === 0 && (
              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>No faded favorites detected yet.</div>
            )}
          </div>
        </div>
      </div>

      <div className="ytm-panel" style={{ padding: 18 }}>
        <div className="ytm-section-eyebrow" style={{ marginBottom: 10 }}>Top Artist by Month</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 10 }}>
          {evo.topArtistByMonth.slice(0, 12).map((row) =>
            row.artist ? (
              <button
                key={row.month}
                type="button"
                onClick={() => onNavigate({ page: 'artist-detail', id: row.artist!.artistId })}
                style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 10, borderRadius: 8, background: 'var(--bg-elevated)', border: 'none', textAlign: 'left' }}
              >
                <Artwork src={row.artist.avatarUrl} alt={getDisplayArtistName(row.artist)} size={36} variant="circle" />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{formatMonthLabel(row.month)}</div>
                  <div className="truncate" style={{ fontWeight: 600, fontSize: 13 }}>{getDisplayArtistName(row.artist)}</div>
                  <div className="tabular" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{formatDurationCompact(row.ms)}</div>
                </div>
              </button>
            ) : null,
          )}
        </div>
      </div>
    </div>
  );
};
