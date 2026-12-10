/**
 * The shared --app-height driver tests (DESIGN §19.2, Concept §18.2 —
 * pass 5): the persona-step viewport machinery hoisted VERBATIM out of
 * JoinFlow.svelte into lib/notext/appHeight.ts — ONE writer of the
 * `--app-height` custom property app-wide, which the join flow's
 * persona/form gates AND the new harness shell gate
 * (`.app-shell:has(> .shell)`) consume as
 * `height: var(--app-height, 100dvh)`. The harness mounts the driver
 * while the shell is rendered (the boot screens excluded); JoinFlow's
 * persona effect delegates to it — behavior-neutral on the creation flow
 * (its pinned suites stay green). Pins follow the repo patterns: the
 * source pins of tests/notext-sessions-page.test.ts, the ordered height
 * trio of tests/keyboard-viewport.test.ts (:112–134), and the comment-
 * stripping rule (a comment MENTION of a mechanism is not code).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, sep } from 'node:path';
import { startAppHeight } from '../src/lib/notext/appHeight';

const WEB_ROOT = process.cwd().endsWith(sep + 'apps' + sep + 'web')
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');
function source(relativePath: string): string {
  return readFileSync(join(WEB_ROOT, relativePath), 'utf8');
}

/** Recursively list the repo's src files (relative, forward slashes). */
function srcFiles(): string[] {
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(svelte|ts)$/.test(entry.name)) out.push(full);
    }
  };
  walk(join(WEB_ROOT, 'src'));
  return out;
}

/** Strip JS line + block comments (comment mentions are not code). */
function stripComments(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/[^\n]*$/gm, '');
}

/** The `height:` declarations inside a CSS rule's text, in order. */
function heightDeclarations(rule: string): string[] {
  return [...rule.matchAll(/(?<![-\w])height:\s*([^;]+);/g)].map((m) => m[1]?.trim() ?? '');
}

