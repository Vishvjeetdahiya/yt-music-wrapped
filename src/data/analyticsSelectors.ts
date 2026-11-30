import type {
  AlbumEntity,
  AlbumRankingItem,
  ArtistEntity,
  ArtistRankingItem,
  ListeningEvent,
  ListeningSession,
  TimePeriod,
  TrackEntity,
  TrackObsessionBreakdown,
  TrackRankingItem,
  UserSettings,
} from '../types/domain';
import { getDisplayArtistName, getDisplayTrackTitle, toLocalDateKey } from '../utils/format';

export interface DataSnapshot {
  artists: ArtistEntity[];
  albums: AlbumEntity[];
  tracks: TrackEntity[];
  events: ListeningEvent[];
  settings: UserSettings;
}

export function resolveCanonicalTrackId(trackId: string, tracksById: Map<string, TrackEntity>): string {
  let curr = trackId;
  const seen = new Set<string>();
  while (tracksById.has(curr) && !seen.has(curr)) {
    seen.add(curr);
    const t = tracksById.get(curr)!;
    if (!t.mergedIntoId) return t.trackId;
    curr = t.mergedIntoId;
  }
  return curr;
}

export function resolveCanonicalArtistId(artistId: string, artistsById: Map<string, ArtistEntity>): string {
  let curr = artistId;
  const seen = new Set<string>();
  while (artistsById.has(curr) && !seen.has(curr)) {
    seen.add(curr);
    const a = artistsById.get(curr)!;
    if (!a.mergedIntoId) return a.artistId;
    curr = a.mergedIntoId;
  }
  return curr;
}

export function getPeriodRange(
  period: TimePeriod,
  weekStart: 'monday' | 'sunday' = 'monday',
  customRange?: { startDate: string; endDate: string } | null,
): { startMs: number; endMs: number; label: string; dateRangeLabel: string } {
  const now = new Date();
  const endMs = now.getTime();
  if (customRange && customRange.startDate && customRange.endDate) {
    const start = new Date(`${customRange.startDate}T00:00:00`).getTime();
    const end = new Date(`${customRange.endDate}T23:59:59.999`).getTime();
    return {
      startMs: start,
      endMs: end,
      label: 'Custom Range',
      dateRangeLabel: `${customRange.startDate} — ${customRange.endDate}`,
    };
  }

  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (period === 'today') {
    return {
      startMs: startOfToday,
      endMs,
      label: 'Today',
      dateRangeLabel: now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    };
  }
  if (period === 'week') {
    const day = now.getDay(); // 0=Sun..6=Sat
    const diff = weekStart === 'monday' ? (day === 0 ? 6 : day - 1) : day;
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diff);
    return {
      startMs: start.getTime(),
      endMs,
      label: 'This Week',
      dateRangeLabel: `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} — Today`,
    };
  }
  if (period === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return {
      startMs: start.getTime(),
      endMs,
      label: 'This Month',
      dateRangeLabel: now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    };
  }
  if (period === 'year') {
    const start = new Date(now.getFullYear(), 0, 1);
    return {
      startMs: start.getTime(),
      endMs,
      label: String(now.getFullYear()),
      dateRangeLabel: `Jan 1 — ${now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`,
    };
  }
  return {
    startMs: 0,
    endMs,
    label: 'All-Time',
    dateRangeLabel: 'Complete Local History',
  };
}

export function getVisibleEvents(
  snapshot: DataSnapshot,
  period: TimePeriod,
  customRange?: { startDate: string; endDate: string } | null,
): ListeningEvent[] {
  const tracksById = new Map(snapshot.tracks.map((t) => [t.trackId, t]));
  const artistsById = new Map(snapshot.artists.map((a) => [a.artistId, a]));
  const { startMs, endMs } = getPeriodRange(period, snapshot.settings.weekStart, customRange);

  return snapshot.events.filter((e) => {
    if (e.startedAt < startMs || e.startedAt > endMs) return false;
    const trk = tracksById.get(resolveCanonicalTrackId(e.trackId, tracksById));
    if (!trk) return false;
    if (snapshot.settings.excludeIgnoredFromAnalytics) {
      if (trk.isIgnored || trk.isHidden) return false;
      const anyArtistIgnored = trk.artistIds.some((aid) => {
        const art = artistsById.get(resolveCanonicalArtistId(aid, artistsById));
        return art?.isIgnored;
      });
      if (anyArtistIgnored) return false;
    }
    return true;
  });
}

