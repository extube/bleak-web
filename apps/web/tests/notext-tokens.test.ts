/** notext design tokens (TZ §I1, DESIGN §2): the Concept §6 palette is
 * declared verbatim in tokens-notext.css, the declared name sets are
 * DISJOINT from the bleak families, the file is imported by the root
 * layout, and the notext component tree references only notext tokens
 * (never a raw hex, never a bleak --color-* token). */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web'); // apps/web/ (cwd-safe under happy-dom)

const TOKENS_FILE = 'src/lib/components/notext/tokens-notext.css';
const tokensCss = readFileSync(join(WEB_ROOT, TOKENS_FILE), 'utf8');

/** Declared custom-property names in a CSS source. */
function declaredNames(css: string): string[] {
  return [...css.matchAll(/(--[a-zA-Z0-9-]+)\s*:/g)].map((m) => m[1] ?? '');
}

/** Concept §6 palette — verbatim names + values (owner-approved). */
const CONCEPT_6_PALETTE: Record<string, string> = {
  '--bg-canvas': '#0d1117',
  '--bg-surface': '#161b22',
  '--bg-overlay': '#1c2128',
  '--border-default': '#30363d',
  '--border-muted': '#21262d',
  '--text-primary': '#e6edf3',
  '--text-secondary': '#9198a1',
  '--text-tertiary': '#6e7681',
  '--accent-green': '#238636',
  '--success-text': '#3fb950',
  '--accent-blue': '#4493f8',
  '--accent-purple': '#bc8cff',
  '--danger': '#f85149',
  '--warning': '#d29922'
};

const NT_DERIVED = [
  '--nt-font-sans',
  '--nt-font-mono',
  '--nt-radius-input',
  '--nt-radius-card',
  '--nt-radius-panel',
  '--nt-space-1',
  '--nt-space-2',
  '--nt-space-3',
  '--nt-space-4',
  '--nt-space-5',
  '--nt-space-6',
  '--nt-space-7',
  '--nt-space-8',
  '--nt-focus-ring',
  '--nt-dot-pulse'
];

describe('notext tokens: the Concept §6 palette is declared verbatim (DESIGN §2.1)', () => {
  it('every Concept §6 name is declared with its exact value', () => {
    const declared = declaredNames(tokensCss);
    for (const [name, value] of Object.entries(CONCEPT_6_PALETTE)) {
      expect(declared, `${name} must be declared`).toContain(name);
      expect(tokensCss, `${name} value`).toMatch(
        new RegExp(`${name.replace(/-/g, '\\-')}:\\s*${value.replace('#', '\\#')}\\b`)
      );
    }
  });

  it('the §2.2 derived --nt-* set is declared (fonts, radii, spacing, focus, motion)', () => {
    const declared = declaredNames(tokensCss);
    for (const name of NT_DERIVED) {
      expect(declared, `${name} must be declared`).toContain(name);
    }
    // the spacing ladder carries the §2.2 values 4/8/12/16/24/32/48/64 px
    expect(tokensCss).toMatch(/--nt-space-1:\s*4px/);
    expect(tokensCss).toMatch(/--nt-space-8:\s*64px/);
  });
});

describe('notext tokens: disjointness from the bleak families (DESIGN §2 decision)', () => {
  it('no declared notext name collides with --color-* / --space-* / --radius-* / --font-* / --touch-target / --color-deepa-*', () => {
    const notextNames = declaredNames(tokensCss);
    // The bleak families, read from the same rule shapes the sweep uses.
    const bleakTokens = readFileSync(join(WEB_ROOT, 'src/lib/styles/tokens.css'), 'utf8');
    const bleakFamilies = declaredNames(bleakTokens).filter((name) =>
      /^--color-/.test(name) ||
      /^--space-/.test(name) ||
      /^--radius-/.test(name) ||
      /^--font-/.test(name) ||
      name === '--touch-target' ||
      /^--color-deepa-/.test(name)
    );
    expect(bleakFamilies.length).toBeGreaterThan(20); // the rule is not vacuous
    const collision = notextNames.filter((name) => bleakFamilies.includes(name));
    expect(collision, `colliding names: ${collision.join(', ')}`).toEqual([]);
    // and the notext set never even STARTS with a bleak family prefix
    const prefixed = notextNames.filter(
      (name) =>
        name.startsWith('--color-') ||
        name.startsWith('--space-') ||
        name.startsWith('--radius-') ||
        name.startsWith('--font-') ||
        name === '--touch-target'
    );
    expect(prefixed).toEqual([]);
  });
});

