import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DashboardApp } from '../entrypoints/dashboard/App';
import { DataProvider } from '../data/dataProvider';
import { PopupView } from '../features/popup/PopupView';
import {
  computeArtistEvolution,
  computeDiscoveryMetrics,
  computeHourlyDistribution,
  computeSessions,
  computeTrackRankings,
  getVisibleEvents,
} from '../data/analyticsSelectors';
import {
  DEFAULT_USER_SETTINGS,
  INITIAL_ALBUMS,
  INITIAL_ARTISTS,
  INITIAL_EVENTS,
  INITIAL_TRACKS,
} from '../data/mockListeningData';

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

    const tracks = computeTrackRankings(snapshot, visible, 'all');
    expect(tracks.length).toBeGreaterThan(15);
    expect(tracks[0]?.qualifiedPlays).toBeGreaterThan(0);

    const midnight = tracks.find((t) => t.track.trackId === 'trk_midnight_city');
    expect(midnight?.obsessionBreakdown.maxConsecutiveStreak).toBeGreaterThanOrEqual(5);

    const sessions = computeSessions(visible, 15);
    expect(sessions.length).toBeGreaterThan(10);

    const hourly = computeHourlyDistribution(visible);
    expect(hourly.hourlyMs.reduce((a, b) => a + b, 0)).toBeGreaterThan(0);

    const discovery = computeDiscoveryMetrics(snapshot, visible);
    expect(discovery.discoveryPercent + discovery.comfortPercent).toBeCloseTo(100, 1);

    const evo = computeArtistEvolution(snapshot, visible);
    expect(evo.months.length).toBeGreaterThan(3);
  });

  it('renders Extension Popup and toggles pause state', () => {
    render(
      <DataProvider>
        <PopupView />
      </DataProvider>,
    );
    expect(screen.getByText('YT Music Wrapped')).toBeInTheDocument();
    expect(screen.getByText(/Today's Listening/i)).toBeInTheDocument();
    expect(screen.getByText('Live')).toBeInTheDocument();

    const pauseBtn = screen.getByRole('button', { name: /Pause tracking/i });
    fireEvent.click(pauseBtn);
    expect(screen.getByText('Tracking Paused')).toBeInTheDocument();
  });

  it('renders Dashboard Overview, switches Dark/Light theme, navigates screens, and merges duplicates with Undo', () => {
    window.location.hash = '#/overview';
    render(<DashboardApp />);

    expect(screen.getByText(/Listening Summary/i)).toBeInTheDocument();

    // Switch to Light theme
    const themeBtn = screen.getByRole('button', { name: /Switch to light theme/i });
    fireEvent.click(themeBtn);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');

    // Navigate to Wrapped Stories and advance slides
    fireEvent.click(screen.getByRole('button', { name: /Wrapped Stories/i }));
    expect(screen.getByText(/Slide 1 \/ 7/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Next/i }));
    expect(screen.getByText(/Your #1 Track/i)).toBeInTheDocument();

    // Navigate to Metadata & Merges -> Duplicate Merging -> Merge + Undo
    fireEvent.click(screen.getByRole('button', { name: /Metadata & Merges/i }));
    fireEvent.click(screen.getByRole('tab', { name: /Duplicate Merging/i }));
    const mergeButtons = screen.getAllByRole('button', { name: /Merge Tracks/i });
    expect(mergeButtons[0]).toBeDefined();
    fireEvent.click(mergeButtons[0]!);
    expect(screen.getByRole('status')).toHaveTextContent(/Merged/i);

    const undoBtns = screen.getAllByRole('button', { name: /^Undo$/i });
    expect(undoBtns[0]).toBeDefined();
    fireEvent.click(undoBtns[0]!);
    expect(screen.getByRole('status')).toHaveTextContent(/Reverted change/i);

    // Navigate to Top Artists -> Artist Detail
    fireEvent.click(screen.getByRole('button', { name: /Top Artists/i }));
    expect(screen.getByRole('heading', { name: /Top Artists/i })).toBeInTheDocument();

    // Navigate to Ignore List tab and restore an ignored track
    fireEvent.click(screen.getByRole('button', { name: /Metadata & Merges/i }));
    fireEvent.click(screen.getByRole('tab', { name: /Ignore List/i }));
    const restoreBtns = screen.getAllByRole('button', { name: /Restore/i });
    expect(restoreBtns.length).toBeGreaterThan(0);
    fireEvent.click(restoreBtns[0]!);
    expect(screen.getByRole('status')).toHaveTextContent(/Restored|unhidden/i);

    // Navigate to Settings & Previews
    fireEvent.click(screen.getByRole('button', { name: /Settings & Previews/i }));
    expect(screen.getByRole('heading', { name: /Settings/i })).toBeInTheDocument();
  });
});
