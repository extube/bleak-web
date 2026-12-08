/** Shared notext kit smoke tests (TZ §I3, DESIGN §10): every component
 * renders, the modals trap focus + close on Esc + return focus (§7),
 * IconCopyButton announces via role="status", and no component calls fetch
 * (TZ §I3 — transport lives in lib/notext, never in components). */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import GradientLogo from '../src/lib/components/notext/kit/GradientLogo.svelte';
import StatusChip from '../src/lib/components/notext/kit/StatusChip.svelte';
import IconCopyButton from '../src/lib/components/notext/kit/IconCopyButton.svelte';
import MaskedToken from '../src/lib/components/notext/kit/MaskedToken.svelte';
import ConfirmDialog from '../src/lib/components/notext/kit/ConfirmDialog.svelte';
import JsonModal from '../src/lib/components/notext/kit/JsonModal.svelte';
import ErrorCard from '../src/lib/components/notext/kit/ErrorCard.svelte';
import ProductChangedNotice from '../src/lib/components/notext/ProductChangedNotice.svelte';
import { setLocale } from '#lib/i18n/locale';
vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');
const KIT_DIR = join(WEB_ROOT, 'src/lib/components/notext/kit');

afterEach(() => {
  cleanup();
});

describe('GradientLogo', () => {
  it('renders an svg, decorative by default (aria-hidden)', () => {
    render(GradientLogo);
    const svg = document.querySelector('svg.logo');
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
  });

  it('with a label it is an announced img of the given size', () => {
    render(GradientLogo, { props: { size: 48, label: 'notext' } });
    const svg = document.querySelector('svg.logo');
    expect(svg?.getAttribute('role')).toBe('img');
    expect(svg?.getAttribute('aria-label')).toBe('notext');
    expect(svg?.getAttribute('width')).toBe('48');
  });
});

describe('StatusChip', () => {
  it('pairs the dot (aria-hidden) with the text label — never color alone', () => {
    render(StatusChip, { props: { status: 'active', label: 'Active' } });
    expect(screen.getByText('Active')).toBeTruthy();
    const dot = document.querySelector('.chip .dot');
    expect(dot?.getAttribute('aria-hidden')).toBe('true');
  });

  it('carries the status-driven dot color (token-driven, never color alone)', () => {
    render(StatusChip, { props: { status: 'suspended', label: 'Suspended' } });
    const dot = document.querySelector<HTMLElement>('.chip .dot');
    expect(dot?.getAttribute('style')).toContain('var(--warning)');
  });
});

describe('MaskedToken', () => {
  it('renders the masked text with the masked aria-label (never the raw value announced)', () => {
    render(MaskedToken, { props: { masked: 'a2h_akd9…' } });
    const el = screen.getByText('a2h_akd9…');
    expect(el.getAttribute('aria-label')).toBe('Agent token (masked)');
  });
});

