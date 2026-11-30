import React, { useState } from 'react';
import { Download, Heart, MoreHorizontal, Pause, Play, RotateCcw, ShieldCheck, SkipBack, SkipForward, ThumbsDown, ThumbsUp, Upload } from 'lucide-react';
import { Artwork } from '../../components/common/Artwork';
import { ChipBar } from '../../components/common/ChipBar';
import { ConfirmDialog } from '../../components/common/StatusBadge';
import { computeTrackRankings, getVisibleEvents } from '../../data/analyticsSelectors';
import { useData } from '../../data/dataProvider';
import { PopupView } from '../popup/PopupView';
import type { BadgeDisplayMode, DashboardRoute, ThemePreference } from '../../types/domain';
import { formatDurationCompact, getDisplayArtistName, getDisplayTrackTitle } from '../../utils/format';

export const BackupPage: React.FC = () => {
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
      <div className="ytm-section-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="ytm-section-eyebrow">Data Ownership &amp; Portability</div>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 28 }}>Backup &amp; Storage</h1>
        </div>
      </div>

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
            Inspect a `yt-music-wrapped-backup` JSON file to verify structure before importing. Full idempotent DB write connects in Phase 3.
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
  const { settings, updateSettings, setTheme } = useData();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div className="ytm-section-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="ytm-section-eyebrow">Preferences &amp; Privacy</div>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 28 }}>Settings</h1>
        </div>
        <button
          type="button"
          className="ytm-pill-btn ytm-pill-btn--secondary"
          onClick={() => onNavigate({ page: 'badge-preview' })}
        >
          Inspect Popup &amp; YTM Player Badge
        </button>
      </div>

      {/* Appearance */}
      <section className="ytm-panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 18 }}>Appearance</h2>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontWeight: 500 }}>Color Theme</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              YouTube Music native obsidian dark, crisp light, or follow OS setting
            </div>
          </div>
          <ChipBar
            options={[
              { value: 'dark' as ThemePreference, label: 'Dark' },
              { value: 'light' as ThemePreference, label: 'Light' },
              { value: 'system' as ThemePreference, label: 'System' },
            ]}
            value={settings.theme}
            onChange={setTheme}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ fontWeight: 500 }}>YouTube Music Player Bar Badge</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Display subtle track play stats directly inside music.youtube.com
            </div>
          </div>
          <ChipBar
            options={[
              { value: 'always' as BadgeDisplayMode, label: 'Always' },
              { value: 'known_only' as BadgeDisplayMode, label: 'Played Only' },
              { value: 'compact' as BadgeDisplayMode, label: 'Compact (34×)' },
              { value: 'hidden' as BadgeDisplayMode, label: 'Hidden' },
            ]}
            value={settings.badgeDisplayMode}
            onChange={(m) => updateSettings({ badgeDisplayMode: m })}
          />
        </div>
      </section>

      {/* Tracking Rules */}
      <section className="ytm-panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 18 }}>Listening Qualification &amp; Privacy</h2>

        {[
          {
            key: 'autoPauseIncognito' as const,
            title: 'Auto-pause in Incognito / Private windows',
            desc: 'Never capture or write listening events from private browsing tabs.',
          },
          {
            key: 'includePartialTimeInTotals' as const,
            title: 'Include partial listens (3s–29s) in total listening time',
            desc: 'Unqualified skips never increment play counts, but still reflect real time listened.',
          },
          {
            key: 'stripTopicAndNoise' as const,
            title: 'Clean upload tags (- Topic, Official Audio, Lyrics)',
            desc: 'Preserves Live, Acoustic, Remix, and featured artist tags alongside immutable raw metadata.',
          },
          {
            key: 'excludeIgnoredFromAnalytics' as const,
            title: 'Exclude ignored tracks & artists from analytics',
            desc: 'Keep sleep sounds or ambient loops hidden from Wrapped, clocks, and rankings.',
          },
        ].map((item) => (
          <label
            key={item.key}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 16,
              padding: '6px 0',
              cursor: 'pointer',
            }}
          >
            <div>
              <div style={{ fontWeight: 500 }}>{item.title}</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{item.desc}</div>
            </div>
            <input
              type="checkbox"
              checked={settings[item.key]}
              onChange={(e) => updateSettings({ [item.key]: e.target.checked })}
              style={{ width: 18, height: 18, accentColor: 'var(--accent-primary)' }}
            />
          </label>
        ))}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, paddingTop: 6 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
            <span>Min Seconds to Qualify (default 30s)</span>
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
            <span>Min Track % to Qualify (default 50%)</span>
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
            <span>Session Gap Threshold (minutes)</span>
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
      </section>

      {/* Privacy Commitment */}
      <section className="ytm-panel" style={{ padding: 20 }}>
        <div className="ytm-section-eyebrow">Privacy Architecture</div>
        <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
          YT Music Wrapped uses zero user accounts, zero cloud databases, zero analytics beacons, and requests only minimal extension permissions scoped to{' '}
          <code style={{ fontFamily: 'var(--font-mono)' }}>https://music.youtube.com/*</code>.
        </p>
      </section>
    </div>
  );
};

