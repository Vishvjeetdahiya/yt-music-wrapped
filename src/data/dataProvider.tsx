import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_USER_SETTINGS,
  INITIAL_ALBUMS,
  INITIAL_ARTISTS,
  INITIAL_EVENTS,
  INITIAL_LIVE_PREVIEW,
  INITIAL_SUGGESTIONS,
  INITIAL_TRACKS,
} from './mockListeningData';
import type {
  AlbumEntity,
  ArtistEntity,
  DuplicateSuggestion,
  ListeningEvent,
  LiveSessionPreview,
  ResolvedTheme,
  ThemePreference,
  TrackEntity,
  UndoMutationEntry,
  UserSettings,
} from '../types/domain';
import type { DataSnapshot } from './analyticsSelectors';

export interface DataProviderContextValue extends DataSnapshot {
  isMockMode: true;
  livePreview: LiveSessionPreview;
  suggestions: DuplicateSuggestion[];
  undoLog: UndoMutationEntry[];
  resolvedTheme: ResolvedTheme;
  isDarkTheme: boolean;
  toastMessage: { id: string; text: string; undoId?: string } | null;
  dismissToast: () => void;
  setTheme: (theme: ThemePreference) => void;
  toggleTrackingPaused: () => void;
  updateSettings: (patch: Partial<UserSettings>) => void;
  renameTrack: (trackId: string, customTitle: string | null) => void;
  renameArtist: (artistId: string, customName: string | null) => void;
  toggleIgnoreTrack: (trackId: string) => void;
  toggleIgnoreArtist: (artistId: string) => void;
  unhideTrack: (trackId: string) => void;
  mergeTracks: (targetId: string, sourceId: string) => void;
  mergeArtists: (targetId: string, sourceId: string) => void;
  deleteEvent: (eventId: string) => void;
  undoMutation: (undoId: string) => void;
  resetMockState: () => void;
  buildBackupPayload: () => string;
}

const DataContext = createContext<DataProviderContextValue | null>(null);
const LivePreviewContext = createContext<LiveSessionPreview>(INITIAL_LIVE_PREVIEW);

