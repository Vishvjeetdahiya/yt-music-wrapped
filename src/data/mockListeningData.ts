import type {
  AlbumEntity,
  ArtistEntity,
  DuplicateSuggestion,
  ListeningEvent,
  LiveSessionPreview,
  TrackEntity,
  UserSettings,
} from '../types/domain';
import { createArtworkDataUri } from '../utils/artworkGenerator';
import { toLocalDateKey } from '../utils/format';

export const DEFAULT_USER_SETTINGS: UserSettings = {
  theme: 'glass-dark',
  trackingPaused: false,
  autoPauseIncognito: true,
  minSecondsThreshold: 30,
  minPercentThreshold: 50,
  requireBothThresholds: false,
  minCaptureFloorSec: 3,
  includePartialTimeInTotals: true,
  stripTopicAndNoise: true,
  stripVevoSuffix: true,
  sessionGapMinutes: 15,
  discoveryWindowDays: 30,
  weekStart: 'monday',
  badgeEnabled: true,
  badgeDisplayMode: 'always',
  badgePlacement: 'middle_title',
  badgeShowFirstListen: true,
  artworkCacheEnabled: true,
  excludeIgnoredFromAnalytics: true,
};

// Fixed reference anchor relative to runtime "now" so Today / This Week / This Month / This Year always populate richly
const NOW = Date.now();
const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const MIN_MS = 60_000;

function makeArtist(
  id: string,
  rawName: string,
  normalizedName: string,
  palette: [string, string],
  firstDaysAgo: number,
  lastDaysAgo: number,
  browseId: string | null = null,
  isIgnored = false,
): ArtistEntity {
  return {
    artistId: id,
    browseId,
    rawName,
    normalizedName,
    customName: null,
    mergedIntoId: null,
    isIgnored,
    avatarUrl: createArtworkDataUri({
      seed: id,
      label: normalizedName,
      palette,
      isPortrait: true,
    }),
    palette,
    firstListenedAt: NOW - firstDaysAgo * DAY_MS,
    lastListenedAt: NOW - lastDaysAgo * DAY_MS,
  };
}

export const INITIAL_ARTISTS: ArtistEntity[] = [
  makeArtist('art_tame', 'Tame Impala - Topic', 'Tame Impala', ['#7C3AED', '#F43F5E'], 340, 0, 'UCdI8evKaT2L5c2'),
  makeArtist('art_daft', 'Daft Punk', 'Daft Punk', ['#D97706', '#1E293B'], 355, 0, 'UC_kRDKYrUlrbtrSiyu'),
  makeArtist('art_fred', 'Fred again..', 'Fred again..', ['#0284C7', '#0F172A'], 115, 0, 'UC_fred_again'),
  makeArtist('art_mitski', 'Mitski', 'Mitski', ['#BE123C', '#31102F'], 260, 1, 'UC_mitski'),
  makeArtist('art_nujabes', 'Nujabes - Topic', 'Nujabes', ['#0D9488', '#1E1B4B'], 330, 1, 'UC_nujabes'),
  makeArtist('art_khruangbin', 'Khruangbin', 'Khruangbin', ['#EA580C', '#431407'], 290, 2, 'UC_khruangbin'),
  makeArtist('art_arctic', 'Arctic Monkeys', 'Arctic Monkeys', ['#334155', '#0F172A'], 350, 75, 'UC_arctic'),
  makeArtist('art_pink', 'PinkPantheress', 'PinkPantheress', ['#DB2777', '#581C87'], 82, 0, 'UC_pinkpanther'),
  makeArtist('art_kaytra', 'KAYTRANADA', 'KAYTRANADA', ['#16A34A', '#052E16'], 210, 1, 'UC_kaytra'),
  makeArtist('art_radiohead', 'Radiohead', 'Radiohead', ['#1D4ED8', '#090D16'], 360, 4, 'UC_radiohead'),
  makeArtist('art_kendrick', 'Kendrick Lamar', 'Kendrick Lamar', ['#B91C1C', '#18181B'], 300, 2, 'UC_kendrick'),
  makeArtist('art_jbrekkie', 'Japanese Breakfast', 'Japanese Breakfast', ['#F59E0B', '#7C2D12'], 22, 0, 'UC_jbrekkie'),
  makeArtist('art_m83', 'M83VEVO', 'M83', ['#4F46E5', '#0B0F19'], 310, 0, 'UC_m83'),
  makeArtist('art_ambient', 'Deep Focus Soundscapes', 'Deep Focus Soundscapes', ['#475569', '#1E293B'], 190, 14, null, true),
];

