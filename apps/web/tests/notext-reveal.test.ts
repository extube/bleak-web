/**
 * The token reveal tests (TZ §8.3 d, DESIGN §4.4 + §14.3): the pure
 * machine (copy → flash → the RESTING `copied` state — NO in-view
 * masking, the token stays visible/selectable and re-copy is allowed;
 * memory-only; clipboard failure tolerated; masking happens ONLY by
 * leaving the form — destroy() drops the token) and the shared
 * TokenReveal component (inline same-line copy row: the copy glyph at
 * rest swaps to the green check on the SAME LINE as the token, the
 * field at the FULL width of the form column (the pass-2 280px cap is
 * REVERTED — a sanctioned spec change, DESIGN §17.3), the "Copied"
 * button stays ENABLED, announce-once, the two CTAs Copy / Go to chat
 * on ONE flex row (natural widths ≥480px, an equal-width stack
 * <480px), focus moves to the copy button on the view swap). §14.3
 * (owner §12.r override of the old copy-once/
 * masked-forever rule) REPLACES the pass-1 §13.5 masking assertions —
 * rewritten to the new rule, not suppressed. The auto-save-before-copy
 * is asserted through the register page flow (the owning module writes
 * the key before the reveal offers any copy).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { readFileSync } from 'node:fs';
import { join, sep } from 'node:path';

import {
  REVEAL_COPIED_FLASH_MS,
  TokenRevealMachine,
  type RevealDeps
} from '../src/lib/notext/reveal';
import TokenReveal from '../src/lib/components/notext/register/TokenReveal.svelte';
import Page from '../src/routes/record/+page.svelte';
import { session } from '../src/lib/notext/session';
import { en } from '../src/lib/i18n/en';
import { setLocale } from '#lib/i18n/locale';

// TZ §8.7 sweep: the RU dictionary is fully translated now (the mirrors are
// gone) — these suites pin the EN locale explicitly (they assert the
// DESIGN §6.2 EN copy verbatim); the RU values are audited in i18n.test.ts.
setLocale('en');

const TOKEN = 'a2h_abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGHIJ';
const USER = { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' };

function depsWith(copy = vi.fn().mockResolvedValue(undefined)): {
  deps: RevealDeps;
  copy: ReturnType<typeof vi.fn>;
  timers: Array<{ fn: () => void; ms: number }>;
} {
  const timers: Array<{ fn: () => void; ms: number }> = [];
  return {
    copy,
    timers,
    deps: {
      copyText: copy,
      schedule: (fn, ms) => {
        timers.push({ fn, ms });
        return () => {
          const index = timers.findIndex((t) => t.fn === fn);
          if (index >= 0) timers.splice(index, 1);
        };
      }
    }
  };
}

beforeEach(() => {
  localStorage.clear();
  // task 247 (compliance P0): the entry-consent gate — these suites
  // exercise the POST-gate flows (the GitHub button, the dev login,
  // the /record submit), so the gate is pre-passed here; the gate
  // itself is tested in notext-consent.test.ts.
  localStorage.setItem(
    'notext.consent',
    JSON.stringify({ policy_version: '1', accepted_at: new Date().toISOString() })
  );
});

afterEach(() => {
  cleanup();
  for (const style of injectedCss) style.remove();
  injectedCss.length = 0;
});

/* ------------------------------------------------------------------ */
/* geometry: the REAL-CSS cascade pattern (the documented happy-dom    */
/* caveat: no auto-injected component CSS — the component's REAL       */
/* <style> block is read from source and injected unscoped, then the   */
/* computed cascade of the rendered DOM is asserted).                  */
/* ------------------------------------------------------------------ */

const WEB_ROOT = process.cwd().endsWith(sep + 'apps' + sep + 'web')
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');
const injectedCss: HTMLStyleElement[] = [];

/** The TokenReveal.svelte REAL <style> block, injected unscoped (raw
 * class selectors match the rendered DOM — svelte-hash class names are
 * extra, not different). */
