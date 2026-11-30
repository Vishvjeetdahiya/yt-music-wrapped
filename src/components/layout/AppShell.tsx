import React, { useState } from 'react';
import {
  Activity,
  Calendar,
  Clock,
  Compass,
  Database,
  Disc3,
  Flame,
  History,
  Home,
  Menu,
  Mic2,
  Moon,
  Music,
  Pause,
  Play,
  Radio,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Sun,
  TrendingUp,
  Undo2,
  X,
} from 'lucide-react';
import { useData } from '../../data/dataProvider';
import type { DashboardRoute } from '../../types/domain';
import { StatusBadge } from '../common/StatusBadge';
import './AppShell.css';

interface NavEntry {
  id: string;
  label: string;
  miniLabel: string;
  icon: React.ReactNode;
  route: DashboardRoute;
  matchPages: string[];
}

const NAV_GROUPS: Array<{ title: string | null; items: NavEntry[] }> = [
  {
    title: null,
    items: [
      { id: 'overview', label: 'Overview', miniLabel: 'Home', icon: <Home size={19} />, route: { page: 'overview' }, matchPages: ['overview'] },
      { id: 'wrapped', label: 'Wrapped Stories', miniLabel: 'Wrapped', icon: <Sparkles size={19} />, route: { page: 'wrapped' }, matchPages: ['wrapped'] },
      { id: 'trends', label: 'Listening Trends', miniLabel: 'Trends', icon: <TrendingUp size={19} />, route: { page: 'trends' }, matchPages: ['trends'] },
      { id: 'history', label: 'Listening Activity', miniLabel: 'History', icon: <History size={19} />, route: { page: 'history' }, matchPages: ['history'] },
    ],
  },
  {
    title: 'Library',
    items: [
      { id: 'top-tracks', label: 'Top Tracks', miniLabel: 'Tracks', icon: <Music size={19} />, route: { page: 'top-tracks' }, matchPages: ['top-tracks', 'track-detail'] },
      { id: 'top-artists', label: 'Top Artists', miniLabel: 'Artists', icon: <Mic2 size={19} />, route: { page: 'top-artists' }, matchPages: ['top-artists', 'artist-detail'] },
      { id: 'top-albums', label: 'Top Albums', miniLabel: 'Albums', icon: <Disc3 size={19} />, route: { page: 'top-albums' }, matchPages: ['top-albums', 'album-detail'] },
    ],
  },
  {
    title: 'Analytics',
    items: [
      { id: 'calendar', label: 'Listening Calendar', miniLabel: 'Calendar', icon: <Calendar size={19} />, route: { page: 'calendar' }, matchPages: ['calendar'] },
      { id: 'time-of-day', label: '24h Clock & Hours', miniLabel: '24h Clock', icon: <Clock size={19} />, route: { page: 'time-of-day' }, matchPages: ['time-of-day'] },
      { id: 'sessions', label: 'Listening Sessions', miniLabel: 'Sessions', icon: <Radio size={19} />, route: { page: 'sessions' }, matchPages: ['sessions'] },
      { id: 'discovery', label: 'Discovery vs Comfort', miniLabel: 'Discovery', icon: <Compass size={19} />, route: { page: 'discovery' }, matchPages: ['discovery'] },
      { id: 'obsession', label: 'Skips & Obsession', miniLabel: 'Obsession', icon: <Flame size={19} />, route: { page: 'obsession' }, matchPages: ['obsession'] },
      { id: 'evolution', label: 'Artist Evolution', miniLabel: 'Evolution', icon: <Activity size={19} />, route: { page: 'evolution' }, matchPages: ['evolution'] },
    ],
  },
  {
    title: 'Manage',
    items: [
      { id: 'curation', label: 'Metadata & Merges', miniLabel: 'Curate', icon: <SlidersHorizontal size={19} />, route: { page: 'curation', tab: 'tracks' }, matchPages: ['curation'] },
      { id: 'backup', label: 'Backup & Storage', miniLabel: 'Backup', icon: <Database size={19} />, route: { page: 'backup' }, matchPages: ['backup'] },
      { id: 'settings', label: 'Settings & Previews', miniLabel: 'Settings', icon: <Settings size={19} />, route: { page: 'settings' }, matchPages: ['settings', 'badge-preview'] },
    ],
  },
];

