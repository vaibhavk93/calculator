/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Relative base so the same build works inside a Capacitor WebView (file://).
  base: './',
  build: { target: 'es2020', sourcemap: false },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
    // Node's own dead `localStorage` shadows jsdom's inside a jsdom suite: see src/test-localstorage.ts.
    setupFiles: ['./src/test-localstorage.ts'],
  },
})