function makeAlbum(
  id: string,
  title: string,
  primaryArtistId: string,
  palette: [string, string],
  year: number | null,
  motif?: 'vinyl' | 'bauhaus' | 'waves' | 'horizon' | 'prism',
): AlbumEntity {
  const artistName = INITIAL_ARTISTS.find((a) => a.artistId === primaryArtistId)?.normalizedName ?? '';
  return {
    albumId: id,
    browseId: `MPREb_${id}`,
    rawTitle: title,
    normalizedTitle: title,
    customTitle: null,
    primaryArtistId,
    artworkUrl: createArtworkDataUri({
      seed: id,
      label: title,
      sublabel: artistName,
      palette,
      motif,
    }),
    palette,
    releaseYear: year,
    mergedIntoId: null,
  };
}

export const INITIAL_ALBUMS: AlbumEntity[] = [
  makeAlbum('alb_currents', 'Currents', 'art_tame', ['#7C3AED', '#EC4899'], 2015, 'waves'),
  makeAlbum('alb_ram', 'Random Access Memories', 'art_daft', ['#B45309', '#111827'], 2013, 'vinyl'),
  makeAlbum('alb_al3', 'Actual Life 3', 'art_fred', ['#0369A1', '#090D16'], 2022, 'horizon'),
  makeAlbum('alb_laurel', 'The Land Is Inhospitable', 'art_mitski', ['#9F1239', '#1C1917'], 2023, 'bauhaus'),
  makeAlbum('alb_modal', 'Modal Soul', 'art_nujabes', ['#0F766E', '#1E1B4B'], 2005, 'vinyl'),
  makeAlbum('alb_mordechai', 'Mordechai', 'art_khruangbin', ['#C2410C', '#1C1917'], 2020, 'horizon'),
  makeAlbum('alb_am', 'AM', 'art_arctic', ['#334155', '#09090B'], 2013, 'waves'),
  makeAlbum('alb_heaven', 'Heaven knows', 'art_pink', ['#BE185D', '#3B0764'], 2023, 'prism'),
  makeAlbum('alb_bubba', 'BUBBA', 'art_kaytra', ['#15803D', '#090D16'], 2019, 'bauhaus'),
  makeAlbum('alb_inrainbows', 'In Rainbows', 'art_radiohead', ['#EA580C', '#1E3A8A'], 2007, 'prism'),
  makeAlbum('alb_damned', 'GNX', 'art_kendrick', ['#991B1B', '#09090B'], 2024, 'vinyl'),
  makeAlbum('alb_jubilee', 'Jubilee', 'art_jbrekkie', ['#D97706', '#7C2D12'], 2021, 'horizon'),
  makeAlbum('alb_hurry', "Hurry Up, We're Dreaming", 'art_m83', ['#4338CA', '#030712'], 2011, 'prism'),
  makeAlbum('alb_pod', 'Tape Notes Podcast', 'art_fred', ['#0284C7', '#1E293B'], 2024, 'bauhaus'),
  makeAlbum('alb_sleep', 'Night Rain & Brown Noise', 'art_ambient', ['#334155', '#090D16'], 2023, 'waves'),
];

function makeTrack(
  id: string,
  videoId: string,
  rawTitle: string,
  normalizedTitle: string,
  artistIds: string[],
  albumId: string | null,
  durationSec: number | null,
  contentType: TrackEntity['contentType'],
  firstDaysAgo: number,
  lastDaysAgo: number,
  options?: { isIgnored?: boolean; isHidden?: boolean },
): TrackEntity {
  const album = INITIAL_ALBUMS.find((a) => a.albumId === albumId);
  const artist = INITIAL_ARTISTS.find((a) => a.artistId === artistIds[0]);
  const palette = album?.palette ?? artist?.palette ?? ['#FF0033', '#121212'];
  return {
    trackId: id,
    primaryVideoId: videoId,
    videoIds: [videoId],
    rawTitle,
    normalizedTitle,
    customTitle: null,
    artistIds,
    albumId,
    durationMs: durationSec ? durationSec * 1000 : null,
    artworkUrl:
      album?.artworkUrl ??
      createArtworkDataUri({
        seed: id,
        label: normalizedTitle,
        sublabel: artist?.normalizedName ?? '',
        palette,
      }),
    palette,
    contentType,
    isIgnored: options?.isIgnored ?? false,
    isHidden: options?.isHidden ?? false,
    mergedIntoId: null,
    firstListenedAt: NOW - firstDaysAgo * DAY_MS,
    lastListenedAt: NOW - lastDaysAgo * DAY_MS,
  };
}

