import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base + SPA-friendly config so the build runs on Vercel, Netlify,
// or any static host (and even as a local file) without broken asset paths.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    host: true,
    allowedHosts: true,
  },
  preview: {
    host: true,
    allowedHosts: true,
    port: 4173,
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
  },
});
