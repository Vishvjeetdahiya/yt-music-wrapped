export type ThemePreference = 'dark' | 'light' | 'system';

export type TimePeriod = 'today' | 'week' | 'month' | 'year' | 'all';

export type ContentType = 'song' | 'video' | 'podcast' | 'upload' | 'unknown';

export type TrackingStatus =
  | 'active'
  | 'paused'
  | 'incognito_paused'
  | 'muted'
  | 'ad_break'
  | 'idle';

export type BadgeDisplayMode = 'always' | 'known_only' | 'compact' | 'hidden';

export interface ArtistEntity {
  artistId: string;
  browseId: string | null;
  rawName: string;
  normalizedName: string;
  customName: string | null;
  mergedIntoId: string | null;
  isIgnored: boolean;
  avatarUrl: string;
  palette: [string, string];
  firstListenedAt: number;
  lastListenedAt: number;
}

export interface AlbumEntity {
  albumId: string;
  browseId: string | null;
  rawTitle: string;
  normalizedTitle: string;
  customTitle: string | null;
  primaryArtistId: string;
  artworkUrl: string;
  palette: [string, string];
  releaseYear: number | null;
  mergedIntoId: string | null;
}

export interface TrackEntity {
  trackId: string;
  primaryVideoId: string;
  videoIds: string[];
  rawTitle: string;
  normalizedTitle: string;
  customTitle: string | null;
  artistIds: string[];
  albumId: string | null;
  durationMs: number | null;
  artworkUrl: string;
  palette: [string, string];
  contentType: ContentType;
  isIgnored: boolean;
  isHidden: boolean;
  mergedIntoId: string | null;
  firstListenedAt: number;
  lastListenedAt: number;
}

export interface ListeningEvent {
  eventId: string;
  trackId: string;
  startedAt: number;
  endedAt: number;
  tzOffsetMinutes: number;
  localDate: string; // YYYY-MM-DD
  localHour: number; // 0..23
  actualListenedMs: number;
  trackDurationMs: number | null;
  mediaCoveredMs: number | null;
  completionRatio: number | null;
  isQualifiedPlay: boolean;
  sessionId: string;
  avgPlaybackRate: number;
  endedNaturally: boolean;
  source: 'live' | 'import';
}

export interface ListeningSession {
  sessionId: string;
  startedAt: number;
  endedAt: number;
  localDate: string;
  totalListenedMs: number;
  eventCount: number;
  qualifiedPlayCount: number;
  eventIds: string[];
  topTrackId: string;
  topTrackPlays: number;
}

export interface TrackObsessionBreakdown {
  trackId: string;
  score: number; // 0..100
  repeatComponent: number; // 0..1
  consecutiveComponent: number; // 0..1
  densityComponent: number; // 0..1
  sessionComponent: number; // 0..1
  qualifiedPlays: number;
  maxConsecutiveStreak: number;
  peak7DayPlays: number;
  maxSessionShare: number;
}

export interface TrackRankingItem {
  track: TrackEntity;
  artists: ArtistEntity[];
  album: AlbumEntity | null;
  totalListenedMs: number;
  qualifiedPlays: number;
  totalEvents: number;
  skipCount: number;
  completedCount: number;
  avgCompletionRatio: number | null;
  medianSkipMs: number | null;
  obsessionScore: number;
  obsessionBreakdown: TrackObsessionBreakdown;
}

export interface ArtistRankingItem {
  artist: ArtistEntity;
  totalListenedMs: number;
  qualifiedPlays: number;
  uniqueTracksCount: number;
  sharePercent: number;
  topTracks: TrackRankingItem[];
}

export interface AlbumRankingItem {
  album: AlbumEntity;
  primaryArtist: ArtistEntity | null;
  totalListenedMs: number;
  qualifiedPlays: number;
  uniqueTracksPlayed: number;
  tracks: TrackRankingItem[];
}

export interface UndoMutationEntry {
  undoId: string;
  kind: 'rename_track' | 'rename_artist' | 'merge_tracks' | 'merge_artists' | 'ignore_toggle' | 'delete_event';
  summary: string;
  createdAt: number;
  revertPayload: unknown;
}

export interface DuplicateSuggestion {
  id: string;
  kind: 'track' | 'artist';
  confidence: 'high' | 'medium';
  reason: string;
  targetId: string;
  sourceId: string;
}

export interface UserSettings {
  theme: ThemePreference;
  trackingPaused: boolean;
  autoPauseIncognito: boolean;
  minSecondsThreshold: number; // default 30
  minPercentThreshold: number; // default 50
  requireBothThresholds: boolean; // default false (OR)
  minCaptureFloorSec: number; // default 3
  includePartialTimeInTotals: boolean;
  stripTopicAndNoise: boolean;
  stripVevoSuffix: boolean;
  sessionGapMinutes: number; // default 15
  discoveryWindowDays: number; // default 30
  weekStart: 'monday' | 'sunday';
  badgeDisplayMode: BadgeDisplayMode;
  artworkCacheEnabled: boolean;
  excludeIgnoredFromAnalytics: boolean;
}

export interface LiveSessionPreview {
  status: TrackingStatus;
  activeTrackId: string;
  activeSessionElapsedSec: number;
  playbackRate: number;
  tabTitle: string;
}

export type DashboardRoute =
  | { page: 'overview' }
  | { page: 'wrapped' }
  | { page: 'trends' }
  | { page: 'calendar' }
  | { page: 'history' }
  | { page: 'top-tracks' }
  | { page: 'top-artists' }
  | { page: 'top-albums' }
  | { page: 'time-of-day' }
  | { page: 'sessions' }
  | { page: 'discovery' }
  | { page: 'obsession' }
  | { page: 'evolution' }
  | { page: 'track-detail'; id: string }
  | { page: 'artist-detail'; id: string }
  | { page: 'album-detail'; id: string }
  | { page: 'curation'; tab: 'tracks' | 'artists' | 'merge' | 'ignored' }
  | { page: 'backup' }
  | { page: 'settings' }
  | { page: 'badge-preview' };
