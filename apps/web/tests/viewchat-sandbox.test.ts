/**
 * /viewchat — the chat-template sandbox (owner directive 2026-12-10):
 * the owner builds a working chat template from zero here, without the
 * harness's heavy styles. Step 1: ONE red block filling the screen from
 * the top down to the keyboard (the --app-kb keyboard-overlap formula —
 * the direct device probe of the level 2 composer's pin). Step 3: the
 * header + the scrollable message block inside it. Source pins only
 * (happy-dom computes no layout); the owner's device is the behavioral
 * oracle.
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

describe('/viewchat sandbox — the keyboard probe', () => {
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
    // TRANSPARENT — the page's own --bg-canvas shows through
    expect(rule).toMatch(/background:\s*transparent/);
    // vertical panning stays available (the messages scroll natively);
    // the PAGE's own range is 0 (the no-scroll pin) — no chaining
    expect(rule).toMatch(/touch-action:\s*pan-y/);
    expect(rule).toMatch(/display:\s*flex/);
    expect(rule).toMatch(/flex-direction:\s*column/);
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

  it('§NO-SCROLL: the page pins the document height to --app-height (the scrollable range disappears) and restores the previous values', () => {
    const src = source(PAGE);
    expect(src).toMatch(/html\.style\.height = 'var\(--app-height, 100dvh\)'/);
    expect(src).toMatch(/body\.style\.height = 'var\(--app-height, 100dvh\)'/);
    expect(src).toMatch(/body\.style\.minHeight = '0'/);
    expect(src).toMatch(/html\.style\.height = prev\[0\]/);
  });

  it('step 2: the input block is the REAL harness Composer component — the exact harness design (the attach bottom-left, the send bottom-right, the panel dimensions copied verbatim); the onsend a NO-OP; the textarea is the 16px zoom-guard font (no jump)', () => {
    const src = source(PAGE);
    expect(src).toMatch(
      /import Composer from '#lib\/components\/notext\/sessions\/Composer\.svelte';/
    );
    expect(src).toMatch(
      /<Composer agentName="Local Name" busy=\{false\} bind:value=\{composerValue\} onsend=\{\(\) => \{\}\} \/>/
    );
    // the harness composer-area wrapper (the Sessions page's padding)
    const area = css(src).match(/\.composer-area\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(area).toMatch(/padding:\s*var\(--nt-space-3\)\s+var\(--nt-space-4\)\s+var\(--nt-space-4\)/);
    // no hand-rolled input remains
    expect(src).not.toMatch(/class="probe"|class="input-row"|class="send"/);
  });

  it('§AUTOSCROLL (2026-12-10): a ResizeObserver on the red block scrolls the messages to the bottom on every resize (the keyboard open/close)', () => {
    const src = source(PAGE);
    expect(src).toMatch(/<div class="red" bind:this=\{redEl\}>/);
    expect(src).toMatch(/<div class="messages" bind:this=\{messagesEl\}>/);
    expect(src).toMatch(/new ResizeObserver\(sync\)/);
    expect(src).toMatch(/observer\.observe\(red\)/);
    expect(src).toMatch(/msg\.scrollTop = msg\.scrollHeight/);
  });

  it('step 3: the header is the REAL harness AgentHeader (the mascot + the plain name + the connected chip — non-interactive) + the scrollable transparent message block between header and input', () => {
    const src = source(PAGE);
    expect(src).toMatch(
      /import AgentHeader from '#lib\/components\/notext\/sessions\/AgentHeader\.svelte';/
    );
    // url null → the name renders as a PLAIN block (no link, no
    // navigation — design only); no quotaPercent → no bar
    expect(src).toMatch(/<AgentHeader name="Local Name" url=\{null\} status="connected"\s*\/>/);
    expect(src).toMatch(/<div class="messages"/);
    const messages = css(src).match(/\.messages\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(messages).toMatch(/flex:\s*1/);
    expect(messages).toMatch(/overflow-y:\s*auto/);
    expect(messages).toMatch(/min-height:\s*0/);
    expect(messages).toMatch(/overscroll-behavior:\s*contain/);
    // the harness transcript's side margins + the turn spacing (the
    // §19.2 .scroller values, verbatim)
    expect(messages).toMatch(/padding:\s*var\(--nt-space-4\)/);
    expect(messages).toMatch(/gap:\s*var\(--nt-space-3\)/);
    expect(messages).toMatch(/flex-direction:\s*column/);
    // the hand-rolled white header is gone
    expect(src).not.toMatch(/<div class="header"/);
  });

  it('step 4: the messages are the REAL harness MessageTurn bubbles — the user/agent turns render through the harness design; static sample turns, no messaging logic', () => {
    const src = source(PAGE);
    expect(src).toMatch(
      /import MessageTurn from '#lib\/components\/notext\/sessions\/MessageTurn\.svelte';/
    );
    expect(src).toMatch(/<MessageTurn kind=\{turn\.kind\} content=\{turn\.content\} \/>/);
    expect(src).toMatch(/SAMPLE_TURNS/);
    // the hand-rolled plain rows are gone
    expect(src).not.toMatch(/class="msg"/);
  });
});