export const INITIAL_TRACKS: TrackEntity[] = [
  makeTrack('trk_let_it_happen', 'pFptt7Cargc', 'Let It Happen (Official Audio)', 'Let It Happen', ['art_tame'], 'alb_currents', 467, 'song', 340, 0),
  makeTrack('trk_let_it_happen_vid', 'odeHP8N4EQc', 'Let It Happen (Official Video)', 'Let It Happen', ['art_tame'], null, 258, 'video', 180, 3),
  makeTrack('trk_instant_crush', 'a5uQMwRMHcs', 'Instant Crush (feat. Julian Casablancas)', 'Instant Crush (feat. Julian Casablancas)', ['art_daft'], 'alb_ram', 337, 'song', 355, 0),
  makeTrack('trk_delilah', 'M4aM6N0Y7jQ', 'Delilah (pull me out of this)', 'Delilah (pull me out of this)', ['art_fred'], 'alb_al3', 250, 'song', 110, 0),
  makeTrack('trk_my_love', 'c3K7iQ2s9Lw', 'My Love Mine All Mine', 'My Love Mine All Mine', ['art_mitski'], 'alb_laurel', 137, 'song', 240, 1),
  makeTrack('trk_feather', 'hQ5x84bkY5M', 'Feather (feat. Cise Starr & Akin)', 'Feather (feat. Cise Starr & Akin)', ['art_nujabes'], 'alb_modal', 175, 'song', 320, 1),
  makeTrack('trk_midnight_city', 'dX3k_QDnzHE', 'Midnight City', 'Midnight City', ['art_m83'], 'alb_hurry', 243, 'song', 310, 0),
  makeTrack('trk_midnight_city_vid', '9aZFcosBTaQ', 'Midnight City (Official Music Video)', 'Midnight City', ['art_m83'], null, 245, 'video', 120, 8),
  makeTrack('trk_time_is_you', 'xH5zQ_lP2kE', 'Time (You and I)', 'Time (You and I)', ['art_khruangbin'], 'alb_mordechai', 342, 'song', 280, 2),
  makeTrack('trk_less_i_know', '2SUwOgmvzK4', 'The Less I Know The Better', 'The Less I Know The Better', ['art_tame'], 'alb_currents', 216, 'song', 330, 0),
  makeTrack('trk_weird_fishes', 'TNRCvG9YtYI', 'Weird Fishes / Arpeggi', 'Weird Fishes / Arpeggi', ['art_radiohead'], 'alb_inrainbows', 318, 'song', 350, 4),
  makeTrack('trk_do_i_wanna', 'bpOSxM0rNPM', 'Do I Wanna Know? (Official Video)', 'Do I Wanna Know?', ['art_arctic'], 'alb_am', 272, 'video', 345, 75),
  makeTrack('trk_boy_liar', 'r5h2zJ6nQpM', "Boy's a liar Pt. 2", "Boy's a liar Pt. 2", ['art_pink'], 'alb_heaven', 131, 'song', 78, 0),
  makeTrack('trk_10percent', '8k2yL9mN4pQ', '10% (feat. Kali Uchis)', '10% (feat. Kali Uchis)', ['art_kaytra'], 'alb_bubba', 186, 'song', 205, 1),
  makeTrack('trk_luther', 'k8P1qV7w3Nx', 'luther', 'luther', ['art_kendrick'], 'alb_damned', 178, 'song', 52, 0),
  makeTrack('trk_paprika', 'm5T8yR1w2Kz', 'Paprika', 'Paprika', ['art_jbrekkie'], 'alb_jubilee', 220, 'song', 21, 0),
  makeTrack('trk_get_lucky', '5NV6Rdv1a3I', 'Get Lucky (Radio Edit)', 'Get Lucky (Radio Edit)', ['art_daft'], 'alb_ram', 248, 'song', 340, 2),
  makeTrack('trk_be_sweet', 'x2K9pL4m6Qv', 'Be Sweet', 'Be Sweet', ['art_jbrekkie'], 'alb_jubilee', 195, 'song', 19, 0),
  makeTrack('trk_danielle', 'q7W2eR9t4Yu', 'Danielle (smile on my face)', 'Danielle (smile on my face)', ['art_fred'], 'alb_al3', 201, 'song', 98, 0),
  makeTrack('trk_luvsic', 'wGfguQM3G3Y', 'Luv(sic) Pt. 3 (feat. Shing02)', 'Luv(sic) Pt. 3 (feat. Shing02)', ['art_nujabes'], 'alb_modal', 336, 'song', 325, 2),
  makeTrack('trk_so_called', 'z1X9cV8b7Nm', 'So Called Life (Acoustic Live)', 'So Called Life (Acoustic Live)', ['art_khruangbin'], 'alb_mordechai', 265, 'upload', 44, 3),
  makeTrack('trk_nude', 'BbWBRnDK_AE', 'Nude', 'Nude', ['art_radiohead'], 'alb_inrainbows', 255, 'song', 310, 6),
  makeTrack('trk_mosquito', 'n8M4bV2c1Xz', 'Mosquito', 'Mosquito', ['art_pink'], 'alb_heaven', 147, 'song', 64, 1),
  makeTrack('trk_r_u_mine', 'VQH8ZTgna3Q', 'R U Mine?', 'R U Mine?', ['art_arctic'], 'alb_am', 201, 'song', 340, 82),
  makeTrack('trk_podcast_fred', 'p9O8iU7y6Tr', 'Tape Notes Ep. 114: Fred again.. Breakdown', 'Tape Notes Ep. 114: Fred again.. Breakdown', ['art_fred'], 'alb_pod', 2580, 'podcast', 26, 2),
  makeTrack('trk_touch', 'u2Y6tR5e4Wq', 'Touch (feat. Paul Williams)', 'Touch (feat. Paul Williams)', ['art_daft'], 'alb_ram', 498, 'song', 300, 5),
  makeTrack('trk_rain_sleep', 's9D8fG7h6Jk', 'Rain on Tin Roof — 8 Hours Brown Noise', 'Rain on Tin Roof — 8 Hours Brown Noise', ['art_ambient'], 'alb_sleep', 3600, 'upload', 190, 14, { isIgnored: true }),
  makeTrack('trk_drone_sleep', 'l1K2jH3g4Fd', 'Deep Theta Sleep Drone (Loop)', 'Deep Theta Sleep Drone (Loop)', ['art_ambient'], 'alb_sleep', 1800, 'upload', 150, 20, { isHidden: true, isIgnored: true }),
];

