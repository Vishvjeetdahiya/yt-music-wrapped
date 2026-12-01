import React, { useState } from 'react';
import {
  Check,
  Download,
  Heart,
  MoreHorizontal,
  Palette,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Upload,
} from 'lucide-react';
import { Artwork } from '../../components/common/Artwork';
import { ChipBar } from '../../components/common/ChipBar';
import { ConfirmDialog, EqualizerBars } from '../../components/common/StatusBadge';
import { THEME_OPTIONS } from '../../components/layout/AppShell';
import { computeTrackRankings, getVisibleEvents } from '../../data/analyticsSelectors';
import { useData } from '../../data/dataProvider';
import type { BadgeDisplayMode, BadgePlacement, DashboardRoute } from '../../types/domain';
import { formatDurationCompact, getDisplayArtistName, getDisplayTrackTitle } from '../../utils/format';
import { PopupView } from '../popup/PopupView';

export const BackupPage: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const data = useData();
  const [importPreview, setImportPreview] = useState<{
    fileName: string;
    valid: boolean;
    eventCount?: number;
    trackCount?: number;
    artistCount?: number;
    error?: string;
  } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const estimatedBytes =
    data.events.length * 195 + data.tracks.length * 320 + data.artists.length * 240;

  const handleExport = () => {
    const json = data.buildBackupPayload();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yt-music-wrapped-preview-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      if (parsed.format !== 'yt-music-wrapped-backup' || !Array.isArray(parsed.events)) {
        setImportPreview({
          fileName: file.name,
          valid: false,
          error: 'Invalid backup header or missing events array.',
        });
        return;
      }
      const entities = (parsed.entities ?? {}) as Record<string, unknown[]>;
      setImportPreview({
        fileName: file.name,
        valid: true,
        eventCount: parsed.events.length,
        trackCount: Array.isArray(entities.tracks) ? entities.tracks.length : 0,
        artistCount: Array.isArray(entities.artists) ? entities.artists.length : 0,
      });
    } catch {
      setImportPreview({
        fileName: file.name,
        valid: false,
        error: 'Malformed JSON file.',
      });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {!embedded && (
        <div className="ytm-section-header" style={{ marginBottom: 0 }}>
          <div>
            <div className="ytm-section-eyebrow">Data Ownership &amp; Portability</div>
            <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 28 }}>Backup &amp; Storage</h1>
          </div>
        </div>
      )}

      {/* Storage Usage & Privacy Posture */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
        <div className="ytm-panel" style={{ padding: 18 }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Events in Preview Store</div>
          <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, marginTop: 4 }}>
            {data.events.length}
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {data.tracks.length} tracks • {data.artists.length} artists
          </div>
        </div>

        <div className="ytm-panel" style={{ padding: 18 }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Projected DB Footprint</div>
          <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, marginTop: 4 }}>
            {(estimatedBytes / 1024).toFixed(1)} KB
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            Normalized dictionary storage (~195 B/event)
          </div>
        </div>

        <div className="ytm-panel" style={{ padding: 18 }}>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Persistence Status</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, fontWeight: 600 }}>
            <ShieldCheck size={18} color="var(--status-active)" />
            <span>Local-Only (IndexedDB Phase 3)</span>
          </div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
            Zero cloud upload or account sync
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
        <div className="ytm-panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 18 }}>Export JSON Backup</h3>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            Export a versioned, portable JSON snapshot of tracks, artists, albums, events, and settings.
          </p>
          <div>
            <button type="button" className="ytm-pill-btn ytm-pill-btn--primary" onClick={handleExport}>
              <Download size={15} />
              <span>Export Preview JSON</span>
            </button>
          </div>
        </div>

        <div className="ytm-panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 18 }}>Validate Restore File (Dry-Run)</h3>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
            Inspect a <code style={{ fontFamily: 'var(--font-mono)' }}>yt-music-wrapped-backup</code> JSON file before importing.
          </p>
          <label className="ytm-pill-btn ytm-pill-btn--secondary" style={{ alignSelf: 'flex-start', cursor: 'pointer' }}>
            <Upload size={15} />
            <span>Select JSON Backup</span>
            <input type="file" accept="application/json" style={{ display: 'none' }} onChange={handleFileSelect} />
          </label>

          {importPreview && (
            <div
              style={{
                padding: 12,
                borderRadius: 8,
                background: 'var(--bg-elevated)',
                border: `1px solid ${importPreview.valid ? 'var(--status-active)' : 'var(--status-danger)'}`,
                fontSize: 13,
              }}
            >
              <div style={{ fontWeight: 600 }}>{importPreview.fileName}</div>
              {importPreview.valid ? (
                <div style={{ color: 'var(--text-secondary)', marginTop: 4 }}>
                  Valid v1 backup: {importPreview.eventCount} events, {importPreview.trackCount} tracks,{' '}
                  {importPreview.artistCount} artists.
                </div>
              ) : (
                <div style={{ color: 'var(--status-danger)', marginTop: 4 }}>{importPreview.error}</div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="ytm-panel" style={{ padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontWeight: 600 }}>Restore Initial Mock Dataset</div>
          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            Revert any renames, merges, or deletions made during UI testing.
          </div>
        </div>
        <button type="button" className="ytm-pill-btn ytm-pill-btn--outline" onClick={() => setConfirmReset(true)}>
          <RotateCcw size={14} />
          <span>Reset Mock Preview</span>
        </button>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset Preview Data?"
        description="This resets your local UI preview modifications (renames, merges, ignores) back to the initial sample dataset."
        confirmLabel="Reset Preview"
        onConfirm={() => {
          data.resetMockState();
          setConfirmReset(false);
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
};

export const SettingsPage: React.FC<{ onNavigate: (r: DashboardRoute) => void }> = ({ onNavigate }) => {
  const data = useData();
  const { settings, updateSettings, setTheme } = data;

  const events = getVisibleEvents(data, 'all');
  const rankings = computeTrackRankings(data, events);
  const active = rankings.find((r) => r.track.trackId === data.livePreview.activeTrackId) ?? rankings[0];

  const badgeText = !settings.badgeEnabled
    ? null
    : settings.badgeDisplayMode === 'hidden'
      ? null
      : settings.badgeDisplayMode === 'compact'
        ? `${active?.qualifiedPlays ?? 0}×`
        : settings.badgeDisplayMode === 'time_only'
          ? `${formatDurationCompact(active?.totalListenedMs ?? 0)}`
          : `Played ${active?.qualifiedPlays ?? 0}× • ${formatDurationCompact(active?.totalListenedMs ?? 0)}`;

  const renderInlineBadge = () =>
    badgeText ? (
      <button
        type="button"
        onClick={() => active && onNavigate({ page: 'track-detail', id: active.track.trackId })}
        title={
          settings.badgeShowFirstListen
            ? 'Open track details • First heard earlier this year'
            : 'Open track details in Dashboard'
        }
        className="tabular ytm-animate-pop"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          padding: '3px 10px',
          borderRadius: 9999,
          background: 'rgba(255, 255, 255, 0.12)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          color: '#ffffff',
          fontSize: 11,
          fontWeight: 600,
          whiteSpace: 'nowrap',
        }}
      >
        <EqualizerBars />
        <span>{badgeText}</span>
      </button>
    ) : null;

  return (
    <div className="ytm-animate-enter" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="ytm-section-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="ytm-section-eyebrow">Customize Everything</div>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 28 }}>Settings</h1>
        </div>
      </div>

      {/* Appearance & Glassmorphism Theme Picker */}
      <section className="ytm-panel" data-glass-sheen="true" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Palette size={18} color="var(--accent-primary)" />
          <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 18 }}>Appearance &amp; Theme</h2>
        </div>
        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
          Pick between frosted glassmorphism with ambient music aura or crisp classic YouTube Music surfaces.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(202px, 1fr))',
            gap: 10,
          }}
        >
          {THEME_OPTIONS.map((opt) => {
            const selected = settings.theme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={selected}
                onClick={() => setTheme(opt.value)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '11px 12px',
                  borderRadius: 14,
                  border: selected ? '1.5px solid var(--accent-primary)' : '1px solid var(--border-subtle)',
                  background: selected ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                  backdropFilter: 'var(--glass-blur-sm)',
                  WebkitBackdropFilter: 'var(--glass-blur-sm)',
                  boxShadow: 'var(--glass-highlight)',
                  textAlign: 'left',
                  transition: 'border-color var(--ease-ytm), transform var(--ease-ytm), background-color var(--ease-ytm)',
                }}
              >
                <span
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    background: opt.swatch,
                    border: '1px solid var(--border-strong)',
                    flexShrink: 0,
                  }}
                />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{opt.label}</div>
                  <div className="truncate" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                    {opt.desc}
                  </div>
                </div>
                {selected && <Check size={15} color="var(--accent-primary)" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* In-Player Badge Toggle & Setup Menu (inside Settings) */}
      <section className="ytm-panel" data-glass-sheen="true" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={17} color="var(--accent-primary)" />
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 18 }}>
                YouTube Music In-Player Badge
              </h2>
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 3 }}>
              Show your live play count and listen time right inside the <code style={{ fontFamily: 'var(--font-mono)' }}>music.youtube.com</code> player bar.
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: settings.badgeEnabled ? 'var(--status-active)' : 'var(--text-muted)',
              }}
            >
              {settings.badgeEnabled ? 'Enabled' : 'Disabled'}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={settings.badgeEnabled}
              aria-label="Enable In-Player Badge"
              className={`ytm-switch ${settings.badgeEnabled ? 'ytm-switch--on' : ''}`}
              onClick={() => updateSettings({ badgeEnabled: !settings.badgeEnabled })}
            >
              <span className="ytm-switch__thumb" />
            </button>
          </div>
        </div>

        {/* Badge Setup Options */}
        <div
          className="ytm-glass-well"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            padding: 14,
            opacity: settings.badgeEnabled ? 1 : 0.52,
            pointerEvents: settings.badgeEnabled ? 'auto' : 'none',
            transition: 'opacity var(--ease-ytm)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div style={{ fontWeight: 500, fontSize: 13 }}>Badge Format</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Choose how much detail appears beside the playing song
              </div>
            </div>
            <ChipBar
              options={[
                { value: 'always' as BadgeDisplayMode, label: 'Standard (42× • 2h 54m)' },
                { value: 'compact' as BadgeDisplayMode, label: 'Compact (42×)' },
                { value: 'time_only' as BadgeDisplayMode, label: 'Time Only (2h 54m)' },
                { value: 'hidden' as BadgeDisplayMode, label: 'Hidden' },
              ]}
              value={settings.badgeDisplayMode}
              onChange={(m) => updateSettings({ badgeDisplayMode: m })}
              ariaLabel="In-Player Badge Format"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div style={{ fontWeight: 500, fontSize: 13 }}>Player Bar Placement</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Pin beside the song title or tuck neatly near the right controls
              </div>
            </div>
            <ChipBar
              options={[
                { value: 'middle_title' as BadgePlacement, label: 'Next to Song Title' },
                { value: 'right_controls' as BadgePlacement, label: 'Right Controls' },
              ]}
              value={settings.badgePlacement}
              onChange={(p) => updateSettings({ badgePlacement: p })}
              ariaLabel="In-Player Badge Placement"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div>
              <div style={{ fontWeight: 500, fontSize: 13 }}>Highlight First-Listen Date on Hover</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Shows when you first discovered this song in the badge tooltip
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.badgeShowFirstListen}
              aria-label="Show first-listen tooltip"
              className={`ytm-switch ${settings.badgeShowFirstListen ? 'ytm-switch--on' : ''}`}
              onClick={() => updateSettings({ badgeShowFirstListen: !settings.badgeShowFirstListen })}
            >
              <span className="ytm-switch__thumb" />
            </button>
          </div>
        </div>

        {/* Live Simulated YTM Player Bar Preview */}
        <div>
          <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>
            Live YouTube Music Player Preview
          </div>
          <div
            style={{
              background: '#1c1c24',
              color: '#ffffff',
              borderRadius: 12,
              border: '1px solid rgba(255,255,255,0.12)',
              overflow: 'hidden',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)',
            }}
          >
            <div style={{ height: 2.5, background: 'rgba(255,255,255,0.14)' }}>
              <div style={{ height: '100%', width: '42%', background: 'linear-gradient(90deg, #ff1e4d, #a78bfa)' }} />
            </div>
            <div
              style={{
                minHeight: 70,
                padding: '8px 18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
                flexWrap: 'wrap',
              }}
            >
              {/* Left transport controls */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, color: '#ffffff' }}>
                <SkipBack size={18} />
                <span
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: '50%',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'rgba(255,255,255,0.12)',
                  }}
                >
                  {settings.trackingPaused ? <Play size={17} /> : <Pause size={17} />}
                </span>
                <SkipForward size={18} />
                <span className="tabular" style={{ fontSize: 12, color: '#b4b8c5' }}>2:14 / 7:47</span>
              </div>

              {/* Middle song row + optional badge */}
              {active && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1, justifyContent: 'center' }}>
                  <Artwork src={active.track.artworkUrl} alt={getDisplayTrackTitle(active.track)} size={40} variant="square" />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 500, fontSize: 14 }}>{getDisplayTrackTitle(active.track)}</span>
                      {settings.badgePlacement === 'middle_title' && renderInlineBadge()}
                    </div>
                    <div style={{ fontSize: 12, color: '#b4b8c5' }}>
                      {active.artists.map(getDisplayArtistName).join(', ')} • {active.album?.normalizedTitle ?? ''}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 10, color: '#b4b8c5' }}>
                    <ThumbsDown size={15} />
                    <ThumbsUp size={15} />
                    <MoreHorizontal size={15} />
                  </div>
                </div>
              )}

              {/* Right controls + optional badge slot */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#b4b8c5', fontSize: 12 }}>
                {settings.badgePlacement === 'right_controls' && renderInlineBadge()}
                {!settings.badgeEnabled && (
                  <span style={{ fontSize: 11, color: '#82889b', fontStyle: 'italic' }}>Badge hidden</span>
                )}
                <Heart size={15} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Qualification Rules + Embedded Popup Preview Bento */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: 18,
          alignItems: 'start',
        }}
      >
        {/* Tracking Rules */}
        <section className="ytm-panel" data-glass-sheen="true" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 18 }}>Listening Qualification &amp; Privacy</h2>

          {[
            {
              key: 'autoPauseIncognito' as const,
              title: 'Auto-pause in Incognito / Private windows',
              desc: 'Never capture or write listening events from private browsing tabs.',
            },
            {
              key: 'includePartialTimeInTotals' as const,
              title: 'Include partial listens (3s–29s) in total time',
              desc: 'Unqualified skips never increment play counts, only listening duration.',
            },
            {
              key: 'stripTopicAndNoise' as const,
              title: 'Clean upload tags (- Topic, Official Audio)',
              desc: 'Preserves Live, Acoustic, Remix, and featured artist tags cleanly.',
            },
            {
              key: 'excludeIgnoredFromAnalytics' as const,
              title: 'Exclude ignored tracks & artists from stats',
              desc: 'Keep ambient loops hidden from Wrapped, clocks, and rankings.',
            },
          ].map((item) => (
            <div
              key={item.key}
              className="ytm-glass-well"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 16,
                padding: '10px 12px',
              }}
            >
              <div>
                <div style={{ fontWeight: 500, fontSize: 13.5 }}>{item.title}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{item.desc}</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings[item.key]}
                aria-label={item.title}
                className={`ytm-switch ${settings[item.key] ? 'ytm-switch--on' : ''}`}
                onClick={() => updateSettings({ [item.key]: !settings[item.key] })}
              >
                <span className="ytm-switch__thumb" />
              </button>
            </div>
          ))}

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, paddingTop: 4 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
              <span>Min Seconds (default 30s)</span>
              <input
                type="number"
                min={5}
                max={180}
                value={settings.minSecondsThreshold}
                onChange={(e) => updateSettings({ minSecondsThreshold: Number(e.target.value) || 30 })}
                className="ytm-search-input"
                style={{ paddingLeft: 12, height: 36 }}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
              <span>Min Track % (default 50%)</span>
              <input
                type="number"
                min={10}
                max={90}
                value={settings.minPercentThreshold}
                onChange={(e) => updateSettings({ minPercentThreshold: Number(e.target.value) || 50 })}
                className="ytm-search-input"
                style={{ paddingLeft: 12, height: 36 }}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
              <span>Session Gap (minutes)</span>
              <input
                type="number"
                min={5}
                max={60}
                value={settings.sessionGapMinutes}
                onChange={(e) => updateSettings({ sessionGapMinutes: Number(e.target.value) || 15 })}
                className="ytm-search-input"
                style={{ paddingLeft: 12, height: 36 }}
              />
            </label>
          </div>

          <div className="ytm-glass-well" style={{ padding: '12px 14px' }}>
            <div className="ytm-section-eyebrow" style={{ marginBottom: 4 }}>Privacy Architecture</div>
            <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              Zero user accounts, zero cloud servers, zero telemetry — minimal permissions scoped strictly to{' '}
              <code style={{ fontFamily: 'var(--font-mono)' }}>https://music.youtube.com/*</code>.
            </p>
          </div>
        </section>

        {/* Toolbar Popup Preview */}
        <section className="ytm-panel" data-glass-sheen="true" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
          <div style={{ width: '100%' }}>
            <div className="ytm-section-eyebrow">Extension Popup</div>
            <h2 style={{ margin: '2px 0 4px', fontFamily: 'var(--font-display)', fontSize: 18 }}>
              Browser Toolbar Popup Preview
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)' }}>
              Interactive preview of the toolbar popup.
            </p>
          </div>
          <div style={{ paddingTop: 4, maxWidth: '100%', overflowX: 'auto' }}>
            <PopupView
              onOpenDashboard={(hash) => {
                if (hash?.includes('overview')) onNavigate({ page: 'overview' });
                else if (hash?.includes('track/')) {
                  const tid = decodeURIComponent(hash.split('track/')[1] ?? '');
                  if (tid) onNavigate({ page: 'track-detail', id: tid });
                } else onNavigate({ page: 'wrapped' });
              }}
            />
          </div>
        </section>
      </div>
    </div>
  );
};
