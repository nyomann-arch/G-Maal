import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // Optimasi CSS
    cssMinify: true,
    // Optimasi target browser
    target: 'es2020',
  },
  // Optimasi dev server
  server: {
    // Pre-transform dependencies untuk mempercepat dev
    warmup: {
      clientFiles: ['./src/main.jsx', './src/App.jsx'],
    },
  },
  // Optimasi preview
  preview: {
    headers: {
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  },
})
