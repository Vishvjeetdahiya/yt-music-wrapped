import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Disc3,
  Download,
  Flame,
  Pause,
  Play,
  Receipt,
  Sparkles,
} from 'lucide-react';
import { Clock24Chart } from '../../components/charts/Clock24Chart';
import { Artwork } from '../../components/common/Artwork';
import { ChipBar } from '../../components/common/ChipBar';
import { EqualizerBars } from '../../components/common/StatusBadge';
import {
  computeArtistRankings,
  computeDiscoveryMetrics,
  computeHourlyDistribution,
  computeSessions,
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
  getDisplayArtistName,
  getDisplayTrackTitle,
} from '../../utils/format';
import { renderReceiptCardCanvas, renderWrappedCardCanvas } from '../export/cardRenderer';

const PERIOD_OPTIONS: Array<{ value: TimePeriod; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'year', label: 'This Year' },
  { value: 'all', label: 'All-Time' },
];

const SLIDE_COUNT = 7;

export const WrappedPage: React.FC<{
  period: TimePeriod;
  onPeriodChange: (p: TimePeriod) => void;
  onNavigate: (route: DashboardRoute) => void;
}> = ({ period, onPeriodChange, onNavigate }) => {
  const data = useData();
  const [slide, setSlide] = useState(0);
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [cardType, setCardType] = useState<'wrapped' | 'receipt'>('wrapped');
  const [receiptStyle, setReceiptStyle] = useState<'paper' | 'dark'>('paper');
  const [aspect, setAspect] = useState<'story' | 'feed'>('story');
  const [showWatermark, setShowWatermark] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const range = getPeriodRange(period, data.settings.weekStart);
  const events = useMemo(() => getVisibleEvents(data, period), [data, period]);
  const topTracks = useMemo(() => computeTrackRankings(data, events), [data, events]);
  const topArtists = useMemo(() => computeArtistRankings(data, topTracks), [data, topTracks]);
  const hourly = useMemo(() => computeHourlyDistribution(events), [events]);
  const discovery = useMemo(() => computeDiscoveryMetrics(data, events), [data, events]);
  const sessions = useMemo(
    () => computeSessions(events, data.settings.sessionGapMinutes),
    [events, data.settings.sessionGapMinutes],
  );
  const streaks = useMemo(() => computeStreaks(events), [events]);

  const totalMs = events.reduce((acc, e) => acc + e.actualListenedMs, 0);
  const qualifiedPlays = events.filter((e) => e.isQualifiedPlay).length;
  const topTrack = topTracks[0] ?? null;
  const topArtist = topArtists[0] ?? null;
  const longestSession = useMemo(
    () => [...sessions].sort((a, b) => b.totalListenedMs - a.totalListenedMs)[0] ?? null,
    [sessions],
  );

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setSlide((s) => Math.min(SLIDE_COUNT - 1, s + 1));
      if (e.key === 'ArrowLeft') setSlide((s) => Math.max(0, s - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Optional auto-advance
  useEffect(() => {
    if (!autoAdvance || slide >= SLIDE_COUNT - 1) return;
    const id = window.setInterval(() => {
      setSlide((s) => (s < SLIDE_COUNT - 1 ? s + 1 : s));
    }, 5500);
    return () => window.clearInterval(id);
  }, [autoAdvance, slide]);

  // Live Canvas 2D shareable card on slide 6
  useEffect(() => {
    if (slide !== 6 || !canvasRef.current) return;
    const payload = {
      periodLabel: range.label,
      dateRangeLabel: range.dateRangeLabel,
      totalMs,
      qualifiedPlays,
      uniqueTracks: topTracks.length,
      uniqueArtists: topArtists.length,
      peakHour: hourly.peakHour,
      longestStreak: streaks.longestStreak,
      discoveryPercent: discovery.discoveryPercent,
      topTracks,
      topArtists,
      showWatermark,
    };
    if (cardType === 'wrapped') {
      void renderWrappedCardCanvas(canvasRef.current, payload, aspect);
    } else {
      void renderReceiptCardCanvas(canvasRef.current, payload, receiptStyle);
    }
  }, [
    slide,
    cardType,
    receiptStyle,
    aspect,
    showWatermark,
    range.label,
    range.dateRangeLabel,
    totalMs,
    qualifiedPlays,
    topTracks,
    topArtists,
    hourly.peakHour,
    streaks.longestStreak,
    discovery.discoveryPercent,
  ]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `yt-music-${cardType}-${period}.png`;
      a.click();
      URL.revokeObjectURL(url);
    }, 'image/png');
  };

  const [palA, palB] = topTrack?.track.palette ?? ['#ff2e6e', '#8b5cf6'];
  const isGlassTheme = data.resolvedTheme === 'glass-dark' || data.resolvedTheme === 'glass-light';
  const maxTrackMs = Math.max(1, topTracks[0]?.totalListenedMs ?? 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Story Period Bar & Quick Studio Actions */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <ChipBar
          options={PERIOD_OPTIONS}
          value={period}
          onChange={(p) => {
            onPeriodChange(p);
            setSlide(0);
          }}
        />
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="ytm-pill-btn ytm-pill-btn--secondary"
            style={{ height: 32, padding: '0 12px', fontSize: 12 }}
            onClick={() => setAutoAdvance((v) => !v)}
          >
            {autoAdvance ? <Pause size={13} /> : <Play size={13} />}
            <span>{autoAdvance ? 'Auto-Play On' : 'Auto-Play'}</span>
          </button>
          <button
            type="button"
            className="ytm-pill-btn ytm-pill-btn--accent"
            style={{ height: 32, padding: '0 14px', fontSize: 12 }}
            onClick={() => setSlide(6)}
          >
            <Receipt size={13} />
            <span>Share Card Studio</span>
          </button>
          <button
            type="button"
            className="ytm-pill-btn ytm-pill-btn--outline"
            style={{ height: 32, padding: '0 12px', fontSize: 12 }}
            onClick={() => onNavigate({ page: 'overview' })}
          >
            <span>Explore Overview</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </div>

      {/* Main Frosted Wrapped Editorial Stage */}
      <div
        className="ytm-panel"
        data-glass-sheen="true"
        style={{
          position: 'relative',
          minHeight: 560,
          padding: '24px 28px 26px',
          overflow: 'hidden',
          background: isGlassTheme
            ? undefined
            : data.isDarkTheme
              ? `radial-gradient(circle at 20% 10%, ${palA}38 0%, transparent 48%), radial-gradient(circle at 82% 85%, ${palB}26 0%, var(--bg-surface) 78%)`
              : `radial-gradient(circle at 20% 10%, ${palA}1f 0%, transparent 48%), radial-gradient(circle at 85% 85%, ${palB}14 0%, var(--bg-surface) 78%)`,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 24,
        }}
      >
        {isGlassTheme && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: -1,
              pointerEvents: 'none',
              background: `radial-gradient(circle at 18% 12%, ${palA}2b 0%, transparent 52%), radial-gradient(circle at 84% 88%, ${palB}24 0%, transparent 55%)`,
            }}
          />
        )}

        {/* Segmented Progress Bars + Header Meta */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${SLIDE_COUNT}, 1fr)`, gap: 6 }}>
            {Array.from({ length: SLIDE_COUNT }, (_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Go to story slide ${idx + 1}`}
                onClick={() => setSlide(idx)}
                style={{
                  height: 4,
                  borderRadius: 9999,
                  border: 'none',
                  padding: 0,
                  background: idx <= slide ? 'var(--text-primary)' : 'var(--border-strong)',
                  opacity: idx === slide ? 1 : idx < slide ? 0.72 : 0.35,
                  transition: 'opacity 180ms ease',
                }}
              />
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, fontSize: 12, color: 'var(--text-secondary)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <Sparkles size={14} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
              <EqualizerBars />
              <span className="truncate">
                <strong>{range.label}</strong> • {range.dateRangeLabel}
              </span>
            </span>
            <span className="tabular" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
              Slide {slide + 1} / {SLIDE_COUNT}
            </span>
          </div>
        </div>

        {/* Dynamic Slide Canvas */}
        <div
          key={`${period}-${slide}`}
          className="ytm-slide-reveal"
          style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          {/* SLIDE 0: Sound Era Split Bento Poster + Sleeve Collage */}
          {slide === 0 && (
            <div
              style={{
                width: '100%',
                maxWidth: 940,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
                gap: 32,
                alignItems: 'center',
              }}
            >
              <div>
                <div className="ytm-section-eyebrow">Your Soundtrack in Numbers</div>
                <div
                  className="tabular ytm-animate-pop"
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 'clamp(44px, 6.2vw, 74px)',
                    fontWeight: 700,
                    letterSpacing: '-0.03em',
                    lineHeight: 1.02,
                    margin: '10px 0 14px',
                    background: 'linear-gradient(135deg, var(--text-primary) 22%, var(--accent-primary) 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  {formatHoursMinutesLong(totalMs)}
                </div>
                <p style={{ fontSize: 16, color: 'var(--text-secondary)', margin: '0 0 18px', lineHeight: 1.55 }}>
                  Across <strong style={{ color: 'var(--text-primary)' }}>{formatNumber(qualifiedPlays)}</strong> songs played,{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>{topTracks.length}</strong> unique tracks, and{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>{streaks.activeDaysCount}</strong> days with music.
                </p>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 22 }}>
                  <span className="ytm-chip tabular">Peak {formatHourLabel(hourly.peakHour)}</span>
                  <span className="ytm-chip tabular">{streaks.currentStreak}d Streak</span>
                  <span className="ytm-chip">{hourly.persona}</span>
                </div>

                <button
                  type="button"
                  className="ytm-pill-btn ytm-pill-btn--accent"
                  style={{ height: 42, padding: '0 22px', fontSize: 14 }}
                  onClick={() => setSlide(1)}
                >
                  <Sparkles size={15} />
                  <span>Unwrap Your Top Track</span>
                  <ChevronRight size={16} />
                </button>
              </div>

              {/* Layered Floating Album Sleeve Collage */}
              {topTracks.length > 0 && (
                <div
                  style={{
                    position: 'relative',
                    minHeight: 280,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {topTracks[2] && (
                    <div
                      className="ytm-glass-well"
                      style={{
                        position: 'absolute',
                        transform: 'translate(74px, -22px) rotate(9deg)',
                        padding: 6,
                        opacity: 0.9,
                      }}
                    >
                      <Artwork src={topTracks[2].track.artworkUrl} alt={getDisplayTrackTitle(topTracks[2].track)} size={136} variant="card" />
                    </div>
                  )}
                  {topTracks[1] && (
                    <div
                      className="ytm-glass-well"
                      style={{
                        position: 'absolute',
                        transform: 'translate(-72px, 24px) rotate(-8deg)',
                        padding: 6,
                        opacity: 0.95,
                      }}
                    >
                      <Artwork src={topTracks[1].track.artworkUrl} alt={getDisplayTrackTitle(topTracks[1].track)} size={146} variant="card" />
                    </div>
                  )}
                  {topTrack && (
                    <button
                      type="button"
                      onClick={() => setSlide(1)}
                      className="ytm-panel ytm-animate-pop"
                      style={{
                        position: 'relative',
                        padding: 10,
                        borderRadius: 20,
                        transform: 'rotate(-2deg)',
                        boxShadow: `0 22px 54px ${palA}55`,
                        border: 'none',
                      }}
                      title="Jump to #1 Song Reveal"
                    >
                      <Artwork src={topTrack.track.artworkUrl} alt={getDisplayTrackTitle(topTrack.track)} size={190} variant="card" />
                      <div
                        style={{
                          marginTop: 8,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          fontSize: 12,
                          textAlign: 'left',
                        }}
                      >
                        <span className="truncate" style={{ fontWeight: 700, maxWidth: 126 }}>
                          #1 {getDisplayTrackTitle(topTrack.track)}
                        </span>
                        <span className="tabular" style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>
                          {topTrack.qualifiedPlays}×
                        </span>
                      </div>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* SLIDE 1: #1 Song on Repeat with Spinning Vinyl Record */}
          {slide === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 18, maxWidth: 560 }}>
              <div className="ytm-section-eyebrow">Your #1 Song on Repeat</div>
              {topTrack ? (
                <>
                  <div
                    className="ytm-animate-pop"
                    style={{
                      position: 'relative',
                      display: 'inline-flex',
                      alignItems: 'center',
                      paddingRight: 52,
                    }}
                  >
                    {/* Peeking Vinyl Record Disc */}
                    <div
                      className="ytm-vinyl-spin"
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        right: 4,
                        width: 196,
                        height: 196,
                        borderRadius: '50%',
                        background:
                          'radial-gradient(circle at center, #0e0e14 0%, #0e0e14 22%, #242530 23%, #121218 26%, #1f202a 48%, #0c0c12 52%, #1d1e28 76%, #0b0b10 100%)',
                        border: '1px solid rgba(255,255,255,0.2)',
                        boxShadow: '0 14px 36px rgba(0,0,0,0.45)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <span
                        style={{
                          width: 46,
                          height: 46,
                          borderRadius: '50%',
                          background: `linear-gradient(135deg, ${palA}, ${palB})`,
                          border: '2px solid rgba(255,255,255,0.4)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#070813' }} />
                      </span>
                    </div>

                    {/* Album Jacket */}
                    <div
                      style={{
                        position: 'relative',
                        zIndex: 2,
                        borderRadius: 16,
                        boxShadow: `0 20px 50px ${palA}58`,
                      }}
                    >
                      <Artwork src={topTrack.track.artworkUrl} alt={getDisplayTrackTitle(topTrack.track)} size={212} variant="card" />
                    </div>
                  </div>

                  <div>
                    <h2 style={{ margin: '6px 0 4px', fontFamily: 'var(--font-display)', fontSize: 34 }}>
                      {getDisplayTrackTitle(topTrack.track)}
                    </h2>
                    <div style={{ fontSize: 16, color: 'var(--text-secondary)' }}>
                      {topTrack.artists.map(getDisplayArtistName).join(', ')}
                    </div>
                  </div>

                  <div className="tabular" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                    <span className="ytm-chip ytm-chip--active">
                      <Disc3 size={13} />
                      <span>{topTrack.qualifiedPlays} {topTrack.qualifiedPlays === 1 ? 'play' : 'plays'}</span>
                    </span>
                    <span className="ytm-chip">{formatDurationCompact(topTrack.totalListenedMs)} listened</span>
                    <button
                      type="button"
                      className="ytm-chip"
                      onClick={() => onNavigate({ page: 'track-detail', id: topTrack.track.trackId })}
                    >
                      Inspect Song Story →
                    </button>
                  </div>
                </>
              ) : (
                <p style={{ color: 'var(--text-secondary)' }}>No tracks recorded in this period.</p>
              )}
            </div>
          )}

          {/* SLIDE 2: Top 5 Songs Editorial Podium */}
          {slide === 2 && (
            <div style={{ width: '100%', maxWidth: 740 }}>
              <div className="ytm-section-eyebrow" style={{ textAlign: 'center' }}>Top 5 Songs</div>
              <h2 style={{ textAlign: 'center', margin: '4px 0 20px', fontFamily: 'var(--font-display)', fontSize: 28 }}>
                The songs that defined your {range.label.toLowerCase()}
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {topTracks.slice(0, 5).map((item, idx) => {
                  const pct = Math.max(12, Math.round((item.totalListenedMs / maxTrackMs) * 100));
                  return (
                    <button
                      key={item.track.trackId}
                      type="button"
                      onClick={() => onNavigate({ page: 'track-detail', id: item.track.trackId })}
                      className="ytm-glass-well"
                      style={{
                        position: 'relative',
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 14,
                        padding: '10px 16px',
                        width: '100%',
                        textAlign: 'left',
                      }}
                    >
                      <div
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          width: `${pct}%`,
                          background:
                            idx === 0
                              ? 'linear-gradient(90deg, rgba(255,46,110,0.22), rgba(139,92,246,0.12))'
                              : 'rgba(255,255,255,0.06)',
                          pointerEvents: 'none',
                        }}
                      />
                      <span
                        className="tabular"
                        style={{
                          position: 'relative',
                          fontFamily: 'var(--font-display)',
                          fontSize: idx === 0 ? 20 : 16,
                          fontWeight: 700,
                          width: 24,
                          color: idx === 0 ? 'var(--accent-primary)' : 'var(--text-secondary)',
                        }}
                      >
                        {idx + 1}
                      </span>
                      <Artwork src={item.track.artworkUrl} alt={getDisplayTrackTitle(item.track)} size={46} variant="square" />
                      <div style={{ position: 'relative', minWidth: 0, flex: 1 }}>
                        <div className="truncate" style={{ fontWeight: 600, fontSize: 15 }}>
                          {getDisplayTrackTitle(item.track)}
                        </div>
                        <div className="truncate" style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                          {item.artists.map(getDisplayArtistName).join(', ')}
                        </div>
                      </div>
                      <div className="tabular" style={{ position: 'relative', textAlign: 'right', fontSize: 12.5 }}>
                        <div style={{ fontWeight: 700 }}>{item.qualifiedPlays} plays</div>
                        <div style={{ color: 'var(--text-secondary)' }}>{formatDurationCompact(item.totalListenedMs)}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* SLIDE 3: Top Artist & Rotation */}
          {slide === 3 && (
            <div style={{ width: '100%', maxWidth: 740 }}>
              <div className="ytm-section-eyebrow" style={{ textAlign: 'center' }}>Top Artist &amp; Rotation</div>
              {topArtist && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 20, justifyContent: 'center', margin: '10px 0 24px', flexWrap: 'wrap' }}>
                  <div style={{ borderRadius: '50%', padding: 4, background: `linear-gradient(135deg, ${palA}, ${palB})` }}>
                    <Artwork src={topArtist.artist.avatarUrl} alt={getDisplayArtistName(topArtist.artist)} size={116} variant="circle" />
                  </div>
                  <div>
                    <div style={{ fontSize: 13, color: 'var(--accent-primary)', fontWeight: 600 }}>
                      #1 Artist • {topArtist.sharePercent.toFixed(1)}% of your listening
                    </div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: 34, fontWeight: 700 }}>
                      {getDisplayArtistName(topArtist.artist)}
                    </div>
                    <div className="tabular" style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
                      {formatDurationCompact(topArtist.totalListenedMs)} • {topArtist.qualifiedPlays} plays across {topArtist.uniqueTracksCount} tracks
                    </div>
                  </div>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))', gap: 10 }}>
                {topArtists.slice(0, 5).map((a, idx) => (
                  <button
                    key={a.artist.artistId}
                    type="button"
                    className="ytm-glass-well"
                    onClick={() => onNavigate({ page: 'artist-detail', id: a.artist.artistId })}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      padding: 12,
                      textAlign: 'left',
                    }}
                  >
                    <span className="tabular" style={{ fontWeight: 700, width: 18, color: idx === 0 ? 'var(--accent-primary)' : 'var(--text-secondary)' }}>
                      {idx + 1}
                    </span>
                    <Artwork src={a.artist.avatarUrl} alt={getDisplayArtistName(a.artist)} size={42} variant="circle" />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="truncate" style={{ fontWeight: 600 }}>{getDisplayArtistName(a.artist)}</div>
                      <div className="tabular" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {formatDurationCompact(a.totalListenedMs)} ({a.sharePercent.toFixed(0)}%)
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* SLIDE 4: Listening Rhythm Clock */}
          {slide === 4 && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 36, flexWrap: 'wrap', maxWidth: 780 }}>
              <Clock24Chart hourlyMs={hourly.hourlyMs} hourlyPlays={hourly.hourlyPlays} size={280} />
              <div style={{ maxWidth: 340 }}>
                <div className="ytm-section-eyebrow">Your Listening Rhythm</div>
                <h2 style={{ margin: '4px 0 8px', fontFamily: 'var(--font-display)', fontSize: 32 }}>
                  {hourly.persona}
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: 15, margin: '0 0 16px' }}>
                  Your listening peaked around <strong style={{ color: 'var(--text-primary)' }}>{formatHourLabel(hourly.peakHour)}</strong> with{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>{formatDurationCompact(hourly.hourlyMs[hourly.peakHour] ?? 0)}</strong> played during that hour.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {hourly.dayparts.map((dp) => (
                    <div key={dp.id} style={{ fontSize: 13 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span>{dp.label}</span>
                        <span className="tabular" style={{ color: 'var(--text-secondary)' }}>{dp.share.toFixed(0)}%</span>
                      </div>
                      <div style={{ height: 5, borderRadius: 4, background: 'var(--chip-bg)', overflow: 'hidden' }}>
                        <div style={{ width: `${dp.share}%`, height: '100%', background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))' }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 5: Milestones */}
          {slide === 5 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, width: '100%', maxWidth: 780 }}>
              <div className="ytm-glass-well" style={{ padding: 22 }}>
                <div className="ytm-section-eyebrow">Discovery Ratio</div>
                <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 38, fontWeight: 700, marginTop: 6 }}>
                  {discovery.discoveryPercent.toFixed(0)}%
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 0 }}>
                  Spent on newly discovered tracks vs {discovery.comfortPercent.toFixed(0)}% comfort favorites.
                </p>
              </div>
              <div className="ytm-glass-well" style={{ padding: 22 }}>
                <div className="ytm-section-eyebrow" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Flame size={13} color="var(--accent-primary)" />
                  <span>Longest Daily Streak</span>
                </div>
                <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 38, fontWeight: 700, marginTop: 6 }}>
                  {streaks.longestStreak} days
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 0 }}>
                  Current streak: {streaks.currentStreak} consecutive days.
                </p>
              </div>
              <div className="ytm-glass-well" style={{ padding: 22 }}>
                <div className="ytm-section-eyebrow">Longest Session</div>
                <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 38, fontWeight: 700, marginTop: 6 }}>
                  {longestSession ? formatDurationCompact(longestSession.totalListenedMs) : '0m'}
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 0 }}>
                  {longestSession ? `${longestSession.qualifiedPlayCount} tracks in one unbroken sitting.` : 'No sessions yet.'}
                </p>
              </div>
            </div>
          )}

          {/* SLIDE 6: Share Card Studio */}
          {slide === 6 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 28, width: '100%', alignItems: 'center' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div>
                  <div className="ytm-section-eyebrow">High-Resolution Canvas 2D Export</div>
                  <h2 style={{ margin: '4px 0 8px', fontFamily: 'var(--font-display)', fontSize: 28 }}>
                    Shareable Wrapped &amp; Receipt Cards
                  </h2>
                  <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14 }}>
                    Rendered completely offline inside your browser at 1080px crisp resolution.
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className={`ytm-chip ${cardType === 'wrapped' ? 'ytm-chip--active' : ''}`}
                      onClick={() => setCardType('wrapped')}
                    >
                      Wrapped Summary Card
                    </button>
                    <button
                      type="button"
                      className={`ytm-chip ${cardType === 'receipt' ? 'ytm-chip--active' : ''}`}
                      onClick={() => setCardType('receipt')}
                    >
                      Listening Receipt Card
                    </button>
                  </div>

                  {cardType === 'wrapped' ? (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className={`ytm-chip ${aspect === 'story' ? 'ytm-chip--active' : ''}`}
                        onClick={() => setAspect('story')}
                      >
                        9:16 Story (1080×1920)
                      </button>
                      <button
                        type="button"
                        className={`ytm-chip ${aspect === 'feed' ? 'ytm-chip--active' : ''}`}
                        onClick={() => setAspect('feed')}
                      >
                        4:5 Post (1080×1350)
                      </button>
                      <button
                        type="button"
                        className={`ytm-chip ${showWatermark ? 'ytm-chip--active' : ''}`}
                        onClick={() => setShowWatermark((w) => !w)}
                      >
                        {showWatermark ? 'Footer Label: On' : 'Footer Label: Off'}
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className={`ytm-chip ${receiptStyle === 'paper' ? 'ytm-chip--active' : ''}`}
                        onClick={() => setReceiptStyle('paper')}
                      >
                        Thermal Paper Style
                      </button>
                      <button
                        type="button"
                        className={`ytm-chip ${receiptStyle === 'dark' ? 'ytm-chip--active' : ''}`}
                        onClick={() => setReceiptStyle('dark')}
                      >
                        Dark Receipt Style
                      </button>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button type="button" className="ytm-pill-btn ytm-pill-btn--accent" onClick={handleDownloadPng}>
                    <Download size={15} />
                    <span>Download PNG ({cardType === 'wrapped' && aspect === 'feed' ? '1080×1350' : '1080×1920'})</span>
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <canvas
                  ref={canvasRef}
                  style={{
                    maxHeight: 460,
                    maxWidth: '100%',
                    width: 'auto',
                    borderRadius: 16,
                    border: '1px solid var(--border-strong)',
                    boxShadow: 'var(--shadow-popover)',
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Bottom Navigation */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button
            type="button"
            className="ytm-pill-btn ytm-pill-btn--secondary"
            disabled={slide === 0}
            style={{ opacity: slide === 0 ? 0.4 : 1 }}
            onClick={() => setSlide((s) => Math.max(0, s - 1))}
          >
            <ChevronLeft size={16} />
            <span>Previous</span>
          </button>

          <div style={{ display: 'flex', gap: 6 }}>
            {Array.from({ length: SLIDE_COUNT }, (_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                onClick={() => setSlide(idx)}
                style={{
                  width: idx === slide ? 22 : 8,
                  height: 8,
                  borderRadius: 9999,
                  border: 'none',
                  padding: 0,
                  background: idx === slide ? 'var(--accent-primary)' : 'var(--border-strong)',
                  transition: 'width 160ms ease',
                }}
              />
            ))}
          </div>

          <button
            type="button"
            className="ytm-pill-btn ytm-pill-btn--primary"
            disabled={slide === SLIDE_COUNT - 1}
            style={{ opacity: slide === SLIDE_COUNT - 1 ? 0.4 : 1 }}
            onClick={() => setSlide((s) => Math.min(SLIDE_COUNT - 1, s + 1))}
          >
            <span>Next</span>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};