export function computeSessions(events: ListeningEvent[], gapMinutes: number): ListeningSession[] {
  if (events.length === 0) return [];
  const gapMs = Math.max(1, gapMinutes) * 60_000;
  const sorted = [...events].sort((a, b) => a.startedAt - b.startedAt);
  const firstSorted = sorted[0];
  if (!firstSorted) return [];
  const sessions: ListeningSession[] = [];

  let group: ListeningEvent[] = [firstSorted];
  const flushGroup = (grp: ListeningEvent[]) => {
    const first = grp[0];
    const last = grp[grp.length - 1];
    if (!first || !last) return;
    const trackCounts = new Map<string, number>();
    let totalMs = 0;
    let qPlays = 0;
    for (const ev of grp) {
      totalMs += ev.actualListenedMs;
      if (ev.isQualifiedPlay) {
        qPlays += 1;
        trackCounts.set(ev.trackId, (trackCounts.get(ev.trackId) ?? 0) + 1);
      }
    }
    let topTrackId = first.trackId;
    let topTrackPlays = 0;
    for (const [tid, count] of trackCounts.entries()) {
      if (count > topTrackPlays) {
        topTrackId = tid;
        topTrackPlays = count;
      }
    }
    sessions.push({
      sessionId: first.sessionId || `sess_${first.startedAt}`,
      startedAt: first.startedAt,
      endedAt: last.endedAt,
      localDate: first.localDate,
      totalListenedMs: totalMs,
      eventCount: grp.length,
      qualifiedPlayCount: qPlays,
      eventIds: grp.map((x) => x.eventId),
      topTrackId,
      topTrackPlays,
    });
  };

  for (let i = 1; i < sorted.length; i += 1) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    if (!prev || !curr) continue;
    if (curr.startedAt - prev.endedAt > gapMs) {
      flushGroup(group);
      group = [curr];
    } else {
      group.push(curr);
    }
  }
  flushGroup(group);
  return sessions.sort((a, b) => b.startedAt - a.startedAt);
}

