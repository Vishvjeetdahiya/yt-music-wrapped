import React, { useEffect, useState } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { DataProvider } from '../../data/dataProvider';
import {
  CalendarPage,
  DiscoveryPage,
  EvolutionPage,
  SessionsPage,
  SkipObsessionPage,
  TimeOfDayPage,
  TrendsPage,
} from '../../features/analytics/AnalyticsPages';
import { CurationPage } from '../../features/curation/CurationPages';
import {
  AlbumDetailPage,
  ArtistDetailPage,
  TrackDetailPage,
} from '../../features/library/EntityDetailPages';
import {
  ListeningHistoryPage,
  TopAlbumsPage,
  TopArtistsPage,
  TopTracksPage,
} from '../../features/library/LibraryRankingsPages';
import { OverviewPage } from '../../features/overview/OverviewPage';
import {
  BackupPage,
  BadgeAndPopupPreviewPage,
  SettingsPage,
} from '../../features/settings/SettingsPages';
import { WrappedPage } from '../../features/wrapped/WrappedPage';
import type { DashboardRoute, TimePeriod } from '../../types/domain';

function parseHashToRoute(): DashboardRoute {
  const hash = (window.location.hash || '#/overview').replace(/^#/, '');
  if (hash === '/wrapped') return { page: 'wrapped' };
  if (hash === '/trends') return { page: 'trends' };
  if (hash === '/calendar') return { page: 'calendar' };
  if (hash === '/history') return { page: 'history' };
  if (hash === '/top/tracks') return { page: 'top-tracks' };
  if (hash === '/top/artists') return { page: 'top-artists' };
  if (hash === '/top/albums') return { page: 'top-albums' };
  if (hash === '/time-of-day') return { page: 'time-of-day' };
  if (hash === '/sessions') return { page: 'sessions' };
  if (hash === '/discovery') return { page: 'discovery' };
  if (hash === '/obsession') return { page: 'obsession' };
  if (hash === '/evolution') return { page: 'evolution' };
  if (hash === '/curate/tracks') return { page: 'curation', tab: 'tracks' };
  if (hash === '/curate/artists') return { page: 'curation', tab: 'artists' };
  if (hash === '/curate/merge') return { page: 'curation', tab: 'merge' };
  if (hash === '/curate/ignored') return { page: 'curation', tab: 'ignored' };
  if (hash === '/backup') return { page: 'backup' };
  if (hash === '/settings') return { page: 'settings' };
  if (hash === '/badge-preview') return { page: 'badge-preview' };
  if (hash.startsWith('/track/')) return { page: 'track-detail', id: hash.slice('/track/'.length) };
  if (hash.startsWith('/artist/')) return { page: 'artist-detail', id: hash.slice('/artist/'.length) };
  if (hash.startsWith('/album/')) return { page: 'album-detail', id: hash.slice('/album/'.length) };
  return { page: 'overview' };
}

function routeToHash(r: DashboardRoute): string {
  switch (r.page) {
    case 'overview':
      return '#/overview';
    case 'wrapped':
      return '#/wrapped';
    case 'trends':
      return '#/trends';
    case 'calendar':
      return '#/calendar';
    case 'history':
      return '#/history';
    case 'top-tracks':
      return '#/top/tracks';
    case 'top-artists':
      return '#/top/artists';
    case 'top-albums':
      return '#/top/albums';
    case 'time-of-day':
      return '#/time-of-day';
    case 'sessions':
      return '#/sessions';
    case 'discovery':
      return '#/discovery';
    case 'obsession':
      return '#/obsession';
    case 'evolution':
      return '#/evolution';
    case 'curation':
      return `#/curate/${r.tab}`;
    case 'backup':
      return '#/backup';
    case 'settings':
      return '#/settings';
    case 'badge-preview':
      return '#/badge-preview';
    case 'track-detail':
      return `#/track/${r.id}`;
    case 'artist-detail':
      return `#/artist/${r.id}`;
    case 'album-detail':
      return `#/album/${r.id}`;
  }
}

export const DashboardApp: React.FC = () => {
  const [route, setRoute] = useState<DashboardRoute>(() => parseHashToRoute());
  const [period, setPeriod] = useState<TimePeriod>('year');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const onHash = () => setRoute(parseHashToRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = (next: DashboardRoute) => {
    setRoute(next);
    window.location.hash = routeToHash(next);
    window.scrollTo({ top: 0 });
  };

  const handleSearch = (q: string) => {
    setSearchQuery(q);
    const searchablePages = ['top-tracks', 'top-artists', 'top-albums', 'history', 'curation'];
    if (q.trim() && !searchablePages.includes(route.page)) {
      navigate({ page: 'top-tracks' });
    }
  };

  return (
    <DataProvider>
      <AppShell
        route={route}
        onNavigate={navigate}
        searchQuery={searchQuery}
        onSearchChange={handleSearch}
      >
        {route.page === 'overview' && (
          <OverviewPage period={period} onPeriodChange={setPeriod} onNavigate={navigate} />
        )}
        {route.page === 'wrapped' && (
          <WrappedPage period={period} onPeriodChange={setPeriod} onNavigate={navigate} />
        )}
        {route.page === 'trends' && <TrendsPage />}
        {route.page === 'calendar' && <CalendarPage onNavigate={navigate} />}
        {route.page === 'history' && (
          <ListeningHistoryPage searchQuery={searchQuery} onNavigate={navigate} />
        )}
        {route.page === 'top-tracks' && (
          <TopTracksPage
            period={period}
            onPeriodChange={setPeriod}
            searchQuery={searchQuery}
            onNavigate={navigate}
          />
        )}
        {route.page === 'top-artists' && (
          <TopArtistsPage
            period={period}
            onPeriodChange={setPeriod}
            searchQuery={searchQuery}
            onNavigate={navigate}
          />
        )}
        {route.page === 'top-albums' && (
          <TopAlbumsPage
            period={period}
            onPeriodChange={setPeriod}
            searchQuery={searchQuery}
            onNavigate={navigate}
          />
        )}
        {route.page === 'time-of-day' && (
          <TimeOfDayPage period={period} onPeriodChange={setPeriod} />
        )}
        {route.page === 'sessions' && <SessionsPage onNavigate={navigate} />}
        {route.page === 'discovery' && <DiscoveryPage onNavigate={navigate} />}
        {route.page === 'obsession' && (
          <SkipObsessionPage period={period} onPeriodChange={setPeriod} onNavigate={navigate} />
        )}
        {route.page === 'evolution' && <EvolutionPage onNavigate={navigate} />}
        {route.page === 'track-detail' && (
          <TrackDetailPage trackId={route.id} onNavigate={navigate} />
        )}
        {route.page === 'artist-detail' && (
          <ArtistDetailPage artistId={route.id} onNavigate={navigate} />
        )}
        {route.page === 'album-detail' && (
          <AlbumDetailPage albumId={route.id} onNavigate={navigate} />
        )}
        {route.page === 'curation' && (
          <CurationPage
            tab={route.tab}
            onTabChange={(tab) => navigate({ page: 'curation', tab })}
            searchQuery={searchQuery}
          />
        )}
        {route.page === 'backup' && <BackupPage />}
        {route.page === 'settings' && <SettingsPage onNavigate={navigate} />}
        {route.page === 'badge-preview' && <BadgeAndPopupPreviewPage onNavigate={navigate} />}
      </AppShell>
    </DataProvider>
  );
};
