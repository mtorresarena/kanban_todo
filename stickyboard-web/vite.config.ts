import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'robots.txt'],
      manifest: {
        name: 'StickyBoard',
        short_name: 'StickyBoard',
        description: 'Tu tablero Kanban personal. Local-First, sin fricción.',
        theme_color: '#1a1a1a',
        background_color: '#1a1a1a',
        display: 'standalone',
        orientation: 'landscape',
        start_url: '/',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
        ],
        // Protocol handler: web+sticky://new?text=...
        protocol_handlers: [
          { protocol: 'web+sticky', url: '/?capture=%s' }
        ],
        // Share target (Android/iOS)
        share_target: {
          action: '/',
          method: 'GET',
          params: { text: 'capture' }
        }
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,wasm}'],
        // Allow SQLite WASM files through the SW
        maximumFileSizeToCacheInBytes: 10 * 1024 * 1024
      }
    })
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  optimizeDeps: {
    // SQLite WASM needs to be excluded from optimization
    exclude: ['@sqlite.org/sqlite-wasm']
  },
  server: {
    headers: {
      // Required for OPFS (SharedArrayBuffer) and SQLite WASM
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp'
    }
  }
})
