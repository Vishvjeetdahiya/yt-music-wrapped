import React, { useMemo, useState } from 'react';
import { LayoutGrid, List, Trash2 } from 'lucide-react';
import { Artwork } from '../../components/common/Artwork';
import { ChipBar } from '../../components/common/ChipBar';
import { MediaCard } from '../../components/common/MediaCard';
import { TrackRow } from '../../components/common/TrackRow';
import {
  computeAlbumRankings,
  computeArtistRankings,
  computeTrackRankings,
  getVisibleEvents,
} from '../../data/analyticsSelectors';
import { useData } from '../../data/dataProvider';
import type { ContentType, DashboardRoute, TimePeriod } from '../../types/domain';
import {
  formatDateTimeShort,
  formatDurationCompact,
  getDisplayAlbumTitle,
  getDisplayArtistName,
  getDisplayTrackTitle,
} from '../../utils/format';

const PERIOD_CHIPS: Array<{ value: TimePeriod; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'year', label: 'This Year' },
  { value: 'all', label: 'All-Time' },
];

export const TopTracksPage: React.FC<{
  period: TimePeriod;
  onPeriodChange: (p: TimePeriod) => void;
  searchQuery: string;
  onNavigate: (r: DashboardRoute) => void;
  embedded?: boolean;
}> = ({ period, onPeriodChange, searchQuery, onNavigate, embedded = false }) => {
  const data = useData();
  const [sortBy, setSortBy] = useState<'time' | 'plays'>('time');
  const [contentType, setContentType] = useState<'all' | ContentType>('all');
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');

  const events = useMemo(() => getVisibleEvents(data, period), [data, period]);
  const rankings = useMemo(() => computeTrackRankings(data, events), [data, events]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rankings
      .filter((item) => {
        if (contentType !== 'all' && item.track.contentType !== contentType) return false;
        if (!q) return true;
        const title = getDisplayTrackTitle(item.track).toLowerCase();
        const artists = item.artists.map(getDisplayArtistName).join(' ').toLowerCase();
        const album = item.album ? getDisplayAlbumTitle(item.album).toLowerCase() : '';
        return title.includes(q) || artists.includes(q) || album.includes(q);
      })
      .sort((a, b) => {
        if (sortBy === 'plays') return b.qualifiedPlays - a.qualifiedPlays || b.totalListenedMs - a.totalListenedMs;
        return b.totalListenedMs - a.totalListenedMs;
      });
  }, [rankings, searchQuery, contentType, sortBy]);

  return (
    <div className="ytm-animate-enter" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {!embedded && (
        <div className="ytm-section-header" style={{ marginBottom: 0 }}>
          <div>
            <div className="ytm-section-eyebrow">Top Music</div>
            <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 28 }}>Top Tracks</h1>
          </div>
          <span className="tabular" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            {filtered.length} tracks
          </span>
        </div>
      )}

      <ChipBar options={PERIOD_CHIPS} value={period} onChange={onPeriodChange} />

      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <ChipBar
          options={[
            { value: 'all', label: 'All Types' },
            { value: 'song', label: 'Songs' },
            { value: 'video', label: 'Music Videos' },
            { value: 'podcast', label: 'Podcasts' },
            { value: 'upload', label: 'Uploads' },
          ]}
          value={contentType}
          onChange={setContentType}
          ariaLabel="Filter by content type"
        />

        <ChipBar
          options={[
            { value: 'time', label: 'Sort: Time' },
            { value: 'plays', label: 'Sort: Plays' },
          ]}
          value={sortBy}
          onChange={setSortBy}
          ariaLabel="Sort top tracks"
        />
      </div>

      <div className="ytm-panel" style={{ padding: '6px 8px' }}>
        {filtered.map((item, idx) => (
          <TrackRow
            key={item.track.trackId}
            rank={idx + 1}
            item={item}
            onInspectTrack={(id) => onNavigate({ page: 'track-detail', id })}
            onInspectArtist={(id) => onNavigate({ page: 'artist-detail', id })}
            onInspectAlbum={(id) => onNavigate({ page: 'album-detail', id })}
            onQuickEdit={(id) => {
              setEditingTrackId(id);
              setDraftTitle(getDisplayTrackTitle(item.track));
            }}
            onQuickIgnore={(id) => data.toggleIgnoreTrack(id)}
          />
        ))}
        {filtered.length === 0 && (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-secondary)' }}>
            No tracks match your active filter.
          </div>
        )}
      </div>

      {editingTrackId && (
        <div className="ytm-modal-backdrop" role="dialog" aria-modal="true">
          <form
            className="ytm-modal"
            onSubmit={(e) => {
              e.preventDefault();
              data.renameTrack(editingTrackId, draftTitle.trim() || null);
              setEditingTrackId(null);
            }}
          >
            <h3 style={{ margin: '0 0 12px', fontFamily: 'var(--font-display)' }}>Rename Display Title</h3>
            <input
              type="text"
              className="ytm-search-input"
              style={{ paddingLeft: 14, marginBottom: 16 }}
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              autoFocus
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="ytm-pill-btn ytm-pill-btn--secondary"
                onClick={() => setEditingTrackId(null)}
              >
                Cancel
              </button>
              <button type="submit" className="ytm-pill-btn ytm-pill-btn--primary">
                Save Title
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const TopArtistsPage: React.FC<{
  period: TimePeriod;
  onPeriodChange: (p: TimePeriod) => void;
  searchQuery: string;
  onNavigate: (r: DashboardRoute) => void;
}> = ({ period, onPeriodChange, searchQuery, onNavigate }) => {
  const data = useData();
  const [sortBy, setSortBy] = useState<'time' | 'plays' | 'tracks'>('time');
  const events = useMemo(() => getVisibleEvents(data, period), [data, period]);
  const trackRankings = useMemo(() => computeTrackRankings(data, events), [data, events]);
  const artists = useMemo(() => computeArtistRankings(data, trackRankings), [data, trackRankings]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return artists
      .filter((a) => !q || getDisplayArtistName(a.artist).toLowerCase().includes(q))
      .sort((a, b) => {
        if (sortBy === 'plays') return b.qualifiedPlays - a.qualifiedPlays;
        if (sortBy === 'tracks') return b.uniqueTracksCount - a.uniqueTracksCount;
        return b.totalListenedMs - a.totalListenedMs;
      });
  }, [artists, searchQuery, sortBy]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="ytm-section-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="ytm-section-eyebrow">Library Rankings</div>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 28 }}>Top Artists</h1>
        </div>
        <span className="tabular" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          {filtered.length} artists
        </span>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <ChipBar options={PERIOD_CHIPS} value={period} onChange={onPeriodChange} />
        <ChipBar
          options={[
            { value: 'time', label: 'Sort: Time' },
            { value: 'plays', label: 'Plays' },
            { value: 'tracks', label: 'Unique Tracks' },
          ]}
          value={sortBy}
          onChange={setSortBy}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {filtered.map((item, idx) => (
          <div
            key={item.artist.artistId}
            className="ytm-panel"
            style={{
              padding: '14px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <span className="tabular" style={{ width: 24, fontWeight: 700, color: idx === 0 ? 'var(--accent-primary)' : 'var(--text-secondary)' }}>
                {idx + 1}
              </span>
              <button
                type="button"
                onClick={() => onNavigate({ page: 'artist-detail', id: item.artist.artistId })}
                style={{ background: 'none', border: 'none', padding: 0, display: 'inline-flex', alignItems: 'center', gap: 14, flex: 1, minWidth: 200, textAlign: 'left' }}
              >
                <Artwork src={item.artist.avatarUrl} alt={getDisplayArtistName(item.artist)} size={52} variant="circle" />
                <div style={{ minWidth: 0 }}>
                  <div className="truncate" style={{ fontWeight: 600, fontSize: 16 }}>
                    {getDisplayArtistName(item.artist)}
                  </div>
                  <div className="tabular" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {item.uniqueTracksCount} unique tracks • {item.sharePercent.toFixed(1)}% of listening
                  </div>
                </div>
              </button>

              <div className="tabular" style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 600, fontSize: 15 }}>{formatDurationCompact(item.totalListenedMs)}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{item.qualifiedPlays} plays</div>
              </div>
            </div>

            <div style={{ height: 4, borderRadius: 2, background: 'var(--bg-elevated)', overflow: 'hidden' }}>
              <div style={{ width: `${Math.min(100, item.sharePercent * 2.5)}%`, height: '100%', background: 'var(--accent-primary)' }} />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {item.topTracks.slice(0, 3).map((t) => (
                <button
                  key={t.track.trackId}
                  type="button"
                  className="ytm-chip"
                  style={{ height: 28, fontSize: 12 }}
                  onClick={() => onNavigate({ page: 'track-detail', id: t.track.trackId })}
                >
                  <span className="truncate" style={{ maxWidth: 180 }}>{getDisplayTrackTitle(t.track)}</span>
                  <span className="tabular" style={{ color: 'var(--text-secondary)' }}>{t.qualifiedPlays}×</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const TopAlbumsPage: React.FC<{
  period: TimePeriod;
  onPeriodChange: (p: TimePeriod) => void;
  searchQuery: string;
  onNavigate: (r: DashboardRoute) => void;
}> = ({ period, onPeriodChange, searchQuery, onNavigate }) => {
  const data = useData();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const events = useMemo(() => getVisibleEvents(data, period), [data, period]);
  const trackRankings = useMemo(() => computeTrackRankings(data, events), [data, events]);
  const albums = useMemo(() => computeAlbumRankings(data, trackRankings), [data, trackRankings]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return albums.filter((a) => {
      if (!q) return true;
      return (
        getDisplayAlbumTitle(a.album).toLowerCase().includes(q) ||
        (a.primaryArtist && getDisplayArtistName(a.primaryArtist).toLowerCase().includes(q))
      );
    });
  }, [albums, searchQuery]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="ytm-section-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="ytm-section-eyebrow">Library Rankings</div>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 28 }}>Top Albums</h1>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button
            type="button"
            className={`ytm-icon-btn ${viewMode === 'grid' ? 'ytm-chip--active' : ''}`}
            aria-label="Grid view"
            onClick={() => setViewMode('grid')}
          >
            <LayoutGrid size={17} />
          </button>
          <button
            type="button"
            className={`ytm-icon-btn ${viewMode === 'list' ? 'ytm-chip--active' : ''}`}
            aria-label="List view"
            onClick={() => setViewMode('list')}
          >
            <List size={17} />
          </button>
        </div>
      </div>

      <ChipBar options={PERIOD_CHIPS} value={period} onChange={onPeriodChange} />

      {viewMode === 'grid' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(172px, 1fr))', gap: 14 }}>
          {filtered.map((item) => (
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
      ) : (
        <div className="ytm-panel" style={{ padding: 6 }}>
          {filtered.map((item, idx) => (
            <button
              key={item.album.albumId}
              type="button"
              onClick={() => onNavigate({ page: 'album-detail', id: item.album.albumId })}
              className="ytm-track-row"
              style={{ width: '100%', background: 'transparent', border: 'none', textAlign: 'left' }}
            >
              <span className="ytm-track-row__rank tabular">{idx + 1}</span>
              <Artwork src={item.album.artworkUrl} alt={getDisplayAlbumTitle(item.album)} size={40} variant="square" />
              <div style={{ minWidth: 0 }}>
                <div className="truncate" style={{ fontWeight: 500 }}>{getDisplayAlbumTitle(item.album)}</div>
                <div className="truncate" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {item.primaryArtist ? getDisplayArtistName(item.primaryArtist) : 'Album'} • {item.album.releaseYear ?? ''}
                </div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }} className="tabular">
                {item.uniqueTracksPlayed} tracks heard
              </div>
              <div className="tabular" style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 500 }}>{formatDurationCompact(item.totalListenedMs)}</div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{item.qualifiedPlays} plays</div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const ListeningHistoryPage: React.FC<{
  searchQuery: string;
  onNavigate: (r: DashboardRoute) => void;
}> = ({ searchQuery, onNavigate }) => {
  const data = useData();
  const [filter, setFilter] = useState<'all' | 'qualified' | 'skips'>('all');
  const [limit, setLimit] = useState(50);

  const trackMap = useMemo(() => new Map(data.tracks.map((t) => [t.trackId, t])), [data.tracks]);
  const artistMap = useMemo(() => new Map(data.artists.map((a) => [a.artistId, a])), [data.artists]);

  const rows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...data.events]
      .sort((a, b) => b.startedAt - a.startedAt)
      .filter((ev) => {
        if (filter === 'qualified' && !ev.isQualifiedPlay) return false;
        if (filter === 'skips' && ev.isQualifiedPlay) return false;
        const trk = trackMap.get(ev.trackId);
        if (!trk) return false;
        if (!q) return true;
        const title = getDisplayTrackTitle(trk).toLowerCase();
        const artistStr = trk.artistIds
          .map((aid) => artistMap.get(aid))
          .filter(Boolean)
          .map((a) => getDisplayArtistName(a!))
          .join(' ')
          .toLowerCase();
        return title.includes(q) || artistStr.includes(q);
      });
  }, [data.events, filter, searchQuery, trackMap, artistMap]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="ytm-section-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="ytm-section-eyebrow">Audit Log</div>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 28 }}>Listening Activity</h1>
        </div>
        <span className="tabular" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          {rows.length} captures
        </span>
      </div>

      <ChipBar
        options={[
          { value: 'all', label: 'All Captures', count: data.events.length },
          { value: 'qualified', label: 'Qualified Plays' },
          { value: 'skips', label: 'Quick Skips' },
        ]}
        value={filter}
        onChange={setFilter}
      />

      <div className="ytm-panel" style={{ padding: '4px 8px' }}>
        {rows.slice(0, limit).map((ev) => {
          const trk = trackMap.get(ev.trackId)!;
          const artNames = trk.artistIds
            .map((id) => artistMap.get(id))
            .filter(Boolean)
            .map((a) => getDisplayArtistName(a!))
            .join(', ');
          return (
            <div key={ev.eventId} className="ytm-track-row ytm-track-row--no-rank">
              <Artwork src={trk.artworkUrl} alt={getDisplayTrackTitle(trk)} size={40} variant="square" />
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    type="button"
                    className="ytm-track-row__title truncate"
                    onClick={() => onNavigate({ page: 'track-detail', id: trk.trackId })}
                  >
                    {getDisplayTrackTitle(trk)}
                  </button>
                  {!ev.isQualifiedPlay && (
                    <span className="ytm-track-row__tag" style={{ color: 'var(--status-paused)' }}>
                      Skip
                    </span>
                  )}
                  {ev.avgPlaybackRate !== 1 && (
                    <span className="ytm-track-row__tag tabular">{ev.avgPlaybackRate}×</span>
                  )}
                </div>
                <div className="truncate" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {artNames}
                </div>
              </div>

              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }} className="tabular">
                {formatDateTimeShort(ev.startedAt)}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div className="tabular" style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 500 }}>{formatDurationCompact(ev.actualListenedMs)}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    {ev.completionRatio !== null ? `${Math.round(ev.completionRatio * 100)}%` : 'Live'}
                  </div>
                </div>
                <button
                  type="button"
                  className="ytm-icon-btn"
                  style={{ width: 30, height: 30 }}
                  aria-label="Delete event"
                  title="Delete capture"
                  onClick={() => data.deleteEvent(ev.eventId)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {rows.length > limit && (
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <button
            type="button"
            className="ytm-pill-btn ytm-pill-btn--secondary"
            onClick={() => setLimit((l) => l + 50)}
          >
            Load more ({rows.length - limit} remaining)
          </button>
        </div>
      )}
    </div>
  );
};

export const TopMusicPage: React.FC<{
  tab: 'tracks' | 'artists' | 'albums' | 'history';
  period: TimePeriod;
  onPeriodChange: (p: TimePeriod) => void;
  searchQuery: string;
  onNavigate: (r: DashboardRoute) => void;
}> = ({ tab, period, onPeriodChange, searchQuery, onNavigate }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div className="ytm-section-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="ytm-section-eyebrow">Your Library</div>
          <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 28 }}>Top Music</h1>
        </div>
        <ChipBar
          options={[
            { value: 'tracks', label: 'Songs' },
            { value: 'artists', label: 'Artists' },
            { value: 'albums', label: 'Albums' },
            { value: 'history', label: 'History' },
          ]}
          value={tab}
          onChange={(nextTab) => onNavigate({ page: 'top-music', tab: nextTab })}
          ariaLabel="Top Music section"
        />
      </div>

      {tab === 'tracks' && (
        <TopTracksPage
          embedded
          period={period}
          onPeriodChange={onPeriodChange}
          searchQuery={searchQuery}
          onNavigate={onNavigate}
        />
      )}
      {tab === 'artists' && (
        <TopArtistsPage
          period={period}
          onPeriodChange={onPeriodChange}
          searchQuery={searchQuery}
          onNavigate={onNavigate}
        />
      )}
      {tab === 'albums' && (
        <TopAlbumsPage
          period={period}
          onPeriodChange={onPeriodChange}
          searchQuery={searchQuery}
          onNavigate={onNavigate}
        />
      )}
      {tab === 'history' && <ListeningHistoryPage searchQuery={searchQuery} onNavigate={onNavigate} />}
    </div>
  );
};
