import React, { useMemo } from 'react';
import { ArrowRight, Compass, Disc3, Sparkles } from 'lucide-react';
import { Clock24Chart } from '../../components/charts/Clock24Chart';
import { TrendChart } from '../../components/charts/TrendChart';
import { Artwork } from '../../components/common/Artwork';
import { ChipBar } from '../../components/common/ChipBar';
import { EqualizerBars } from '../../components/common/StatusBadge';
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
    () => computeTrackRankings(data, visibleEvents),
    [data, visibleEvents],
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
  const maxTrackMs = Math.max(1, topTrack?.totalListenedMs ?? 1);
  const [palA, palB] = topTrack?.track.palette ?? ['#ff2e6e', '#8b5cf6'];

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
      .slice(0, 5)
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {/* Top Period Strip */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <ChipBar
          options={PERIOD_OPTIONS}
          value={period}
          onChange={onPeriodChange}
          ariaLabel="Select overview time period"
        />
        <span className="ytm-chip tabular" style={{ cursor: 'default' }}>
          {dateRangeLabel}
        </span>
      </div>

      {/* Studio Editorial Bento Hero Mosaic */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: 18,
          alignItems: 'stretch',
        }}
      >
        {/* Main Music Era Card */}
        <div
          className="ytm-panel ytm-animate-enter"
          data-glass-sheen="true"
          style={{
            padding: 24,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 18,
          }}
        >
          <div>
            <div className="ytm-section-eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <EqualizerBars color="var(--accent-primary)" />
              <span>Listening Summary • {PERIOD_OPTIONS.find((o) => o.value === period)?.label}</span>
            </div>
            <div
              className="tabular"
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(36px, 4.2vw, 52px)',
                fontWeight: 700,
                letterSpacing: '-0.03em',
                lineHeight: 1.04,
                marginTop: 8,
                background: 'linear-gradient(135deg, var(--text-primary) 28%, var(--accent-primary) 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {formatHoursMinutesLong(totalMs)}
            </div>
            <div
              className="tabular"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px 16px',
                marginTop: 12,
                color: 'var(--text-secondary)',
                fontSize: 13.5,
              }}
            >
              <span><strong style={{ color: 'var(--text-primary)' }}>{formatNumber(qualifiedPlays)}</strong> plays</span>
              <span><strong style={{ color: 'var(--text-primary)' }}>{formatNumber(uniqueTracks)}</strong> tracks</span>
              <span><strong style={{ color: 'var(--text-primary)' }}>{streaks.currentStreak}d</strong> streak</span>
            </div>
          </div>

          <div
            className="ytm-glass-well"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: 10,
              padding: '12px 14px',
            }}
          >
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Peak Hour</div>
              <div className="tabular" style={{ fontWeight: 600, fontSize: 14, marginTop: 2 }}>
                {formatHourLabel(hourly.peakHour)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Best Streak</div>
              <div className="tabular" style={{ fontWeight: 600, fontSize: 14, marginTop: 2 }}>
                {streaks.longestStreak} {streaks.longestStreak === 1 ? 'day' : 'days'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Vibe Mode</div>
              <div className="truncate" style={{ fontWeight: 600, fontSize: 14, marginTop: 2 }}>
                {hourly.persona}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <button
              type="button"
              className="ytm-pill-btn ytm-pill-btn--accent"
              onClick={() => onNavigate({ page: 'wrapped' })}
            >
              <Sparkles size={15} />
              <span>Play Wrapped Story</span>
            </button>
            <button
              type="button"
              className="ytm-pill-btn ytm-pill-btn--secondary"
              onClick={() => onNavigate({ page: 'vibe', tab: 'trends' })}
            >
              <span>Explore Listening Vibe</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>

        {/* #1 Anthem Featured Vinyl Card */}
        {topTrack && (
          <button
            type="button"
            onClick={() => onNavigate({ page: 'track-detail', id: topTrack.track.trackId })}
            className="ytm-panel ytm-animate-enter ytm-stagger-1"
            data-glass-sheen="true"
            style={{
              padding: 22,
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 16,
              overflow: 'hidden',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="ytm-section-eyebrow" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Disc3 size={14} color="var(--accent-primary)" />
                <span>Your #1 Anthem</span>
              </span>
              <span className="ytm-chip ytm-chip--active tabular" style={{ height: 24, fontSize: 11.5 }}>
                {topTrack.qualifiedPlays} plays
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
              <div
                style={{
                  borderRadius: 16,
                  padding: 2,
                  background: `linear-gradient(135deg, ${palA}, ${palB})`,
                  boxShadow: `0 14px 36px ${palA}44`,
                  flexShrink: 0,
                }}
              >
                <Artwork src={topTrack.track.artworkUrl} alt={getDisplayTrackTitle(topTrack.track)} size={96} variant="card" />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, lineHeight: 1.15 }}>
                  {getDisplayTrackTitle(topTrack.track)}
                </div>
                <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
                  {topTrack.artists.map(getDisplayArtistName).join(', ')}
                </div>
                <div className="tabular" style={{ fontSize: 12.5, color: 'var(--accent-primary)', fontWeight: 600, marginTop: 8 }}>
                  {formatDurationCompact(topTrack.totalListenedMs)} played
                </div>
              </div>
            </div>

            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Album: <strong style={{ color: 'var(--text-primary)' }}>{topTrack.album ? getDisplayAlbumTitle(topTrack.album) : 'Single'}</strong>
            </div>
          </button>
        )}

        {/* Right Spotlight Trio: #1 Artist + #1 Album + Discovery Split */}
        <div
          className="ytm-panel ytm-animate-enter ytm-stagger-2"
          data-glass-sheen="true"
          style={{ padding: 20, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}
        >
          <div className="ytm-section-eyebrow" style={{ marginBottom: 0 }}>Top Leaders &amp; Balance</div>

          {topArtist && (
            <button
              type="button"
              onClick={() => onNavigate({ page: 'artist-detail', id: topArtist.artist.artistId })}
              className="ytm-glass-well"
              style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 12px', textAlign: 'left' }}
            >
              <Artwork src={topArtist.artist.avatarUrl} alt={getDisplayArtistName(topArtist.artist)} size={44} variant="circle" />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>#1 Artist</div>
                <div className="truncate" style={{ fontWeight: 600, fontSize: 14.5 }}>
                  {getDisplayArtistName(topArtist.artist)}
                </div>
              </div>
              <div className="tabular" style={{ textAlign: 'right', fontSize: 12 }}>
                <div style={{ fontWeight: 600 }}>{formatDurationCompact(topArtist.totalListenedMs)}</div>
                <div style={{ color: 'var(--text-muted)' }}>{topArtist.sharePercent.toFixed(0)}% share</div>
              </div>
            </button>
          )}

          {topAlbum && (
            <button
              type="button"
              onClick={() => onNavigate({ page: 'album-detail', id: topAlbum.album.albumId })}
              className="ytm-glass-well"
              style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 12px', textAlign: 'left' }}
            >
              <Artwork src={topAlbum.album.artworkUrl} alt={getDisplayAlbumTitle(topAlbum.album)} size={44} variant="square" />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>#1 Album</div>
                <div className="truncate" style={{ fontWeight: 600, fontSize: 14.5 }}>
                  {getDisplayAlbumTitle(topAlbum.album)}
                </div>
              </div>
              <div className="tabular" style={{ textAlign: 'right', fontSize: 12 }}>
                <div style={{ fontWeight: 600 }}>{formatDurationCompact(topAlbum.totalListenedMs)}</div>
                <div style={{ color: 'var(--text-muted)' }}>{topAlbum.qualifiedPlays} plays</div>
              </div>
            </button>
          )}

          {/* Discovery vs Comfort Split Strip */}
          <button
            type="button"
            onClick={() => onNavigate({ page: 'vibe', tab: 'discovery' })}
            className="ytm-glass-well"
            style={{ padding: '10px 12px', textAlign: 'left' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 6 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
                <Compass size={13} color="var(--chart-secondary)" />
                <span>Discovery {discovery.discoveryPercent.toFixed(0)}%</span>
              </span>
              <span style={{ color: 'var(--text-secondary)' }}>Comfort {discovery.comfortPercent.toFixed(0)}%</span>
            </div>
            <div style={{ height: 6, borderRadius: 9999, background: 'var(--chip-bg)', overflow: 'hidden', display: 'flex' }}>
              <div style={{ width: `${discovery.discoveryPercent}%`, background: 'var(--chart-secondary)' }} />
              <div style={{ flex: 1, background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))' }} />
            </div>
          </button>
        </div>
      </section>

      {/* Proportional Glass Podium Cards: Heavy Rotation */}
      <section>
        <div className="ytm-section-header">
          <div>
            <div className="ytm-section-eyebrow">Heavy Rotation</div>
            <h2 className="ytm-section-title">Most Played Songs</h2>
          </div>
          <button
            type="button"
            className="ytm-pill-btn ytm-pill-btn--secondary"
            style={{ height: 32, padding: '0 14px', fontSize: 12 }}
            onClick={() => onNavigate({ page: 'top-music', tab: 'tracks' })}
          >
            View All Songs →
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 12 }}>
          {trackRankings.slice(0, 8).map((item, idx) => {
            const shareWidth = Math.max(14, Math.round((item.totalListenedMs / maxTrackMs) * 100));
            return (
              <button
                key={item.track.trackId}
                type="button"
                onClick={() => onNavigate({ page: 'track-detail', id: item.track.trackId })}
                className="ytm-panel"
                data-glass-sheen="true"
                style={{
                  position: 'relative',
                  overflow: 'hidden',
                  padding: '12px 14px',
                  borderRadius: 18,
                  textAlign: 'left',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: `${shareWidth}%`,
                    background:
                      idx === 0
                        ? 'linear-gradient(90deg, rgba(255,46,110,0.16), transparent)'
                        : 'linear-gradient(90deg, rgba(255,255,255,0.06), transparent)',
                    pointerEvents: 'none',
                    zIndex: -1,
                  }}
                />
                <span
                  className="tabular"
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 700,
                    fontSize: 15,
                    width: 22,
                    color: idx === 0 ? 'var(--accent-primary)' : 'var(--text-muted)',
                  }}
                >
                  {idx + 1}
                </span>
                <Artwork src={item.track.artworkUrl} alt={getDisplayTrackTitle(item.track)} size={48} variant="square" />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="truncate" style={{ fontWeight: 600, fontSize: 14.5 }}>
                    {getDisplayTrackTitle(item.track)}
                  </div>
                  <div className="truncate" style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                    {item.artists.map(getDisplayArtistName).join(', ')}
                  </div>
                </div>
                <div className="tabular" style={{ textAlign: 'right', fontSize: 12.5, flexShrink: 0 }}>
                  <div style={{ fontWeight: 600 }}>{formatDurationCompact(item.totalListenedMs)}</div>
                  <div style={{ color: 'var(--text-muted)' }}>{item.qualifiedPlays} plays</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Dual Bento Charts: Trend + 24h Clock */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: 18,
        }}
      >
        <div className="ytm-panel" data-glass-sheen="true" style={{ padding: 20 }}>
          <div className="ytm-section-header" style={{ marginBottom: 10 }}>
            <div>
              <div className="ytm-section-eyebrow">Momentum</div>
              <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 18 }}>
                Listening Trend
              </h3>
            </div>
            <button
              type="button"
              className="ytm-link-btn"
              style={{ fontSize: 13, color: 'var(--text-secondary)' }}
              onClick={() => onNavigate({ page: 'vibe', tab: 'trends' })}
            >
              Details →
            </button>
          </div>
          <TrendChart data={trendData} metric="ms" mode={period === 'today' ? 'bar' : 'area'} height={210} />
        </div>

        <div className="ytm-panel" data-glass-sheen="true" style={{ padding: 20 }}>
          <div className="ytm-section-header" style={{ marginBottom: 8 }}>
            <div>
              <div className="ytm-section-eyebrow">Sound Rhythm</div>
              <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 18 }}>
                {hourly.persona}
              </h3>
            </div>
            <button
              type="button"
              className="ytm-link-btn"
              style={{ fontSize: 13, color: 'var(--text-secondary)' }}
              onClick={() => onNavigate({ page: 'vibe', tab: 'time-of-day' })}
            >
              Full Clock →
            </button>
          </div>
          <Clock24Chart hourlyMs={hourly.hourlyMs} hourlyPlays={hourly.hourlyPlays} size={236} />
        </div>
      </section>

      {/* Top Artists Horizontal Bento Cards */}
      <section>
        <div className="ytm-section-header">
          <div>
            <div className="ytm-section-eyebrow">Artist Orbit</div>
            <h2 className="ytm-section-title">Top Artists</h2>
          </div>
          <button
            type="button"
            className="ytm-pill-btn ytm-pill-btn--secondary"
            style={{ height: 32, padding: '0 14px', fontSize: 12 }}
            onClick={() => onNavigate({ page: 'top-music', tab: 'artists' })}
          >
            See All Artists →
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(195px, 1fr))', gap: 12 }}>
          {artistRankings.slice(0, 6).map((item, idx) => (
            <button
              key={item.artist.artistId}
              type="button"
              onClick={() => onNavigate({ page: 'artist-detail', id: item.artist.artistId })}
              className="ytm-panel"
              data-glass-sheen="true"
              style={{
                padding: 16,
                borderRadius: 20,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: 10,
              }}
            >
              <Artwork src={item.artist.avatarUrl} alt={getDisplayArtistName(item.artist)} size={78} variant="circle" />
              <div style={{ width: '100%' }}>
                <div className="truncate" style={{ fontWeight: 700, fontSize: 14.5 }}>
                  {idx + 1}. {getDisplayArtistName(item.artist)}
                </div>
                <div className="tabular" style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {formatDurationCompact(item.totalListenedMs)} • {item.qualifiedPlays} plays
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Recent Activity */}
      <section>
        <div className="ytm-section-header">
          <div>
            <div className="ytm-section-eyebrow">Live Feed</div>
            <h2 className="ytm-section-title">Latest Captures</h2>
          </div>
          <button
            type="button"
            className="ytm-pill-btn ytm-pill-btn--secondary"
            style={{ height: 32, padding: '0 14px', fontSize: 12 }}
            onClick={() => onNavigate({ page: 'top-music', tab: 'history' })}
          >
            Full History →
          </button>
        </div>

        <div className="ytm-panel" style={{ padding: '6px 8px' }}>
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
    </div>
  );
};
