import React, { useMemo } from 'react';
import { ArrowRight, Flame, Play, Sparkles } from 'lucide-react';
import { Clock24Chart } from '../../components/charts/Clock24Chart';
import { TrendChart } from '../../components/charts/TrendChart';
import { Artwork } from '../../components/common/Artwork';
import { ChipBar } from '../../components/common/ChipBar';
import { MediaCard } from '../../components/common/MediaCard';
import { TrackRow } from '../../components/common/TrackRow';
import {
  computeAlbumRankings,
  computeArtistRankings,
  computeDiscoveryMetrics,
  computeHourlyDistribution,
  computeStreaks,
  computeTrackRankings,
  getPeriodRange,
  getVisibleEvents,
} from '../../data/analyticsSelectors';
import { useData } from '../../data/dataProvider';
import type { DashboardRoute, TimePeriod } from '../../types/domain';
import {
  formatDurationCompact,
  formatHourLabel,
  formatHoursMinutesLong,
  formatNumber,
  getDisplayAlbumTitle,
  getDisplayArtistName,
  getDisplayTrackTitle,
} from '../../utils/format';

const PERIOD_OPTIONS: Array<{ value: TimePeriod; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'year', label: 'This Year' },
  { value: 'all', label: 'All-Time' },
];

export const OverviewPage: React.FC<{
  period: TimePeriod;
  onPeriodChange: (p: TimePeriod) => void;
  onNavigate: (route: DashboardRoute) => void;
}> = ({ period, onPeriodChange, onNavigate }) => {
  const data = useData();
  const { dateRangeLabel } = getPeriodRange(period, data.settings.weekStart);

  const visibleEvents = useMemo(() => getVisibleEvents(data, period), [data, period]);
  const trackRankings = useMemo(
    () => computeTrackRankings(data, visibleEvents, period),
    [data, visibleEvents, period],
  );
  const artistRankings = useMemo(
    () => computeArtistRankings(data, trackRankings),
    [data, trackRankings],
  );
  const albumRankings = useMemo(
    () => computeAlbumRankings(data, trackRankings),
    [data, trackRankings],
  );
  const hourly = useMemo(() => computeHourlyDistribution(visibleEvents), [visibleEvents]);
  const discovery = useMemo(() => computeDiscoveryMetrics(data, visibleEvents), [data, visibleEvents]);
  const streaks = useMemo(() => computeStreaks(getVisibleEvents(data, 'all')), [data]);

  const totalMs = visibleEvents.reduce(
    (acc, e) => acc + (e.isQualifiedPlay || data.settings.includePartialTimeInTotals ? e.actualListenedMs : 0),
    0,
  );
  const qualifiedPlays = visibleEvents.filter((e) => e.isQualifiedPlay).length;
  const uniqueTracks = trackRankings.filter((t) => t.qualifiedPlays > 0).length;

  const topTrack = trackRankings[0] ?? null;
  const topArtist = artistRankings[0] ?? null;
  const topAlbum = albumRankings[0] ?? null;

  // Build trend points over visible events (daily buckets, or hourly buckets if Today)
  const trendData = useMemo(() => {
    if (period === 'today') {
      return hourly.hourlyMs.map((ms, h) => ({
        key: String(h),
        label: formatHourLabel(h),
        ms,
        plays: hourly.hourlyPlays[h] ?? 0,
      }));
    }
    const dayMap = new Map<string, { ms: number; plays: number }>();
    for (const ev of visibleEvents) {
      const cur = dayMap.get(ev.localDate) ?? { ms: 0, plays: 0 };
      cur.ms += ev.actualListenedMs;
      if (ev.isQualifiedPlay) cur.plays += 1;
      dayMap.set(ev.localDate, cur);
    }
    const sortedKeys = Array.from(dayMap.keys()).sort();
    const slice = period === 'all' ? sortedKeys.slice(-45) : sortedKeys.slice(-30);
    return slice.map((k) => {
      const bucket = dayMap.get(k);
      return {
        key: k,
        label: k.slice(5),
        ms: bucket?.ms ?? 0,
        plays: bucket?.plays ?? 0,
      };
    });
  }, [period, visibleEvents, hourly]);

  const recentEvents = useMemo(() => {
    const trackMap = new Map(data.tracks.map((t) => [t.trackId, t]));
    const artistMap = new Map(data.artists.map((a) => [a.artistId, a]));
    const albumMap = new Map(data.albums.map((a) => [a.albumId, a]));
    return [...visibleEvents]
      .sort((a, b) => b.startedAt - a.startedAt)
      .slice(0, 6)
      .map((ev) => {
        const track = trackMap.get(ev.trackId)!;
        return {
          event: ev,
          track,
          artists: track.artistIds.map((aid) => artistMap.get(aid)!).filter(Boolean),
          album: track.albumId ? (albumMap.get(track.albumId) ?? null) : null,
        };
      });
  }, [visibleEvents, data.tracks, data.artists, data.albums]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      {/* Filter Chip Strip (Native YTM Signature) */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <ChipBar
          options={PERIOD_OPTIONS}
          value={period}
          onChange={onPeriodChange}
          ariaLabel="Select overview time period"
        />
        <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{dateRangeLabel}</span>
      </div>

      {/* Asymmetric Hero Section: Listening Pulse + Top Podium */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 20,
          alignItems: 'stretch',
        }}
      >
        <div
          className="ytm-panel"
          style={{
            padding: 24,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 20,
          }}
        >
          <div>
            <div className="ytm-section-eyebrow">Listening Summary • {PERIOD_OPTIONS.find((o) => o.value === period)?.label}</div>
            <div
              className="tabular"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(34px, 4vw, 48px)',
                fontWeight: 700,
                letterSpacing: '-0.03em',
                lineHeight: 1.05,
                marginTop: 6,
              }}
            >
              {formatHoursMinutesLong(totalMs)}
            </div>
            <div
              className="tabular"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px 18px',
                marginTop: 12,
                color: 'var(--text-secondary)',
                fontSize: 14,
              }}
            >
              <span><strong style={{ color: 'var(--text-primary)' }}>{formatNumber(qualifiedPlays)}</strong> {qualifiedPlays === 1 ? 'track' : 'tracks'} played</span>
              <span><strong style={{ color: 'var(--text-primary)' }}>{formatNumber(uniqueTracks)}</strong> unique tracks</span>
              <span>
                <strong style={{ color: 'var(--text-primary)' }}>{streaks.currentStreak}d</strong> current streak
              </span>
              <span>
                <strong style={{ color: 'var(--text-primary)' }}>{discovery.discoveryPercent.toFixed(0)}%</strong> discovery
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: 10,
              padding: '12px 14px',
              borderRadius: 10,
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Peak Hour</div>
              <div className="tabular" style={{ fontWeight: 600, fontSize: 14, marginTop: 2 }}>
                {formatHourLabel(hourly.peakHour)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Longest Streak</div>
              <div className="tabular" style={{ fontWeight: 600, fontSize: 14, marginTop: 2 }}>
                {streaks.longestStreak} {streaks.longestStreak === 1 ? 'day' : 'days'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Top Listener Mode</div>
              <div className="truncate" style={{ fontWeight: 600, fontSize: 14, marginTop: 2 }}>
                {hourly.persona}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <button
              type="button"
              className="ytm-pill-btn ytm-pill-btn--primary"
              onClick={() => onNavigate({ page: 'wrapped' })}
            >
              <Sparkles size={15} />
              <span>Play Wrapped Story</span>
            </button>
            <button
              type="button"
              className="ytm-pill-btn ytm-pill-btn--secondary"
              onClick={() => onNavigate({ page: 'trends' })}
            >
              <span>Explore Trends</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>

        {/* #1 Artist / #1 Track / #1 Album Spotlight Stack */}
        <div className="ytm-panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="ytm-section-eyebrow" style={{ marginBottom: 2 }}>Top Highlights</div>

          {topArtist && (
            <button
              type="button"
              onClick={() => onNavigate({ page: 'artist-detail', id: topArtist.artist.artistId })}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '8px 10px',
                borderRadius: 10,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                textAlign: 'left',
              }}
            >
              <Artwork
                src={topArtist.artist.avatarUrl}
                alt={getDisplayArtistName(topArtist.artist)}
                size={48}
                variant="circle"
              />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 500 }}>#1 Artist</div>
                <div className="truncate" style={{ fontWeight: 600, fontSize: 15 }}>
                  {getDisplayArtistName(topArtist.artist)}
                </div>
              </div>
              <div className="tabular" style={{ textAlign: 'right', fontSize: 13 }}>
                <div style={{ fontWeight: 600 }}>{formatDurationCompact(topArtist.totalListenedMs)}</div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{topArtist.qualifiedPlays} {topArtist.qualifiedPlays === 1 ? 'play' : 'plays'}</div>
              </div>
            </button>
          )}

          {topTrack && (
            <button
              type="button"
              onClick={() => onNavigate({ page: 'track-detail', id: topTrack.track.trackId })}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '8px 10px',
                borderRadius: 10,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                textAlign: 'left',
              }}
            >
              <Artwork
                src={topTrack.track.artworkUrl}
                alt={getDisplayTrackTitle(topTrack.track)}
                size={48}
                variant="square"
              />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 500 }}>#1 Track</div>
                <div className="truncate" style={{ fontWeight: 600, fontSize: 15 }}>
                  {getDisplayTrackTitle(topTrack.track)}
                </div>
                <div className="truncate" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {topTrack.artists.map(getDisplayArtistName).join(', ')}
                </div>
              </div>
              <div className="tabular" style={{ textAlign: 'right', fontSize: 13 }}>
                <div style={{ fontWeight: 600 }}>{formatDurationCompact(topTrack.totalListenedMs)}</div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{topTrack.qualifiedPlays} {topTrack.qualifiedPlays === 1 ? 'play' : 'plays'}</div>
              </div>
            </button>
          )}

          {topAlbum && (
            <button
              type="button"
              onClick={() => onNavigate({ page: 'album-detail', id: topAlbum.album.albumId })}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: '8px 10px',
                borderRadius: 10,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-subtle)',
                textAlign: 'left',
              }}
            >
              <Artwork
                src={topAlbum.album.artworkUrl}
                alt={getDisplayAlbumTitle(topAlbum.album)}
                size={48}
                variant="square"
              />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 500 }}>#1 Album</div>
                <div className="truncate" style={{ fontWeight: 600, fontSize: 15 }}>
                  {getDisplayAlbumTitle(topAlbum.album)}
                </div>
                <div className="truncate" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {topAlbum.primaryArtist ? getDisplayArtistName(topAlbum.primaryArtist) : 'Various'}
                </div>
              </div>
              <div className="tabular" style={{ textAlign: 'right', fontSize: 13 }}>
                <div style={{ fontWeight: 600 }}>{formatDurationCompact(topAlbum.totalListenedMs)}</div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{topAlbum.qualifiedPlays} {topAlbum.qualifiedPlays === 1 ? 'play' : 'plays'}</div>
              </div>
            </button>
          )}
        </div>
      </section>

      {/* YTM-Style Quick Picks Dense Multi-Column Track Grid */}
      <section>
        <div className="ytm-section-header">
          <div>
            <div className="ytm-section-eyebrow">Most Played</div>
            <h2 className="ytm-section-title">Top Tracks</h2>
          </div>
          <button
            type="button"
            className="ytm-pill-btn ytm-pill-btn--outline"
            style={{ height: 32, padding: '0 14px', fontSize: 12 }}
            onClick={() => onNavigate({ page: 'top-tracks' })}
          >
            See all
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '6px 16px',
          }}
        >
          {trackRankings.slice(0, 12).map((item, idx) => (
            <button
              key={item.track.trackId}
              type="button"
              onClick={() => onNavigate({ page: 'track-detail', id: item.track.trackId })}
              className="ytm-track-row"
              style={{
                gridTemplateColumns: '22px 44px minmax(0, 1fr) auto',
                borderBottom: 'none',
                textAlign: 'left',
                background: 'transparent',
                border: 'none',
                width: '100%',
              }}
            >
              <span className="ytm-track-row__rank tabular">{idx + 1}</span>
              <span className="ytm-track-row__thumb" style={{ width: 44, height: 44 }}>
                <img
                  src={item.track.artworkUrl}
                  alt={getDisplayTrackTitle(item.track)}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
                <span className="ytm-track-row__overlay" aria-hidden="true">
                  <Play size={15} fill="currentColor" />
                </span>
              </span>
              <span style={{ minWidth: 0 }}>
                <span className="truncate" style={{ display: 'block', fontWeight: 500, fontSize: 14, color: 'var(--text-primary)' }}>
                  {getDisplayTrackTitle(item.track)}
                </span>
                <span className="truncate" style={{ display: 'block', fontSize: 12, color: 'var(--text-secondary)' }}>
                  {item.artists.map(getDisplayArtistName).join(', ')}
                </span>
              </span>
              <span className="tabular" style={{ textAlign: 'right', fontSize: 12, color: 'var(--text-secondary)' }}>
                <span style={{ display: 'block', color: 'var(--text-primary)', fontWeight: 500 }}>
                  {formatDurationCompact(item.totalListenedMs)}
                </span>
                <span>{item.qualifiedPlays}×</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Top Artists Circular Shelf (Native YTM Circular Portraits) */}
      <section>
        <div className="ytm-section-header">
          <div>
            <div className="ytm-section-eyebrow">Your Rotation</div>
            <h2 className="ytm-section-title">Top Artists</h2>
          </div>
          <button
            type="button"
            className="ytm-pill-btn ytm-pill-btn--outline"
            style={{ height: 32, padding: '0 14px', fontSize: 12 }}
            onClick={() => onNavigate({ page: 'top-artists' })}
          >
            See all
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(156px, 1fr))',
            gap: 12,
          }}
        >
          {artistRankings.slice(0, 6).map((item) => (
            <MediaCard
              key={item.artist.artistId}
              variant="artist"
              title={getDisplayArtistName(item.artist)}
              subtitle={`${formatDurationCompact(item.totalListenedMs)} • ${item.qualifiedPlays} plays`}
              artworkUrl={item.artist.avatarUrl}
              onClick={() => onNavigate({ page: 'artist-detail', id: item.artist.artistId })}
            />
          ))}
        </div>
      </section>

      {/* Asymmetric Trends + 24h Clock Row */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 20,
        }}
      >
        <div className="ytm-panel" style={{ padding: 20 }}>
          <div className="ytm-section-header" style={{ marginBottom: 10 }}>
            <div>
              <div className="ytm-section-eyebrow">Pulse</div>
              <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 18 }}>
                Listening Trend
              </h3>
            </div>
            <button
              type="button"
              className="ytm-link-btn"
              style={{ fontSize: 13, color: 'var(--text-secondary)' }}
              onClick={() => onNavigate({ page: 'trends' })}
            >
              Details →
            </button>
          </div>
          <TrendChart data={trendData} metric="ms" mode={period === 'today' ? 'bar' : 'area'} height={210} />
        </div>

        <div className="ytm-panel" style={{ padding: 20 }}>
          <div className="ytm-section-header" style={{ marginBottom: 8 }}>
            <div>
              <div className="ytm-section-eyebrow">Time of Day</div>
              <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 18 }}>
                {hourly.persona}
              </h3>
            </div>
            <button
              type="button"
              className="ytm-link-btn"
              style={{ fontSize: 13, color: 'var(--text-secondary)' }}
              onClick={() => onNavigate({ page: 'time-of-day' })}
            >
              Full Clock →
            </button>
          </div>
          <Clock24Chart hourlyMs={hourly.hourlyMs} hourlyPlays={hourly.hourlyPlays} size={236} />
        </div>
      </section>

      {/* Top Albums Square Shelf */}
      <section>
        <div className="ytm-section-header">
          <div>
            <div className="ytm-section-eyebrow">Records on Repeat</div>
            <h2 className="ytm-section-title">Top Albums</h2>
          </div>
          <button
            type="button"
            className="ytm-pill-btn ytm-pill-btn--outline"
            style={{ height: 32, padding: '0 14px', fontSize: 12 }}
            onClick={() => onNavigate({ page: 'top-albums' })}
          >
            See all
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(168px, 1fr))',
            gap: 12,
          }}
        >
          {albumRankings.slice(0, 6).map((item) => (
            <MediaCard
              key={item.album.albumId}
              variant="album"
              title={getDisplayAlbumTitle(item.album)}
              subtitle={`${item.primaryArtist ? getDisplayArtistName(item.primaryArtist) : ''} • ${formatDurationCompact(item.totalListenedMs)}`}
              artworkUrl={item.album.artworkUrl}
              badgeText={`${item.qualifiedPlays} plays`}
              onClick={() => onNavigate({ page: 'album-detail', id: item.album.albumId })}
            />
          ))}
        </div>
      </section>

      {/* Recent Activity */}
      <section>
        <div className="ytm-section-header">
          <div>
            <div className="ytm-section-eyebrow">Recent Activity</div>
            <h2 className="ytm-section-title">Latest Captures</h2>
          </div>
          <button
            type="button"
            className="ytm-pill-btn ytm-pill-btn--outline"
            style={{ height: 32, padding: '0 14px', fontSize: 12 }}
            onClick={() => onNavigate({ page: 'history' })}
          >
            Full History
          </button>
        </div>

        <div className="ytm-panel" style={{ padding: '4px 6px' }}>
          {recentEvents.map(({ event, track, artists, album }) => (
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
              onInspectAlbum={(id) => onNavigate({ page: 'album-detail', id })}
            />
          ))}
          {recentEvents.length === 0 && (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-secondary)' }}>
              No listening captures in this period yet.
            </div>
          )}
        </div>
      </section>

      {/* Quick Spotlight Callout: Obsession & Rabbit Holes */}
      {topTrack && topTrack.obsessionScore >= 50 && (
        <section
          className="ytm-panel"
          style={{
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: 'var(--accent-soft)',
                color: 'var(--accent-primary)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Flame size={20} />
            </span>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>
                Obsession Alert: {getDisplayTrackTitle(topTrack.track)} scored {topTrack.obsessionScore}/100
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                Max consecutive streak: {topTrack.obsessionBreakdown.maxConsecutiveStreak}× •{' '}
                {topTrack.obsessionBreakdown.peak7DayPlays} plays in peak burst window
              </div>
            </div>
          </div>
          <button
            type="button"
            className="ytm-pill-btn ytm-pill-btn--secondary"
            onClick={() => onNavigate({ page: 'obsession' })}
          >
            Inspect Obsession Analytics
          </button>
        </section>
      )}
    </div>
  );
};
