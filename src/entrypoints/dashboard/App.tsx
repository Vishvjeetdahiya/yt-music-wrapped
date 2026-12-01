import React, { useEffect, useState } from 'react';
import { AppShell } from '../../components/layout/AppShell';
import { DataProvider } from '../../data/dataProvider';
import { ListeningVibePage } from '../../features/analytics/AnalyticsPages';
import { CurationPage } from '../../features/curation/CurationPages';
import {
  AlbumDetailPage,
  ArtistDetailPage,
  TrackDetailPage,
} from '../../features/library/EntityDetailPages';
import { TopMusicPage } from '../../features/library/LibraryRankingsPages';
import { OverviewPage } from '../../features/overview/OverviewPage';
import { SettingsPage } from '../../features/settings/SettingsPages';
import { WrappedPage } from '../../features/wrapped/WrappedPage';
import type { DashboardRoute, TimePeriod } from '../../types/domain';

function parseHashToRoute(): DashboardRoute {
  const hash = (window.location.hash || '#/wrapped').replace(/^#/, '');
  if (hash === '/overview') return { page: 'overview' };
  if (hash === '/wrapped') return { page: 'wrapped' };

  if (hash === '/top-music' || hash === '/top/tracks') return { page: 'top-music', tab: 'tracks' };
  if (hash === '/top/artists') return { page: 'top-music', tab: 'artists' };
  if (hash === '/top/albums') return { page: 'top-music', tab: 'albums' };
  if (hash === '/history') return { page: 'top-music', tab: 'history' };

  if (hash === '/vibe' || hash === '/trends') return { page: 'vibe', tab: 'trends' };
  if (hash === '/time-of-day') return { page: 'vibe', tab: 'time-of-day' };
  if (hash === '/sessions') return { page: 'vibe', tab: 'sessions' };
  if (hash === '/discovery') return { page: 'vibe', tab: 'discovery' };
  if (hash === '/evolution') return { page: 'vibe', tab: 'evolution' };

  if (hash === '/curate/tracks') return { page: 'curation', tab: 'tracks' };
  if (hash === '/curate/artists') return { page: 'curation', tab: 'artists' };
  if (hash === '/curate/merge') return { page: 'curation', tab: 'merge' };
  if (hash === '/curate/ignored') return { page: 'curation', tab: 'ignored' };
  if (hash === '/backup' || hash === '/curate/backup') return { page: 'curation', tab: 'backup' };

  if (hash === '/settings') return { page: 'settings' };
  if (hash.startsWith('/track/')) {
    return { page: 'track-detail', id: decodeURIComponent(hash.slice('/track/'.length)) };
  }
  if (hash.startsWith('/artist/')) {
    return { page: 'artist-detail', id: decodeURIComponent(hash.slice('/artist/'.length)) };
  }
  if (hash.startsWith('/album/')) {
    return { page: 'album-detail', id: decodeURIComponent(hash.slice('/album/'.length)) };
  }
  return { page: 'wrapped' };
}

function routeToHash(r: DashboardRoute): string {
  switch (r.page) {
    case 'wrapped':
      return '#/wrapped';
    case 'overview':
      return '#/overview';
    case 'top-music':
      return r.tab === 'history' ? '#/history' : `#/top/${r.tab}`;
    case 'vibe':
      return `#/${r.tab}`;
    case 'curation':
      return r.tab === 'backup' ? '#/backup' : `#/curate/${r.tab}`;
    case 'settings':
      return '#/settings';
    case 'track-detail':
      return `#/track/${encodeURIComponent(r.id)}`;
    case 'artist-detail':
      return `#/artist/${encodeURIComponent(r.id)}`;
    case 'album-detail':
      return `#/album/${encodeURIComponent(r.id)}`;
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
    if (q.trim() && route.page !== 'top-music' && route.page !== 'curation') {
      navigate({ page: 'top-music', tab: 'tracks' });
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
        {route.page === 'wrapped' && (
          <WrappedPage period={period} onPeriodChange={setPeriod} onNavigate={navigate} />
        )}
        {route.page === 'overview' && (
          <OverviewPage period={period} onPeriodChange={setPeriod} onNavigate={navigate} />
        )}
        {route.page === 'top-music' && (
          <TopMusicPage
            tab={route.tab}
            period={period}
            onPeriodChange={setPeriod}
            searchQuery={searchQuery}
            onNavigate={navigate}
          />
        )}
        {route.page === 'vibe' && (
          <ListeningVibePage
            tab={route.tab}
            period={period}
            onPeriodChange={setPeriod}
            onNavigate={navigate}
          />
        )}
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
        {route.page === 'settings' && <SettingsPage onNavigate={navigate} />}
      </AppShell>
    </DataProvider>
  );
};