export function computeTrackRankings(
  snapshot: DataSnapshot,
  events: ListeningEvent[],
  period: TimePeriod,
): TrackRankingItem[] {
  const tracksById = new Map(snapshot.tracks.map((t) => [t.trackId, t]));
  const artistsById = new Map(snapshot.artists.map((a) => [a.artistId, a]));
  const albumsById = new Map(snapshot.albums.map((a) => [a.albumId, a]));
  const sortedEvents = [...events].sort((a, b) => a.startedAt - b.startedAt);
  const sessions = computeSessions(sortedEvents, snapshot.settings.sessionGapMinutes);

  // Max consecutive streak per track
  const maxStreakByTrack = new Map<string, number>();
  let prevTrack: string | null = null;
  let currRun = 0;
  for (const ev of sortedEvents) {
    if (!ev.isQualifiedPlay) continue;
    const tid = resolveCanonicalTrackId(ev.trackId, tracksById);
    if (tid === prevTrack) {
      currRun += 1;
    } else {
      prevTrack = tid;
      currRun = 1;
    }
    maxStreakByTrack.set(tid, Math.max(maxStreakByTrack.get(tid) ?? 0, currRun));
  }

  // Max session dominance share per track
  const maxSessionShareByTrack = new Map<string, number>();
  const eventById = new Map(sortedEvents.map((e) => [e.eventId, e]));
  for (const sess of sessions) {
    if (sess.qualifiedPlayCount < 3) continue;
    const counts = new Map<string, number>();
    for (const eid of sess.eventIds) {
      const ev = eventById.get(eid);
      if (!ev || !ev.isQualifiedPlay) continue;
      const tid = resolveCanonicalTrackId(ev.trackId, tracksById);
      counts.set(tid, (counts.get(tid) ?? 0) + 1);
    }
    for (const [tid, cnt] of counts.entries()) {
      maxSessionShareByTrack.set(
        tid,
        Math.max(maxSessionShareByTrack.get(tid) ?? 0, cnt / sess.qualifiedPlayCount),
      );
    }
  }

  // Aggregate per canonical track
  const map = new Map<
    string,
    {
      totalMs: number;
      qPlays: number;
      totalEvents: number;
      skipCount: number;
      completedCount: number;
      compSum: number;
      compSamples: number;
      skipDurations: number[];
      qualifiedTimestamps: number[];
    }
  >();

  for (const ev of sortedEvents) {
    const tid = resolveCanonicalTrackId(ev.trackId, tracksById);
    let rec = map.get(tid);
    if (!rec) {
      rec = {
        totalMs: 0,
        qPlays: 0,
        totalEvents: 0,
        skipCount: 0,
        completedCount: 0,
        compSum: 0,
        compSamples: 0,
        skipDurations: [],
        qualifiedTimestamps: [],
      };
      map.set(tid, rec);
    }
    rec.totalEvents += 1;
    if (ev.isQualifiedPlay || snapshot.settings.includePartialTimeInTotals) {
      rec.totalMs += ev.actualListenedMs;
    }
    if (ev.isQualifiedPlay) {
      rec.qPlays += 1;
      rec.qualifiedTimestamps.push(ev.startedAt);
    }
    const isQuickSkip = !ev.isQualifiedPlay || (ev.completionRatio !== null && ev.completionRatio < 0.3);
    if (isQuickSkip) {
      rec.skipCount += 1;
      rec.skipDurations.push(ev.actualListenedMs);
    }
    if (ev.endedNaturally || (ev.completionRatio !== null && ev.completionRatio >= 0.8)) {
      rec.completedCount += 1;
    }
    if (ev.completionRatio !== null) {
      rec.compSum += ev.completionRatio;
      rec.compSamples += 1;
    }
  }

  let maxQPlays = 1;
  for (const rec of map.values()) {
    if (rec.qPlays > maxQPlays) maxQPlays = rec.qPlays;
  }

  const burstWindowMs = period === 'today' || period === 'week' ? 86_400_000 : 7 * 86_400_000;
  const results: TrackRankingItem[] = [];

  for (const [tid, rec] of map.entries()) {
    const track = tracksById.get(tid);
    if (!track) continue;

    // Sliding window peak plays
    let peakPlays = 0;
    let left = 0;
    for (let right = 0; right < rec.qualifiedTimestamps.length; right += 1) {
      const rightTs = rec.qualifiedTimestamps[right] ?? 0;
      while (rightTs - (rec.qualifiedTimestamps[left] ?? 0) > burstWindowMs) {
        left += 1;
      }
      peakPlays = Math.max(peakPlays, right - left + 1);
    }

    const maxConsec = maxStreakByTrack.get(tid) ?? (rec.qPlays > 0 ? 1 : 0);
    const maxSessShare = maxSessionShareByTrack.get(tid) ?? 0;

    let obsessionScore = 0;
    let cRepeat = 0;
    let cConsec = 0;
    let cDensity = 0;
    let cSession = 0;
    if (rec.qPlays >= 3) {
      cRepeat = Math.log(1 + rec.qPlays) / Math.log(1 + maxQPlays);
      cConsec = Math.min(1, Math.log(Math.max(1, maxConsec)) / Math.log(10));
      cDensity = Math.min(1, (peakPlays / rec.qPlays) * Math.min(1, peakPlays / 8));
      cSession = Math.min(1, maxSessShare);
      obsessionScore = Math.round(
        100 * (0.3 * cRepeat + 0.3 * cConsec + 0.25 * cDensity + 0.15 * cSession),
      );
    }

    const breakdown: TrackObsessionBreakdown = {
      trackId: tid,
      score: obsessionScore,
      repeatComponent: cRepeat,
      consecutiveComponent: cConsec,
      densityComponent: cDensity,
      sessionComponent: cSession,
      qualifiedPlays: rec.qPlays,
      maxConsecutiveStreak: maxConsec,
      peak7DayPlays: peakPlays,
      maxSessionShare: maxSessShare,
    };

    let medianSkipMs: number | null = null;
    if (rec.skipDurations.length > 0) {
      const sortedSkips = [...rec.skipDurations].sort((a, b) => a - b);
      medianSkipMs = sortedSkips[Math.floor(sortedSkips.length / 2)] ?? null;
    }

    const artists = track.artistIds
      .map((aid) => artistsById.get(resolveCanonicalArtistId(aid, artistsById)))
      .filter((a): a is ArtistEntity => Boolean(a));
    const album = track.albumId ? (albumsById.get(track.albumId) ?? null) : null;

    results.push({
      track,
      artists,
      album,
      totalListenedMs: rec.totalMs,
      qualifiedPlays: rec.qPlays,
      totalEvents: rec.totalEvents,
      skipCount: rec.skipCount,
      completedCount: rec.completedCount,
      avgCompletionRatio: rec.compSamples > 0 ? rec.compSum / rec.compSamples : null,
      medianSkipMs,
      obsessionScore,
      obsessionBreakdown: breakdown,
    });
  }

  return results.sort(
    (a, b) =>
      b.totalListenedMs - a.totalListenedMs ||
      b.qualifiedPlays - a.qualifiedPlays ||
      getDisplayTrackTitle(a.track).localeCompare(getDisplayTrackTitle(b.track)),
  );
}