describe('appHeight driver — the single-writer sweep (DESIGN §19.4 item 4)', () => {
  it('lib/notext/appHeight.ts exists and is the ONE writer: exactly one file app-wide writes --app-height (the live write via setRootVar; the teardown restore is not a writer)', () => {
    const files = srcFiles();
    const writerFiles = files.filter((f) =>
      stripComments(readFileSync(f, 'utf8')).includes(`'--app-height'`)
    );
    expect(writerFiles).toEqual([join(WEB_ROOT, 'src/lib/notext/appHeight.ts')]);
    const driver = stripComments(source('src/lib/notext/appHeight.ts'));
    // the LIVE write (the keyboard-shrunk px) is ONE site (the §CHAT VIEW
    // MIRROR setRootVar helper); the teardown occurrence restores the
    // PRIOR value (not a writer of new values).
    expect(
      [...driver.matchAll(/setRootVar\('--app-height',\s*`[$][{]viewport\.height}px`/g)]
    ).toHaveLength(1);
  });

  it('the consumers only READ the variable via var(): JoinFlow\u2019s four persona/form gates and the harness shell gate + shell rule — no other surface, /chats included', () => {
    const files = srcFiles();
    const withVar = files
      .filter((f) => stripComments(readFileSync(f, 'utf8')).includes('--app-height'))
      .sort();
    expect(withVar).toEqual(
      [
        join(WEB_ROOT, 'src/lib/notext/appHeight.ts'),
        join(WEB_ROOT, 'src/lib/components/join/JoinFlow.svelte'),
        join(WEB_ROOT, 'src/routes/harness/+layout.svelte'),
        join(WEB_ROOT, 'src/routes/viewchat/+page.svelte')
      ].sort()
    );
    // the visualViewport machinery lives ONLY in the driver module
    // (JoinFlow delegates — the import line does not mention it).
    const withViewport = files
      .filter((f) => stripComments(readFileSync(f, 'utf8')).includes('visualViewport'))
      .sort();
    expect(withViewport).toEqual([join(WEB_ROOT, 'src/lib/notext/appHeight.ts')]);
    // /chats negatives: no --app-height gating and no body scroll-lock
    // anywhere in the chats route or its components.
    for (const f of files.filter((f) => f.includes(`${sep}chats${sep}`))) {
      const text = readFileSync(f, 'utf8');
      expect(text, f).not.toContain('--app-height');
      expect(text, f).not.toContain('body.style.overflow');
    }
  });

  it('JoinFlow delegates: the persona-scoped effect returns the driver\u2019s stop function behind its own SSR guards', () => {
    const flow = stripComments(source('src/lib/components/join/JoinFlow.svelte'));
    expect(flow).toMatch(/import \{ startAppHeight \} from '#lib\/notext\/appHeight';/);
    // the guard line (no window/document access when both are absent)…
    expect(flow).toMatch(
      /if \(typeof window === 'undefined' \|\| typeof document === 'undefined'\) return;/
    );
    // …inside the persona-scoped effect, which DELEGATES to the driver.
    const effectAt = flow.indexOf("$effect(() => {\n    if (flow.step !== 'persona') return;");
    expect(effectAt).toBeGreaterThan(-1);
    const guardAt = flow.indexOf("typeof window === 'undefined'");
    const delegateAt = flow.indexOf('return startAppHeight();');
    expect(delegateAt).toBeGreaterThan(effectAt);
    expect(delegateAt).toBeGreaterThan(guardAt);
  });

  it('the harness layout mounts the driver in the NO-TRANSFORM mode (panCompensation: false — the level 2 composer top IS the compensation) while the shell is rendered and its gate keys on > .shell', () => {
    const layout = stripComments(source('src/routes/harness/+layout.svelte'));
    expect(layout).toMatch(/import \{ startAppHeight \} from '#lib\/notext\/appHeight';/);
    expect(layout).toMatch(
      /\$effect\(\(\) => \{\s*if \(bootFailed \|\| !ready\) return;\s*return startAppHeight\({ panCompensation: false }\);\s*\}\);/
    );
    expect(layout).toMatch(/:global\(\.app-shell:has\(> \.shell\)\)/);
    // the retired fixed-shell GATE must NOT come back (dead in dev — the
    // raw-CSS pipeline drops :global() rules — and double-compensating in
    // the build alongside the composer's own top)
    expect(layout).not.toMatch(/position:\s*fixed[^;]*top:\s*var\(--app-top/);
  });
});

describe('appHeight driver — the harness shell gate (DESIGN §19.2)', () => {
  it('the :has gate carries min-height: 0 + the ORDERED height trio (100vh → 100dvh → var(--app-height, 100dvh)) — the keyboard-viewport ordering pin pattern', () => {
    const css = source('src/routes/harness/+layout.svelte');
    const gate = css.match(/:global\(\.app-shell:has\(> \.shell\)\)\s*\{[^}]*\}/)?.[0] ?? '';
    expect(gate).toBeTruthy();
    // min-height: 0 precedes the height trio — the 2026-11-23 iOS
    // correction: the layout pins .app-shell { min-height: 100dvh }
    // (routes/+layout.svelte) and height computes as max(min-height,
    // height); the pin must be lifted or the keyboard-shrunk
    // --app-height never applies.
    const minHeights = [...gate.matchAll(/(?<![-\w])min-height:\s*([^;]+);/g)].map(
      (m) => m[1]?.trim() ?? ''
    );
    expect(minHeights.length).toBeGreaterThanOrEqual(1);
    expect(minHeights[0]).toBe('0');
    const heights = heightDeclarations(gate);
    expect(heights.length).toBeGreaterThanOrEqual(3);
    // BOTH fixed declarations asserted, in the fallback-then-dvh order…
    expect(heights[0]).toBe('100vh');
    expect(heights[1]).toBe('100dvh');
    // …and the dynamic visualViewport px lands AFTER them (the
    // later-supported declaration wins; unset var → the dvh fallback).
    expect(heights[2]).toBe('var(--app-height, 100dvh)');
  });

  it('the .shell rule consumes the same ordered trio — the shell IS the visible viewport (its own plain 100dvh would stay full-height on iOS, where the layout viewport does not resize on keyboard)', () => {
    const css = source('src/routes/harness/+layout.svelte');
    const shell = css.match(/(?<=^|\n)\s*\.shell\s*\{[^}]*\}/)?.[0] ?? '';
    expect(shell).toBeTruthy();
    const heights = heightDeclarations(shell);
    expect(heights.length).toBeGreaterThanOrEqual(3);
    expect(heights[0]).toBe('100vh');
    expect(heights[1]).toBe('100dvh');
    expect(heights[2]).toBe('var(--app-height, 100dvh)');
    // no masking anywhere on the shell chain — the structural fix is the
    // height keying, never an overflow clip (§19.2: NO overflow:hidden).
    expect(shell).not.toMatch(/overflow/);
    const gate = css.match(/:global\(\.app-shell:has\(> \.shell\)\)\s*\{[^}]*\}/)?.[0] ?? '';
    expect(gate).not.toMatch(/overflow/);
  });
});