export function DataProvider({
  children,
  initialTheme,
}: {
  children: React.ReactNode;
  initialTheme?: ThemePreference;
}) {
  const [artists, setArtists] = useState<ArtistEntity[]>(INITIAL_ARTISTS);
  const [albums, setAlbums] = useState<AlbumEntity[]>(INITIAL_ALBUMS);
  const [tracks, setTracks] = useState<TrackEntity[]>(INITIAL_TRACKS);
  const [events, setEvents] = useState<ListeningEvent[]>(INITIAL_EVENTS);
  const [settings, setSettings] = useState<UserSettings>(() => ({
    ...DEFAULT_USER_SETTINGS,
    theme: initialTheme ?? DEFAULT_USER_SETTINGS.theme,
  }));
  const [livePreview, setLivePreview] = useState<LiveSessionPreview>(INITIAL_LIVE_PREVIEW);
  const [suggestions, setSuggestions] = useState<DuplicateSuggestion[]>(INITIAL_SUGGESTIONS);
  const [undoLog, setUndoLog] = useState<UndoMutationEntry[]>([]);
  const [toastMessage, setToastMessage] = useState<{ id: string; text: string; undoId?: string } | null>(null);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return true;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const listener = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', listener);
    return () => mq.removeEventListener('change', listener);
  }, []);

  const resolvedTheme: ResolvedTheme =
    settings.theme === 'system'
      ? systemPrefersDark
        ? 'glass-dark'
        : 'glass-light'
      : settings.theme;
  const isDarkTheme = resolvedTheme === 'dark' || resolvedTheme === 'glass-dark';

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedTheme);
  }, [resolvedTheme]);

  // Subtle live preview ticker purely for UI demonstration when active
  useEffect(() => {
    if (settings.trackingPaused || livePreview.status !== 'active') return;
    const timer = window.setInterval(() => {
      setLivePreview((prev) => ({
        ...prev,
        activeSessionElapsedSec: prev.activeSessionElapsedSec + 1,
      }));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [settings.trackingPaused, livePreview.status]);

  const showToast = useCallback((text: string, undoId?: string) => {
    setToastMessage({ id: String(Date.now()), text, undoId });
  }, []);

  const dismissToast = useCallback(() => setToastMessage(null), []);

  const setTheme = useCallback((theme: ThemePreference) => {
    setSettings((prev) => ({ ...prev, theme }));
  }, []);

  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const toggleTrackingPaused = useCallback(() => {
    setSettings((prev) => {
      const nextPaused = !prev.trackingPaused;
      setLivePreview((lp) => ({ ...lp, status: nextPaused ? 'paused' : 'active' }));
      showToast(nextPaused ? 'Tracking paused across all YouTube Music tabs' : 'Tracking resumed');
      return { ...prev, trackingPaused: nextPaused };
    });
  }, [showToast]);

  const renameTrack = useCallback(
    (trackId: string, customTitle: string | null) => {
      const target = tracks.find((t) => t.trackId === trackId);
      if (!target) return;
      const undoId = `undo_${Date.now()}`;
      const entry: UndoMutationEntry = {
        undoId,
        kind: 'rename_track',
        summary: `Renamed track "${target.customTitle ?? target.normalizedTitle}"`,
        createdAt: Date.now(),
        revertPayload: { trackId, prevCustomTitle: target.customTitle },
      };
      setTracks((prev) =>
        prev.map((t) => (t.trackId === trackId ? { ...t, customTitle: customTitle || null } : t)),
      );
      setUndoLog((prev) => [entry, ...prev].slice(0, 30));
      showToast(customTitle ? `Renamed to "${customTitle}"` : 'Reset to normalized title', undoId);
    },
    [tracks, showToast],
  );

  const renameArtist = useCallback(
    (artistId: string, customName: string | null) => {
      const target = artists.find((a) => a.artistId === artistId);
      if (!target) return;
      const undoId = `undo_${Date.now()}`;
      const entry: UndoMutationEntry = {
        undoId,
        kind: 'rename_artist',
        summary: `Renamed artist "${target.customName ?? target.normalizedName}"`,
        createdAt: Date.now(),
        revertPayload: { artistId, prevCustomName: target.customName },
      };
      setArtists((prev) =>
        prev.map((a) => (a.artistId === artistId ? { ...a, customName: customName || null } : a)),
      );
      setUndoLog((prev) => [entry, ...prev].slice(0, 30));
      showToast(customName ? `Artist updated to "${customName}"` : 'Reset artist name', undoId);
    },
    [artists, showToast],
  );

  const toggleIgnoreTrack = useCallback(
    (trackId: string) => {
      const target = tracks.find((t) => t.trackId === trackId);
      if (!target) return;
      const nextIgnored = !target.isIgnored;
      const undoId = `undo_${Date.now()}`;
      const entry: UndoMutationEntry = {
        undoId,
        kind: 'ignore_toggle',
        summary: `${nextIgnored ? 'Ignored' : 'Restored'} "${target.customTitle ?? target.normalizedTitle}"`,
        createdAt: Date.now(),
        revertPayload: { kind: 'track', id: trackId, prevIgnored: target.isIgnored, prevHidden: target.isHidden },
      };
      setTracks((prev) =>
        prev.map((t) => (t.trackId === trackId ? { ...t, isIgnored: nextIgnored } : t)),
      );
      setUndoLog((prev) => [entry, ...prev].slice(0, 30));
      showToast(nextIgnored ? 'Added to Ignore List' : 'Restored from Ignore List', undoId);
    },
    [tracks, showToast],
  );

  const toggleIgnoreArtist = useCallback(
    (artistId: string) => {
      const target = artists.find((a) => a.artistId === artistId);
      if (!target) return;
      const nextIgnored = !target.isIgnored;
      const undoId = `undo_${Date.now()}`;
      const entry: UndoMutationEntry = {
        undoId,
        kind: 'ignore_toggle',
        summary: `${nextIgnored ? 'Ignored' : 'Restored'} artist "${target.customName ?? target.normalizedName}"`,
        createdAt: Date.now(),
        revertPayload: { kind: 'artist', id: artistId, prevIgnored: target.isIgnored },
      };
      setArtists((prev) =>
        prev.map((a) => (a.artistId === artistId ? { ...a, isIgnored: nextIgnored } : a)),
      );
      setUndoLog((prev) => [entry, ...prev].slice(0, 30));
      showToast(nextIgnored ? 'Artist added to Ignore List' : 'Artist restored', undoId);
    },
    [artists, showToast],
  );

  const unhideTrack = useCallback(
    (trackId: string) => {
      setTracks((prev) =>
        prev.map((t) => (t.trackId === trackId ? { ...t, isHidden: false, isIgnored: false } : t)),
      );
      showToast('Track unhidden and restored to analytics');
    },
    [showToast],
  );

  const mergeTracks = useCallback(
    (targetId: string, sourceId: string) => {
      if (targetId === sourceId) return;
      const target = tracks.find((t) => t.trackId === targetId);
      const source = tracks.find((t) => t.trackId === sourceId);
      if (!target || !source) return;

      const movedEventIds = events.filter((e) => e.trackId === sourceId).map((e) => e.eventId);
      const undoId = `undo_${Date.now()}`;
      const entry: UndoMutationEntry = {
        undoId,
        kind: 'merge_tracks',
        summary: `Merged "${source.normalizedTitle}" into "${target.normalizedTitle}"`,
        createdAt: Date.now(),
        revertPayload: {
          targetPrevVideoIds: target.videoIds,
          targetPrevFirst: target.firstListenedAt,
          targetPrevLast: target.lastListenedAt,
          targetId,
          sourceId,
          movedEventIds,
        },
      };

      setTracks((prev) =>
        prev.map((t) => {
          if (t.trackId === targetId) {
            return {
              ...t,
              videoIds: Array.from(new Set([...t.videoIds, ...source.videoIds])),
              firstListenedAt: Math.min(t.firstListenedAt, source.firstListenedAt),
              lastListenedAt: Math.max(t.lastListenedAt, source.lastListenedAt),
            };
          }
          if (t.trackId === sourceId) {
            return { ...t, mergedIntoId: targetId };
          }
          return t;
        }),
      );
      setEvents((prev) =>
        prev.map((e) => (e.trackId === sourceId ? { ...e, trackId: targetId } : e)),
      );
      setSuggestions((prev) =>
        prev.filter((s) => !(s.targetId === targetId && s.sourceId === sourceId)),
      );
      setUndoLog((prev) => [entry, ...prev].slice(0, 30));
      showToast(`Merged ${movedEventIds.length} plays into "${target.customTitle ?? target.normalizedTitle}"`, undoId);
    },
    [tracks, events, showToast],
  );

  const mergeArtists = useCallback(
    (targetId: string, sourceId: string) => {
      if (targetId === sourceId) return;
      const target = artists.find((a) => a.artistId === targetId);
      const source = artists.find((a) => a.artistId === sourceId);
      if (!target || !source) return;

      const affectedTrackIds = tracks
        .filter((t) => t.artistIds.includes(sourceId))
        .map((t) => ({ trackId: t.trackId, prevArtistIds: t.artistIds }));

      const undoId = `undo_${Date.now()}`;
      const entry: UndoMutationEntry = {
        undoId,
        kind: 'merge_artists',
        summary: `Merged artist "${source.normalizedName}" into "${target.normalizedName}"`,
        createdAt: Date.now(),
        revertPayload: { targetId, sourceId, affectedTrackIds },
      };

      setArtists((prev) =>
        prev.map((a) => (a.artistId === sourceId ? { ...a, mergedIntoId: targetId } : a)),
      );
      setTracks((prev) =>
        prev.map((t) =>
          t.artistIds.includes(sourceId)
            ? {
                ...t,
                artistIds: Array.from(
                  new Set(t.artistIds.map((id) => (id === sourceId ? targetId : id))),
                ),
              }
            : t,
        ),
      );
      setUndoLog((prev) => [entry, ...prev].slice(0, 30));
      showToast(`Merged "${source.normalizedName}" into "${target.normalizedName}"`, undoId);
    },
    [artists, tracks, showToast],
  );

  const deleteEvent = useCallback(
    (eventId: string) => {
      const target = events.find((e) => e.eventId === eventId);
      if (!target) return;
      const undoId = `undo_${Date.now()}`;
      const entry: UndoMutationEntry = {
        undoId,
        kind: 'delete_event',
        summary: 'Removed listening history entry',
        createdAt: Date.now(),
        revertPayload: { event: target },
      };
      setEvents((prev) => prev.filter((e) => e.eventId !== eventId));
      setUndoLog((prev) => [entry, ...prev].slice(0, 30));
      showToast('Event deleted from history', undoId);
    },
    [events, showToast],
  );

  const undoMutation = useCallback(
    (undoId: string) => {
      const entry = undoLog.find((u) => u.undoId === undoId);
      if (!entry) return;
      const p = entry.revertPayload as Record<string, unknown>;
      if (entry.kind === 'rename_track') {
        setTracks((prev) =>
          prev.map((t) =>
            t.trackId === p.trackId ? { ...t, customTitle: (p.prevCustomTitle as string | null) ?? null } : t,
          ),
        );
      } else if (entry.kind === 'rename_artist') {
        setArtists((prev) =>
          prev.map((a) =>
            a.artistId === p.artistId ? { ...a, customName: (p.prevCustomName as string | null) ?? null } : a,
          ),
        );
      } else if (entry.kind === 'ignore_toggle') {
        if (p.kind === 'track') {
          setTracks((prev) =>
            prev.map((t) =>
              t.trackId === p.id
                ? { ...t, isIgnored: Boolean(p.prevIgnored), isHidden: Boolean(p.prevHidden) }
                : t,
            ),
          );
        } else {
          setArtists((prev) =>
            prev.map((a) => (a.artistId === p.id ? { ...a, isIgnored: Boolean(p.prevIgnored) } : a)),
          );
        }
      } else if (entry.kind === 'merge_tracks') {
        const moved = new Set(p.movedEventIds as string[]);
        setTracks((prev) =>
          prev.map((t) => {
            if (t.trackId === p.targetId) {
              return {
                ...t,
                videoIds: p.targetPrevVideoIds as string[],
                firstListenedAt: p.targetPrevFirst as number,
                lastListenedAt: p.targetPrevLast as number,
              };
            }
            if (t.trackId === p.sourceId) {
              return { ...t, mergedIntoId: null };
            }
            return t;
          }),
        );
        setEvents((prev) =>
          prev.map((e) => (moved.has(e.eventId) ? { ...e, trackId: p.sourceId as string } : e)),
        );
      } else if (entry.kind === 'merge_artists') {
        const affected = new Map(
          (p.affectedTrackIds as Array<{ trackId: string; prevArtistIds: string[] }>).map((x) => [
            x.trackId,
            x.prevArtistIds,
          ]),
        );
        setArtists((prev) =>
          prev.map((a) => (a.artistId === p.sourceId ? { ...a, mergedIntoId: null } : a)),
        );
        setTracks((prev) =>
          prev.map((t) =>
            affected.has(t.trackId) ? { ...t, artistIds: affected.get(t.trackId)! } : t,
          ),
        );
      } else if (entry.kind === 'delete_event') {
        const restored = p.event as ListeningEvent;
        setEvents((prev) => [...prev, restored].sort((a, b) => a.startedAt - b.startedAt));
      }
      setUndoLog((prev) => prev.filter((u) => u.undoId !== undoId));
      showToast('Reverted change');
    },
    [undoLog, showToast],
  );

  const resetMockState = useCallback(() => {
    setArtists(INITIAL_ARTISTS);
    setAlbums(INITIAL_ALBUMS);
    setTracks(INITIAL_TRACKS);
    setEvents(INITIAL_EVENTS);
    setSettings(DEFAULT_USER_SETTINGS);
    setSuggestions(INITIAL_SUGGESTIONS);
    setUndoLog([]);
    showToast('Demo dataset restored to initial state');
  }, [showToast]);

  const buildBackupPayload = useCallback(() => {
    return JSON.stringify(
      {
        format: 'yt-music-wrapped-backup',
        schemaVersion: 1,
        appVersion: '0.2.0-ui-preview',
        exportedAt: Date.now(),
        note: 'Generated from Phase 2 mock preview data provider',
        entities: { artists, albums, tracks },
        events,
        settings,
      },
      null,
      2,
    );
  }, [artists, albums, tracks, events, settings]);

  const value = useMemo<DataProviderContextValue>(
    () => ({
      isMockMode: true,
      artists,
      albums,
      tracks,
      events,
      settings,
      livePreview: {
        ...INITIAL_LIVE_PREVIEW,
        status: settings.trackingPaused ? 'paused' : 'active',
      },
      suggestions,
      undoLog,
      resolvedTheme,
      isDarkTheme,
      toastMessage,
      dismissToast,
      setTheme,
      toggleTrackingPaused,
      updateSettings,
      renameTrack,
      renameArtist,
      toggleIgnoreTrack,
      toggleIgnoreArtist,
      unhideTrack,
      mergeTracks,
      mergeArtists,
      deleteEvent,
      undoMutation,
      resetMockState,
      buildBackupPayload,
    }),
    [
      artists,
      albums,
      tracks,
      events,
      settings,
      suggestions,
      undoLog,
      resolvedTheme,
      isDarkTheme,
      toastMessage,
      dismissToast,
      setTheme,
      toggleTrackingPaused,
      updateSettings,
      renameTrack,
      renameArtist,
      toggleIgnoreTrack,
      toggleIgnoreArtist,
      unhideTrack,
      mergeTracks,
      mergeArtists,
      deleteEvent,
      undoMutation,
      resetMockState,
      buildBackupPayload,
    ],
  );

  return (
    <DataContext.Provider value={value}>
      <LivePreviewContext.Provider value={livePreview}>{children}</LivePreviewContext.Provider>
    </DataContext.Provider>
  );
}

export function useData(): DataProviderContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}

export function useLivePreview(): LiveSessionPreview {
  return useContext(LivePreviewContext);
}