export function computeArtistRankings(
  snapshot: DataSnapshot,
  trackRankings: TrackRankingItem[],
): ArtistRankingItem[] {
  const artistsById = new Map(snapshot.artists.map((a) => [a.artistId, a]));
  const totalGlobalMs = Math.max(
    1,
    trackRankings.reduce((acc, item) => acc + item.totalListenedMs, 0),
  );

  const byArtist = new Map<
    string,
    { totalMs: number; plays: number; tracks: Set<string>; topTracks: TrackRankingItem[] }
  >();

  for (const item of trackRankings) {
    const seenArtistsOnTrack = new Set<string>();
    for (const rawArt of item.artists) {
      const aid = resolveCanonicalArtistId(rawArt.artistId, artistsById);
      if (seenArtistsOnTrack.has(aid)) continue;
      seenArtistsOnTrack.add(aid);
      let bucket = byArtist.get(aid);
      if (!bucket) {
        bucket = { totalMs: 0, plays: 0, tracks: new Set(), topTracks: [] };
        byArtist.set(aid, bucket);
      }
      bucket.totalMs += item.totalListenedMs;
      bucket.plays += item.qualifiedPlays;
      bucket.tracks.add(item.track.trackId);
      bucket.topTracks.push(item);
    }
  }

  const out: ArtistRankingItem[] = [];
  for (const [aid, bucket] of byArtist.entries()) {
    const artist = artistsById.get(aid);
    if (!artist) continue;
    bucket.topTracks.sort((a, b) => b.totalListenedMs - a.totalListenedMs);
    out.push({
      artist,
      totalListenedMs: bucket.totalMs,
      qualifiedPlays: bucket.plays,
      uniqueTracksCount: bucket.tracks.size,
      sharePercent: (bucket.totalMs / totalGlobalMs) * 100,
      topTracks: bucket.topTracks,
    });
  }

  return out.sort(
    (a, b) =>
      b.totalListenedMs - a.totalListenedMs ||
      b.qualifiedPlays - a.qualifiedPlays ||
      getDisplayArtistName(a.artist).localeCompare(getDisplayArtistName(b.artist)),
  );
}

