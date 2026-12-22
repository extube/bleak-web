import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/coverage/**',
      '**/.svelte-kit/**',
      '.opencode/**',
      'docs/**',
      'scripts/**',
      '*.md'
    ]
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...svelte.configs['flat/recommended'],
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      'no-console': 'off'
    }
  },
  {
    files: ['**/*.svelte'],
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
        extraFileExtensions: ['.svelte']
      },
      globals: { ...globals.browser }
    }
  },
  {
    files: ['apps/web/**/*.{ts,svelte,js}'],
    languageOptions: {
      globals: { ...globals.browser }
    }
  },
  {
    files: ['packages/**/*.{ts,js}'],
    languageOptions: {
      globals: { ...globals.node }
    }
  },
  {
    // deploy/server.mjs is a dependency-free Node runtime script (plain
    // node: imports, process env, undici fetch) — it is NOT bundled by
    // Vite, so it needs the node globals (it failed `make lint` on dev
    // with no-undef before the OG feature; fixed 2026-12-22).
    files: ['deploy/**/*.mjs', 'deploy/**/*.js'],
    languageOptions: {
      globals: { ...globals.node }
    }
  },
  {
    files: ['**/*.test.ts', '**/*.spec.ts'],
    languageOptions: {
      globals: { ...globals.node }
    }
  },
  {
    // PixelAvatar composes its own trusted, static SVG part fragments
    // (apps/web/src/lib/assets/avatars/*.svg?raw) — never user input — so
    // the generic no-at-html-tags warning is disabled for this file only.
    files: ['apps/web/src/lib/components/PixelAvatar.svelte'],
    rules: {
      'svelte/no-at-html-tags': 'off'
    }
  },
  {
    // MessageTurn renders the chat markdown through the ONE authorized
    // renderer (DESIGN §17.6 — lib/notext/markdown.ts, markdown-it ^14):
    // escape-by-construction (html: false) + the validateLink override +
    // the image renderer override — never raw HTML passthrough — so the
    // generic no-at-html-tags warning is disabled for this file only.
    files: ['apps/web/src/lib/components/notext/sessions/MessageTurn.svelte'],
    rules: {
      'svelte/no-at-html-tags': 'off'
    }
  },
  {
    // HarnessBento's "connect >" CTA carries the OWNER-SPECIFIED future
    // deep link "/docs#connect-harness" verbatim (owner round
    // 2026-12-21) — the /docs root route does not exist yet (docs live
    // at /docs/[name]/[locale]), so resolve() cannot express this path
    // and the rule is disabled for this file only. The href goes live
    // through resolve() the moment the docs page lands.
    files: ['apps/web/src/lib/components/landing/HarnessBento.svelte'],
    rules: {
      'svelte/no-navigation-without-resolve': 'off'
    }
  }
);