describe('ConfirmDialog (notext kit)', () => {
  const PROPS = {
    title: 'Delete agent',
    body: 'The agent and its A2A history are removed for good.',
    confirmLabel: 'Delete',
    cancelLabel: 'Cancel'
  };

  it('renders nothing while closed; opens as a modal dialog', () => {
    render(ConfirmDialog, { props: { ...PROPS, open: false } });
    expect(screen.queryByRole('dialog')).toBeNull();
    cleanup();
    render(ConfirmDialog, { props: { ...PROPS, open: true } });
    expect(screen.getByRole('dialog', { name: PROPS.title }).getAttribute('aria-modal')).toBe(
      'true'
    );
  });

  it('moves focus in, traps Tab, closes on Esc and returns focus to the opener (§7)', async () => {
    const opener = document.createElement('button');
    opener.textContent = 'opener';
    document.body.appendChild(opener);
    opener.focus();
    expect(document.activeElement).toBe(opener);

    const oncancel = vi.fn();
    render(ConfirmDialog, { props: { ...PROPS, open: true, oncancel } });
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    // focus moves into the dialog on open (the first focusable)
    await waitFor(() => {
      expect(document.activeElement).toBe(cancel);
    });

    // Shift+Tab from the first focusable wraps to the last (the trap)
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Delete' }));

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await tick();
    expect(oncancel).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener); // focus returned
    opener.remove();
  });

  it('confirm fires the callback and closes', async () => {
    const onconfirm = vi.fn();
    render(ConfirmDialog, { props: { ...PROPS, open: true, onconfirm } });
    await screen.getByRole('button', { name: 'Delete' }).click();
    expect(onconfirm).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('JsonModal', () => {
  it('renders the pretty-printed value in a modal dialog', async () => {
    render(JsonModal, {
      props: { open: true, title: 'Agent Card', value: { slug: 'ada' }, closeLabel: 'Close' }
    });
    const dialog = screen.getByRole('dialog', { name: 'Agent Card' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    await waitFor(() => {
      expect(document.querySelector('.json')?.textContent).toContain('"slug": "ada"');
    });
  });

  it('Esc closes (onclose) and focus returns to the opener', async () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    const onclose = vi.fn();
    render(JsonModal, { props: { open: true, title: 'JSON', value: {}, closeLabel: 'Close', onclose } });
    const dialog = screen.getByRole('dialog');
    // §13.1.4: the dialog now also carries the bottom-right copy icon —
    // focus moves into the dialog (its first focusable button), then Esc
    // closes and focus returns to the opener
    await waitFor(() => {
      const buttons = Array.from(dialog.querySelectorAll('button'));
      expect(buttons.length).toBeGreaterThan(0);
      expect(buttons.includes(document.activeElement as HTMLButtonElement)).toBe(true);
    });
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await tick();
    expect(onclose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });

  it('§13.1.4: the copy icon copies the pretty-printed JSON (bottom-right of the block)', async () => {
    setLocale('en'); // the modal derives its labels from the locale store
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
      writable: true
    });
    render(JsonModal, {
      props: { open: true, title: 'Agent Card', value: { slug: 'ada' }, closeLabel: 'Close' }
    });
    const dialog = screen.getByRole('dialog');
    const pre = dialog.querySelector('pre');
    expect(pre?.classList.contains('json')).toBe(true);
    // §17.1: the icon lives in the wrapper's copy-slot, NOT inside the pre
    expect(pre?.querySelector('button')).toBeFalsy();
    const slot = dialog.querySelector('.code-wrap > .copy-slot');
    expect(slot?.querySelector('button')).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    expect(writeText).toHaveBeenCalledWith('{\n  "slug": "ada"\n}');
  });

  it('§17.1: the scrollable pre is an INNER element of a non-scrolling wrapper; the icon pins to the wrapper (structure pin — happy-dom runs no layout)', () => {
    render(JsonModal, {
      props: { open: true, title: 'JSON', value: { slug: 'ada' }, closeLabel: 'Close' }
    });
    const dialog = screen.getByRole('dialog');
    const wrap = dialog.querySelector('.code-wrap');
    expect(wrap).toBeTruthy();
    // the pre is the wrapper's first child; the copy slot its LAST child —
    // the slot is a SIBLING of the pre (never inside it), so the icon
    // cannot travel with the scrolled content
    const pre = wrap?.querySelector(':scope > pre.json');
    const slot = wrap?.querySelector(':scope > span.copy-slot');
    expect(pre).toBeTruthy();
    expect(slot).toBeTruthy();
    expect(slot?.querySelector('button')).toBeTruthy();
    expect(pre?.contains(slot ?? null)).toBe(false);
    // tab order after the pre: the icon's button follows the pre in DOM
    const preEl = pre as HTMLElement;
    const slotEl = slot as HTMLElement;
    expect(preEl.compareDocumentPosition(slotEl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('§17.1 CSS pins (source pins — happy-dom cannot compute scoped styles): the wrapper is relative and never a scroll container; the pre keeps max-height 50vh + overflow auto with NO 40px reservation; the slot is absolute bottom-right with z-index 1', () => {
    const src = readFileSync(join(KIT_DIR, 'JsonModal.svelte'), 'utf8');
    const wrap = src.match(/\.code-wrap\s*\{[^}]*\}/)?.[0] ?? '';
    expect(wrap).toMatch(/position:\s*relative/);
    expect(wrap).not.toMatch(/overflow/); // the wrapper NEVER scrolls
    const pre = src.match(/\.json\s*\{[^}]*\}/)?.[0] ?? '';
    expect(pre).toMatch(/max-height:\s*50vh/);
    expect(pre).toMatch(/overflow:\s*auto/);
    expect(pre).toMatch(/white-space:\s*pre-wrap/);
    expect(pre).toMatch(/word-break:\s*break-word/);
    expect(pre).not.toMatch(/position:\s*relative/); // the pre is NOT the anchor anymore
    expect(pre).not.toMatch(/padding-bottom:\s*40px/); // the §16.1 reservation is deleted
    const slot = src.match(/\.copy-slot\s*\{[^}]*\}/)?.[0] ?? '';
    expect(slot).toMatch(/position:\s*absolute/);
    expect(slot).toMatch(/right:\s*var\(--nt-space-2\)/);
    expect(slot).toMatch(/bottom:\s*var\(--nt-space-2\)/);
    expect(slot).toMatch(/z-index:\s*1/);
  });
});

describe('IconCopyButton (DESIGN §13.0)', () => {
  it('copies the value and announces via role=status; the title carries the tooltip label', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
      writable: true
    });
    render(IconCopyButton, { props: { value: 'a2h_secret', label: 'Copy', copiedLabel: 'Copied' } });
    const button = screen.getByRole('button', { name: 'Copy' });
    expect(button.getAttribute('title')).toBe('Copy');
    expect(button.getAttribute('aria-label')).toBe('Copy');
    await button.click();
    expect(writeText).toHaveBeenCalledWith('a2h_secret');
    await waitFor(() => {
      const status = document.querySelector('[role="status"]');
      expect(status?.textContent).toBe('Copied');
    });
    // the icon swapped to the green check state while copied
    expect(button.classList.contains('copied')).toBe(true);
  });

  it('the flash empties after ~1.5 s (announces once per copy, §7)', async () => {
    vi.useFakeTimers();
    try {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: vi.fn().mockResolvedValue(undefined) },
        configurable: true,
        writable: true
      });
      render(IconCopyButton, { props: { value: 'x', label: 'Copy', copiedLabel: 'Copied' } });
      await screen.getByRole('button', { name: 'Copy' }).click();
      await tick();
      vi.advanceTimersByTime(1600);
      await tick();
      expect(document.querySelector('[role="status"]')?.textContent).toBe('');
    } finally {
      vi.useRealTimers();
    }
  });

  it('a blocked clipboard fails silently (no announce)', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
      configurable: true,
      writable: true
    });
    render(IconCopyButton, { props: { value: 'x', label: 'Copy', copiedLabel: 'Copied' } });
    await screen.getByRole('button', { name: 'Copy' }).click();
    await tick();
    expect(document.querySelector('[role="status"]')?.textContent).toBe('');
  });

  it('NO Clipboard API (plain-HTTP insecure context — the 2026-12-08 iPad/iPhone bug): the iOS-hardened execCommand fallback runs and a successful copy announces', async () => {
    // happy-dom has a NATIVE clipboard — shadow it with an own undefined
    // property: insecure contexts have NO usable navigator.clipboard at
    // all (the exact device-smoke condition).
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
      writable: true
    });
    // happy-dom has no execCommand at all — define it; the mock captures
    // the fallback textarea's value AT CALL TIME (the helper removes the
    // textarea before returning).
    let copiedValue: string | null = null;
    Object.defineProperty(document, 'execCommand', {
      value: vi.fn(() => {
        copiedValue = document.querySelector('textarea')?.value ?? null;
        return true;
      }),
      configurable: true,
      writable: true
    });
    try {
      render(IconCopyButton, { props: { value: 'x', label: 'Copy', copiedLabel: 'Copied' } });
      await screen.getByRole('button', { name: 'Copy' }).click();
      await waitFor(() => {
        expect(document.querySelector('[role="status"]')?.textContent).toBe('Copied');
      });
      // The fallback copied THE VALUE through the off-screen textarea.
      expect(copiedValue).toBe('x');
    } finally {
      Reflect.deleteProperty(document, 'execCommand');
    }
  });

  it('the fallback failing (execCommand unavailable/false) stays silent — no announce', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
      writable: true
    });
    // execCommand exists but fails (false).
    Object.defineProperty(document, 'execCommand', {
      value: vi.fn().mockReturnValue(false),
      configurable: true,
      writable: true
    });
    try {
      render(IconCopyButton, { props: { value: 'x', label: 'Copy', copiedLabel: 'Copied' } });
      await screen.getByRole('button', { name: 'Copy' }).click();
      await tick();
      expect(document.querySelector('[role="status"]')?.textContent).toBe('');
    } finally {
      Reflect.deleteProperty(document, 'execCommand');
    }
  });

  it('defaults the labels to the nt.common.copy / nt.settings.copied keys', () => {
    setLocale('en');
    render(IconCopyButton, { props: { value: 'x' } });
    expect(screen.getByRole('button', { name: 'Copy' })).toBeTruthy();
  });
});