describe('appHeight driver — SSR safety (the module never touches window at init)', () => {
  it('the module is import-safe in a bare environment: the FIRST window reference in the comment-stripped source is the undefined guard inside startAppHeight', () => {
    const driver = stripComments(source('src/lib/notext/appHeight.ts'));
    const guardAt = driver.indexOf("typeof window === 'undefined'");
    expect(guardAt).toBeGreaterThan(-1);
    // NOTHING before the guard touches window (the guard IS the first
    // window occurrence — inside `typeof window === 'undefined'`).
    expect(driver.slice(0, guardAt)).not.toContain('window');
    expect(driver.slice(0, guardAt)).not.toContain('document');
    // the document touch is guarded too (the same guard line covers it)
    expect(driver.slice(guardAt)).toMatch(
      /typeof window === 'undefined' \|\| typeof document === 'undefined'/
    );
  });
});

describe('appHeight driver — behavior (the hoisted JoinFlow machinery, verbatim contract)', () => {
  /** Own-property visualViewport stub (restored to the exact prior
   * state). Listeners are tracked PER TYPE (resize + scroll). */
  let restoreViewport: (() => void) | null = null;
  function installViewport(initialHeight: number): {
    resizeListeners: Array<() => void>;
    scrollListeners: Array<() => void>;
    setHeight(h: number): void;
    setOffsetTop(v: number): void;
  } {
    const resizeListeners: Array<() => void> = [];
    const scrollListeners: Array<() => void> = [];
    const vv = {
      height: initialHeight,
      offsetTop: 0,
      addEventListener: vi.fn((type: string, cb: () => void) => {
        expect(['resize', 'scroll']).toContain(type);
        (type === 'resize' ? resizeListeners : scrollListeners).push(cb);
      }),
      removeEventListener: vi.fn((type: string, cb: () => void) => {
        expect(['resize', 'scroll']).toContain(type);
        const list = type === 'resize' ? resizeListeners : scrollListeners;
        const at = list.indexOf(cb);
        if (at !== -1) list.splice(at, 1);
      })
    };
    const owner = window as unknown as Record<string, unknown>;
    const prior = Object.getOwnPropertyDescriptor(owner, 'visualViewport');
    Object.defineProperty(owner, 'visualViewport', {
      value: vv,
      configurable: true,
      writable: true
    });
    restoreViewport = () => {
      if (prior) Object.defineProperty(owner, 'visualViewport', prior);
      else delete owner.visualViewport;
      restoreViewport = null;
    };
    return {
      resizeListeners,
      scrollListeners,
      setHeight(h: number): void {
        vv.height = h;
      },
      setOffsetTop(v: number): void {
        vv.offsetTop = v;
      }
    };
  }

  beforeEach(() => {
    vi.clearAllMocks();
    document.documentElement.style.removeProperty('--app-height');
    document.documentElement.style.removeProperty('overflow');
    document.body.style.removeProperty('overflow');
  });

  afterEach(() => {
    document.documentElement.style.removeProperty('--app-height');
    document.documentElement.style.removeProperty('overflow');
    document.body.style.removeProperty('overflow');
    document.body.style.removeProperty('transform');
    restoreViewport?.();
  });

  it('start writes the visible px immediately; every resize updates the variable (initial + every keyboard open/close)', () => {
    const mock = installViewport(800);
    const stop = startAppHeight();
    expect(mock.resizeListeners).toHaveLength(1);
    expect(document.documentElement.style.getPropertyValue('--app-height')).toBe('800px');
    mock.setHeight(400);
    for (const cb of [...mock.resizeListeners]) cb();
    expect(document.documentElement.style.getPropertyValue('--app-height')).toBe('400px');
    mock.setHeight(800);
    for (const cb of [...mock.resizeListeners]) cb();
    expect(document.documentElement.style.getPropertyValue('--app-height')).toBe('800px');
    stop();
  });

  it('§APP-KB (2026-12-10, the two-level chat): the driver writes --app-kb = the keyboard overlap (clientHeight - vv.height, 0px when closed) and restores it on stop', () => {
    const mock = installViewport(document.documentElement.clientHeight);
    const stop = startAppHeight({ panCompensation: false });
    const root = document.documentElement;
    // no keyboard → 0px
    expect(root.style.getPropertyValue('--app-kb')).toBe('0px');
    // keyboard open: vv.height shrinks → the overlap = the delta
    mock.setHeight(root.clientHeight - 360);
    for (const cb of [...mock.resizeListeners]) cb();
    expect(root.style.getPropertyValue('--app-kb')).toBe(`${root.clientHeight - (root.clientHeight - 360)}px`);
    // never negative (a taller-than-layout vv — devtools quirks)
    mock.setHeight(root.clientHeight + 50);
    for (const cb of [...mock.resizeListeners]) cb();
    expect(root.style.getPropertyValue('--app-kb')).toBe('0px');
    stop();
    expect(root.style.getPropertyValue('--app-kb')).toBe('');
  });

  it('§CHAT VIEW MIRROR (2026-12-09, the established fixed-shell pattern): the driver ALWAYS writes --app-top (the pan offset, 0px when none); the FIXED-SHELL mode (panCompensation: false) writes NO body transform; the legacy default keeps the body translateY (JoinFlow)', () => {
    // --- fixed-shell mode (the harness) ---
    const mock = installViewport(document.documentElement.clientHeight);
    const stop = startAppHeight({ panCompensation: false });
    const root = document.documentElement;
    // no pan → the top edge is 0px (byte-identical rendering)
    expect(root.style.getPropertyValue('--app-top')).toBe('0px');
    expect(document.body.style.transform).toBe(''); // NO transform, ever
    // iOS pans (offsetTop) → --app-top mirrors it, the body stays clean
    mock.setOffsetTop(300);
    for (const cb of [...mock.scrollListeners]) cb();
    expect(root.style.getPropertyValue('--app-top')).toBe('300px');
    expect(document.body.style.transform).toBe('');
    mock.setOffsetTop(0);
    for (const cb of [...mock.scrollListeners]) cb();
    expect(root.style.getPropertyValue('--app-top')).toBe('0px');
    stop();
    expect(root.style.getPropertyValue('--app-top')).toBe('');

    // --- legacy default (JoinFlow): the body compensation stays ---
    const legacy = installViewport(document.documentElement.clientHeight);
    const stopLegacy = startAppHeight();
    legacy.setOffsetTop(300);
    for (const cb of [...legacy.scrollListeners]) cb();
    expect(document.body.style.transform).toBe('translateY(300px)');
    expect(document.documentElement.style.getPropertyValue('--app-top')).toBe('300px');
    stopLegacy();
    expect(document.body.style.transform).toBe('');
  });

  it('§KEYBOARD STATE (2026-12-09, bug-record-3.mov): every resize writes html[data-keyboard-open] when visualViewport.height shrinks >100px below clientHeight (the iOS keyboard signature) and clears it on close; stop deletes the attribute', () => {    const mock = installViewport(document.documentElement.clientHeight);
    const stop = startAppHeight();
    const root = document.documentElement;
    // no keyboard: the attribute is absent
    expect(root.hasAttribute('data-keyboard-open')).toBe(false);
    // keyboard open: vv.height drops >100px below the layout viewport
    mock.setHeight(root.clientHeight - 300);
    for (const cb of [...mock.resizeListeners]) cb();
    expect(root.getAttribute('data-keyboard-open')).toBe('true');
    // keyboard close: the attribute clears
    mock.setHeight(root.clientHeight);
    for (const cb of [...mock.resizeListeners]) cb();
    expect(root.hasAttribute('data-keyboard-open')).toBe(false);
    // teardown: no residue
    mock.setHeight(root.clientHeight - 300);
    for (const cb of [...mock.resizeListeners]) cb();
    expect(root.hasAttribute('data-keyboard-open')).toBe(true);
    stop();
    expect(root.hasAttribute('data-keyboard-open')).toBe(false);
  });

  it('the locks apply on start — BOTH the body and the documentElement overflow hidden — and the window is pinned during the pan (the scroll listener calls window.scrollTo(0, 0))', () => {
    const mock = installViewport(800);
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    try {
      const stop = startAppHeight();
      expect(document.body.style.overflow).toBe('hidden');
      expect(document.documentElement.style.overflow).toBe('hidden');
      expect(mock.scrollListeners).toHaveLength(1);
      expect(mock.resizeListeners).toHaveLength(1);
      expect(scrollTo).not.toHaveBeenCalled();
      for (const cb of [...mock.scrollListeners]) cb();
      expect(scrollTo).toHaveBeenCalledWith(0, 0);
      stop();
    } finally {
      scrollTo.mockRestore();
    }
  });

  it('stop restores EVERYTHING: both listeners removed (no leaks), the variable cleared (no prior value) and both overflow locks unlocked', () => {
    const mock = installViewport(800);
    const stop = startAppHeight();
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.documentElement.style.overflow).toBe('hidden');
    expect(document.documentElement.style.getPropertyValue('--app-height')).toBe('800px');
    stop();
    expect(mock.resizeListeners).toHaveLength(0);
    expect(mock.scrollListeners).toHaveLength(0);
    expect(document.documentElement.style.getPropertyValue('--app-height')).toBe('');
    expect(document.body.style.overflow).toBe('');
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('stop restores a PRIOR --app-height value (set before start) — the same no-clobber contract the join flow teardown pins', () => {
    installViewport(800);
    document.documentElement.style.setProperty('--app-height', '333px');
    const stop = startAppHeight();
    expect(document.documentElement.style.getPropertyValue('--app-height')).toBe('800px');
    stop();
    expect(document.documentElement.style.getPropertyValue('--app-height')).toBe('333px');
  });

  it('a missing visualViewport is graceful: no throw, no variable, the locks still apply — and stop still restores them', () => {
    // No stub installed at all — window.visualViewport stays whatever the
    // environment provides (undefined in happy-dom without one).
    const owner = window as unknown as Record<string, unknown>;
    const prior = Object.getOwnPropertyDescriptor(owner, 'visualViewport');
    delete owner.visualViewport;
    try {
      const stop = startAppHeight();
      expect(document.documentElement.style.getPropertyValue('--app-height')).toBe('');
      expect(document.body.style.overflow).toBe('hidden');
      expect(document.documentElement.style.overflow).toBe('hidden');
      stop();
      expect(document.body.style.overflow).toBe('');
      expect(document.documentElement.style.overflow).toBe('');
    } finally {
      if (prior) Object.defineProperty(owner, 'visualViewport', prior);
    }
  });

  // --- §PAN-COMPENSATION (2026-12-08 round, bug-record.mov) ----------------

  it('the visualViewport pan is compensated on BODY: a scroll event with a pan offset writes translateY(<offset>px); a zero offset clears it (the no-keyboard rendering stays byte-identical)', () => {
    const mock = installViewport(800);
    const stop = startAppHeight();
    // No pan at start — no transform, nothing changes the rendering.
    expect(document.body.style.transform).toBe('');
    // iOS pans the visual viewport down by K → the page appears shifted
    // up by K; the driver pins the rendered page back with translateY(K).
    mock.setOffsetTop(220);
    for (const cb of [...mock.scrollListeners]) cb();
    expect(document.body.style.transform).toBe('translateY(220px)');
    // The pan relaxes (Safari's settle) → the compensation clears.
    mock.setOffsetTop(0);
    for (const cb of [...mock.scrollListeners]) cb();
    expect(document.body.style.transform).toBe('');
    stop();
  });

  it('the compensation rides the RESIZE events too (the pan changes between scroll events while the keyboard animates) and the resize handler pins the window', () => {
    const mock = installViewport(800);
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    try {
      const stop = startAppHeight();
      mock.setOffsetTop(180);
      for (const cb of [...mock.resizeListeners]) cb();
      // the height write still lands (the resize handler composes both)
      expect(document.documentElement.style.getPropertyValue('--app-height')).toBe('800px');
      expect(document.body.style.transform).toBe('translateY(180px)');
      expect(scrollTo).toHaveBeenCalledWith(0, 0);
      stop();
    } finally {
      scrollTo.mockRestore();
    }
  });

  it('focusing an EDITABLE target pins the window immediately (the iOS focus-time pan precedes every viewport event); a non-editable focus does not', () => {
    installViewport(800);
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const ta = document.createElement('textarea');
    const btn = document.createElement('button');
    try {
      const stop = startAppHeight();
      document.body.append(ta, btn);
      scrollTo.mockClear();
      // The composer focus (the reported bug: tapping the textarea).
      ta.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      expect(scrollTo).toHaveBeenCalledWith(0, 0);
      // A non-editable focus (a button) never pins.
      scrollTo.mockClear();
      btn.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      expect(scrollTo).not.toHaveBeenCalled();
      stop();
    } finally {
      ta.remove();
      btn.remove();
      scrollTo.mockRestore();
    }
  });

  it('stop restores the PRIOR body transform (the same no-clobber teardown contract as --app-height and the overflow locks)', () => {
    const mock = installViewport(800);
    document.body.style.transform = 'scale(2)';
    const stop = startAppHeight();
    // The driver owns the property while running (the pan is zero at
    // start, so the live value is the cleared one).
    mock.setOffsetTop(100);
    for (const cb of [...mock.scrollListeners]) cb();
    expect(document.body.style.transform).toBe('translateY(100px)');
    stop();
    expect(document.body.style.transform).toBe('scale(2)');
  });
});
