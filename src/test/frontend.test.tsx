import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  computeArtistEvolution,
  computeDiscoveryMetrics,
  computeHourlyDistribution,
  computeSessions,
  computeTrackRankings,
  getVisibleEvents,
} from '../data/analyticsSelectors';
import { DataProvider } from '../data/dataProvider';
import {
  DEFAULT_USER_SETTINGS,
  INITIAL_ALBUMS,
  INITIAL_ARTISTS,
  INITIAL_EVENTS,
  INITIAL_TRACKS,
} from '../data/mockListeningData';
import { DashboardApp } from '../entrypoints/dashboard/App';
import { PopupView } from '../features/popup/PopupView';

describe('YT Music Wrapped Frontend & Selectors', () => {
  it('computes non-empty track rankings, sessions, discovery, clock, and evolution from mock data', () => {
    const snapshot = {
      artists: INITIAL_ARTISTS,
      albums: INITIAL_ALBUMS,
      tracks: INITIAL_TRACKS,
      events: INITIAL_EVENTS,
      settings: DEFAULT_USER_SETTINGS,
    };
    const visible = getVisibleEvents(snapshot, 'all');
    expect(visible.length).toBeGreaterThan(100);

    const tracks = computeTrackRankings(snapshot, visible);
    expect(tracks.length).toBeGreaterThan(15);
    expect(tracks[0]?.qualifiedPlays).toBeGreaterThan(0);

    const sessions = computeSessions(visible, 15);
    expect(sessions.length).toBeGreaterThan(10);

    const hourly = computeHourlyDistribution(visible);
    expect(hourly.hourlyMs.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);

    const discovery = computeDiscoveryMetrics(snapshot, visible);
    expect(discovery.discoveryPercent + discovery.comfortPercent).toBeCloseTo(100, 1);

    const evo = computeArtistEvolution(snapshot, visible);
    expect(evo.months.length).toBeGreaterThan(3);
  });

  it('renders redesigned Glass Extension Popup, toggles pause state and glass theme', () => {
    render(
      <DataProvider>
        <PopupView />
      </DataProvider>,
    );
    expect(screen.getByText('YT Music Wrapped')).toBeInTheDocument();
    expect(screen.getByText(/Now Playing on YTM/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Open Your Wrapped/i })).toBeInTheDocument();
    expect(screen.getByText('Live')).toBeInTheDocument();

    const pauseBtn = screen.getByRole('button', { name: /Pause tracking/i });
    fireEvent.click(pauseBtn);
    expect(screen.getByText('Tracking Paused')).toBeInTheDocument();

    const themeBtn = screen.getByRole('button', { name: /Toggle theme/i });
    fireEvent.click(themeBtn);
    expect(document.documentElement.getAttribute('data-theme')).toBe('glass-light');
  });

  it('defaults Dashboard to Wrapped Stories, removes Calendar/Obsession, switches Glassmorphism themes, and toggles Badge in Settings', () => {
    window.location.hash = '';
    render(<DashboardApp />);

    // Default page is Wrapped Stories
    expect(screen.getByText(/Slide 1 \/ 7/i)).toBeInTheDocument();
    expect(screen.getByText(/Your Soundtrack in Numbers/i)).toBeInTheDocument();

    // Advance slide to #1 Song without Obsession tags
    fireEvent.click(screen.getByRole('button', { name: /Unwrap Your Top Track/i }));
    expect(screen.getByText(/Your #1 Song on Repeat/i)).toBeInTheDocument();
    expect(screen.queryByText(/Obsession/i)).not.toBeInTheDocument();

    // Removed nav items are absent
    expect(screen.queryByRole('button', { name: /Listening Calendar/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Skips & Obsession/i })).not.toBeInTheDocument();

    // Switch Themes in Dashboard top bar menu (Liquid Glass Dark -> Liquid Glass Light -> Obsidian Night)
    fireEvent.click(screen.getByRole('button', { name: /Choose appearance theme/i }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: /Liquid Glass Light/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('glass-light');

    fireEvent.click(screen.getByRole('button', { name: /Choose appearance theme/i }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: /Obsidian Night/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    // Navigate to Overview
    fireEvent.click(screen.getByRole('button', { name: /^Overview$/i }));
    expect(screen.getByText(/Listening Summary/i)).toBeInTheDocument();
    expect(screen.queryByText(/Obsession Alert/i)).not.toBeInTheDocument();

    // Navigate to Top Music -> Artists tab
    fireEvent.click(screen.getByRole('button', { name: /Top Music/i }));
    fireEvent.click(screen.getByRole('tab', { name: /^Artists$/i }));
    expect(screen.getByRole('heading', { name: /Top Artists/i })).toBeInTheDocument();

    // Navigate to Listening Vibe -> When You Listen
    fireEvent.click(screen.getByRole('button', { name: /Listening Vibe/i }));
    fireEvent.click(screen.getByRole('tab', { name: /When You Listen/i }));
    expect(screen.getByRole('heading', { name: /24-Hour Listening Clock/i })).toBeInTheDocument();

    // Navigate to Cleanup & Backup -> Merge + Undo & Backup tab
    fireEvent.click(screen.getByRole('button', { name: /Cleanup & Backup/i }));
    fireEvent.click(screen.getByRole('tab', { name: /Duplicate Merging/i }));
    const mergeButtons = screen.getAllByRole('button', { name: /Merge Tracks/i });
    expect(mergeButtons[0]).toBeDefined();
    fireEvent.click(mergeButtons[0]!);
    expect(screen.getByRole('status')).toHaveTextContent(/Merged/i);

    const undoBtns = screen.getAllByRole('button', { name: /^Undo$/i });
    fireEvent.click(undoBtns[0]!);
    expect(screen.getByRole('status')).toHaveTextContent(/Reverted change/i);

    fireEvent.click(screen.getByRole('tab', { name: /Ignore List/i }));
    const restoreBtns = screen.getAllByRole('button', { name: /Restore/i });
    fireEvent.click(restoreBtns[0]!);
    expect(screen.getByRole('status')).toHaveTextContent(/Restored|unhidden/i);

    fireEvent.click(screen.getByRole('tab', { name: /Backup & Restore/i }));
    expect(screen.getByRole('heading', { name: /Export JSON Backup/i })).toBeInTheDocument();

    // Navigate to Settings -> Toggle In-Player Badge ON/OFF & verify Setup Menu
    fireEvent.click(screen.getByRole('button', { name: /Settings/i }));
    expect(screen.getByRole('heading', { name: /Settings/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /YouTube Music In-Player Badge/i })).toBeInTheDocument();

    const badgeSwitch = screen.getByRole('switch', { name: /Enable In-Player Badge/i });
    expect(badgeSwitch).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(badgeSwitch);
    expect(badgeSwitch).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByText(/Badge hidden/i)).toBeInTheDocument();

    fireEvent.click(badgeSwitch);
    expect(badgeSwitch).toHaveAttribute('aria-checked', 'true');
  });
});
