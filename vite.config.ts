
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

const base = process.env.GITHUB_ACTIONS === 'true'
  ? '/wow-tracker-profession-cd/'
  : '/'

export default defineConfig({
  base,

  plugins: [
    react(),
    tailwindcss(),

    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',

      manifest: {
        id: base,
        name: 'WoW Forever - Cooldown Tracker',
        short_name: 'WoW Forever',
        description: 'Track crafting cooldowns offline.',

        start_url: base,
        scope: base,
        display: 'standalone',

        theme_color: '#0c0e12',
        background_color: '#0c0e12',

        icons: [
          {
            src: `${base}pwa-192x192.png`,
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: `${base}pwa-512x512.png`,
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: `${base}pwa-maskable-512x512.png`,
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },

      workbox: {
        globPatterns: [
          '**/*.{js,css,html,ico,png,svg,woff2}',
        ],
        cleanupOutdatedCaches: true,
        navigateFallback: 'index.html',
      },
    }),
  ],

  preview: {
    port: 5173,
    strictPort: true,
  },
})
