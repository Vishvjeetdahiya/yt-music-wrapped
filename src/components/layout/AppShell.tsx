import React, { useState } from 'react';
import {
  Check,
  Compass,
  FolderCog,
  Home,
  Menu,
  Music2,
  Palette,
  Pause,
  Play,
  Search,
  Settings,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react';
import { useData, useLivePreview } from '../../data/dataProvider';
import type { DashboardRoute, ThemePreference } from '../../types/domain';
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

const NAV_ITEMS: NavEntry[] = [
  { id: 'wrapped', label: 'Wrapped', miniLabel: 'Wrapped', icon: <Sparkles size={19} />, route: { page: 'wrapped' }, matchPages: ['wrapped'] },
  { id: 'overview', label: 'Overview', miniLabel: 'Home', icon: <Home size={19} />, route: { page: 'overview' }, matchPages: ['overview'] },
  { id: 'top-music', label: 'Top Music', miniLabel: 'Music', icon: <Music2 size={19} />, route: { page: 'top-music', tab: 'tracks' }, matchPages: ['top-music', 'track-detail', 'artist-detail', 'album-detail'] },
  { id: 'vibe', label: 'Listening Vibe', miniLabel: 'Vibe', icon: <Compass size={19} />, route: { page: 'vibe', tab: 'trends' }, matchPages: ['vibe'] },
  { id: 'curation', label: 'Cleanup & Backup', miniLabel: 'Data', icon: <FolderCog size={19} />, route: { page: 'curation', tab: 'tracks' }, matchPages: ['curation'] },
  { id: 'settings', label: 'Settings', miniLabel: 'Settings', icon: <Settings size={19} />, route: { page: 'settings' }, matchPages: ['settings'] },
];

export const THEME_OPTIONS: Array<{
  value: ThemePreference;
  label: string;
  desc: string;
  swatch: string;
}> = [
  { value: 'glass-dark', label: 'Glass Dark', desc: 'Frosted dark aura', swatch: 'linear-gradient(135deg, #25132d, #0f172a)' },
  { value: 'glass-light', label: 'Glass Light', desc: 'Frosted bright aura', swatch: 'linear-gradient(135deg, #fde2e8, #e0ecff)' },
  { value: 'dark', label: 'Midnight YTM', desc: 'Pure #030303 black', swatch: '#030303' },
  { value: 'light', label: 'Clean Light', desc: 'Crisp #FFFFFF surface', swatch: '#ffffff' },
  { value: 'system', label: 'Match System', desc: 'Auto OS appearance', swatch: 'linear-gradient(135deg, #111827 50%, #f8fafc 50%)' },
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
    setTheme,
    toggleTrackingPaused,
    toastMessage,
    dismissToast,
    undoMutation,
  } = useData();
  const livePreview = useLivePreview();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);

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

  const activeThemeLabel =
    THEME_OPTIONS.find((t) => t.value === settings.theme)?.label ?? 'Theme';

  return (
    <div className="ytm-shell">
      <div className="ytm-aura-backdrop" aria-hidden="true">
        <div className="ytm-aura-orb ytm-aura-orb--1" />
        <div className="ytm-aura-orb ytm-aura-orb--2" />
      </div>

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
            onClick={() => handleNav({ page: 'wrapped' })}
          >
            <span className="ytm-brand__disc" aria-hidden="true">
              <Play size={13} fill="#ffffff" />
            </span>
            <span className="ytm-brand__text">YT Music Wrapped</span>
          </button>
        </div>

        <div className="ytm-search-wrap">
          <Search size={16} className="ytm-search-icon" aria-hidden="true" />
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
            className="ytm-pill-btn ytm-pill-btn--secondary"
            style={{ height: 32, padding: '0 12px', fontSize: 12 }}
            aria-label="Choose appearance theme"
            aria-expanded={themeMenuOpen}
            onClick={() => setThemeMenuOpen((o) => !o)}
          >
            <Palette size={14} />
            <span className="ytm-hide-mobile">{activeThemeLabel}</span>
          </button>

          {themeMenuOpen && (
            <div className="ytm-theme-menu ytm-animate-pop" role="menu" aria-label="Theme selector">
              {THEME_OPTIONS.map((opt) => {
                const active = settings.theme === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    className={`ytm-theme-option ${active ? 'ytm-theme-option--active' : ''}`}
                    onClick={() => {
                      setTheme(opt.value);
                      setThemeMenuOpen(false);
                    }}
                  >
                    <span
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: '50%',
                        background: opt.swatch,
                        border: '1px solid var(--border-strong)',
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', lineHeight: 1.2 }}>{opt.label}</span>
                      <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{opt.desc}</span>
                    </span>
                    {active && <Check size={14} color="var(--accent-primary)" />}
                  </button>
                );
              })}
            </div>
          )}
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
        {NAV_ITEMS.slice(0, 4).map((item) => {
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

        <div className="ytm-guide__divider" />

        {NAV_ITEMS.slice(4).map((item) => {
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

        {!collapsed && (
          <div
            style={{
              marginTop: 'auto',
              padding: '12px',
              borderRadius: 12,
              background: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              fontSize: 11.5,
              color: 'var(--text-secondary)',
              lineHeight: 1.45,
            }}
          >
            <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: 2 }}>
              100% Local Preview
            </strong>
            Mock YouTube Music history. Tracking engine connects in Phase 3.
          </div>
        )}
      </aside>

      <main className={`ytm-main ${collapsed ? 'ytm-main--collapsed' : ''}`}>
        <div className="ytm-main-inner">{children}</div>
      </main>

      {toastMessage && (
        <div className="ytm-toast ytm-animate-pop" role="status" aria-live="polite">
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
