import React, { useRef } from 'react';
import {
  BarChart3,
  ExternalLink,
  Moon,
  Pause,
  Play,
  Settings,
  Sparkles,
  Sun,
} from 'lucide-react';
import { Artwork } from '../../components/common/Artwork';
import { EqualizerBars, StatusBadge } from '../../components/common/StatusBadge';
import { LiquidBackdrop } from '../../components/layout/LiquidBackdrop';
import { computeStreaks, computeTrackRankings, getVisibleEvents } from '../../data/analyticsSelectors';
import { useData, useLivePreview } from '../../data/dataProvider';
import {
  formatClockTime,
  formatDurationCompact,
  getDisplayArtistName,
  getDisplayTrackTitle,
} from '../../utils/format';

export const PopupView: React.FC<{
  onOpenDashboard?: (hash?: string) => void;
}> = ({ onOpenDashboard }) => {
  const data = useData();
  const livePreview = useLivePreview();
  const { settings, resolvedTheme, isDarkTheme, setTheme, toggleTrackingPaused } = data;
  const rafRef = useRef<number | null>(null);

  const todayEvents = getVisibleEvents(data, 'today');
  const allEvents = getVisibleEvents(data, 'all');
  const todayMs = todayEvents.reduce((acc, e) => acc + e.actualListenedMs, 0);
  const todayPlays = todayEvents.filter((e) => e.isQualifiedPlay).length;

  const { currentStreak } = computeStreaks(allEvents);
  const allTrackRankings = computeTrackRankings(data, allEvents);
  const todayTrackRankings = computeTrackRankings(data, todayEvents);
  const miniTopTracks = (todayTrackRankings.length >= 3 ? todayTrackRankings : allTrackRankings).slice(0, 3);

  const currentRanking =
    allTrackRankings.find((r) => r.track.trackId === livePreview.activeTrackId) ??
    allTrackRankings[0] ??
    null;

  const launchDashboard = (hash = '#/wrapped') => {
    if (onOpenDashboard) {
      onOpenDashboard(hash);
      return;
    }
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    const url = `${base}/dashboard.html${hash}`;
    const ext = globalThis as {
      browser?: { tabs?: { create: (p: { url: string }) => void } };
      chrome?: { tabs?: { create: (p: { url: string }) => void } };
    };
    if (ext.browser?.tabs?.create) {
      ext.browser.tabs.create({ url });
    } else if (ext.chrome?.tabs?.create) {
      ext.chrome.tabs.create({ url });
    } else {
      window.open(url, '_blank', 'noopener');
    }
  };

  const togglePopupTheme = () => {
    if (isDarkTheme) {
      setTheme(resolvedTheme === 'dark' ? 'light' : 'glass-light');
    } else {
      setTheme(resolvedTheme === 'light' ? 'dark' : 'glass-dark');
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = (e.target as HTMLElement | null)?.closest?.(
      '[data-glass-sheen="true"]',
    ) as HTMLElement | null;
    if (!target || rafRef.current !== null) return;
    const x = e.clientX;
    const y = e.clientY;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const rect = target.getBoundingClientRect();
      target.style.setProperty('--mx', `${Math.round(x - rect.left)}px`);
      target.style.setProperty('--my', `${Math.round(y - rect.top)}px`);
    });
  };

  const progressPct = currentRanking
    ? Math.min(
        100,
        Math.round(
          ((livePreview.activeSessionElapsedSec * 1000) / (currentRanking.track.durationMs ?? 240_000)) * 100,
        ),
      )
    : 0;

  return (
    <div
      data-theme={resolvedTheme}
      onPointerMove={handlePointerMove}
      style={{
        position: 'relative',
        width: 380,
        background: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 24,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        boxShadow: 'var(--glass-highlight), var(--shadow-popover)',
      }}
    >
      {/* Fluid Silk Waves & Ambient Glow Behind Frosted Glass Panels */}
      <LiquidBackdrop variant="popup" />

      {/* Seamless Floating Top Strip */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '13px 15px 4px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            aria-hidden="true"
            style={{
              width: 24,
              height: 24,
              borderRadius: '50%',
              background: 'conic-gradient(from 40deg, #ff2e6e, #8b5cf6, #38bdf8, #fb923c, #ff2e6e)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.7), 0 3px 10px rgba(139, 92, 246, 0.35)',
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: 'var(--bg-canvas)',
                border: '1.5px solid rgba(255,255,255,0.85)',
              }}
            />
          </span>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14, letterSpacing: '-0.02em' }}>
            YT Music Wrapped
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <StatusBadge status={livePreview.status} compact />
          <button
            type="button"
            className="ytm-icon-btn"
            style={{ width: 28, height: 28, background: 'var(--chip-bg)', border: '1px solid var(--border-subtle)' }}
            aria-label={settings.trackingPaused ? 'Resume tracking' : 'Pause tracking'}
            title={settings.trackingPaused ? 'Resume tracking' : 'Pause tracking'}
            onClick={toggleTrackingPaused}
          >
            {settings.trackingPaused ? <Play size={13} /> : <Pause size={13} />}
          </button>
          <button
            type="button"
            className="ytm-icon-btn"
            style={{ width: 28, height: 28, background: 'var(--chip-bg)', border: '1px solid var(--border-subtle)' }}
            aria-label="Toggle theme"
            title="Switch light / dark glass"
            onClick={togglePopupTheme}
          >
            {isDarkTheme ? <Sun size={13} /> : <Moon size={13} />}
          </button>
        </div>
      </div>

      {/* Main Stacked Liquid Glass Card Stack */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          padding: '12px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        {/* Now Playing Liquid Lens Card */}
        {currentRanking ? (
          <div
            className="ytm-panel ytm-animate-enter"
            data-glass-sheen="true"
            style={{
              padding: 13,
              display: 'flex',
              flexDirection: 'column',
              gap: 11,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: '0.07em',
                  textTransform: 'uppercase',
                  color: livePreview.status === 'active' ? 'var(--accent-primary)' : 'var(--text-muted)',
                }}
              >
                {livePreview.status === 'active' && <EqualizerBars />}
                {livePreview.status === 'active' ? 'Now Playing on YTM' : 'Last Track Played'}
              </span>
              <span
                className="tabular ytm-chip"
                style={{
                  height: 22,
                  padding: '0 9px',
                  fontSize: 11,
                  fontWeight: 600,
                }}
              >
                {currentRanking.qualifiedPlays} plays
              </span>
            </div>

            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <div
                style={{
                  borderRadius: 12,
                  padding: 1.5,
                  background: 'var(--border-strong)',
                  boxShadow:
                    livePreview.status === 'active'
                      ? '0 10px 26px rgba(255, 30, 77, 0.25)'
                      : 'var(--shadow-card)',
                  flexShrink: 0,
                }}
              >
                <Artwork
                  src={currentRanking.track.artworkUrl}
                  alt={getDisplayTrackTitle(currentRanking.track)}
                  size={60}
                  variant="square"
                />
              </div>
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  className="truncate"
                  style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15.5 }}
                >
                  {getDisplayTrackTitle(currentRanking.track)}
                </div>
                <div className="truncate" style={{ fontSize: 12.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {currentRanking.artists.map(getDisplayArtistName).join(', ')}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }} className="tabular">
                  {formatDurationCompact(currentRanking.totalListenedMs)} all-time on this song
                </div>
              </div>
            </div>

            {/* Liquid Glass Pill Scrubber (liquidGL audio-player knob style) */}
            <div>
              <div style={{ position: 'relative', height: 14, display: 'flex', alignItems: 'center' }}>
                <div
                  style={{
                    width: '100%',
                    height: 5,
                    borderRadius: 9999,
                    background: 'var(--chip-bg)',
                    border: '1px solid var(--border-subtle)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${progressPct}%`,
                      borderRadius: 9999,
                      background: settings.trackingPaused
                        ? 'var(--status-paused)'
                        : 'linear-gradient(90deg, var(--accent-primary), #fb923c)',
                      transition: 'width 350ms ease',
                    }}
                  />
                </div>
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: `${Math.max(4, Math.min(96, progressPct))}%`,
                    transform: 'translateX(-50%)',
                    width: 22,
                    height: 13,
                    borderRadius: 9999,
                    background: 'rgba(255, 255, 255, 0.36)',
                    backdropFilter: 'blur(8px)',
                    WebkitBackdropFilter: 'blur(8px)',
                    border: '1px solid rgba(255, 255, 255, 0.85)',
                    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.9), 0 2px 8px rgba(0, 0, 0, 0.28)',
                    transition: 'left 350ms ease',
                  }}
                />
              </div>
              <div
                className="tabular"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: 3,
                  fontSize: 10.5,
                  color: 'var(--text-muted)',
                }}
              >
                <span>
                  {settings.trackingPaused ? 'Paused' : 'Listening'}{' '}
                  {formatClockTime(livePreview.activeSessionElapsedSec * 1000)}
                </span>
                <span>{currentRanking.track.durationMs ? formatClockTime(currentRanking.track.durationMs) : 'Live'}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="ytm-panel" style={{ padding: 14, color: 'var(--text-secondary)', fontSize: 13 }}>
            Play any song on YouTube Music to build your local Wrapped stats.
          </div>
        )}

        {/* Today Snapshot Micro Glass Tiles */}
        <div
          className="ytm-animate-enter ytm-stagger-1"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}
        >
          <div className="ytm-panel" data-glass-sheen="true" style={{ padding: '9px 11px', borderRadius: 14 }}>
            <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Today
            </div>
            <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 700, marginTop: 2 }}>
              {formatDurationCompact(todayMs)}
            </div>
          </div>

          <div className="ytm-panel" data-glass-sheen="true" style={{ padding: '9px 11px', borderRadius: 14 }}>
            <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Plays
            </div>
            <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 700, marginTop: 2 }}>
              {todayPlays}
            </div>
          </div>

          <div className="ytm-panel" data-glass-sheen="true" style={{ padding: '9px 11px', borderRadius: 14 }}>
            <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Streak
            </div>
            <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 700, marginTop: 2 }}>
              {currentStreak}d
            </div>
          </div>
        </div>

        {/* Mini On Repeat List */}
        {miniTopTracks.length > 0 && (
          <div
            className="ytm-panel ytm-animate-enter ytm-stagger-2"
            data-glass-sheen="true"
            style={{ padding: '10px 10px 6px', borderRadius: 18 }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 6,
                padding: '0 4px',
              }}
            >
              <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                {todayTrackRankings.length >= 3 ? 'On Repeat Today' : 'Heavy Rotation'}
              </span>
              <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>100% local</span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {miniTopTracks.map((item, idx) => (
                <button
                  key={item.track.trackId}
                  type="button"
                  onClick={() => launchDashboard(`#/track/${encodeURIComponent(item.track.trackId)}`)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '5px 6px',
                    borderRadius: 10,
                    border: 'none',
                    background: 'transparent',
                    textAlign: 'left',
                    width: '100%',
                    transition: 'background-color var(--ease-ytm)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'var(--bg-hover)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <span
                    className="tabular"
                    style={{
                      width: 16,
                      fontSize: 11,
                      fontWeight: 700,
                      color: idx === 0 ? 'var(--accent-primary)' : 'var(--text-muted)',
                      textAlign: 'center',
                    }}
                  >
                    {idx + 1}
                  </span>
                  <Artwork src={item.track.artworkUrl} alt={getDisplayTrackTitle(item.track)} size={30} variant="square" />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="truncate" style={{ fontSize: 12.5, fontWeight: 500 }}>
                      {getDisplayTrackTitle(item.track)}
                    </div>
                    <div className="truncate" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                      {item.artists.map(getDisplayArtistName).join(', ')}
                    </div>
                  </div>
                  <span className="tabular" style={{ fontSize: 11, color: 'var(--text-muted)', flexShrink: 0 }}>
                    {item.qualifiedPlays}×
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Floating Action Capsule */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          padding: '2px 14px 14px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <button
          type="button"
          className="ytm-pill-btn ytm-pill-btn--accent"
          style={{ flex: 1, height: 38 }}
          onClick={() => launchDashboard('#/wrapped')}
        >
          <Sparkles size={14} />
          <span>Open Your Wrapped</span>
          <ExternalLink size={13} />
        </button>

        <button
          type="button"
          className="ytm-pill-btn ytm-pill-btn--secondary"
          style={{ height: 38, padding: '0 13px' }}
          title="Open Overview Stats"
          onClick={() => launchDashboard('#/overview')}
        >
          <BarChart3 size={14} />
          <span>Overview</span>
        </button>

        <button
          type="button"
          className="ytm-icon-btn"
          style={{
            width: 38,
            height: 38,
            background: 'var(--chip-bg)',
            border: '1px solid var(--border-subtle)',
            backdropFilter: 'var(--glass-blur-sm)',
          }}
          aria-label="Open settings"
          title="Settings"
          onClick={() => launchDashboard('#/settings')}
        >
          <Settings size={16} />
        </button>
      </div>
    </div>
  );
};