export const INITIAL_SUGGESTIONS: DuplicateSuggestion[] = [
  {
    id: 'sug_let_it_happen',
    kind: 'track',
    confidence: 'high',
    reason: 'Normalized title "Let It Happen" matches across audio & video uploads',
    targetId: 'trk_let_it_happen',
    sourceId: 'trk_let_it_happen_vid',
  },
  {
    id: 'sug_midnight_city',
    kind: 'track',
    confidence: 'high',
    reason: 'Normalized title "Midnight City" matches across album track & music video',
    targetId: 'trk_midnight_city',
    sourceId: 'trk_midnight_city_vid',
  },
];

// Deterministic PRNG for realistic multi-month history generation
function mulberry32(seed: number) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildRealisticEvents(): ListeningEvent[] {
  const rand = mulberry32(20261201);
  const events: ListeningEvent[] = [];
  let seq = 1;

  const pushEvent = (
    track: TrackEntity,
    startedAt: number,
    listenedMs: number,
    opts?: {
      playbackRate?: number;
      mediaCoveredMs?: number;
      endedNaturally?: boolean;
      sessionId?: string;
    },
  ) => {
    const rate = opts?.playbackRate ?? 1.0;
    const endedAt = startedAt + listenedMs;
    const d = new Date(startedAt);
    const localDate = toLocalDateKey(startedAt);
    const localHour = d.getHours();
    const tzOffsetMinutes = -d.getTimezoneOffset();
    const durationMs = track.durationMs;
    const mediaCoveredMs =
      opts?.mediaCoveredMs ??
      (durationMs ? Math.min(durationMs, Math.round(listenedMs * rate)) : Math.round(listenedMs * rate));
    const completionRatio = durationMs && durationMs > 0 ? Math.min(1, mediaCoveredMs / durationMs) : null;
    const thresholdMs = durationMs && durationMs > 0 ? Math.max(5000, Math.min(30000, durationMs * 0.5)) : 30000;
    const isQualifiedPlay = listenedMs >= thresholdMs;

    events.push({
      eventId: `evt_${String(seq++).padStart(5, '0')}`,
      trackId: track.trackId,
      startedAt,
      endedAt,
      tzOffsetMinutes,
      localDate,
      localHour,
      actualListenedMs: listenedMs,
      trackDurationMs: durationMs,
      mediaCoveredMs,
      completionRatio,
      isQualifiedPlay,
      sessionId: opts?.sessionId ?? `sess_auto_${localDate}_${localHour}`,
      avgPlaybackRate: rate,
      endedNaturally: opts?.endedNaturally ?? (completionRatio !== null && completionRatio >= 0.94),
      source: 'live',
    });
  };

  const trackById = new Map(INITIAL_TRACKS.map((t) => [t.trackId, t]));

  // 1. Historical 11 months (days 340 down to 8 ago) with realistic artist waves
  for (let daysAgo = 340; daysAgo >= 8; daysAgo -= 1) {
    // Realistic skip days (~18% quiet days)
    if (rand() < 0.18) continue;

    // Pick 1–3 sessions that day, biased toward evening/night & morning commute
    const dayStart = new Date(NOW - daysAgo * DAY_MS);
    dayStart.setHours(0, 0, 0, 0);
    const sessionCount = rand() < 0.45 ? 2 : 1;

    for (let s = 0; s < sessionCount; s += 1) {
      const hourBucket =
        s === 0 && rand() < 0.42
          ? 8 + Math.floor(rand() * 2) // morning commute 8-9 AM
          : 19 + Math.floor(rand() * 5); // evening/night 7-11 PM
      let cursor = dayStart.getTime() + hourBucket * HOUR_MS + Math.floor(rand() * 40) * MIN_MS;
      const sessId = `sess_${daysAgo}_${s}`;
      const tracksInSession = 2 + Math.floor(rand() * 5);

      for (let i = 0; i < tracksInSession; i += 1) {
        // Choose weighted track based on era to create genuine Artist Rabbit Holes!
        const pool: string[] = [];
        if (daysAgo > 180) {
          pool.push('trk_do_i_wanna', 'trk_r_u_mine', 'trk_weird_fishes', 'trk_nude', 'trk_instant_crush', 'trk_get_lucky');
        }
        if (daysAgo <= 240 && daysAgo > 45) {
          pool.push('trk_let_it_happen', 'trk_less_i_know', 'trk_feather', 'trk_luvsic', 'trk_my_love', 'trk_time_is_you', 'trk_10percent');
        }
        if (daysAgo <= 115) {
          pool.push('trk_delilah', 'trk_danielle', 'trk_boy_liar', 'trk_mosquito', 'trk_midnight_city', 'trk_luther', 'trk_let_it_happen', 'trk_instant_crush');
        }
        if (daysAgo <= 25) {
          pool.push('trk_paprika', 'trk_be_sweet', 'trk_delilah', 'trk_luther', 'trk_midnight_city');
        }
        const chosenId = pool[Math.floor(rand() * pool.length)] ?? 'trk_let_it_happen';
        const trk = trackById.get(chosenId)!;
        const dur = trk.durationMs ?? 210_000;

        // ~14% quick skips, ~16% partial listens, ~70% full/near-full plays
        const roll = rand();
        let listened = dur;
        let ended = true;
        if (roll < 0.14) {
          listened = 5_000 + Math.floor(rand() * 16_000);
          ended = false;
        } else if (roll < 0.30) {
          listened = Math.round(dur * (0.42 + rand() * 0.34));
          ended = false;
        } else {
          listened = Math.max(32_000, dur - Math.floor(rand() * 6_000));
          ended = true;
        }

        pushEvent(trk, cursor, listened, { endedNaturally: ended, sessionId: sessId });
        cursor += listened + (2000 + Math.floor(rand() * 14000));
      }
    }
  }

  // 2. Signature Late-Night Obsession Marathon (3 days ago, crossing midnight 23:20 -> 01:05!)
  const marathonDay = new Date(NOW - 3 * DAY_MS);
  marathonDay.setHours(23, 20, 0, 0);
  let mCursor = marathonDay.getTime();
  const marathonSeq = [
    { id: 'trk_midnight_city', ms: 243_000 },
    { id: 'trk_midnight_city', ms: 243_000 },
    { id: 'trk_midnight_city', ms: 243_000 },
    { id: 'trk_midnight_city', ms: 243_000 },
    { id: 'trk_midnight_city', ms: 241_000 }, // 5 consecutive plays!
    { id: 'trk_delilah', ms: 250_000 },
    { id: 'trk_let_it_happen', ms: 467_000 },
    { id: 'trk_instant_crush', ms: 337_000 },
    { id: 'trk_paprika', ms: 220_000 },
    { id: 'trk_feather', ms: 175_000 },
  ];
  for (const item of marathonSeq) {
    const trk = trackById.get(item.id)!;
    pushEvent(trk, mCursor, item.ms, { sessionId: 'sess_midnight_marathon', endedNaturally: true });
    mCursor += item.ms + 4_000;
  }

  // 3. Recent 7 days including Today's active listening & podcast at 1.5x speed & skipped tracks
  const recentPlan: Array<{ daysAgo: number; hour: number; min: number; id: string; ms: number; rate?: number }> = [
    { daysAgo: 6, hour: 9, min: 15, id: 'trk_podcast_fred', ms: 1_720_000, rate: 1.5 }, // 43m podcast at 1.5x = 28.6m real time!
    { daysAgo: 5, hour: 21, min: 10, id: 'trk_let_it_happen', ms: 467_000 },
    { daysAgo: 5, hour: 21, min: 18, id: 'trk_less_i_know', ms: 216_000 },
    { daysAgo: 4, hour: 18, min: 40, id: 'trk_boy_liar', ms: 131_000 },
    { daysAgo: 4, hour: 18, min: 43, id: 'trk_boy_liar', ms: 131_000 },
    { daysAgo: 4, hour: 18, min: 46, id: 'trk_boy_liar', ms: 131_000 },
    { daysAgo: 2, hour: 14, min: 5, id: 'trk_be_sweet', ms: 195_000 },
    { daysAgo: 2, hour: 14, min: 9, id: 'trk_so_called', ms: 265_000 },
    { daysAgo: 1, hour: 22, min: 12, id: 'trk_delilah', ms: 250_000 },
    { daysAgo: 1, hour: 22, min: 17, id: 'trk_danielle', ms: 201_000 },
    { daysAgo: 1, hour: 22, min: 21, id: 'trk_luther', ms: 178_000 },
    { daysAgo: 1, hour: 22, min: 25, id: 'trk_let_it_happen_vid', ms: 252_000 },
    // Today (guaranteed visible in Today period & Popup!)
    { daysAgo: 0, hour: 8, min: 45, id: 'trk_instant_crush', ms: 337_000 },
    { daysAgo: 0, hour: 8, min: 51, id: 'trk_do_i_wanna', ms: 11_000 }, // quick skip
    { daysAgo: 0, hour: 8, min: 52, id: 'trk_paprika', ms: 220_000 },
    { daysAgo: 0, hour: 13, min: 10, id: 'trk_delilah', ms: 250_000 },
    { daysAgo: 0, hour: 13, min: 15, id: 'trk_boy_liar', ms: 131_000 },
    { daysAgo: 0, hour: 17, min: 20, id: 'trk_midnight_city', ms: 243_000 },
    { daysAgo: 0, hour: 17, min: 25, id: 'trk_let_it_happen', ms: 467_000 },
    { daysAgo: 0, hour: 17, min: 33, id: 'trk_luther', ms: 178_000 },
  ];

  for (const item of recentPlan) {
    const trk = trackById.get(item.id)!;
    const d = new Date(NOW - item.daysAgo * DAY_MS);
    // Keep Today's timestamps strictly <= NOW
    const targetHour = item.daysAgo === 0 ? Math.max(0, Math.min(new Date(NOW).getHours(), item.hour)) : item.hour;
    d.setHours(targetHour, item.min, 0, 0);
    const ts = Math.min(d.getTime(), NOW - 180_000);
    pushEvent(trk, ts, item.ms, {
      playbackRate: item.rate ?? 1.0,
      sessionId: `sess_recent_${item.daysAgo}_${Math.floor(targetHour / 4)}`,
    });
  }

  // Add a few events for the ignored ambient track so Ignore List recovery shows real numbers
  const rainTrack = trackById.get('trk_rain_sleep')!;
  pushEvent(rainTrack, NOW - 14 * DAY_MS, 2_400_000, { sessionId: 'sess_sleep_1' });
  pushEvent(rainTrack, NOW - 16 * DAY_MS, 1_800_000, { sessionId: 'sess_sleep_2' });

  events.sort((a, b) => a.startedAt - b.startedAt);
  return events;
}

export const INITIAL_EVENTS: ListeningEvent[] = buildRealisticEvents();

export const INITIAL_LIVE_PREVIEW: LiveSessionPreview = {
  status: 'active',
  activeTrackId: 'trk_let_it_happen',
  activeSessionElapsedSec: 134,
  playbackRate: 1.0,
  tabTitle: 'Let It Happen - Tame Impala',
};
