# YT Music Wrapped

> **Project Status:** Phase 2 — UI/UX & Frontend Preview (Mock Data)
>
> The original music-first UI interfaces (Liquid Glass Browser Popup, Floating Capsule Dashboard defaulting to Wrapped Stories with album-sleeve collage & spinning vinyl reveal, `Liquid Glass Dark` / `Liquid Glass Light` / `Obsidian Night` / `Studio Paper` themes, In-Player Badge setup & toggle in Settings, and Canvas 2D PNG Export) have been implemented using realistic mock listening data. The live playback tracking engine, multi-tab coordinator, background service worker, and IndexedDB persistence layer will be implemented in the next phase.

**YT Music Wrapped** is a planned open-source, privacy-first browser extension that brings a Spotify Wrapped-style listening analytics experience directly to **YouTube Music** (`https://music.youtube.com/*`).

## Vision & Core Principles

- **Privacy-First & Local-Only:** All listening history, entity metadata, and computed analytics remain stored locally inside your browser. Zero user accounts, zero external authentication, zero remote tracking servers, and zero telemetry.
- **Offline-Friendly:** Once recorded, all listening history and analytics dashboards operate entirely offline without external backend dependencies.
- **Accurate Real-World Time Tracking:** Tracks actual wall-clock listening time rather than naive media timestamp differences—accounting for pauses, muted playback, zero volume, playback speed changes, seeking/scrubbing, advertisements, and multiple open tabs.
- **Minimal Permissions:** Requests only the minimum browser permissions necessary for YouTube Music playback detection, local storage persistence, and user-controlled media presentation.
- **Long-Term Storage Efficiency:** Designed around normalized dictionary-based local storage (IndexedDB) and incremental aggregations so years of listening history remain fast and compact.
- **Cross-Browser Architecture:** Planned for Google Chrome, Brave, Microsoft Edge, Vivaldi, and Mozilla Firefox using Manifest V3 compatible design patterns.

## Planned Capabilities

- **Automatic Listening Detection:** Non-intrusive playback monitoring on `music.youtube.com`, supporting songs, music videos, repeats, multi-tab ownership coordination, and automatic pause in Incognito/Private windows.
- **Toolbar Popup:** Quick overview of today's listening time, currently playing track, play count, tracking status, pause/resume toggle, and dashboard launcher.
- **YouTube Music Player Badge:** User-toggleable inline indicator on the player bar, configured and toggled ON/OFF inside Settings.
- **Full-Tab Analytics Dashboard (Wrapped-First):**
  - Default **Wrapped Stories** experience across Today, This Week, This Month, This Year, and All-Time, plus Overview summaries.
  - **Top Music**: Top songs, artists, albums, and listening history with search, filtering, metadata editing, and duplicate merging.
  - **Listening Vibe**: Trends, 24-hour listening clock, Discovery vs. Comfort Ratio, Listening Sessions, and Artist Evolution waves.
  - **Themes**: Switchable `Liquid Glass Dark`, `Liquid Glass Light`, `Obsidian Night`, `Studio Paper`, and OS-follow modes.
- **Shareable Export Cards:** Client-side high-resolution PNG generation for Wrapped summary cards and Receipt-style listening cards.
- **Data Ownership:** Versioned JSON backup export and idempotent restore/import with duplicate protection, plus granular ignore lists and metadata cleanup controls.

## Target Browsers (Planned)

- Google Chrome
- Brave
- Microsoft Edge
- Vivaldi
- Mozilla Firefox

## Repository Layout

Phase 2 contains the WXT + React + TypeScript frontend workspace, visual tests, and build configurations inside `src/` and `public/`. Detailed planning and architecture documents remain separated outside the extension codebase.

## License

Released under the [MIT License](./LICENSE).
