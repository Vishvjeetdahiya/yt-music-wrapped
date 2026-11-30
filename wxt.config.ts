import { defineConfig } from 'wxt';

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  manifest: ({ browser }) => ({
    name: 'YT Music Wrapped',
    description:
      'Privacy-first, local-only listening analytics and Wrapped stories for YouTube Music.',
    version: '0.2.0',
    permissions: ['storage', 'unlimitedStorage', 'alarms'],
    host_permissions: ['https://music.youtube.com/*'],
    incognito: 'spanning',
    action: {
      default_title: 'YT Music Wrapped',
      default_popup: 'popup.html',
    },
    ...(browser === 'firefox'
      ? {
          browser_specific_settings: {
            gecko: {
              id: 'yt-music-wrapped@vishvjeetdahiya.github.io',
              strict_min_version: '128.0',
            },
          },
        }
      : {}),
  }),
});
