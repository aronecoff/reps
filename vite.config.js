import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Deployed to GitHub Pages at aronecoff.github.io/reps/, so everything lives
// under the /reps/ base path. (For a root-domain host, set base to '/'.)
const base = '/reps/'

export default defineConfig({
  base,
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      workbox: {
        // public/routine is a page of its own (the mobility videos, in order),
        // not part of the app. Left alone, the service worker would answer
        // /reps/routine/ with the app, so it is told to leave that path to
        // the network and to keep the page out of the offline copy.
        navigateFallbackDenylist: [/^\/reps\/routine(?:[/?]|$)/],
        globIgnores: ['**/node_modules/**/*', 'routine/**', 'sw-routine.js'],
        // One small addition to the worker. See public/sw-routine.js.
        importScripts: ['sw-routine.js'],
        // Builds the worker as one file. If sw-routine.js ever fails to load,
        // the update then fails as a whole and the worker already in place
        // keeps running, instead of a new one installing with nothing in it.
        inlineWorkboxRuntime: true,
      },
      manifest: {
        name: 'Reps — Training',
        short_name: 'Reps',
        description: 'Your training block, logged rep by rep. Offline-first, on-device.',
        theme_color: '#111317',
        background_color: '#111317',
        display: 'standalone',
        orientation: 'portrait',
        start_url: base,
        scope: base,
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
    }),
  ],
})