describe('notext tokens: wired into the app (TZ §I1)', () => {
  it('tokens-notext.css is imported by the root layout (once, global)', () => {
    const layout = readFileSync(join(WEB_ROOT, 'src/routes/+layout.svelte'), 'utf8');
    expect(layout).toContain("import '#lib/components/notext/tokens-notext.css'");
  });

  it('§SITE BACKGROUND (owner directive 2026-12-09): the body background is the CHAT canvas — var(--bg-canvas), not the old --color-bg', () => {
    const base = readFileSync(join(WEB_ROOT, 'src/lib/styles/base.css'), 'utf8');
    const bodyRule = base.match(/\n\nbody\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(bodyRule).toMatch(/background:\s*var\(--bg-canvas/);
    expect(bodyRule).not.toMatch(/background:\s*var\(--color-bg\)/);
  });
});

/* ---------------------------------------------------------------------- */
/* Token-scope sweep: the notext component tree references ONLY notext     */
/* tokens — never a raw hex (the .svelte hex ban, TZ §I7) and never a      */
/* bleak --color-* / --space-* / --radius-* / --font-* / --touch-target    */
/* token (TZ §I1). Covers the kit, the notice and the scaffolded routes.  */
/* ---------------------------------------------------------------------- */

const NOTEXT_SOURCE_ROOTS = [
  'src/lib/components/notext',
  'src/routes/login',
  'src/routes/harness',
  'src/routes/harness-old'
];

function collectFiles(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      const st = statSync(full);
      if (st.isDirectory()) walk(full);
      else if (entry.endsWith('.svelte') || entry.endsWith('.ts') || entry.endsWith('.css')) {
        if (!full.endsWith(TOKENS_FILE)) out.push(full); // the token file IS the hex home
      }
    }
  };
  walk(root);
  return out;
}

describe('notext token-scope sweep (TZ §I1: only notext tokens in notext components)', () => {
  const files = NOTEXT_SOURCE_ROOTS.flatMap((root) =>
    collectFiles(join(WEB_ROOT, root))
  );
  const rel = (file: string): string => relative(WEB_ROOT, file).split(sep).join('/');

  it('the notext source tree is non-empty (the rule is not vacuous)', () => {
    expect(files.length).toBeGreaterThanOrEqual(8);
  });

  it('no raw hex outside tokens-notext.css', () => {
    const offenders = files
      .filter((f) => /#[0-9a-fA-F]{3,8}\b/.test(readFileSync(f, 'utf8')))
      .map(rel);
    expect(offenders, `hardcoded hex in: ${offenders.join(', ')}`).toEqual([]);
  });

  it('no bleak token family referenced (--color-*, --space-*, --radius-*, --font-*, --touch-target) — the ONE §22.7 exception: the /harness/intro celebration', () => {
    const offenders = files
      .filter((f) =>
        /--color-|--space-|--radius-|--font-|--touch-target/.test(readFileSync(f, 'utf8'))
      )
      // §22.7 (pass 8): the intro finale's confetti palette is BY DESIGN
      // "the five Deepa hues + accent blue/purple" — the owner-specified
      // celebration palette rides the shared --color-deepa-1..5 family,
      // exactly like the slide-v2/SummarySheet precedent outside the notext
      // tree. Pinned here as the sanctioned exception (the rest of the
      // intro page uses the notext tokens only).
      .filter((f) => rel(f) !== 'src/routes/harness/intro/+page.svelte')
      .map(rel);
    expect(offenders, `bleak tokens referenced in: ${offenders.join(', ')}`).toEqual([]);
  });
});