describe('ErrorCard', () => {
  it('announces via role=alert with the message and the tertiary code', () => {
    render(ErrorCard, { props: { message: "Can't reach the hub.", code: 'network' } });
    const card = screen.getByRole('alert');
    expect(card.textContent).toContain("Can't reach the hub.");
    expect(document.querySelector('.code')?.textContent).toBe('network');
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows the Retry button when a label + handler are given', async () => {
    const onretry = vi.fn();
    render(ErrorCard, {
      props: { message: 'boom', retryLabel: 'Retry', onretry }
    });
    await screen.getByRole('button', { name: 'Retry' }).click();
    expect(onretry).toHaveBeenCalledTimes(1);
  });
});

describe('ProductChangedNotice (the gate notice, TZ §I2)', () => {
  it('renders the nt.gate.* copy and links back to the new landing (EN locale pinned — the RU dictionary is translated now, §8.7)', () => {
    setLocale('en');
    render(ProductChangedNotice);
    expect(screen.getByRole('heading', { name: 'This product has changed.' })).toBeTruthy();
    const link = screen.getByRole('link', { name: 'Go to the new notext.' });
    expect(link.getAttribute('href')).toBe('/');
  });
});

/* ------------------------------------------------------------------ */
/* Kit invariants (TZ §I3/§I7): no fetch in components; the kit exists */
/* in the §10 inventory shape.                                        */
/* ------------------------------------------------------------------ */

describe('kit invariants', () => {
  const KIT_FILES = readdirSync(KIT_DIR).map((f) => join(KIT_DIR, f));

  it('the §10 inventory + the §13.0 addition − the §18.1 deletion is complete (7 components + the shared modal helper)', () => {
    const names = readdirSync(KIT_DIR).sort();
    expect(names).toEqual([
      'ConfirmDialog.svelte',
      'ErrorCard.svelte',
      'GradientLogo.svelte',
      'IconCopyButton.svelte',
      'JsonModal.svelte',
      'MaskedToken.svelte',
      'StatusChip.svelte',
      'modal.ts'
    ]);
  });

  it('no component calls fetch (transport lives in lib/notext — TZ §I3)', () => {
    const offenders = KIT_FILES.map((f) => ({
      file: relative(WEB_ROOT, f),
      src: readFileSync(f, 'utf8')
        // comments are prose — stripped, same pattern as the sweep test
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .split('\n')
        .filter((line) => !line.trim().startsWith('//'))
        .join('\n')
    })).filter(({ src }) => /\bfetch\s*\(/.test(src) || /fetchImpl/.test(src));
    expect(offenders.map((o) => o.file)).toEqual([]);
  });
});
