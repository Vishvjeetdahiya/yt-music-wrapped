import React from 'react';
import { BarChart2, EyeOff, Pencil, Play } from 'lucide-react';
import type { TrackRankingItem } from '../../types/domain';
import {
  formatDurationCompact,
  getDisplayAlbumTitle,
  getDisplayArtistName,
  getDisplayTrackTitle,
} from '../../utils/format';

export interface TrackRowProps {
  item: TrackRankingItem;
  rank?: number;
  showAlbum?: boolean;
  showObsessionTag?: boolean;
  onInspectTrack: (trackId: string) => void;
  onInspectArtist?: (artistId: string) => void;
  onInspectAlbum?: (albumId: string) => void;
  onQuickEdit?: (trackId: string) => void;
  onQuickIgnore?: (trackId: string) => void;
}

export const TrackRow: React.FC<TrackRowProps> = ({
  item,
  rank,
  showAlbum = true,
  showObsessionTag = false,
  onInspectTrack,
  onInspectArtist,
  onInspectAlbum,
  onQuickEdit,
  onQuickIgnore,
}) => {
  const { track, artists, album, totalListenedMs, qualifiedPlays, obsessionScore } = item;
  const title = getDisplayTrackTitle(track);
  const typeLabel =
    track.contentType !== 'song' && track.contentType !== 'unknown'
      ? track.contentType
      : null;

  return (
    <div className={`ytm-track-row ${rank === undefined ? 'ytm-track-row--no-rank' : ''}`}>
      {rank !== undefined && <span className="ytm-track-row__rank tabular">{rank}</span>}

      <div
        className="ytm-track-row__thumb"
        onClick={() => onInspectTrack(track.trackId)}
        title={`Inspect ${title}`}
      >
        <img
          src={track.artworkUrl}
          alt={title}
          loading="lazy"
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
        <div className="ytm-track-row__overlay" aria-hidden="true">
          <Play size={16} fill="currentColor" />
        </div>
      </div>

      <div className="ytm-track-row__main">
        <div className="ytm-track-row__title-wrap">
          <button
            type="button"
            className="ytm-track-row__title truncate"
            onClick={() => onInspectTrack(track.trackId)}
          >
            {title}
          </button>
          {typeLabel && <span className="ytm-track-row__tag">{typeLabel}</span>}
          {showObsessionTag && obsessionScore >= 65 && (
            <span
              className="ytm-track-row__tag"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent-primary)' }}
            >
              Obsession {obsessionScore}
            </span>
          )}
        </div>

        <div className="ytm-track-row__byline">
          <span className="truncate">
            {artists.map((art, idx) => (
              <React.Fragment key={art.artistId}>
                {idx > 0 && ', '}
                {onInspectArtist ? (
                  <button
                    type="button"
                    className="ytm-link-btn"
                    onClick={() => onInspectArtist(art.artistId)}
                  >
                    {getDisplayArtistName(art)}
                  </button>
                ) : (
                  getDisplayArtistName(art)
                )}
              </React.Fragment>
            ))}
          </span>
        </div>
      </div>

      {showAlbum && (
        <div className="ytm-track-row__album truncate">
          {album ? (
            onInspectAlbum ? (
              <button
                type="button"
                className="ytm-link-btn truncate"
                style={{ maxWidth: '100%' }}
                onClick={() => onInspectAlbum(album.albumId)}
              >
                {getDisplayAlbumTitle(album)}
              </button>
            ) : (
              getDisplayAlbumTitle(album)
            )
          ) : (
            <span style={{ color: 'var(--text-muted)' }}>Single / Video</span>
          )}
        </div>
      )}

      <div className="ytm-track-row__meta">
        <div className="ytm-track-row__stats tabular">
          <span className="ytm-track-row__time">{formatDurationCompact(totalListenedMs)}</span>
          <span className="ytm-track-row__plays">
            {qualifiedPlays} {qualifiedPlays === 1 ? 'play' : 'plays'}
          </span>
        </div>

        <div className="ytm-track-row__actions">
          <button
            type="button"
            className="ytm-icon-btn"
            style={{ width: 30, height: 30 }}
            aria-label={`View insights for ${title}`}
            title="Track details"
            onClick={() => onInspectTrack(track.trackId)}
          >
            <BarChart2 size={15} />
          </button>
          {onQuickEdit && (
            <button
              type="button"
              className="ytm-icon-btn"
              style={{ width: 30, height: 30 }}
              aria-label={`Rename ${title}`}
              title="Rename track"
              onClick={() => onQuickEdit(track.trackId)}
            >
              <Pencil size={14} />
            </button>
          )}
          {onQuickIgnore && (
            <button
              type="button"
              className="ytm-icon-btn"
              style={{ width: 30, height: 30 }}
              aria-label={`Ignore ${title}`}
              title="Add to ignore list"
              onClick={() => onQuickIgnore(track.trackId)}
            >
              <EyeOff size={14} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