function injectRevealCss(): void {
  const source = readFileSync(
    join(WEB_ROOT, 'src/lib/components/notext/register/TokenReveal.svelte'),
    'utf8'
  );
  const match = source.match(/<style[^>]*>([\s\S]*)<\/style>/);
  expect(match, 'the <style> block not found in TokenReveal.svelte').toBeTruthy();
  const style = document.createElement('style');
  style.setAttribute('data-reveal-css-contract', 'true');
  style.textContent = match?.[1] ?? '';
  document.head.appendChild(style);
  injectedCss.push(style);
}

/* ------------------------------------------------------------------ */
/* the machine                                                         */
/* ------------------------------------------------------------------ */

describe('TokenRevealMachine (TZ §8.3 d, DESIGN §14.3)', () => {
  it('copy → clipboard write → copied-flash (~1.2 s) → the RESTING copied state; the token STAYS in memory', async () => {
    const { deps, copy, timers } = depsWith();
    const machine = new TokenRevealMachine(deps, TOKEN);
    const states: string[] = [];
    const stop = machine.state.subscribe((s) => states.push(s.kind));

    expect(machine.tokenValue()).toBe(TOKEN);
    await machine.copy();
    expect(copy).toHaveBeenCalledTimes(1);
    expect(copy.mock.calls[0]?.[0]).toBe(TOKEN);
    expect(states.at(-1)).toBe('copied-flash');
    // exactly one ~1.2 s flash timer is armed — it schedules ONLY the
    // flash → copied transition (the pass-1 timer-mask is deleted)
    expect(timers).toHaveLength(1);
    expect(timers[0]?.ms).toBe(REVEAL_COPIED_FLASH_MS);

    timers[0]?.fn();
    expect(states.at(-1)).toBe('copied');
    // NO masking: the token is still fully in memory — the ONLY way it
    // leaves is leaving the form (destroy()); no timer ever drops it
    expect(machine.tokenValue()).toBe(TOKEN);
    stop();
  });

  it('§12.r override: re-copy is allowed in the resting copied state (the machine never blocks a second copy)', async () => {
    const { deps, copy, timers } = depsWith();
    const machine = new TokenRevealMachine(deps, TOKEN);
    await machine.copy();
    timers[0]?.fn(); // copied-flash → copied
    await machine.copy(); // a second click re-copies the same value
    expect(copy).toHaveBeenCalledTimes(2);
    expect(copy.mock.calls[1]?.[0]).toBe(TOKEN);
    // the flash re-arms once for the second copy
    expect(timers).toHaveLength(2);
    expect(timers[1]?.ms).toBe(REVEAL_COPIED_FLASH_MS);
  });

  it('a clipboard failure keeps the token shown and selectable (state stays revealed)', async () => {
    const { deps } = depsWith(vi.fn().mockRejectedValue(new Error('denied')));
    const machine = new TokenRevealMachine(deps, TOKEN);
    const states: string[] = [];
    const stop = machine.state.subscribe((s) => states.push(s.kind));
    await machine.copy();
    expect(states.at(-1)).toBe('revealed');
    expect(machine.tokenValue()).toBe(TOKEN);
    stop();
  });

  it('LEAVING the form (destroy()) is the only masking — the pending timer is cancelled and the token is dropped from memory', async () => {
    const { deps, timers } = depsWith();
    const machine = new TokenRevealMachine(deps, TOKEN);
    void machine.copy(); // the flash is pending…
    machine.destroy(); // …unmount mid-flash (CTA / route change / view swap)
    expect(timers).toHaveLength(0); // the pending timer was cancelled
    expect(machine.tokenValue()).toBeNull();
    await machine.copy(); // no-op after destroy (nothing left to copy)
    expect(machine.tokenValue()).toBeNull();
    // and the machine never persists anything (memory only)
    expect(localStorage.getItem('notext.agentToken.a1')).toBeNull();
  });

  it('memory-only by construction: destroy() with no copy pending still drops the token (a fresh mount has no token — a refresh mid-reveal never re-shows)', () => {
    const { deps } = depsWith();
    const machine = new TokenRevealMachine(deps, TOKEN);
    machine.destroy();
    expect(machine.tokenValue()).toBeNull();
  });
});