export const BadgeAndPopupPreviewPage: React.FC<{ onNavigate: (r: DashboardRoute) => void }> = ({ onNavigate }) => {
  const data = useData();
  const events = getVisibleEvents(data, 'all');
  const rankings = computeTrackRankings(data, events, 'all');
  const active = rankings.find((r) => r.track.trackId === data.livePreview.activeTrackId) ?? rankings[0];

  const badgeText =
    data.settings.badgeDisplayMode === 'hidden'
      ? null
      : data.settings.badgeDisplayMode === 'compact'
        ? `${active?.qualifiedPlays ?? 0}×`
        : `Played ${active?.qualifiedPlays ?? 0}× • ${formatDurationCompact(active?.totalListenedMs ?? 0)}`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div className="ytm-section-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="ytm-section-eyebrow">Extension Surfaces Preview</div>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 28 }}>
            Popup &amp; YouTube Music Player Badge
          </h1>
        </div>
      </div>

      {/* Simulated YouTube Music Player Bar with Inline Badge */}
      <section>
        <h2 className="ytm-section-title" style={{ marginBottom: 10 }}>
          In-Player Badge Simulation
        </h2>
        <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
          <ChipBar
            options={[
              { value: 'always' as BadgeDisplayMode, label: 'Standard Pill' },
              { value: 'compact' as BadgeDisplayMode, label: 'Compact (34×)' },
              { value: 'hidden' as BadgeDisplayMode, label: 'Hidden' },
            ]}
            value={data.settings.badgeDisplayMode === 'known_only' ? 'always' : data.settings.badgeDisplayMode}
            onChange={(m) => data.updateSettings({ badgeDisplayMode: m })}
          />
        </div>

        {/* Simulated YTM dark player bar */}
        <div
          style={{
            background: '#212121',
            color: '#ffffff',
            borderRadius: 10,
            border: '1px solid rgba(255,255,255,0.1)',
            overflow: 'hidden',
          }}
        >
          <div style={{ height: 2, background: 'rgba(255,255,255,0.14)' }}>
            <div style={{ height: '100%', width: '42%', background: '#FF0033' }} />
          </div>
          <div
            style={{
              minHeight: 72,
              padding: '8px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              flexWrap: 'wrap',
            }}
          >
            {/* Left controls */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, color: '#ffffff' }}>
              <SkipBack size={18} />
              <span style={{ width: 34, height: 34, borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.1)' }}>
                {data.settings.trackingPaused ? <Play size={17} /> : <Pause size={17} />}
              </span>
              <SkipForward size={18} />
              <span className="tabular" style={{ fontSize: 12, color: '#aaaaaa' }}>2:14 / 7:47</span>
            </div>

            {/* Middle controls with Shadow-DOM Badge */}
            {active && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: 1, justifyContent: 'center' }}>
                <Artwork src={active.track.artworkUrl} alt={getDisplayTrackTitle(active.track)} size={40} variant="square" />
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 500, fontSize: 14 }}>{getDisplayTrackTitle(active.track)}</span>
                    {badgeText && (
                      <button
                        type="button"
                        onClick={() => onNavigate({ page: 'track-detail', id: active.track.trackId })}
                        title="Open track details in Dashboard"
                        className="tabular"
                        style={{
                          padding: '2px 9px',
                          borderRadius: 9999,
                          background: 'rgba(255, 255, 255, 0.08)',
                          border: '1px solid rgba(255, 255, 255, 0.14)',
                          color: '#ffffff',
                          fontSize: 11,
                          fontWeight: 500,
                        }}
                      >
                        {badgeText}
                      </button>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: '#aaaaaa' }}>
                    {active.artists.map(getDisplayArtistName).join(', ')} • {active.album?.normalizedTitle ?? ''}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 10, color: '#aaaaaa' }}>
                  <ThumbsDown size={15} />
                  <ThumbsUp size={15} />
                  <MoreHorizontal size={15} />
                </div>
              </div>
            )}

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#aaaaaa', fontSize: 12 }}>
              <Heart size={15} />
              <span>YTM Player Simulation</span>
            </div>
          </div>
        </div>
      </section>

      {/* Extension Popup Live Interactive Preview */}
      <section>
        <h2 className="ytm-section-title" style={{ marginBottom: 12 }}>
          Browser Toolbar Popup Preview (380×520px)
        </h2>
        <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
          <PopupView
            onOpenDashboard={(hash) => {
              if (hash?.includes('wrapped')) onNavigate({ page: 'wrapped' });
              else if (hash?.includes('settings')) onNavigate({ page: 'settings' });
              else onNavigate({ page: 'overview' });
            }}
          />
        </div>
      </section>
    </div>
  );
};
