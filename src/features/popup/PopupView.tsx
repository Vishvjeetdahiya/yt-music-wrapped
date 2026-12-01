import React from 'react';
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
      style={{
        position: 'relative',
        width: 380,
        background: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 16,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        boxShadow: 'var(--shadow-popover)',
      }}
    >
      {/* Ambient Aura Glow Layer inside Glass Popup */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          opacity: 'var(--aura-opacity, 0)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            width: 260,
            height: 260,
            top: -90,
            left: -50,
            borderRadius: '50%',
            filter: 'blur(64px)',
            background:
              'radial-gradient(circle, rgba(255, 30, 77, 0.36) 0%, rgba(167, 139, 250, 0.16) 60%, transparent 80%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            width: 240,
            height: 240,
            bottom: -70,
            right: -50,
            borderRadius: '50%',
            filter: 'blur(68px)',
            background:
              'radial-gradient(circle, rgba(62, 166, 255, 0.28) 0%, rgba(124, 58, 237, 0.14) 60%, transparent 80%)',
          }}
        />
      </div>

      {/* Header */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 14px',
          background: 'var(--bg-header)',
          backdropFilter: 'var(--glass-blur)',
          WebkitBackdropFilter: 'var(--glass-blur)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            style={{
              width: 24,
              height: 24,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, var(--accent-primary), #ff5c7c)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              boxShadow: '0 3px 10px rgba(255, 30, 77, 0.35)',
            }}
          >
            <Play size={11} fill="#ffffff" />
          </span>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 14 }}>
            YT Music Wrapped
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <StatusBadge status={livePreview.status} compact />
          <button
            type="button"
            className="ytm-icon-btn"
            style={{ width: 28, height: 28 }}
            aria-label={settings.trackingPaused ? 'Resume tracking' : 'Pause tracking'}
            title={settings.trackingPaused ? 'Resume tracking' : 'Pause tracking'}
            onClick={toggleTrackingPaused}
          >
            {settings.trackingPaused ? <Play size={14} /> : <Pause size={14} />}
          </button>
          <button
            type="button"
            className="ytm-icon-btn"
            style={{ width: 28, height: 28 }}
            aria-label="Toggle theme"
            title="Switch light / dark glass"
            onClick={togglePopupTheme}
          >
            {isDarkTheme ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>
      </div>

      {/* Main Stack */}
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
        {/* Now Playing Hero Glass Card */}
        {currentRanking ? (
          <div
            className="ytm-panel ytm-animate-enter"
            style={{
              padding: 12,
              background: 'var(--bg-elevated)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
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
                className="tabular"
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  padding: '2px 8px',
                  borderRadius: 9999,
                  background: 'var(--chip-bg)',
                  color: 'var(--text-primary)',
                }}
              >
                {currentRanking.qualifiedPlays} plays
              </span>
            </div>

            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <div
                style={{
                  borderRadius: 10,
                  boxShadow:
                    livePreview.status === 'active'
                      ? '0 8px 22px rgba(255, 30, 77, 0.25)'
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
                  style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 15 }}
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

            {/* Scrubber */}
            <div>
              <div
                style={{
                  height: 4,
                  borderRadius: 9999,
                  background: 'var(--border-subtle)',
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
                      : 'linear-gradient(90deg, var(--accent-primary), var(--chart-tertiary))',
                    transition: 'width 350ms ease',
                  }}
                />
              </div>
              <div
                className="tabular"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: 5,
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

        {/* Today Snapshot Micro Tiles */}
        <div
          className="ytm-animate-enter ytm-stagger-1"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}
        >
          <div className="ytm-panel" style={{ padding: '9px 10px' }}>
            <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Today
            </div>
            <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 700, marginTop: 2 }}>
              {formatDurationCompact(todayMs)}
            </div>
          </div>

          <div className="ytm-panel" style={{ padding: '9px 10px' }}>
            <div style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Plays
            </div>
            <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 700, marginTop: 2 }}>
              {todayPlays}
            </div>
          </div>

          <div className="ytm-panel" style={{ padding: '9px 10px' }}>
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
          <div className="ytm-panel ytm-animate-enter ytm-stagger-2" style={{ padding: '10px 10px 6px' }}>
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
                    borderRadius: 8,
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

      {/* Footer Actions */}
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          padding: '10px 14px 12px',
          background: 'var(--bg-header)',
          backdropFilter: 'var(--glass-blur)',
          WebkitBackdropFilter: 'var(--glass-blur)',
          borderTop: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <button
          type="button"
          className="ytm-pill-btn ytm-pill-btn--accent"
          style={{ flex: 1, height: 36 }}
          onClick={() => launchDashboard('#/wrapped')}
        >
          <Sparkles size={14} />
          <span>Open Your Wrapped</span>
          <ExternalLink size={13} />
        </button>

        <button
          type="button"
          className="ytm-pill-btn ytm-pill-btn--secondary"
          style={{ height: 36, padding: '0 12px' }}
          title="Open Overview Stats"
          onClick={() => launchDashboard('#/overview')}
        >
          <BarChart3 size={14} />
          <span>Overview</span>
        </button>

        <button
          type="button"
          className="ytm-icon-btn"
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
