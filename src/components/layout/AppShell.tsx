import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Compass,
  FolderCog,
  LayoutGrid,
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
import { LiquidBackdrop } from './LiquidBackdrop';
import './AppShell.css';

interface NavEntry {
  id: string;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
  route: DashboardRoute;
  matchPages: string[];
}

const NAV_ITEMS: NavEntry[] = [
  { id: 'wrapped', label: 'Wrapped', shortLabel: 'Wrapped', icon: <Sparkles size={15} />, route: { page: 'wrapped' }, matchPages: ['wrapped'] },
  { id: 'overview', label: 'Overview', shortLabel: 'Overview', icon: <LayoutGrid size={15} />, route: { page: 'overview' }, matchPages: ['overview'] },
  { id: 'top-music', label: 'Top Music', shortLabel: 'Music', icon: <Music2 size={15} />, route: { page: 'top-music', tab: 'tracks' }, matchPages: ['top-music', 'track-detail', 'artist-detail', 'album-detail'] },
  { id: 'vibe', label: 'Listening Vibe', shortLabel: 'Vibe', icon: <Compass size={15} />, route: { page: 'vibe', tab: 'trends' }, matchPages: ['vibe'] },
  { id: 'curation', label: 'Cleanup & Backup', shortLabel: 'Cleanup', icon: <FolderCog size={15} />, route: { page: 'curation', tab: 'tracks' }, matchPages: ['curation'] },
  { id: 'settings', label: 'Settings', shortLabel: 'Settings', icon: <Settings size={15} />, route: { page: 'settings' }, matchPages: ['settings'] },
];

export const THEME_OPTIONS: Array<{
  value: ThemePreference;
  label: string;
  desc: string;
  swatch: string;
}> = [
  { value: 'glass-dark', label: 'Liquid Glass Dark', desc: 'Refracted obsidian glass', swatch: 'linear-gradient(135deg, #ff2e6e, #8b5cf6, #38bdf8)' },
  { value: 'glass-light', label: 'Liquid Glass Light', desc: 'Luminous frosted crystal', swatch: 'linear-gradient(135deg, #fed7aa, #f472b6, #7dd3fc)' },
  { value: 'dark', label: 'Obsidian Night', desc: 'Flat crisp pitch dark', swatch: '#07070b' },
  { value: 'light', label: 'Studio Paper', desc: 'Clean crisp daylight', swatch: '#f6f7fb' },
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

  const [searchOpen, setSearchOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [isMobileNav, setIsMobileNav] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 980 : false,
  );
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const onResize = () => setIsMobileNav(window.innerWidth <= 980);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const handleShellPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = (e.target as HTMLElement | null)?.closest?.(
      '[data-glass-sheen="true"]',
    ) as HTMLElement | null;
    if (!target || rafRef.current !== null) return;
    const clientX = e.clientX;
    const clientY = e.clientY;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const rect = target.getBoundingClientRect();
      target.style.setProperty('--mx', `${Math.round(clientX - rect.left)}px`);
      target.style.setProperty('--my', `${Math.round(clientY - rect.top)}px`);
    });
  };

  const activeThemeLabel =
    THEME_OPTIONS.find((t) => t.value === settings.theme)?.label ?? 'Theme';

  return (
    <div className="ytm-shell" onPointerMove={handleShellPointerMove}>
      <LiquidBackdrop variant="dashboard" />

      {/* Floating Capsule Top Dock Navigation */}
      <div className="ytm-dock-wrap">
        <header className="ytm-dock-bar">
          <button
            type="button"
            className="ytm-brand"
            aria-label="YT Music Wrapped Home"
            onClick={() => onNavigate({ page: 'wrapped' })}
          >
            <span className="ytm-brand__vinyl" aria-hidden="true" />
            <span className="ytm-brand__text">YT Music Wrapped</span>
          </button>

          {/* Desktop Centered Segmented Pill Navigation */}
          {!isMobileNav && (
            <nav className="ytm-seg-nav" aria-label="Primary dashboard navigation">
              {NAV_ITEMS.map((item) => {
                const isActive = item.matchPages.includes(route.page);
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={item.label}
                    className={`ytm-seg-nav__item ${isActive ? 'ytm-seg-nav__item--active' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => onNavigate(item.route)}
                  >
                    {item.icon}
                    <span>{item.id === 'curation' ? 'Cleanup' : item.id === 'vibe' ? 'Vibe' : item.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          {/* Right Action Cluster */}
          <div className="ytm-dock-right">
            <button
              type="button"
              className="ytm-icon-btn"
              aria-label="Search library"
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((v) => !v)}
              title="Search songs, artists, albums"
            >
              <Search size={16} />
            </button>

            <span className="ytm-hide-mobile">
              <StatusBadge status={livePreview.status} compact />
            </span>

            <button
              type="button"
              className="ytm-icon-btn ytm-hide-mobile"
              style={{ width: 32, height: 32, border: '1px solid var(--border-subtle)', background: 'var(--chip-bg)' }}
              onClick={toggleTrackingPaused}
              aria-label={settings.trackingPaused ? 'Resume tracking' : 'Pause tracking'}
              title={settings.trackingPaused ? 'Resume tracking' : 'Pause tracking'}
            >
              {settings.trackingPaused ? <Play size={13} /> : <Pause size={13} />}
            </button>

            <button
              type="button"
              className="ytm-pill-btn ytm-pill-btn--secondary"
              style={{ height: 34, padding: '0 12px', fontSize: 12 }}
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

        {/* Spotlight Floating Search Pill */}
        {(searchOpen || searchQuery.trim().length > 0) && (
          <div className="ytm-spotlight-search ytm-animate-pop">
            <Search size={15} className="ytm-search-icon" aria-hidden="true" />
            <input
              type="search"
              className="ytm-search-input"
              placeholder="Search songs, artists, albums..."
              aria-label="Search library and listening history"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              autoFocus={searchOpen}
            />
            {searchQuery && (
              <button
                type="button"
                className="ytm-icon-btn"
                aria-label="Clear search"
                style={{ position: 'absolute', right: 4, width: 30, height: 30 }}
                onClick={() => {
                  onSearchChange('');
                  setSearchOpen(false);
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Main Centered Editorial Stage */}
      <main className="ytm-main">{children}</main>

      {/* Mobile Floating Bottom Tab Dock */}
      {isMobileNav && (
        <nav className="ytm-mobile-dock" aria-label="Mobile navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = item.matchPages.includes(route.page);
            return (
              <button
                key={item.id}
                type="button"
                aria-label={item.label}
                className={`ytm-mobile-dock__item ${isActive ? 'ytm-mobile-dock__item--active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onNavigate(item.route)}
              >
                {item.icon}
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      )}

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