export function computeAlbumRankings(
  snapshot: DataSnapshot,
  trackRankings: TrackRankingItem[],
): AlbumRankingItem[] {
  const artistsById = new Map(snapshot.artists.map((a) => [a.artistId, a]));
  const albumsById = new Map(snapshot.albums.map((a) => [a.albumId, a]));

  const byAlbum = new Map<string, { totalMs: number; plays: number; tracks: TrackRankingItem[] }>();
  for (const item of trackRankings) {
    if (!item.album) continue;
    let bucket = byAlbum.get(item.album.albumId);
    if (!bucket) {
      bucket = { totalMs: 0, plays: 0, tracks: [] };
      byAlbum.set(item.album.albumId, bucket);
    }
    bucket.totalMs += item.totalListenedMs;
    bucket.plays += item.qualifiedPlays;
    bucket.tracks.push(item);
  }

  const out: AlbumRankingItem[] = [];
  for (const [albumId, bucket] of byAlbum.entries()) {
    const album = albumsById.get(albumId);
    if (!album) continue;
    bucket.tracks.sort((a, b) => b.totalListenedMs - a.totalListenedMs);
    out.push({
      album,
      primaryArtist: artistsById.get(resolveCanonicalArtistId(album.primaryArtistId, artistsById)) ?? null,
      totalListenedMs: bucket.totalMs,
      qualifiedPlays: bucket.plays,
      uniqueTracksPlayed: bucket.tracks.length,
      tracks: bucket.tracks,
    });
  }

  return out.sort((a, b) => b.totalListenedMs - a.totalListenedMs || b.qualifiedPlays - a.qualifiedPlays);
}

export function computeHourlyDistribution(events: ListeningEvent[]) {
  const hourlyMs = Array.from({ length: 24 }, () => 0);
  const hourlyPlays = Array.from({ length: 24 }, () => 0);
  const weekdayMs = Array.from({ length: 24 }, () => 0);
  const weekendMs = Array.from({ length: 24 }, () => 0);

  for (const ev of events) {
    const d = new Date(ev.startedAt);
    const h = ev.localHour;
    hourlyMs[h] = (hourlyMs[h] ?? 0) + ev.actualListenedMs;
    if (ev.isQualifiedPlay) hourlyPlays[h] = (hourlyPlays[h] ?? 0) + 1;
    const dow = d.getDay();
    if (dow === 0 || dow === 6) {
      weekendMs[h] = (weekendMs[h] ?? 0) + ev.actualListenedMs;
    } else {
      weekdayMs[h] = (weekdayMs[h] ?? 0) + ev.actualListenedMs;
    }
  }

  let peakHour = 0;
  let leastHour = 0;
  for (let h = 1; h < 24; h += 1) {
    if ((hourlyMs[h] ?? 0) > (hourlyMs[peakHour] ?? 0)) peakHour = h;
    if ((hourlyMs[h] ?? 0) < (hourlyMs[leastHour] ?? 0)) leastHour = h;
  }

  const totalMs = Math.max(1, hourlyMs.reduce((a, b) => a + b, 0));
  const sumRange = (hrs: number[]) => hrs.reduce((acc, h) => acc + (hourlyMs[h] ?? 0), 0);
  const nightMs = sumRange([0, 1, 2, 3, 4, 5]);
  const morningMs = sumRange([6, 7, 8, 9, 10, 11]);
  const afternoonMs = sumRange([12, 13, 14, 15, 16, 17]);
  const eveningMs = sumRange([18, 19, 20, 21, 22, 23]);

  let persona = 'Balanced Listener';
  if ((nightMs + sumRange([22, 23])) / totalMs > 0.45) persona = 'Night Owl';
  else if (morningMs / totalMs > 0.35) persona = 'Morning Commuter';
  else if (eveningMs / totalMs > 0.48) persona = 'Evening Unwinder';
  else if (afternoonMs / totalMs > 0.38) persona = 'Afternoon Deep-Diver';

  return {
    hourlyMs,
    hourlyPlays,
    weekdayMs,
    weekendMs,
    peakHour,
    leastHour,
    persona,
    dayparts: [
      { id: 'night', label: 'Night (12AM – 6AM)', ms: nightMs, share: (nightMs / totalMs) * 100 },
      { id: 'morning', label: 'Morning (6AM – 12PM)', ms: morningMs, share: (morningMs / totalMs) * 100 },
      { id: 'afternoon', label: 'Afternoon (12PM – 6PM)', ms: afternoonMs, share: (afternoonMs / totalMs) * 100 },
      { id: 'evening', label: 'Evening (6PM – 12AM)', ms: eveningMs, share: (eveningMs / totalMs) * 100 },
    ],
  };
}

