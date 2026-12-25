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
      // /a2a: the API surface AND the agent page live under this prefix.
      // The agent page is served by notext-node itself (the embedded
      // HTML bundle, 2026-12-24) — no browser HTML navigation bypass
      // anymore; the card fetch and the JSON-RPC turns (Accept: */* /
      // application/json) proxy to notext-node.
      '/a2a': {
        target: process.env.NOTEXT_NODE_URL || 'http://localhost:8080',
        changeOrigin: true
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