export const AppShell: React.FC<{
  route: DashboardRoute;
  onNavigate: (route: DashboardRoute) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  children: React.ReactNode;
}> = ({ route, onNavigate, searchQuery, onSearchChange, children }) => {
  const {
    settings,
    livePreview,
    resolvedTheme,
    setTheme,
    toggleTrackingPaused,
    toastMessage,
    dismissToast,
    undoMutation,
  } = useData();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleToggleSidebar = () => {
    if (window.innerWidth <= 768) {
      setMobileOpen((v) => !v);
    } else {
      setCollapsed((v) => !v);
    }
  };

  const handleNav = (nextRoute: DashboardRoute) => {
    onNavigate(nextRoute);
    setMobileOpen(false);
  };

  return (
    <div className="ytm-shell">
      <header className="ytm-topbar">
        <div className="ytm-topbar__left">
          <button
            type="button"
            className="ytm-icon-btn"
            aria-label="Toggle navigation menu"
            onClick={handleToggleSidebar}
          >
            <Menu size={20} />
          </button>

          <button
            type="button"
            className="ytm-brand"
            onClick={() => handleNav({ page: 'overview' })}
          >
            <span className="ytm-brand__disc" aria-hidden="true">
              <Play size={13} fill="#ffffff" />
            </span>
            <span className="ytm-brand__text">YT Music Wrapped</span>
          </button>
        </div>

        <div className="ytm-search-wrap">
          <Search size={17} className="ytm-search-icon" aria-hidden="true" />
          <input
            type="search"
            className="ytm-search-input"
            placeholder="Search songs, artists, albums..."
            aria-label="Search library and listening history"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        <div className="ytm-topbar__right">
          <span className="ytm-hide-mobile">
            <StatusBadge status={livePreview.status} compact />
          </span>

          <button
            type="button"
            className="ytm-pill-btn ytm-pill-btn--secondary ytm-hide-mobile"
            style={{ height: 32, padding: '0 12px', fontSize: 12 }}
            onClick={toggleTrackingPaused}
            title={settings.trackingPaused ? 'Resume tracking' : 'Pause tracking'}
          >
            {settings.trackingPaused ? <Play size={13} /> : <Pause size={13} />}
            <span>{settings.trackingPaused ? 'Resume' : 'Pause'}</span>
          </button>

          <button
            type="button"
            className="ytm-icon-btn"
            aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
            title={`Theme: ${resolvedTheme === 'dark' ? 'Dark' : 'Light'} (click to switch)`}
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          >
            {resolvedTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </header>

      <div
        className={`ytm-mobile-backdrop ${mobileOpen ? 'ytm-mobile-backdrop--open' : ''}`}
        onClick={() => setMobileOpen(false)}
      />

      <aside
        className={`ytm-guide ${collapsed ? 'ytm-guide--collapsed' : ''} ${mobileOpen ? 'ytm-guide--mobile-open' : ''}`}
        aria-label="Primary dashboard navigation"
      >
        {NAV_GROUPS.map((group, gIdx) => (
          <React.Fragment key={group.title ?? `g_${gIdx}`}>
            {gIdx > 0 && <div className="ytm-guide__divider" />}
            {group.title && <div className="ytm-guide__group-label">{group.title}</div>}
            {group.items.map((item) => {
              const isActive = item.matchPages.includes(route.page);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`ytm-guide__item ${isActive ? 'ytm-guide__item--active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => handleNav(item.route)}
                  title={collapsed ? item.label : undefined}
                >
                  {item.icon}
                  <span className="truncate">{collapsed ? item.miniLabel : item.label}</span>
                </button>
              );
            })}
          </React.Fragment>
        ))}
      </aside>

      <main className={`ytm-main ${collapsed ? 'ytm-main--collapsed' : ''}`}>
        <div className="ytm-main-inner">
          <div className="ytm-mock-banner">
            <span>
              <strong>UI Preview Mode:</strong> Displaying local mock YouTube Music listening history (tracking engine &amp; IndexedDB connect in Phase 3).
            </span>
            <button
              type="button"
              className="ytm-link-btn"
              style={{ color: 'var(--text-primary)', fontWeight: 500, whiteSpace: 'nowrap' }}
              onClick={() => handleNav({ page: 'badge-preview' })}
            >
              Inspect Popup &amp; Player Badge →
            </button>
          </div>
          {children}
        </div>
      </main>

      {toastMessage && (
        <div className="ytm-toast" role="status" aria-live="polite">
          <span>{toastMessage.text}</span>
          {toastMessage.undoId && (
            <button
              type="button"
              className="ytm-pill-btn ytm-pill-btn--secondary"
              style={{ height: 28, padding: '0 10px', fontSize: 12 }}
              onClick={() => undoMutation(toastMessage.undoId!)}
            >
              <Undo2 size={13} />
              <span>Undo</span>
            </button>
          )}
          <button
            type="button"
            className="ytm-icon-btn"
            style={{ width: 26, height: 26 }}
            aria-label="Dismiss notification"
            onClick={dismissToast}
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
};