export function computeDiscoveryMetrics(
  snapshot: DataSnapshot,
  events: ListeningEvent[],
) {
  const tracksById = new Map(snapshot.tracks.map((t) => [t.trackId, t]));
  const windowMs = snapshot.settings.discoveryWindowDays * 86_400_000;

  let discoveryMs = 0;
  let comfortMs = 0;
  const monthlyMap = new Map<string, { month: string; discoveryMs: number; comfortMs: number }>();

  for (const ev of events) {
    const trk = tracksById.get(resolveCanonicalTrackId(ev.trackId, tracksById));
    if (!trk) continue;
    const isDiscovery = ev.startedAt - trk.firstListenedAt <= windowMs;
    if (isDiscovery) discoveryMs += ev.actualListenedMs;
    else comfortMs += ev.actualListenedMs;

    const month = ev.localDate.slice(0, 7);
    let m = monthlyMap.get(month);
    if (!m) {
      m = { month, discoveryMs: 0, comfortMs: 0 };
      monthlyMap.set(month, m);
    }
    if (isDiscovery) m.discoveryMs += ev.actualListenedMs;
    else m.comfortMs += ev.actualListenedMs;
  }

  const total = Math.max(1, discoveryMs + comfortMs);
  const monthlySeries = Array.from(monthlyMap.values()).sort((a, b) => a.month.localeCompare(b.month));
  const freshTracks = snapshot.tracks
    .filter((t) => !t.mergedIntoId && !t.isIgnored && !t.isHidden)
    .sort((a, b) => b.firstListenedAt - a.firstListenedAt)
    .slice(0, 12);

  return {
    discoveryMs,
    comfortMs,
    discoveryPercent: (discoveryMs / total) * 100,
    comfortPercent: (comfortMs / total) * 100,
    monthlySeries,
    freshTracks,
  };
}

export function computeStreaks(events: ListeningEvent[]) {
  const activeDates = Array.from(
    new Set(events.filter((e) => e.isQualifiedPlay).map((e) => e.localDate)),
  ).sort();

  if (activeDates.length === 0) {
    return { currentStreak: 0, longestStreak: 0, activeDaysCount: 0, dailyMap: new Map<string, { ms: number; plays: number }>() };
  }

  const dailyMap = new Map<string, { ms: number; plays: number }>();
  for (const ev of events) {
    const cur = dailyMap.get(ev.localDate) ?? { ms: 0, plays: 0 };
    cur.ms += ev.actualListenedMs;
    if (ev.isQualifiedPlay) cur.plays += 1;
    dailyMap.set(ev.localDate, cur);
  }

  let longest = 1;
  let run = 1;
  const toEpochDay = (iso: string) => Math.floor(new Date(`${iso}T12:00:00Z`).getTime() / 86_400_000);
  for (let i = 1; i < activeDates.length; i += 1) {
    const currDate = activeDates[i];
    const prevDate = activeDates[i - 1];
    if (!currDate || !prevDate) continue;
    if (toEpochDay(currDate) - toEpochDay(prevDate) === 1) {
      run += 1;
      longest = Math.max(longest, run);
    } else {
      run = 1;
    }
  }

  const todayKey = toLocalDateKey(Date.now());
  const yesterdayKey = toLocalDateKey(Date.now() - 86_400_000);
  const activeSet = new Set(activeDates);
  let current = 0;
  let cursorDay = activeSet.has(todayKey)
    ? toEpochDay(todayKey)
    : activeSet.has(yesterdayKey)
      ? toEpochDay(yesterdayKey)
      : -1;
  while (cursorDay > 0) {
    const key = toLocalDateKey(cursorDay * 86_400_000);
    if (!activeSet.has(key)) break;
    current += 1;
    cursorDay -= 1;
  }

  return { currentStreak: current, longestStreak: longest, activeDaysCount: activeDates.length, dailyMap };
}

