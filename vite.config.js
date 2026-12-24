import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // 'prompt' + registerSW di main.jsx: SW baru menunggu, user diberi
      // toast "Versi baru tersedia" dan memutuskan kapan reload.
      registerType: 'prompt',
      includeAssets: ['logo-g-sidebar.png', 'logo-g-maal-utama.svg', 'logo-g-maal-utama-white.svg', 'icons/favicon-*.png'],
      manifest: {
        id: '/',
        name: 'G-Maal - Laporan Keuangan Masjid Abu Dzar Al-Ghifari',
        short_name: 'G-Maal',
        description: 'Aplikasi pencatatan dan pelaporan keuangan Masjid Abu Dzar Al-Ghifari Malang',
        lang: 'id',
        dir: 'ltr',
        theme_color: '#0F0F0F',
        background_color: '#0F0F0F',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        categories: ['finance', 'productivity'],
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
        ],
      },
      workbox: {
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff,woff2}'],
        globIgnores: [
          '**/exportExcel-*.js',
          '**/exportPdf-*.js',
          '**/html2canvas-*.js',
          '**/AdminLayout-*.js',
          '**/LoginAdmin-*.js',
          '**/Pencatatan-*.js',
          '**/Laporan-*.js',
          '**/CustomMonthPicker-*.js',
          '**/validation-*.js',
          '**/radix-ui-*.js',
          '**/qris-ghifari.png',
        ],
        runtimeCaching: [
          {
            // Ekspor bersifat on-demand; simpan chunk besar setelah dipakai,
            // bukan mengunduhnya saat instalasi PWA.
            urlPattern: /\/assets\/(?:exportExcel|exportPdf|html2canvas)-[^/]+\.js$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gmaal-export-code-cache',
              expiration: {
                maxEntries: 6,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: {
                statuses: [200],
              },
            },
          },
          {
            // Halaman Admin hanya dipakai setelah login; cache chunk setelah
            // pertama kali dibuka, bukan saat instalasi PWA.
            urlPattern: /\/assets\/(?:AdminLayout|LoginAdmin|Pencatatan|Laporan|CustomMonthPicker|validation|radix-ui)-[^/]+\.js$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gmaal-admin-code-cache',
              expiration: {
                maxEntries: 16,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: {
                statuses: [200],
              },
            },
          },
          {
            // PNG asli tetap dipakai untuk buka/unduh, tetapi tidak membebani
            // precache instalasi; cache setelah pengunjung meminta file.
            urlPattern: /\/qris-ghifari\.png$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gmaal-qris-download-cache',
              expiration: {
                maxEntries: 1,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
              cacheableResponse: {
                statuses: [200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            // Fase 1–2 Supabase: laporan terbit & arsip periode bersifat
            // kuasi-statis — StaleWhileRevalidate membuat kunjungan ulang
            // instan sambil tetap memperbarui cache di background.
            // Hanya GET; SEMUA RPC POST (publish/arsip/admin_* Fase 4)
            // dan endpoint auth /auth/v1 tidak ikut ter-cache.
            urlPattern: /^https:\/\/[a-z0-9-]+\.supabase\.co\/rest\/v1\/(laporan_terbit|riwayat_laporan)/i,
            method: 'GET',
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'gmaal-laporan-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24, // 24 jam
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
    }),
  ],
  build: {
    // Optimasi CSS
    cssMinify: true,
    // Optimasi target browser
    target: 'es2020',
    // Code splitting
    rollupOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|react-router-dom)[\\/]/,
              priority: 10,
            },
            {
              name: 'radix-ui',
              test: /node_modules[\\/]@radix-ui[\\/]/,
              priority: 5,
            },
            {
              name: 'utils',
              test: /node_modules[\\/]lz-string[\\/]/,
              priority: 1,
            },
          ],
        },
      },
    },
  },
  // Optimasi dev server
  server: {
    // Pre-transform dependencies untuk mempercepat dev
    warmup: {
      clientFiles: ['./src/main.jsx', './src/App.jsx'],
    },
  },
})