/* ------------------------------------------------------------------ */
/* the shared component                                                */
/* ------------------------------------------------------------------ */

describe('TokenReveal component (DESIGN §4.4 + §14.3 reveal screen)', () => {
  it('renders the title, the red emoji warn line, the selectable token, announce-once, and moves focus to the Copy CTA', () => {
    render(TokenReveal, { props: { token: TOKEN, dialogHref: '/harness' } });
    expect(screen.getByRole('heading', { name: en['nt.reveal.title'] })).toBeTruthy();
    // §13.5.3: the exact red warning copy (emoji, no parenthetical)
    expect(en['nt.reveal.warn']).toBe('⚠️ The token is shown only once — copy it now.');
    expect(screen.getByText(en['nt.reveal.warn'])).toBeTruthy();
    expect(screen.getByText(en['nt.reveal.saved_note'])).toBeTruthy();
    expect(screen.getByText(TOKEN)).toBeTruthy();
    // the once-per-view announcement to AT
    expect(screen.getByRole('status').textContent).toBe(en['nt.reveal.aria']);
    // the Copy CTA is the first focus target on the view swap (two buttons
    // carry the "Copy" name — the field click-to-copy + the green CTA; the
    // focus goes to the CTA)
    expect(document.activeElement?.classList.contains('copy')).toBe(true);
    expect(screen.getAllByRole('button', { name: en['nt.reveal.copy'] })).toHaveLength(2);
    // the token text is selectable (user-select: text, overflow-wrap anywhere)
    const token = screen.getByText(TOKEN);
    expect(token.className).toContain('token');
  });

  it('§13.5.4: exactly two CTAs — Copy (green) and Go to chat (blue filled); the settings CTA is GONE', () => {
    render(TokenReveal, { props: { token: TOKEN, dialogHref: '/harness' } });
    // the re-valued labels
    expect(en['nt.reveal.copy']).toBe('Copy');
    expect(en['nt.reveal.cta.dialog']).toBe('Go to chat');
    const dialog = screen.getByRole('link', { name: en['nt.reveal.cta.dialog'] });
    expect(dialog.getAttribute('href')).toBe('/harness');
    expect(dialog.className).toContain('primary');
    // the ghost settings CTA (nt.reveal.cta.settings) is removed
    expect(screen.queryByRole('link', { name: 'Go to settings' })).toBeNull();
    // exactly one link renders on the screen
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });

  it('§17.3: both CTAs sit on ONE flex row — the .actions wrapper holds the Copy button and the Go to chat link as its only children (natural widths ≥480px)', () => {
    injectRevealCss();
    render(TokenReveal, { props: { token: TOKEN, dialogHref: '/harness' } });
    const actions = document.querySelector('.actions') as HTMLElement;
    expect(actions).toBeTruthy();
    // exactly two children, Copy first (DOM order — Copy stacks on top
    // on narrow screens)
    expect(actions.children).toHaveLength(2);
    const copyBtn = actions.children[0];
    const ctaLink = actions.children[1];
    expect(copyBtn).toBeInstanceOf(HTMLButtonElement);
    expect(copyBtn?.classList.contains('copy')).toBe(true);
    expect(ctaLink?.classList.contains('cta')).toBe(true);
    // the Copy button is no longer a direct grid child of .reveal
    expect(actions.parentElement?.classList.contains('reveal')).toBe(true);
    // the row geometry with the REAL CSS: flex, centered, one 12px gap
    // (the old .ctas flex-wrap wrapper is replaced)
    const cs = getComputedStyle(actions);
    expect(cs.display).toBe('flex');
    expect(cs.alignItems).toBe('center');
    // the old .ctas flex-wrap wrapper is replaced (the row never wraps —
    // it stacks instead)
    expect(cs.flexWrap).not.toBe('wrap');
    // natural widths on desktop: the buttons are inline-flex — they size
    // to their labels, the row is left-aligned (no stretch, no
    // justify-content override)
    expect(getComputedStyle(document.querySelector('.copy') as HTMLElement).display).toBe(
      'inline-flex'
    );
    expect(getComputedStyle(document.querySelector('.cta') as HTMLElement).display).toBe(
      'inline-flex'
    );
    // both keep the control height
    expect(getComputedStyle(document.querySelector('.copy') as HTMLElement).minHeight).toBe(
      getComputedStyle(document.querySelector('.cta') as HTMLElement).minHeight
    );
  });

  it('§17.3 source pin: <480px the CTA row stacks one under the other with EQUAL widths (both width: 100%, the TokenReveal media convention)', () => {
    const source = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/register/TokenReveal.svelte'),
      'utf8'
    );
    // the stack lives in the .actions media query (max-width: 479px —
    // the TokenReveal media-query convention), not on the token field
    const query = source.match(/@media\s*\(max-width:\s*479px\)\s*\{[\s\S]*?\n {2}\}/);
    expect(query).toBeTruthy();
    const block = query?.[0] ?? '';
    expect(block).toMatch(/\.actions\s*\{\s*\n\s*flex-direction:\s*column;\s*\n\s*align-items:\s*stretch;/);
    // BOTH buttons take width: 100% — EQUAL widths, one under the other
    expect(block).toMatch(/\.actions\s*>\s*\*\s*\{\s*\n\s*width:\s*100%;/);
    // the token field carries NO media override anymore (full width at
    // every viewport)
    expect(block).not.toContain('.token-field');
  });

  it('§14.3.4: the field is an INLINE ROW — the icon sits on the SAME LINE as the token, vertically centered at the row end (not a bottom corner)', () => {
    injectRevealCss();
    render(TokenReveal, { props: { token: TOKEN, dialogHref: '/harness' } });
    const field = document.querySelector('button.token-field') as HTMLElement;
    const cs = getComputedStyle(field);
    expect(cs.display).toBe('inline-flex');
    expect(cs.alignItems).toBe('center');
    // the token is the flexible item; the icon follows it in the same row
    const token = field.querySelector('.token') as HTMLElement;
    expect(token).toBeTruthy();
    expect(token.previousElementSibling).toBeNull();
    const icon = field.querySelector('.copy-icon');
    expect(icon).toBeTruthy();
    expect(icon?.getAttribute('aria-hidden')).toBe('true');
    expect(icon?.getAttribute('width')).toBe('16');
    // the pass-1 bottom-corner absolute check placement is deleted
    expect(cs.position).not.toBe('relative');
    expect(document.querySelector('.token-field .check')).toBeNull();
  });

  it('§17.3 (reverting §14.3.5): the display field is the FULL width of the form column — no 280px cap — and the token wraps inside it', () => {
    injectRevealCss();
    render(TokenReveal, { props: { token: TOKEN, dialogHref: '/harness' } });
    const field = document.querySelector('button.token-field') as HTMLElement;
    const style = injectedCss.at(-1) as HTMLStyleElement;
    // the 280px cap is GONE: the .token-field rule carries ONLY
    // width: 100% — the same full width of the form column the title,
    // the warn line and the CTAs already span (happy-dom cannot resolve
    // the unset max-width computed value — the rule itself is pinned)
    const fieldRule = style.textContent?.match(/\.token-field\s*\{[^}]*\}/)?.[0] ?? '';
    expect(fieldRule).toMatch(/width:\s*100%/);
    expect(fieldRule).not.toMatch(/max-width/);
    // the redundant narrow-screen max-width:none query is gone too
    expect(style.textContent).not.toContain('280px');
    const token = field.querySelector('.token') as HTMLElement;
    expect(getComputedStyle(token).overflowWrap).toBe('anywhere');
    expect(getComputedStyle(token).userSelect).toBe('text');
    // the token text is 12.5px inside the full-width field
    // (happy-dom cannot resolve --nt-font-mono — the monospace pin is
    // asserted on the REAL source <style> block instead)
    expect(getComputedStyle(token).fontSize).toBe('12.5px');
    expect(style.textContent?.includes('var(--nt-font-mono)')).toBe(true);
  });

  it('§17.3 source pin: no 280px cap remains anywhere in TokenReveal.svelte (the pass-2 cap AND its redundant <479px query are deleted)', () => {
    const source = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/register/TokenReveal.svelte'),
      'utf8'
    );
    expect(source.includes('280px')).toBe(false);
    // the ONLY max-width left is the <480px media-query CONDITION of the
    // CTA stack (the TokenReveal media convention) — no max-width
    // PROPERTY is declared on any rule
    expect(source.match(/max-width:\s*\S+/g) ?? []).toEqual(['max-width: 479px)']);
  });

  it('§14.3.4: the copy glyph at rest swaps to the green checkmark on the first successful copy and STAYS while the form is open', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
      writable: true
    });
    render(TokenReveal, { props: { token: TOKEN, dialogHref: '/harness' } });
    // no checkmark before the first copy — the copy glyph signals the affordance
    expect(document.querySelector('.token-field .check')).toBeNull();
    expect(document.querySelector('.token-field .copy-icon')).toBeTruthy();
    await (document.querySelector('button.token-field') as HTMLButtonElement).click();
    await tick();
    expect(writeText).toHaveBeenCalledWith(TOKEN);
    // the checkmark appeared with the copied state (decorative, same line)
    expect(document.querySelector('.token-field .check')).toBeTruthy();
    expect(document.querySelector('.token-field .copy-icon')).toBeNull();
    // the flash timer → the resting copied state: the checkmark is STILL
    // there (it stays for as long as the form is open)
    vi.advanceTimersByTime(REVEAL_COPIED_FLASH_MS);
    await tick();
    const check = document.querySelector('.token-field .check');
    expect(check).toBeTruthy();
    expect(check?.getAttribute('aria-hidden')).toBe('true');
    vi.useRealTimers();
  });

  it('§12.r override: NO in-view masking — the token stays visible, selectable and screen-reader-readable after copy; re-copy allowed; no "Copied once" button', async () => {
    injectRevealCss();
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
      writable: true
    });
    render(TokenReveal, { props: { token: TOKEN, dialogHref: '/harness' } });
    await (document.querySelector('button.copy') as HTMLButtonElement).click();
    await tick(); // the async copy continuation applied the flash state
    expect(writeText).toHaveBeenCalledWith(TOKEN);
    expect(screen.getByText(en['nt.reveal.copied'])).toBeTruthy();
    vi.advanceTimersByTime(REVEAL_COPIED_FLASH_MS);
    await tick();
    // the token text is STILL in the DOM — fully visible and selectable
    expect(screen.getByText(TOKEN)).toBeTruthy();
    expect(getComputedStyle(screen.getByText(TOKEN)).userSelect).toBe('text');
    // no masked dots render at any point while the view is mounted
    expect(document.body.textContent).not.toContain('••••');
    // the Copy button reads "Copied" and STAYS ENABLED (re-copy allowed)
    const button = screen.getByRole('button', { name: en['nt.reveal.copied'] }) as HTMLButtonElement;
    expect(button.disabled).toBe(false);
    expect(button.className).toContain('copy');
    await button.click();
    await tick();
    expect(writeText).toHaveBeenCalledTimes(2); // the re-copy went through
    // the disabled "Copied once" button no longer exists anywhere
    expect(screen.queryByRole('button', { name: 'Copied once — it will not be shown again' })).toBeNull();
    // the forward CTA resolves to the caller's target
    expect(screen.getByRole('link', { name: en['nt.reveal.cta.dialog'] }).getAttribute('href')).toBe('/harness');
    vi.useRealTimers();
  });

  it('§14.5: the nt.reveal.copied_once key is REMOVED from both dictionaries (no dead key left behind)', () => {
    expect(Object.hasOwn(en, 'nt.reveal.copied_once')).toBe(false);
    render(TokenReveal, { props: { token: TOKEN, dialogHref: '/harness' } });
    // nothing in the rendered view references the removed label either
    expect(document.body.textContent).not.toContain('will not be shown again');
  });

  it('§14.3.2: masking happens ONLY by leaving the form — no timer-driven change removes the token from the view', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
      writable: true
    });
    render(TokenReveal, { props: { token: TOKEN, dialogHref: '/harness' } });
    await (document.querySelector('button.copy') as HTMLButtonElement).click();
    await tick();
    // let every timer the component ever armed run to completion
    vi.advanceTimersByTime(REVEAL_COPIED_FLASH_MS * 3);
    await tick();
    // the token is still rendered — only unmount (destroy()) removes it
    expect(screen.getByText(TOKEN)).toBeTruthy();
    expect(document.body.textContent).not.toContain('••••');
    vi.useRealTimers();
  });

  it('§13.5.5: no parenthesized text renders anywhere on the screen (the Renew aside is dropped with the warn re-value)', () => {
    render(TokenReveal, { props: { token: TOKEN, dialogHref: '/harness' } });
    const text = document.querySelector('.reveal')?.textContent ?? '';
    expect(text).not.toContain('(');
    expect(text).not.toContain(')');
    // the old parenthetical copy is gone from the dictionaries' consumers
    expect(en['nt.reveal.warn']).not.toContain('Renew');
  });

  it('memory-only: the component never writes the token to storage (only the owning module does)', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    render(TokenReveal, { props: { token: TOKEN, dialogHref: '/h' } });
    await tick();
    expect(setItem.mock.calls.filter(([, value]) => value === TOKEN)).toEqual([]);
    setItem.mockRestore();
  });
});

