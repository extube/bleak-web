import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

const libDir = fileURLToPath(new URL('./src/lib', import.meta.url));

// SvelteKit 3: configuration lives in the plugin (svelte.config.js is gone).
export default defineConfig({
  envPrefix: ['VITE_', 'PUBLIC_'],
  resolve: {
    alias: {
      '#lib': libDir,
      '#lib/': `${libDir}/`
    },
    // Component tests mount client-side Svelte (mount() is client-only):
    // under vitest, resolve with browser conditions so `svelte` resolves to
    // the client entry (testing-library/svelte recipe).
    ...(process.env.VITEST ? { conditions: ['browser'] } : {})
  },
  plugins: [
    sveltekit({
      preprocess: vitePreprocess(),
      // SPA mode (Concept §5): static output with an index.html fallback that
      // client-side-routes every path. No SSR, no service-worker machinery.
      adapter: adapter({
        pages: 'build',
        assets: 'build',
        fallback: 'index.html',
        precompress: false,
        strict: false
      })
    })
  ],
  server: {
    port: 5173,
    proxy: {
      // ARCHITECTURE §5.3: the dev proxy forwards BOTH the API and the
      // A2A surface to notext-node (same-origin — NOTEXT_NODE_URL is the
      // notext-node address when working on the harness).
      '/api': {
        target: process.env.NOTEXT_NODE_URL || 'http://localhost:8080',
        changeOrigin: true
      },
      // /a2a: BOTH the API surface AND the SPA's own public agent page
      // (src/routes/a2a/[slug]) live under this prefix. Only
      // browser HTML navigations (GET + Accept: text/html) are bypassed
      // back to the dev server (the proxy would otherwise swallow the
      // page and serve notext-node's own static agent page); the card
      // fetch and the JSON-RPC turns (Accept: */* / application/json)
      // keep proxying to notext-node. Vite serves the bypassed URL
      // through its middleware chain, so SvelteKit client-routes it.
      '/a2a': {
        target: process.env.NOTEXT_NODE_URL || 'http://localhost:8080',
        changeOrigin: true,
        bypass: (req) => {
          const accept = req.headers.accept ?? '';
          if (req.method === 'GET' && accept.includes('text/html')) {
            return req.url;
          }
          return undefined;
        }
      }
    }
  },
  test: {
    environment: 'happy-dom',
    include: ['tests/**/*.test.ts'],
    setupFiles: ['tests/setup.ts']
  },
  // Component tests mount client-side Svelte (mount() is client-only):
  // under vitest, resolve with browser conditions so `svelte` resolves to
  // the client entry (testing-library/svelte recipe).
  // (Merged into `resolve` above — alias + conditions.)
});
