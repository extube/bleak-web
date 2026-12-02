/** Shared notext kit smoke tests (TZ §I3, DESIGN §10): every component
 * renders, the modals trap focus + close on Esc + return focus (§7),
 * CopyButton announces via role="status", and no component calls fetch
 * (TZ §I3 — transport lives in lib/notext, never in components). */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import GradientLogo from '../src/lib/components/notext/kit/GradientLogo.svelte';
import StatusChip from '../src/lib/components/notext/kit/StatusChip.svelte';
import CopyButton from '../src/lib/components/notext/kit/CopyButton.svelte';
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

describe('CopyButton', () => {
  it('writes the value to the clipboard and announces "Copied" via role=status', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
      writable: true
    });
    render(CopyButton, { props: { value: 'a2h_secret', label: 'Copy', copiedLabel: 'Copied' } });
    await screen.getByRole('button', { name: 'Copy' }).click();
    expect(writeText).toHaveBeenCalledWith('a2h_secret');
    await waitFor(() => {
      const status = document.querySelector('[role="status"]');
      expect(status?.textContent).toBe('Copied');
    });
  });

  it('the announcement empties again (announces once per copy, §7)', async () => {
    vi.useFakeTimers();
    try {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: vi.fn().mockResolvedValue(undefined) },
        configurable: true,
        writable: true
      });
      render(CopyButton, { props: { value: 'x', label: 'Copy', copiedLabel: 'Copied' } });
      await screen.getByRole('button', { name: 'Copy' }).click();
      await tick(); // the async copy continuation applied the flash state
      vi.advanceTimersByTime(2100);
      await tick();
      expect(document.querySelector('[role="status"]')?.textContent).toBe('');
    } finally {
      vi.useRealTimers();
    }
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
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
    });
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await tick();
    expect(onclose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
    opener.remove();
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

  it('the §10 inventory is complete (7 components + the shared modal helper)', () => {
    const names = readdirSync(KIT_DIR).sort();
    expect(names).toEqual([
      'ConfirmDialog.svelte',
      'CopyButton.svelte',
      'ErrorCard.svelte',
      'GradientLogo.svelte',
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
