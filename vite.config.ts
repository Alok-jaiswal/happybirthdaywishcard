import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Content-hashed files under /assets/ are immutable — tell browsers to keep
 * them for a year instead of re-validating on every card remount (vite preview
 * defaults to `no-cache`, which made photo re-visits slow). Only /assets/ is
 * pinned; index.html must keep revalidating so deploys are picked up.
 */
const IMMUTABLE = 'public, max-age=31536000, immutable';

function pinCacheControl(): Plugin {
  const patch = (res: ServerResponse, value: string) => {
    const orig = res.setHeader.bind(res);
    let pinned = false;
    const wrapper = ((k: string, v: string | number | readonly string[]) => {
      if (k.toLowerCase() === 'cache-control') {
        if (!pinned) {
          pinned = true;
          orig('Cache-Control', value);
        }
        return res;
      }
      return orig(k, v);
    }) as typeof res.setHeader;
    res.setHeader = wrapper;
    orig('Cache-Control', value);
    pinned = true;
  };
  const middleware =
    (value: string) =>
    (req: IncomingMessage, res: ServerResponse, next: (err?: unknown) => void): void => {
      if (req.url && req.url.split('?')[0].startsWith('/assets/')) patch(res, value);
      next();
    };
  return {
    name: 'immutable-asset-cache',
    configureServer: (server) => {
      server.middlewares.use(middleware(IMMUTABLE));
    },
    configurePreviewServer: (server) => {
      server.middlewares.use(middleware(IMMUTABLE));
    },
  };
}

// Relative base + SPA-friendly config so the build runs on Vercel, Netlify,
// or any static host (and even as a local file) without broken asset paths.
export default defineConfig({
  base: './',
  plugins: [react(), pinCacheControl()],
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
