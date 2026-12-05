/**
 * The copy-once token reveal tests (TZ §8.3 d, DESIGN §4.4 + §13.5): the
 * pure machine (copy → flash → mask, memory-only, clipboard failure
 * tolerated) and the shared TokenReveal component (masked + a11y-removed
 * + disabled, announce-once, the two CTAs Copy / Go to chat, focus moves
 * to the copy button on the view swap). §13.5 amends the screen: the
 * token field is a CLICK-TO-COPY button firing the same machine, a green
 * checkmark appears in the field once copied and PERSISTS through the
 * masked state, the warn line is red + emoji + parenthetical-free, and
 * exactly two CTAs remain (the settings CTA is removed). The
 * auto-save-before-copy is asserted through the register page flow (the
 * owning module writes the key before the reveal offers any copy).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';

import {
  MASKED_TOKEN_TEXT,
  REVEAL_COPIED_FLASH_MS,
  TokenRevealMachine,
  type RevealDeps
} from '../src/lib/notext/reveal';
import TokenReveal from '../src/lib/components/notext/register/TokenReveal.svelte';
import Page from '../src/routes/harness/register/+page.svelte';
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
});

afterEach(() => {
  cleanup();
});

/* ------------------------------------------------------------------ */
/* the machine                                                         */
/* ------------------------------------------------------------------ */

describe('TokenRevealMachine (TZ §8.3 d)', () => {
  it('copy → clipboard write → copied-flash (~1.2 s) → masked; token dropped from memory', async () => {
    const { deps, copy, timers } = depsWith();
    const machine = new TokenRevealMachine(deps, TOKEN);
    const states: string[] = [];
    const stop = machine.state.subscribe((s) => states.push(s.kind));

    expect(machine.tokenValue()).toBe(TOKEN);
    await machine.copy();
    expect(copy).toHaveBeenCalledTimes(1);
    expect(copy.mock.calls[0]?.[0]).toBe(TOKEN);
    expect(states.at(-1)).toBe('copied-flash');
    // exactly one ~1.2 s flash timer is armed
    expect(timers).toHaveLength(1);
    expect(timers[0]?.ms).toBe(REVEAL_COPIED_FLASH_MS);

    timers[0]?.fn();
    expect(states.at(-1)).toBe('masked');
    expect(machine.tokenValue()).toBeNull(); // memory-only — gone
    // a second copy attempt is a no-op
    await machine.copy();
    expect(copy).toHaveBeenCalledTimes(1);
    stop();
  });

  it('a clipboard failure keeps the token shown (copy-once is not violated — nothing was masked)', async () => {
    const { deps } = depsWith(vi.fn().mockRejectedValue(new Error('denied')));
    const machine = new TokenRevealMachine(deps, TOKEN);
    const states: string[] = [];
    const stop = machine.state.subscribe((s) => states.push(s.kind));
    await machine.copy();
    expect(states.at(-1)).toBe('revealed');
    expect(machine.tokenValue()).toBe(TOKEN);
    stop();
  });

  it('destroy() drops the token from memory — a fresh mount can never re-show (memory-only)', async () => {
    const { deps, timers } = depsWith();
    const machine = new TokenRevealMachine(deps, TOKEN);
    void machine.copy(); // the flash is pending…
    machine.destroy(); // …unmount mid-flash
    expect(timers).toHaveLength(0); // the pending timer was cancelled
    expect(machine.tokenValue()).toBeNull();
    const states: string[] = [];
    const stop = machine.state.subscribe((s) => states.push(s.kind));
    expect(states.at(-1)).toBe('masked');
    await machine.copy(); // no-op after destroy
    expect(states.at(-1)).toBe('masked');
    // and the machine never persists anything (memory only)
    expect(localStorage.getItem('notext.agentToken.a1')).toBeNull();
    stop();
  });
});

/* ------------------------------------------------------------------ */
/* the shared component                                                */
/* ------------------------------------------------------------------ */