/* ------------------------------------------------------------------ */
/* UI26-02 (§26.3.4) — the caption below the reveal                       */
/* ------------------------------------------------------------------ */

describe('UI26-02 §26.3.4 — the TokenReveal caption', () => {
  it('the §26.3.4 verbatim caption renders below the reveal — the card\'s LAST child, muted small text, after the CTA row', () => {
    render(TokenReveal, { props: { token: TOKEN, dialogHref: '/harness' } });
    expect(en['nt.reveal.caption']).toBe(
      'The token is needed to interact with the agent. It will be saved in this browser, and you can re-issue it later at any time.'
    );
    const caption = document.querySelector('section.reveal > p.caption') as HTMLElement;
    expect(caption).toBeTruthy();
    expect(caption.textContent).toBe(en['nt.reveal.caption']);
    // the caption is the LAST element child of the reveal card (below the
    // CTAs), purely additive
    const reveal = document.querySelector('section.reveal') as HTMLElement;
    expect(Array.from(reveal.children).at(-1)).toBe(caption);
    const actions = reveal.querySelector(':scope > .actions') as HTMLElement;
    expect(
      actions.compareDocumentPosition(caption) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    // no interactive elements in the caption
    expect(caption.querySelectorAll('button, a, input')).toHaveLength(0);
  });

  it('the caption carries the verbatim RU copy (UI26-02 §26.4)', async () => {
    setLocale('ru');
    const { ru } = await import('../src/lib/i18n/ru');
    render(TokenReveal, { props: { token: TOKEN, dialogHref: '/harness' } });
    expect(ru['nt.reveal.caption']).toBe(
      'Токен нужен для взаимодействия с агентом. Он будет сохранён в этом браузере, и вы сможете выпустить его заново в любой момент.'
    );
    expect(
      (document.querySelector('section.reveal > p.caption') as HTMLElement)?.textContent
    ).toBe(ru['nt.reveal.caption']);
    setLocale('en');
  });
});

/* ------------------------------------------------------------------ */
/* the auto-save-before-copy guarantee, via the register page flow     */
/* ------------------------------------------------------------------ */

const { fetchFake } = vi.hoisted(() => {
  const respond = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const fetchFake = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const path = String(input).replace(/^https?:\/\/[^/]+/, '');
    const method = (init?.method ?? 'GET').toUpperCase();
    if (path.startsWith('/api/me/agents/slug-available')) return respond(200, { available: true });
    // §18.6a: the /record mount runs refreshSession() (GET /api/me).
    if (path === '/api/me' && method === 'GET') {
      return respond(200, { user: { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' }, agents: [] });
    }
    if (path === '/api/me/agents' && method === 'POST') {
      return respond(201, { id: 'a1', slug: 'ada', token: TOKEN });
    }
    if (/^\/api\/agents\/a1\/files\/[^/]+$/.test(path) && method === 'PUT') {
      return respond(200, { id: 'f1', agent_id: 'a1', path: 'SOUL.md', kind: 'soul', content: '' });
    }
    return respond(404, { error: { code: 'not_found', message: 'unmocked' } });
  };
  return { fetchFake };
});

vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('#lib/notext/api', async () => {
  const { NotextClient: Client } = await import('@bleak/api-client/notext');
  return { notext: new Client({ fetch: fetchFake as typeof fetch }) };
});

describe('auto-save BEFORE any copy (register page flow, TZ §8.3)', () => {
  beforeEach(() => {
    localStorage.clear();
    // task 247 (compliance P0): the submit path is POST-gate — pre-pass it
    localStorage.setItem(
      'notext.consent',
      JSON.stringify({ policy_version: '1', accepted_at: new Date().toISOString() })
    );
    session.set({ user: USER, agents: [], viaFallbackToken: false });
  });

  /** §13.4.2 + the owner request 2026-12-23: the three REQUIRED persona
   * slots are filled (the OPTIONAL ABOUT.md stays empty). */
  async function fillAllSlots(): Promise<void> {
    const inputs = Array.from(
      document.querySelectorAll<HTMLInputElement>('.slot input[type="file"]')
    );
    expect(inputs).toHaveLength(4);
    for (const input of inputs.slice(0, 3)) {
      Object.defineProperty(input, 'files', {
        value: [new File(['# persona'], 'SOUL.md', { type: 'text/markdown' })],
        configurable: true
      });
      fireEvent.change(input);
    }
    await waitFor(() => {
      expect(document.querySelectorAll('.slot .file-name')).toHaveLength(3);
    });
  }

  it('submitting registers, writes notext.agentToken.<id> (owning module), and only then offers the copy', async () => {
    render(Page);
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: en['nt.register.submit'] })
      ).toBeTruthy(); // §18.6a: the session check settled
    });
    fireEvent.input(screen.getByLabelText(en['nt.register.slug.label'], { exact: false }), {
      target: { value: 'ada' }
    });
    await tick();
    await fillAllSlots();
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: en['nt.reveal.copy'] }).length).toBe(2);
    });
    // the token was auto-saved BEFORE the copy button was even offered
    // (the §26.3 pair shape: {token, id: null})
    expect(localStorage.getItem('notext.agentToken.a1')).toBe(
      JSON.stringify({ token: TOKEN, id: null })
    );
    // the reveal shows the token; copying writes it to the clipboard
    expect(screen.getByText(TOKEN)).toBeTruthy();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
      writable: true
    });
    await (document.querySelector('button.copy') as HTMLButtonElement).click();
    await tick();
    await tick();
    expect(writeText).toHaveBeenCalledWith(TOKEN);
  });
});
