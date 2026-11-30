import React, { useMemo, useState } from 'react';
import { ArrowLeft, EyeOff, Pencil } from 'lucide-react';
import { TrendChart } from '../../components/charts/TrendChart';
import { Artwork } from '../../components/common/Artwork';
import { MediaCard } from '../../components/common/MediaCard';
import { TrackRow } from '../../components/common/TrackRow';
import {
  computeAlbumRankings,
  computeArtistRankings,
  computeTrackRankings,
  getVisibleEvents,
} from '../../data/analyticsSelectors';
import { useData } from '../../data/dataProvider';
import type { DashboardRoute } from '../../types/domain';
import {
  formatDateShort,
  formatDateTimeShort,
  formatDurationCompact,
  formatMonthLabel,
  getDisplayAlbumTitle,
  getDisplayArtistName,
  getDisplayTrackTitle,
} from '../../utils/format';

export const TrackDetailPage: React.FC<{
  trackId: string;
  onNavigate: (r: DashboardRoute) => void;
}> = ({ trackId, onNavigate }) => {
  const data = useData();
  const [renaming, setRenaming] = useState(false);
  const [draftName, setDraftName] = useState('');

  const allEvents = useMemo(() => getVisibleEvents(data, 'all'), [data]);
  const rankings = useMemo(() => computeTrackRankings(data, allEvents, 'all'), [data, allEvents]);
  const item = rankings.find((r) => r.track.trackId === trackId);
  const fallbackTrack = data.tracks.find((t) => t.trackId === trackId);

  if (!fallbackTrack) {
    return (
      <div className="ytm-panel" style={{ padding: 24 }}>
        <p>Track not found.</p>
        <button type="button" className="ytm-pill-btn ytm-pill-btn--secondary" onClick={() => onNavigate({ page: 'top-tracks' })}>
          Back to Top Tracks
        </button>
      </div>
    );
  }

  const title = getDisplayTrackTitle(fallbackTrack);
  const trackEvents = data.events
    .filter((e) => e.trackId === trackId)
    .sort((a, b) => b.startedAt - a.startedAt);
  const ob = item?.obsessionBreakdown;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <button
        type="button"
        className="ytm-pill-btn ytm-pill-btn--secondary"
        style={{ alignSelf: 'flex-start', height: 32, padding: '0 12px', fontSize: 12 }}
        onClick={() => onNavigate({ page: 'top-tracks' })}
      >
        <ArrowLeft size={14} />
        <span>Top Tracks</span>
      </button>

      {/* YTM Album / Song Header Hero */}
      <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
        <Artwork src={fallbackTrack.artworkUrl} alt={title} size={168} variant="card" />
        <div style={{ flex: 1, minWidth: 240 }}>
          <div className="ytm-section-eyebrow">
            {fallbackTrack.contentType.toUpperCase()} • videoId: {fallbackTrack.primaryVideoId}
          </div>
          <h1 style={{ margin: '4px 0 8px', fontFamily: 'var(--font-display)', fontSize: 32 }}>
            {title}
          </h1>
          <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 12 }}>
            {item?.artists.map((a, idx) => (
              <React.Fragment key={a.artistId}>
                {idx > 0 && ', '}
                <button
                  type="button"
                  className="ytm-link-btn"
                  style={{ color: 'var(--text-primary)', fontWeight: 500 }}
                  onClick={() => onNavigate({ page: 'artist-detail', id: a.artistId })}
                >
                  {getDisplayArtistName(a)}
                </button>
              </React.Fragment>
            ))}
            {item?.album && (
              <>
                {' • '}
                <button
                  type="button"
                  className="ytm-link-btn"
                  onClick={() => onNavigate({ page: 'album-detail', id: item.album!.albumId })}
                >
                  {getDisplayAlbumTitle(item.album)}
                </button>
              </>
            )}
          </div>

          <div className="tabular" style={{ display: 'flex', flexWrap: 'wrap', gap: 18, fontSize: 13, marginBottom: 16 }}>
            <span><strong>{item?.qualifiedPlays ?? 0}</strong> qualified plays</span>
            <span><strong>{formatDurationCompact(item?.totalListenedMs ?? 0)}</strong> real listening</span>
            <span>
              <strong>
                {item?.avgCompletionRatio !== null && item?.avgCompletionRatio !== undefined
                  ? `${Math.round(item.avgCompletionRatio * 100)}%`
                  : 'N/A'}
              </strong>{' '}
              avg completion
            </span>
            <span>First heard {formatDateShort(fallbackTrack.firstListenedAt)}</span>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="ytm-pill-btn ytm-pill-btn--primary"
              onClick={() => {
                setDraftName(title);
                setRenaming((v) => !v);
              }}
            >
              <Pencil size={14} />
              <span>Rename Track</span>
            </button>
            <button
              type="button"
              className="ytm-pill-btn ytm-pill-btn--secondary"
              onClick={() => data.toggleIgnoreTrack(trackId)}
            >
              <EyeOff size={14} />
              <span>{fallbackTrack.isIgnored ? 'Remove from Ignore List' : 'Ignore Track'}</span>
            </button>
          </div>
        </div>
      </div>

      {renaming && (
        <form
          className="ytm-panel"
          style={{ padding: 16, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}
          onSubmit={(e) => {
            e.preventDefault();
            data.renameTrack(trackId, draftName.trim() || null);
            setRenaming(false);
          }}
        >
          <input
            type="text"
            className="ytm-search-input"
            style={{ flex: 1, minWidth: 220, paddingLeft: 14 }}
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
          />
          <button type="submit" className="ytm-pill-btn ytm-pill-btn--primary">Save</button>
          <button
            type="button"
            className="ytm-pill-btn ytm-pill-btn--secondary"
            onClick={() => {
              data.renameTrack(trackId, null);
              setRenaming(false);
            }}
          >
            Reset to Normalized
          </button>
        </form>
      )}

      {/* Obsession Breakdown + Metadata Integrity */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
        <div className="ytm-panel" style={{ padding: 20 }}>
          <div className="ytm-section-eyebrow">Obsession Breakdown</div>
          <div className="tabular" style={{ fontFamily: 'var(--font-display)', fontSize: 32, fontWeight: 700, marginBottom: 12 }}>
            {ob?.score ?? 0} / 100
          </div>
          {ob && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
              {[
                { label: 'Repeat Frequency (30%)', val: ob.repeatComponent * 100 },
                { label: `Consecutive Streak (${ob.maxConsecutiveStreak}× max, 30%)`, val: ob.consecutiveComponent * 100 },
                { label: `Burst Density (${ob.peak7DayPlays} in 7d, 25%)`, val: ob.densityComponent * 100 },
                { label: `Session Share (${Math.round(ob.maxSessionShare * 100)}%, 15%)`, val: ob.sessionComponent * 100 },
              ].map((row) => (
                <div key={row.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{row.label}</span>
                    <span className="tabular">{Math.round(row.val)}%</span>
                  </div>
                  <div style={{ height: 5, borderRadius: 4, background: 'var(--bg-elevated)', overflow: 'hidden' }}>
                    <div style={{ width: `${row.val}%`, height: '100%', background: 'var(--accent-primary)' }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="ytm-panel" style={{ padding: 20 }}>
          <div className="ytm-section-eyebrow">Metadata Audit</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13, marginTop: 8 }}>
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>RAW YOUTUBE MUSIC TITLE</div>
              <div>{fallbackTrack.rawTitle}</div>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>AUTO-NORMALIZED TITLE</div>
              <div>{fallbackTrack.normalizedTitle}</div>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)', fontSize: 11 }}>LINKED VIDEO IDs</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>{fallbackTrack.videoIds.join(', ')}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Track Capture History */}
      <div className="ytm-panel" style={{ padding: 16 }}>
        <div className="ytm-section-eyebrow" style={{ marginBottom: 10 }}>Recent Captures ({trackEvents.length})</div>
        {trackEvents.slice(0, 12).map((ev) => (
          <div
            key={ev.eventId}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              padding: '8px 4px',
              borderBottom: '1px solid var(--border-subtle)',
              fontSize: 13,
            }}
          >
            <span style={{ color: 'var(--text-secondary)' }}>{formatDateTimeShort(ev.startedAt)}</span>
            <span className="tabular">
              {formatDurationCompact(ev.actualListenedMs)} •{' '}
              {ev.isQualifiedPlay ? 'Qualified' : 'Skipped'}
              {ev.avgPlaybackRate !== 1 ? ` • ${ev.avgPlaybackRate}×` : ''}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ArtistDetailPage: React.FC<{
  artistId: string;
  onNavigate: (r: DashboardRoute) => void;
}> = ({ artistId, onNavigate }) => {
  const data = useData();
  const events = useMemo(() => getVisibleEvents(data, 'all'), [data]);
  const trackRankings = useMemo(() => computeTrackRankings(data, events, 'all'), [data, events]);
  const artistRankings = useMemo(() => computeArtistRankings(data, trackRankings), [data, trackRankings]);
  const albumRankings = useMemo(() => computeAlbumRankings(data, trackRankings), [data, trackRankings]);

  const item = artistRankings.find((a) => a.artist.artistId === artistId);
  const artist = data.artists.find((a) => a.artistId === artistId);

  const monthlyPoints = useMemo(() => {
    const artistTrackIds = new Set(item?.topTracks.map((t) => t.track.trackId) ?? []);
    const map = new Map<string, { ms: number; plays: number }>();
    for (const ev of events) {
      if (!artistTrackIds.has(ev.trackId)) continue;
      const m = ev.localDate.slice(0, 7);
      const cur = map.get(m) ?? { ms: 0, plays: 0 };
      cur.ms += ev.actualListenedMs;
      if (ev.isQualifiedPlay) cur.plays += 1;
      map.set(m, cur);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([m, v]) => ({ key: m, label: formatMonthLabel(m), ms: v.ms, plays: v.plays }));
  }, [events, item]);

  if (!artist) return null;
  const artistAlbums = albumRankings.filter((a) => a.album.primaryArtistId === artistId);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <button
        type="button"
        className="ytm-pill-btn ytm-pill-btn--secondary"
        style={{ alignSelf: 'flex-start', height: 32, padding: '0 12px', fontSize: 12 }}
        onClick={() => onNavigate({ page: 'top-artists' })}
      >
        <ArrowLeft size={14} />
        <span>Top Artists</span>
      </button>

      <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
        <Artwork src={artist.avatarUrl} alt={getDisplayArtistName(artist)} size={156} variant="circle" />
        <div style={{ flex: 1, minWidth: 240 }}>
          <div className="ytm-section-eyebrow">Artist Profile</div>
          <h1 style={{ margin: '4px 0 8px', fontFamily: 'var(--font-display)', fontSize: 34 }}>
            {getDisplayArtistName(artist)}
          </h1>
          <div className="tabular" style={{ display: 'flex', flexWrap: 'wrap', gap: 18, fontSize: 14, color: 'var(--text-secondary)', marginBottom: 14 }}>
            <span><strong style={{ color: 'var(--text-primary)' }}>{formatDurationCompact(item?.totalListenedMs ?? 0)}</strong> listened</span>
            <span><strong style={{ color: 'var(--text-primary)' }}>{item?.qualifiedPlays ?? 0}</strong> plays</span>
            <span><strong style={{ color: 'var(--text-primary)' }}>{item?.sharePercent.toFixed(1) ?? '0'}%</strong> total share</span>
            <span>Discovered {formatDateShort(artist.firstListenedAt)}</span>
          </div>
          <button
            type="button"
            className="ytm-pill-btn ytm-pill-btn--secondary"
            onClick={() => data.toggleIgnoreArtist(artistId)}
          >
            <EyeOff size={14} />
            <span>{artist.isIgnored ? 'Restore Artist' : 'Ignore Artist'}</span>
          </button>
        </div>
      </div>

      {monthlyPoints.length > 1 && (
        <div className="ytm-panel" style={{ padding: 20 }}>
          <div className="ytm-section-eyebrow" style={{ marginBottom: 8 }}>Monthly Listening Trajectory</div>
          <TrendChart data={monthlyPoints} metric="ms" mode="area" height={190} />
        </div>
      )}

      <section>
        <h2 className="ytm-section-title" style={{ marginBottom: 12 }}>Top Songs by {getDisplayArtistName(artist)}</h2>
        <div className="ytm-panel" style={{ padding: 6 }}>
          {(item?.topTracks ?? []).map((t, idx) => (
            <TrackRow
              key={t.track.trackId}
              rank={idx + 1}
              item={t}
              onInspectTrack={(id) => onNavigate({ page: 'track-detail', id })}
              onInspectAlbum={(id) => onNavigate({ page: 'album-detail', id })}
            />
          ))}
        </div>
      </section>

      {artistAlbums.length > 0 && (
        <section>
          <h2 className="ytm-section-title" style={{ marginBottom: 12 }}>Albums</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(168px, 1fr))', gap: 12 }}>
            {artistAlbums.map((alb) => (
              <MediaCard
                key={alb.album.albumId}
                variant="album"
                title={getDisplayAlbumTitle(alb.album)}
                subtitle={`${alb.album.releaseYear ?? ''} • ${formatDurationCompact(alb.totalListenedMs)}`}
                artworkUrl={alb.album.artworkUrl}
                onClick={() => onNavigate({ page: 'album-detail', id: alb.album.albumId })}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export const AlbumDetailPage: React.FC<{
  albumId: string;
  onNavigate: (r: DashboardRoute) => void;
}> = ({ albumId, onNavigate }) => {
  const data = useData();
  const events = useMemo(() => getVisibleEvents(data, 'all'), [data]);
  const trackRankings = useMemo(() => computeTrackRankings(data, events, 'all'), [data, events]);
  const albumRankings = useMemo(() => computeAlbumRankings(data, trackRankings), [data, trackRankings]);
  const item = albumRankings.find((a) => a.album.albumId === albumId);
  const album = data.albums.find((a) => a.albumId === albumId);

  if (!album) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <button
        type="button"
        className="ytm-pill-btn ytm-pill-btn--secondary"
        style={{ alignSelf: 'flex-start', height: 32, padding: '0 12px', fontSize: 12 }}
        onClick={() => onNavigate({ page: 'top-albums' })}
      >
        <ArrowLeft size={14} />
        <span>Top Albums</span>
      </button>

      <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
        <Artwork src={album.artworkUrl} alt={getDisplayAlbumTitle(album)} size={168} variant="card" />
        <div>
          <div className="ytm-section-eyebrow">Album • {album.releaseYear ?? 'Release'}</div>
          <h1 style={{ margin: '4px 0 8px', fontFamily: 'var(--font-display)', fontSize: 32 }}>
            {getDisplayAlbumTitle(album)}
          </h1>
          <div style={{ fontSize: 15, color: 'var(--text-secondary)', marginBottom: 12 }}>
            {item?.primaryArtist && (
              <button
                type="button"
                className="ytm-link-btn"
                style={{ color: 'var(--text-primary)', fontWeight: 500 }}
                onClick={() => onNavigate({ page: 'artist-detail', id: item.primaryArtist!.artistId })}
              >
                {getDisplayArtistName(item.primaryArtist)}
              </button>
            )}
          </div>
          <div className="tabular" style={{ display: 'flex', gap: 18, fontSize: 14, color: 'var(--text-secondary)' }}>
            <span><strong style={{ color: 'var(--text-primary)' }}>{formatDurationCompact(item?.totalListenedMs ?? 0)}</strong> total time</span>
            <span><strong style={{ color: 'var(--text-primary)' }}>{item?.qualifiedPlays ?? 0}</strong> qualified plays</span>
            <span><strong style={{ color: 'var(--text-primary)' }}>{item?.uniqueTracksPlayed ?? 0}</strong> tracks played</span>
          </div>
        </div>
      </div>

      <div className="ytm-panel" style={{ padding: 6 }}>
        {(item?.tracks ?? []).map((t, idx) => (
          <TrackRow
            key={t.track.trackId}
            rank={idx + 1}
            item={t}
            showAlbum={false}
            onInspectTrack={(id) => onNavigate({ page: 'track-detail', id })}
            onInspectArtist={(id) => onNavigate({ page: 'artist-detail', id })}
          />
        ))}
      </div>
    </div>
  );
};