describe('TokenReveal component (DESIGN §4.4 + §13.5 reveal screen)', () => {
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

  it('§13.5.2: clicking the token field copies it (the same copy-once machine as the Copy button)', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
      writable: true
    });
    vi.useFakeTimers();
    render(TokenReveal, { props: { token: TOKEN, dialogHref: '/harness' } });
    const field = document.querySelector('button.token-field') as HTMLButtonElement;
    expect(field.getAttribute('aria-label')).toBe(en['nt.reveal.copy']);
    await field.click();
    await tick(); // the async copy continuation
    expect(writeText).toHaveBeenCalledWith(TOKEN);
    // one click-to-copy is enough to trigger the mask machine
    vi.advanceTimersByTime(1200);
    await tick();
    expect(screen.getByText(MASKED_TOKEN_TEXT)).toBeTruthy();
    vi.useRealTimers();
  });

  it('§13.5.1: the green checkmark appears in the field once copied and PERSISTS through the masked state', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
      writable: true
    });
    vi.useFakeTimers();
    render(TokenReveal, { props: { token: TOKEN, dialogHref: '/harness' } });
    // no checkmark before the first copy
    expect(document.querySelector('.token-field .check')).toBeNull();
    await (document.querySelector('button.token-field') as HTMLButtonElement).click();
    await tick();
    expect(writeText).toHaveBeenCalledWith(TOKEN);
    // the checkmark appeared with the copied state
    expect(document.querySelector('.token-field .check')).toBeTruthy();
    // the flash timer → masked: the checkmark is STILL there, beside the
    // masked placeholder (aria-hidden decorative, --success-text classed)
    vi.advanceTimersByTime(1200);
    await tick();
    const check = document.querySelector('.token-field .check');
    expect(check).toBeTruthy();
    expect(check?.getAttribute('aria-hidden')).toBe('true');
    const maskedField = document.querySelector('span.token-field.masked');
    expect(maskedField).toBeTruthy();
    expect(maskedField?.getAttribute('aria-hidden')).toBe('true');
    vi.useRealTimers();
  });

  it('§13.5.4: copy → "Copied" flash → masked placeholder (aria-hidden) + disabled warning-styled button; the raw token leaves the DOM', async () => {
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
    vi.advanceTimersByTime(1200);
    await tick();
    // the token text is REPLACED by the masked placeholder…
    expect(screen.getByText(MASKED_TOKEN_TEXT)).toBeTruthy();
    const masked = screen.getByText(MASKED_TOKEN_TEXT);
    expect(masked.closest('.token-field')?.getAttribute('aria-hidden')).toBe('true');
    // …and the raw token is gone from the DOM entirely
    expect(document.body.textContent).not.toContain(TOKEN);
    // the button is disabled with the copied-once label (warning-styled)
    const button = screen.getByRole('button', { name: en['nt.reveal.copied_once'] }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    expect(button.className).toContain('copied-once');
    // the forward CTA resolves to the caller's target
    expect(screen.getByRole('link', { name: en['nt.reveal.cta.dialog'] }).getAttribute('href')).toBe('/harness');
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
/* the auto-save-before-copy guarantee, via the register page flow     */
/* ------------------------------------------------------------------ */

const { fetchFake } = vi.hoisted(() => {
  const respond = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const fetchFake = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const path = String(input).replace(/^https?:\/\/[^/]+/, '');
    const method = (init?.method ?? 'GET').toUpperCase();
    if (path.startsWith('/api/me/agents/slug-available')) return respond(200, { available: true });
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
    session.set({ user: USER, agents: [], viaFallbackToken: false });
  });

  /** §13.4.2: the three persona slots are REQUIRED — fill all of them. */
  async function fillAllSlots(): Promise<void> {
    const inputs = Array.from(
      document.querySelectorAll<HTMLInputElement>('.slot input[type="file"]')
    );
    expect(inputs).toHaveLength(3);
    for (const input of inputs) {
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
    fireEvent.input(screen.getByLabelText(en['nt.register.slug.label']), {
      target: { value: 'ada' }
    });
    await tick();
    await fillAllSlots();
    fireEvent.click(screen.getByRole('button', { name: en['nt.register.submit'] }));
    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: en['nt.reveal.copy'] }).length).toBe(2);
    });
    // the token was auto-saved BEFORE the copy button was even offered
    expect(localStorage.getItem('notext.agentToken.a1')).toBe(TOKEN);
    // the reveal shows the token once; copying writes it to the clipboard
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
