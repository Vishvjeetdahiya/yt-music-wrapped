import React, { useMemo, useState } from 'react';
import { Check, Eye, EyeOff, GitMerge, RotateCcw, Undo2 } from 'lucide-react';
import { Artwork } from '../../components/common/Artwork';
import { ChipBar } from '../../components/common/ChipBar';
import { useData } from '../../data/dataProvider';
import { getDisplayArtistName, getDisplayTrackTitle } from '../../utils/format';
import { BackupPage } from '../settings/SettingsPages';

export type CurationTab = 'tracks' | 'artists' | 'merge' | 'ignored' | 'backup';

export const CurationPage: React.FC<{
  tab: CurationTab;
  onTabChange: (t: CurationTab) => void;
  searchQuery: string;
}> = ({ tab, onTabChange, searchQuery }) => {
  const data = useData();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftValue, setDraftValue] = useState('');
  const [mergeKind, setMergeKind] = useState<'track' | 'artist'>('track');
  const [targetId, setTargetId] = useState('');
  const [sourceId, setSourceId] = useState('');

  const q = searchQuery.trim().toLowerCase();
  const activeTracks = useMemo(
    () =>
      data.tracks.filter(
        (t) =>
          !t.mergedIntoId &&
          (!q ||
            getDisplayTrackTitle(t).toLowerCase().includes(q) ||
            t.rawTitle.toLowerCase().includes(q)),
      ),
    [data.tracks, q],
  );

  const activeArtists = useMemo(
    () =>
      data.artists.filter(
        (a) =>
          !a.mergedIntoId &&
          (!q ||
            getDisplayArtistName(a).toLowerCase().includes(q) ||
            a.rawName.toLowerCase().includes(q)),
      ),
    [data.artists, q],
  );

  const ignoredTracks = data.tracks.filter((t) => t.isIgnored || t.isHidden);
  const ignoredArtists = data.artists.filter((a) => a.isIgnored);

  return (
    <div className="ytm-animate-enter" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="ytm-section-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="ytm-section-eyebrow">Library Hygiene &amp; Portability</div>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 28 }}>Cleanup &amp; Backup</h1>
        </div>
      </div>

      <ChipBar
        options={[
          { value: 'tracks', label: 'Track Editor' },
          { value: 'artists', label: 'Artist Editor' },
          { value: 'merge', label: 'Duplicate Merging', count: data.suggestions.length },
          { value: 'ignored', label: 'Ignore List', count: ignoredTracks.length + ignoredArtists.length },
          { value: 'backup', label: 'Backup & Restore' },
        ]}
        value={tab}
        onChange={onTabChange}
      />

      {tab === 'tracks' && (
        <div className="ytm-panel" style={{ padding: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {activeTracks.map((trk) => {
              const isEditing = editingId === `t_${trk.trackId}`;
              return (
                <div
                  key={trk.trackId}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '10px 10px',
                    borderBottom: '1px solid var(--border-subtle)',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 240 }}>
                    <Artwork src={trk.artworkUrl} alt={getDisplayTrackTitle(trk)} size={42} variant="square" />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      {isEditing ? (
                        <form
                          style={{ display: 'flex', gap: 8, alignItems: 'center' }}
                          onSubmit={(e) => {
                            e.preventDefault();
                            data.renameTrack(trk.trackId, draftValue.trim() || null);
                            setEditingId(null);
                          }}
                        >
                          <input
                            type="text"
                            className="ytm-search-input"
                            style={{ height: 32, paddingLeft: 10 }}
                            value={draftValue}
                            onChange={(e) => setDraftValue(e.target.value)}
                            autoFocus
                          />
                          <button type="submit" className="ytm-pill-btn ytm-pill-btn--primary" style={{ height: 32 }}>
                            <Check size={14} />
                          </button>
                        </form>
                      ) : (
                        <>
                          <div style={{ fontWeight: 500 }}>{getDisplayTrackTitle(trk)}</div>
                          <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                            Raw: <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{trk.rawTitle}</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className="ytm-pill-btn ytm-pill-btn--secondary"
                      style={{ height: 32, padding: '0 12px', fontSize: 12 }}
                      onClick={() => {
                        setEditingId(`t_${trk.trackId}`);
                        setDraftValue(getDisplayTrackTitle(trk));
                      }}
                    >
                      Rename
                    </button>
                    {trk.customTitle && (
                      <button
                        type="button"
                        className="ytm-pill-btn ytm-pill-btn--outline"
                        style={{ height: 32, padding: '0 12px', fontSize: 12 }}
                        onClick={() => data.renameTrack(trk.trackId, null)}
                      >
                        <RotateCcw size={13} />
                        <span>Reset</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'artists' && (
        <div className="ytm-panel" style={{ padding: 12 }}>
          {activeArtists.map((art) => {
            const isEditing = editingId === `a_${art.artistId}`;
            return (
              <div
                key={art.artistId}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '10px 10px',
                  borderBottom: '1px solid var(--border-subtle)',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, minWidth: 220 }}>
                  <Artwork src={art.avatarUrl} alt={getDisplayArtistName(art)} size={42} variant="circle" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {isEditing ? (
                      <form
                        style={{ display: 'flex', gap: 8 }}
                        onSubmit={(e) => {
                          e.preventDefault();
                          data.renameArtist(art.artistId, draftValue.trim() || null);
                          setEditingId(null);
                        }}
                      >
                        <input
                          type="text"
                          className="ytm-search-input"
                          style={{ height: 32, paddingLeft: 10 }}
                          value={draftValue}
                          onChange={(e) => setDraftValue(e.target.value)}
                          autoFocus
                        />
                        <button type="submit" className="ytm-pill-btn ytm-pill-btn--primary" style={{ height: 32 }}>
                          <Check size={14} />
                        </button>
                      </form>
                    ) : (
                      <>
                        <div style={{ fontWeight: 500 }}>{getDisplayArtistName(art)}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          Raw: {art.rawName}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="ytm-pill-btn ytm-pill-btn--secondary"
                    style={{ height: 32, padding: '0 12px', fontSize: 12 }}
                    onClick={() => {
                      setEditingId(`a_${art.artistId}`);
                      setDraftValue(getDisplayArtistName(art));
                    }}
                  >
                    Rename
                  </button>
                  {art.customName && (
                    <button
                      type="button"
                      className="ytm-pill-btn ytm-pill-btn--outline"
                      style={{ height: 32, padding: '0 12px', fontSize: 12 }}
                      onClick={() => data.renameArtist(art.artistId, null)}
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'merge' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {data.suggestions.length > 0 && (
            <div className="ytm-panel" style={{ padding: 18 }}>
              <div className="ytm-section-eyebrow">Smart Merge Suggestions</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10 }}>
                {data.suggestions.map((sug) => {
                  const target = data.tracks.find((t) => t.trackId === sug.targetId);
                  const source = data.tracks.find((t) => t.trackId === sug.sourceId);
                  if (!target || !source) return null;
                  return (
                    <div
                      key={sug.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        padding: 12,
                        borderRadius: 8,
                        background: 'var(--bg-elevated)',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>
                          {source.rawTitle} → {target.rawTitle}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{sug.reason}</div>
                      </div>
                      <button
                        type="button"
                        className="ytm-pill-btn ytm-pill-btn--primary"
                        style={{ height: 32, padding: '0 14px', fontSize: 12 }}
                        onClick={() => data.mergeTracks(sug.targetId, sug.sourceId)}
                      >
                        <GitMerge size={14} />
                        <span>Merge Tracks</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Manual Merge Builder */}
          <div className="ytm-panel" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div className="ytm-section-eyebrow">Manual Entity Merge</div>
              <ChipBar
                options={[
                  { value: 'track', label: 'Merge Tracks' },
                  { value: 'artist', label: 'Merge Artists' },
                ]}
                value={mergeKind}
                onChange={(k) => {
                  setMergeKind(k);
                  setTargetId('');
                  setSourceId('');
                }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
                <span>Source (will merge into target)</span>
                <select
                  className="ytm-search-input"
                  style={{ paddingLeft: 12 }}
                  value={sourceId}
                  onChange={(e) => setSourceId(e.target.value)}
                >
                  <option value="">Select source...</option>
                  {(mergeKind === 'track' ? activeTracks : activeArtists).map((item) => {
                    const id = 'trackId' in item ? item.trackId : item.artistId;
                    const label = 'trackId' in item ? `${getDisplayTrackTitle(item)} (${item.primaryVideoId})` : getDisplayArtistName(item);
                    return <option key={id} value={id}>{label}</option>;
                  })}
                </select>
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
                <span>Canonical Target</span>
                <select
                  className="ytm-search-input"
                  style={{ paddingLeft: 12 }}
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                >
                  <option value="">Select target...</option>
                  {(mergeKind === 'track' ? activeTracks : activeArtists).map((item) => {
                    const id = 'trackId' in item ? item.trackId : item.artistId;
                    const label = 'trackId' in item ? `${getDisplayTrackTitle(item)} (${item.primaryVideoId})` : getDisplayArtistName(item);
                    return <option key={id} value={id}>{label}</option>;
                  })}
                </select>
              </label>
            </div>

            <div>
              <button
                type="button"
                className="ytm-pill-btn ytm-pill-btn--primary"
                disabled={!targetId || !sourceId || targetId === sourceId}
                style={{ opacity: !targetId || !sourceId || targetId === sourceId ? 0.4 : 1 }}
                onClick={() => {
                  if (mergeKind === 'track') data.mergeTracks(targetId, sourceId);
                  else data.mergeArtists(targetId, sourceId);
                  setSourceId('');
                }}
              >
                <GitMerge size={14} />
                <span>Execute Merge</span>
              </button>
            </div>
          </div>

          {data.undoLog.length > 0 && (
            <div className="ytm-panel" style={{ padding: 18 }}>
              <div className="ytm-section-eyebrow" style={{ marginBottom: 10 }}>Recent Mutation History</div>
              {data.undoLog.slice(0, 6).map((u) => (
                <div key={u.undoId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)', fontSize: 13 }}>
                  <span>{u.summary}</span>
                  <button
                    type="button"
                    className="ytm-pill-btn ytm-pill-btn--secondary"
                    style={{ height: 28, padding: '0 10px', fontSize: 12 }}
                    onClick={() => data.undoMutation(u.undoId)}
                  >
                    <Undo2 size={13} />
                    <span>Undo</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'ignored' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
          <div className="ytm-panel" style={{ padding: 18 }}>
            <div className="ytm-section-eyebrow" style={{ marginBottom: 10 }}>
              Ignored &amp; Hidden Tracks ({ignoredTracks.length})
            </div>
            {ignoredTracks.map((t) => (
              <div key={t.trackId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)', gap: 10 }}>
                <div style={{ minWidth: 0 }}>
                  <div className="truncate" style={{ fontWeight: 500 }}>{getDisplayTrackTitle(t)}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                    {t.isHidden ? 'Hidden' : 'Ignored'}
                  </div>
                </div>
                <button
                  type="button"
                  className="ytm-pill-btn ytm-pill-btn--secondary"
                  style={{ height: 30, padding: '0 12px', fontSize: 12 }}
                  onClick={() => (t.isHidden ? data.unhideTrack(t.trackId) : data.toggleIgnoreTrack(t.trackId))}
                >
                  <Eye size={13} />
                  <span>Restore</span>
                </button>
              </div>
            ))}
            {ignoredTracks.length === 0 && (
              <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>No ignored tracks.</p>
            )}
          </div>

          <div className="ytm-panel" style={{ padding: 18 }}>
            <div className="ytm-section-eyebrow" style={{ marginBottom: 10 }}>
              Ignored Artists ({ignoredArtists.length})
            </div>
            {ignoredArtists.map((a) => (
              <div key={a.artistId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border-subtle)', gap: 10 }}>
                <div style={{ fontWeight: 500 }}>{getDisplayArtistName(a)}</div>
                <button
                  type="button"
                  className="ytm-pill-btn ytm-pill-btn--secondary"
                  style={{ height: 30, padding: '0 12px', fontSize: 12 }}
                  onClick={() => data.toggleIgnoreArtist(a.artistId)}
                >
                  <EyeOff size={13} />
                  <span>Restore</span>
                </button>
              </div>
            ))}
            {ignoredArtists.length === 0 && (
              <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>No ignored artists.</p>
            )}
          </div>
        </div>
      )}

      {tab === 'backup' && <BackupPage embedded />}
    </div>
  );
};
