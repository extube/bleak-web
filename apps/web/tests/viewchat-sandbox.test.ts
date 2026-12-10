/**
 * /viewchat — the chat-template sandbox (owner directive 2026-12-10):
 * the owner builds a working chat template from zero here, without the
 * harness's heavy styles. Step 1: ONE red block filling the screen from
 * the top down to the keyboard (the --app-kb keyboard-overlap formula —
 * the direct device probe of the level 2 composer's pin). Source pins
 * only (happy-dom computes no layout); the owner's device is the
 * behavioral oracle.
 */
import { readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps/web');

const PAGE = 'src/routes/viewchat/+page.svelte';

const source = (p: string): string => readFileSync(join(WEB_ROOT, p), 'utf8');
const css = (src: string): string => src.replace(/\/\*[\s\S]*?\*\//g, '');

describe('/viewchat sandbox — the keyboard probe (step 1)', () => {
  it('the page mounts the §19.2 driver itself in the no-transform mode (the sandbox is outside the harness shell)', () => {
    const src = source(PAGE);
    expect(src).toMatch(/import \{ startAppHeight \} from '#lib\/notext\/appHeight';/);
    expect(src).toMatch(/startAppHeight\(\{ panCompensation: false \}\)/);
  });

  it('the red block is fixed with its TOP mirroring the visible top (--app-top) and its BOTTOM pinned to --app-kb (the keyboard overlap) — the focus pan cannot slide it', () => {
    const rule = css(source(PAGE)).match(/\.red\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(rule).toMatch(/position:\s*fixed/);
    expect(rule).toMatch(/top:\s*var\(--app-top,\s*0px\)/);
    expect(rule).toMatch(/bottom:\s*var\(--app-kb,\s*0px\)/);
    expect(rule).toMatch(/background:\s*red/);
    // the user's swipe must not chain into a page pan/rubber-band
    expect(rule).toMatch(/touch-action:\s*none/);
    // the block must not consume the pan terms anywhere else (the
    // --app-top top-mirror IS the pan handling; no other terms)
    expect(rule).not.toMatch(/--app-height/);
  });

  it('the §OVERSCROLL LOCK: the driver sets overscroll-behavior none on BOTH the body and the documentElement (the rubber-band chaining stop) and restores both on stop', () => {
    const src = source('src/lib/notext/appHeight.ts');
    expect(src).toMatch(/body\.style\.overscrollBehavior = 'none'/);
    expect(src).toMatch(/root\.style\.overscrollBehavior = 'none'/);
    expect(src).toMatch(/body\.style\.overscrollBehavior = prevBodyOverscroll/);
    expect(src).toMatch(/root\.style\.overscrollBehavior = prevRootOverscroll/);
  });

  it('step 2: the probe input sits INSIDE the red block at its bottom (the block is the keyboard anchor)', () => {
    const src = source(PAGE);
    expect(src).toMatch(/<input class="probe" type="text"/);
    const rule = css(src).match(/\.probe\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(rule).toMatch(/position:\s*absolute/);
    expect(rule).toMatch(/bottom:\s*0/);
  });
});