export function computeArtistEvolution(snapshot: DataSnapshot, events: ListeningEvent[]) {
  const tracksById = new Map(snapshot.tracks.map((t) => [t.trackId, t]));
  const artistsById = new Map(snapshot.artists.map((a) => [a.artistId, a]));

  const monthSet = new Set<string>();
  const artistMonthMs = new Map<string, Map<string, number>>();
  const artistTotalMs = new Map<string, number>();

  for (const ev of events) {
    const trk = tracksById.get(resolveCanonicalTrackId(ev.trackId, tracksById));
    if (!trk) continue;
    const month = ev.localDate.slice(0, 7);
    monthSet.add(month);
    const seen = new Set<string>();
    for (const rawAid of trk.artistIds) {
      const aid = resolveCanonicalArtistId(rawAid, artistsById);
      if (seen.has(aid)) continue;
      seen.add(aid);
      artistTotalMs.set(aid, (artistTotalMs.get(aid) ?? 0) + ev.actualListenedMs);
      let mMap = artistMonthMs.get(aid);
      if (!mMap) {
        mMap = new Map();
        artistMonthMs.set(aid, mMap);
      }
      mMap.set(month, (mMap.get(month) ?? 0) + ev.actualListenedMs);
    }
  }

  const months = Array.from(monthSet).sort();
  const topArtistIds = Array.from(artistTotalMs.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([aid]) => aid);

  const series = topArtistIds.map((aid) => {
    const artist = artistsById.get(aid)!;
    const mMap = artistMonthMs.get(aid) ?? new Map();
    return {
      artist,
      points: months.map((m) => ({ month: m, ms: mMap.get(m) ?? 0 })),
    };
  });

  // Detect Top Artist per month
  const topArtistByMonth = months.map((m) => {
    let bestAid = '';
    let bestMs = 0;
    for (const [aid, mMap] of artistMonthMs.entries()) {
      const v = mMap.get(m) ?? 0;
      if (v > bestMs) {
        bestMs = v;
        bestAid = aid;
      }
    }
    return {
      month: m,
      artist: artistsById.get(bestAid) ?? null,
      ms: bestMs,
    };
  });

  // Surges (recent 2 months >= 2.5x trailing baseline) & Fading favorites (older peak, recent drop >= 70%)
  const recentMonths = months.slice(-2);
  const olderMonths = months.slice(0, Math.max(0, months.length - 3));
  const surges: Array<{ artist: ArtistEntity; recentMs: number; multiplier: number }> = [];
  const faded: Array<{ artist: ArtistEntity; peakMs: number; recentMs: number; dropPercent: number }> = [];

  for (const [aid, mMap] of artistMonthMs.entries()) {
    const artist = artistsById.get(aid);
    if (!artist || artist.isIgnored) continue;
    const recentAvg =
      recentMonths.length > 0
        ? recentMonths.reduce((acc, m) => acc + (mMap.get(m) ?? 0), 0) / recentMonths.length
        : 0;
    const olderAvg =
      olderMonths.length > 0
        ? olderMonths.reduce((acc, m) => acc + (mMap.get(m) ?? 0), 0) / olderMonths.length
        : 0;
    const peakOlder = olderMonths.reduce((mx, m) => Math.max(mx, mMap.get(m) ?? 0), 0);

    if (recentAvg >= 15 * 60_000 && (olderAvg === 0 || recentAvg / Math.max(60_000, olderAvg) >= 2.2)) {
      surges.push({
        artist,
        recentMs: recentMonths.reduce((acc, m) => acc + (mMap.get(m) ?? 0), 0),
        multiplier: olderAvg === 0 ? 9.9 : Number((recentAvg / olderAvg).toFixed(1)),
      });
    }
    if (peakOlder >= 20 * 60_000 && recentAvg <= peakOlder * 0.3) {
      faded.push({
        artist,
        peakMs: peakOlder,
        recentMs: recentAvg,
        dropPercent: Math.round((1 - recentAvg / peakOlder) * 100),
      });
    }
  }

  return {
    months,
    series,
    topArtistByMonth: topArtistByMonth.reverse(),
    surges: surges.sort((a, b) => b.recentMs - a.recentMs).slice(0, 4),
    faded: faded.sort((a, b) => b.peakMs - a.peakMs).slice(0, 4),
  };
}
