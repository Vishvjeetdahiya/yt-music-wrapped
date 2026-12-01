import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Download, Pause, Play, Receipt, Sparkles } from 'lucide-react';
import { Clock24Chart } from '../../components/charts/Clock24Chart';
import { Artwork } from '../../components/common/Artwork';
import { ChipBar } from '../../components/common/ChipBar';
import { EqualizerBars } from '../../components/common/StatusBadge';
import { TrackRow } from '../../components/common/TrackRow';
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

  // Optional auto-advance respecting reduced motion
  useEffect(() => {
    if (!autoAdvance || slide >= SLIDE_COUNT - 1) return;
    const id = window.setInterval(() => {
      setSlide((s) => (s < SLIDE_COUNT - 1 ? s + 1 : s));
    }, 5500);
    return () => window.clearInterval(id);
  }, [autoAdvance, slide]);

  // Render live Canvas 2D shareable card on slide 6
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

  const [palA, palB] = topTrack?.track.palette ?? ['#FF0033', '#121212'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Period Selector & Story Controls */}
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

      {/* Full-Screen / Theatre Story Stage */}
      <div
        className="ytm-panel"
        data-glass-sheen="true"
        style={{
          position: 'relative',
          minHeight: 560,
          padding: '24px 28px 28px',
          overflow: 'hidden',
          background:
            data.resolvedTheme === 'glass-dark' || data.resolvedTheme === 'glass-light'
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
        {/* Subtle Glass Tinting Layer Behind Content (echoes liquidGL Tinted Glass) */}
        {(data.resolvedTheme === 'glass-dark' || data.resolvedTheme === 'glass-light') && (
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              zIndex: -1,
              pointerEvents: 'none',
              background: `radial-gradient(circle at 18% 12%, ${palA}2b 0%, transparent 52%), radial-gradient(circle at 84% 88%, ${palB}22 0%, transparent 55%)`,
            }}
          />
        )}
        {/* Top Segmented Story Progress Bars */}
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
                  opacity: idx === slide ? 1 : idx < slide ? 0.72 : 0.4,
                }}
              />
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, fontSize: 12, color: 'var(--text-secondary)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <Sparkles size={14} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
              <EqualizerBars />
              <span className="truncate">
                YT Music Wrapped • <strong>{range.label}</strong> ({range.dateRangeLabel})
              </span>
            </span>
            <span className="tabular" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
              Slide {slide + 1} / {SLIDE_COUNT}
            </span>
          </div>
        </div>

        {/* Slide Content (re-keys on slide/period change for kinetic entrance) */}
        <div
          key={`${period}-${slide}`}
          className="ytm-slide-reveal"
          style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
        >
          {slide === 0 && (
            <div style={{ textAlign: 'center', maxWidth: 660 }}>
              <div className="ytm-section-eyebrow">Your Soundtrack in Numbers</div>
              <div
                className="tabular ytm-animate-pop"
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(44px, 7vw, 76px)',
                  fontWeight: 700,
                  letterSpacing: '-0.03em',
                  lineHeight: 1.02,
                  margin: '14px 0',
                  background: 'linear-gradient(135deg, var(--text-primary) 22%, var(--accent-primary) 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {formatHoursMinutesLong(totalMs)}
              </div>
              <p className="ytm-animate-enter ytm-stagger-1" style={{ fontSize: 16, color: 'var(--text-secondary)', margin: '0 0 24px' }}>
                Across <strong style={{ color: 'var(--text-primary)' }}>{formatNumber(qualifiedPlays)}</strong> songs played,{' '}
                <strong style={{ color: 'var(--text-primary)' }}>{topTracks.length}</strong> unique tracks, and{' '}
                <strong style={{ color: 'var(--text-primary)' }}>{streaks.activeDaysCount}</strong> days with music.
              </p>
              <div className="ytm-animate-enter ytm-stagger-2" style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="ytm-pill-btn ytm-pill-btn--accent"
                  onClick={() => setSlide(1)}
                >
                  <Sparkles size={14} />
                  <span>Unwrap Your Top Track</span>
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}

          {slide === 1 && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 16, maxWidth: 520 }}>
              <div className="ytm-section-eyebrow">Your #1 Song on Repeat</div>
              {topTrack ? (
                <>
                  <div
                    className="ytm-animate-pop"
                    style={{
                      borderRadius: 14,
                      boxShadow: `0 18px 46px ${palA}52`,
                    }}
                  >
                    <Artwork src={topTrack.track.artworkUrl} alt={getDisplayTrackTitle(topTrack.track)} size={220} variant="card" />
                  </div>
                  <h2 className="ytm-animate-enter ytm-stagger-1" style={{ margin: '8px 0 0', fontFamily: 'var(--font-display)', fontSize: 32 }}>
                    {getDisplayTrackTitle(topTrack.track)}
                  </h2>
                  <div className="ytm-animate-enter ytm-stagger-2" style={{ fontSize: 16, color: 'var(--text-secondary)' }}>
                    {topTrack.artists.map(getDisplayArtistName).join(', ')}
                  </div>
                  <div className="tabular ytm-animate-enter ytm-stagger-3" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center', marginTop: 4 }}>
                    <span className="ytm-chip ytm-chip--active">{topTrack.qualifiedPlays} {topTrack.qualifiedPlays === 1 ? 'play' : 'plays'}</span>
                    <span className="ytm-chip">{formatDurationCompact(topTrack.totalListenedMs)} listened</span>
                  </div>
                </>
              ) : (
                <p style={{ color: 'var(--text-secondary)' }}>No tracks recorded in this period.</p>
              )}
            </div>
          )}

          {slide === 2 && (
            <div style={{ width: '100%', maxWidth: 680 }}>
              <div className="ytm-section-eyebrow" style={{ textAlign: 'center' }}>Top 5 Songs</div>
              <h2 style={{ textAlign: 'center', margin: '4px 0 18px', fontFamily: 'var(--font-display)', fontSize: 28 }}>
                The songs that defined your {range.label.toLowerCase()}
              </h2>
              <div className="ytm-panel ytm-animate-pop" style={{ padding: 6 }}>
                {topTracks.slice(0, 5).map((item, idx) => (
                  <TrackRow
                    key={item.track.trackId}
                    rank={idx + 1}
                    item={item}
                    showAlbum={false}
                    onInspectTrack={(id) => onNavigate({ page: 'track-detail', id })}
                    onInspectArtist={(id) => onNavigate({ page: 'artist-detail', id })}
                  />
                ))}
              </div>
            </div>
          )}

          {slide === 3 && (
            <div style={{ width: '100%', maxWidth: 680 }}>
              <div className="ytm-section-eyebrow" style={{ textAlign: 'center' }}>Top Artist &amp; Rotation</div>
              {topArtist && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 20, justifyContent: 'center', margin: '12px 0 24px', flexWrap: 'wrap' }}>
                  <Artwork src={topArtist.artist.avatarUrl} alt={getDisplayArtistName(topArtist.artist)} size={120} variant="circle" />
                  <div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>#1 Artist • {topArtist.sharePercent.toFixed(1)}% of your listening</div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: 34, fontWeight: 700 }}>
                      {getDisplayArtistName(topArtist.artist)}
                    </div>
                    <div className="tabular" style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>
                      {formatDurationCompact(topArtist.totalListenedMs)} • {topArtist.qualifiedPlays} plays across {topArtist.uniqueTracksCount} tracks
                    </div>
                  </div>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                {topArtists.slice(0, 5).map((a, idx) => (
                  <button
                    key={a.artist.artistId}
                    type="button"
                    className="ytm-panel"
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
                    <Artwork src={a.artist.avatarUrl} alt={getDisplayArtistName(a.artist)} size={40} variant="circle" />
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

          {slide === 4 && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 36, flexWrap: 'wrap', maxWidth: 760 }}>
              <Clock24Chart hourlyMs={hourly.hourlyMs} hourlyPlays={hourly.hourlyPlays} size={280} />
              <div style={{ maxWidth: 320 }}>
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
                      <div style={{ height: 5, borderRadius: 4, background: 'var(--bg-elevated)', overflow: 'hidden' }}>
                        <div style={{ width: `${dp.share}%`, height: '100%', background: 'var(--accent-primary)' }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {slide === 5 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, width: '100%', maxWidth: 740 }}>
              <div className="ytm-panel" style={{ padding: 20 }}>
                <div className="ytm-section-eyebrow">Discovery Ratio</div>
                <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 36, fontWeight: 700, marginTop: 6 }}>
                  {discovery.discoveryPercent.toFixed(0)}%
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 0 }}>
                  Spent on newly discovered tracks vs {discovery.comfortPercent.toFixed(0)}% comfort favorites.
                </p>
              </div>
              <div className="ytm-panel" style={{ padding: 20 }}>
                <div className="ytm-section-eyebrow">Longest Daily Streak</div>
                <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 36, fontWeight: 700, marginTop: 6 }}>
                  {streaks.longestStreak} days
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 0 }}>
                  Current streak: {streaks.currentStreak} consecutive days.
                </p>
              </div>
              <div className="ytm-panel" style={{ padding: 20 }}>
                <div className="ytm-section-eyebrow">Longest Session</div>
                <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 36, fontWeight: 700, marginTop: 6 }}>
                  {longestSession ? formatDurationCompact(longestSession.totalListenedMs) : '0m'}
                </div>
                <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 0 }}>
                  {longestSession ? `${longestSession.qualifiedPlayCount} tracks in one unbroken sitting.` : 'No sessions yet.'}
                </p>
              </div>
            </div>
          )}

          {slide === 6 && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 28, width: '100%', alignItems: 'center' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div>
                  <div className="ytm-section-eyebrow">High-Resolution Canvas 2D Export</div>
                  <h2 style={{ margin: '4px 0 8px', fontFamily: 'var(--font-display)', fontSize: 28 }}>
                    Shareable Wrapped &amp; Receipt Cards
                  </h2>
                  <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: 14 }}>
                    Rendered completely offline inside your browser with bundled typography at 1080px crisp resolution.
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
                    borderRadius: 12,
                    border: '1px solid var(--border-strong)',
                    boxShadow: 'var(--shadow-popover)',
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Bottom Prev / Next Controls */}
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
                  width: idx === slide ? 20 : 8,
                  height: 8,
                  borderRadius: 9999,
                  border: 'none',
                  padding: 0,
                  background: idx === slide ? 'var(--accent-primary)' : 'var(--border-strong)',
                  transition: 'width 150ms ease',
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
