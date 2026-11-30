import React from 'react';
import { ExternalLink, Moon, Pause, Play, Settings, Share2, Sun } from 'lucide-react';
import { computeStreaks, computeTrackRankings, getVisibleEvents } from '../../data/analyticsSelectors';
import { useData, useLivePreview } from '../../data/dataProvider';
import { formatClockTime, formatDurationCompact, getDisplayArtistName, getDisplayTrackTitle } from '../../utils/format';
import { Artwork } from '../../components/common/Artwork';
import { StatusBadge } from '../../components/common/StatusBadge';

export const PopupView: React.FC<{
  onOpenDashboard?: (hash?: string) => void;
}> = ({ onOpenDashboard }) => {
  const data = useData();
  const livePreview = useLivePreview();
  const { settings, resolvedTheme, setTheme, toggleTrackingPaused } = data;

  const todayEvents = getVisibleEvents(data, 'today');
  const allEvents = getVisibleEvents(data, 'all');
  const todayMs = todayEvents.reduce((acc, e) => acc + e.actualListenedMs, 0);
  const todayPlays = todayEvents.filter((e) => e.isQualifiedPlay).length;

  const { dailyMap } = computeStreaks(allEvents);
  const recent7 = Array.from(dailyMap.values()).slice(-7);
  const avgDailyMs =
    recent7.length > 0 ? recent7.reduce((acc, d) => acc + d.ms, 0) / recent7.length : todayMs;
  const deltaPct = avgDailyMs > 0 ? Math.round(((todayMs - avgDailyMs) / avgDailyMs) * 100) : 0;

  const allTrackRankings = computeTrackRankings(data, allEvents, 'all');
  const currentRanking =
    allTrackRankings.find((r) => r.track.trackId === livePreview.activeTrackId) ??
    allTrackRankings[0] ??
    null;

  const launchDashboard = (hash = '#/overview') => {
    if (onOpenDashboard) {
      onOpenDashboard(hash);
      return;
    }
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    const url = `${base}/dashboard.html${hash}`;
    const ext = (globalThis as { browser?: { tabs?: { create: (p: { url: string }) => void } }; chrome?: { tabs?: { create: (p: { url: string }) => void } } });
    if (ext.browser?.tabs?.create) {
      ext.browser.tabs.create({ url });
    } else if (ext.chrome?.tabs?.create) {
      ext.chrome.tabs.create({ url });
    } else {
      window.open(url, '_blank', 'noopener');
    }
  };

  return (
    <div
      style={{
        width: 380,
        minHeight: 492,
        maxHeight: 560,
        background: 'var(--bg-canvas)',
        color: 'var(--text-primary)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 12,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      {/* Compact YTM Popup Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 14px',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            style={{
              width: 22,
              height: 22,
              borderRadius: '50%',
              background: 'var(--accent-primary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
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
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          >
            {resolvedTheme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>
      </div>

      {/* Today Hero Listening Summary */}
      <div
        style={{
          padding: '16px 16px 14px',
          background: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-secondary)' }}>
          Today&apos;s Listening
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 4 }}>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 32, fontWeight: 700, letterSpacing: '-0.02em' }} className="tabular">
            {formatDurationCompact(todayMs)}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }} className="tabular">
            <strong style={{ color: 'var(--text-primary)' }}>{todayPlays}</strong> plays •{' '}
            <span style={{ color: deltaPct >= 0 ? 'var(--status-active)' : 'var(--text-secondary)' }}>
              {deltaPct >= 0 ? `+${deltaPct}%` : `${deltaPct}%`} vs 7d avg
            </span>
          </div>
        </div>
      </div>

      {/* Currently Playing Track Card */}
      <div style={{ padding: 14, flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
          {livePreview.status === 'active' ? 'Now Playing on YouTube Music' : 'Paused / Last Track'}
        </div>

        {currentRanking ? (
          <div
            style={{
              padding: 12,
              borderRadius: 10,
              background: 'var(--bg-elevated)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <Artwork
                src={currentRanking.track.artworkUrl}
                alt={getDisplayTrackTitle(currentRanking.track)}
                size={56}
                variant="square"
              />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="truncate" style={{ fontWeight: 600, fontSize: 15 }}>
                  {getDisplayTrackTitle(currentRanking.track)}
                </div>
                <div className="truncate" style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {currentRanking.artists.map(getDisplayArtistName).join(', ')}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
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
                    Played {currentRanking.qualifiedPlays}× • {formatDurationCompact(currentRanking.totalListenedMs)}
                  </span>
                </div>
              </div>
            </div>

            {/* Subtle YTM Scrubber Accent */}
            <div>
              <div style={{ height: 3, borderRadius: 2, background: 'var(--border-subtle)', overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${Math.min(100, Math.round(((livePreview.activeSessionElapsedSec * 1000) / (currentRanking.track.durationMs ?? 240_000)) * 100))}%`,
                    background: settings.trackingPaused ? 'var(--status-paused)' : 'var(--accent-primary)',
                  }}
                />
              </div>
              <div
                className="tabular"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  marginTop: 5,
                  fontSize: 11,
                  color: 'var(--text-muted)',
                }}
              >
                <span>
                  {settings.trackingPaused ? 'Paused' : 'Session'} {formatClockTime(livePreview.activeSessionElapsedSec * 1000)}
                </span>
                <span>{currentRanking.track.durationMs ? formatClockTime(currentRanking.track.durationMs) : 'Live'}</span>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ padding: 16, borderRadius: 10, background: 'var(--bg-elevated)', color: 'var(--text-secondary)', fontSize: 13 }}>
            Open YouTube Music to start capturing listening statistics locally.
          </div>
        )}

        <div style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', marginTop: 'auto' }}>
          Preview data • 100% local privacy architecture
        </div>
      </div>

      {/* Footer Actions */}
      <div
        style={{
          padding: '12px 14px',
          borderTop: '1px solid var(--border-subtle)',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <button
          type="button"
          className="ytm-pill-btn ytm-pill-btn--primary"
          style={{ flex: 1, height: 36 }}
          onClick={() => launchDashboard('#/overview')}
        >
          <span>Open Dashboard</span>
          <ExternalLink size={14} />
        </button>

        <button
          type="button"
          className="ytm-pill-btn ytm-pill-btn--secondary"
          style={{ height: 36, padding: '0 12px' }}
          title="Open Wrapped Stories"
          onClick={() => launchDashboard('#/wrapped')}
        >
          <Share2 size={14} />
          <span>Wrapped</span>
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
