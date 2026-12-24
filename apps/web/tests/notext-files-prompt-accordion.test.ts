/**
 * FilesPromptAccordion tests (the owner request 2026-12-23 + the restyle
 * per the owner's reference-accordion-1.jpg): the /record "Agent files"
 * AI prompt helper. Pinned here: the collapsed-by-default state
 * (aria-expanded=false + the inert body), the header toggle (the chevron
 * square's aria state flips, the body becomes reachable), the VERBATIM
 * prompt text rendering (the EN value must never change), the hardened
 * clipboard copy (API path + the execCommand fallback) and the 2 s green
 * copied flash (check icon + the nt.register.files.accordion.copied
 * label). The component never fetches and never persists (TZ §I3).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent } from '@testing-library/svelte';
import { tick } from 'svelte';

import FilesPromptAccordion from '../src/lib/components/notext/register/FilesPromptAccordion.svelte';
import { en } from '../src/lib/i18n/en';
import { setLocale } from '#lib/i18n/locale';

setLocale('en');

const PROMPT = en['nt.register.files.accordion.prompt'];
const TITLE = en['nt.register.files.accordion.title'];

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  delete (document as unknown as Record<string, unknown>).execCommand;
});

/** The header toggle (aria-expanded carries the state). */
function header(): HTMLButtonElement {
  return screen.getByRole('button', { name: TITLE }) as HTMLButtonElement;
}

/** The copy button (its accessible name flips to the copied label). */
function copyButton(): HTMLButtonElement {
  return screen.getByRole('button', {
    name: en['nt.register.files.accordion.copy']
  }) as HTMLButtonElement;
}

/** The prompt <pre> — its textContent IS the verbatim dictionary value. */
function promptPre(): HTMLElement {
  const pre = document.querySelector('pre.prompt');
  if (!pre) throw new Error('the prompt <pre> is not rendered');
  return pre as HTMLElement;
}

describe('FilesPromptAccordion — the restyled dark card (reference-accordion-1.jpg)', () => {
  it('collapsed by default: aria-expanded=false and the body is inert (the content stays out of reach)', () => {
    render(FilesPromptAccordion);
    expect(header().getAttribute('aria-expanded')).toBe('false');
    const body = document.getElementById('nt-files-prompt-body');
    expect(body).not.toBeNull();
    expect(body?.hasAttribute('inert')).toBe(true);
  });

  it('the header toggle opens the card: aria-expanded=true, the body is reachable, the prompt renders VERBATIM; a second click closes again', async () => {
    const { container } = render(FilesPromptAccordion);
    fireEvent.click(header());
    await tick();
    expect(header().getAttribute('aria-expanded')).toBe('true');
    const body = document.getElementById('nt-files-prompt-body');
    expect(body?.hasAttribute('inert')).toBe(false);
    // the exact verbatim EN prompt (never changed)
    expect(promptPre().textContent).toBe(PROMPT);
    // the chevron square carries the open class (the 180° rotation hook)
    expect(container.querySelector('svg.chev.open')).not.toBeNull();
    fireEvent.click(header());
    await tick();
    expect(header().getAttribute('aria-expanded')).toBe('false');
  });

  it('defaultOpen=true renders the card already expanded', async () => {
    render(FilesPromptAccordion, { props: { defaultOpen: true } });
    await tick();
    expect(header().getAttribute('aria-expanded')).toBe('true');
    expect(promptPre().textContent).toBe(PROMPT);
  });

  it('the copy button: the Clipboard API path writes the prompt and flips to the green copied state for 2 s, then back', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true
    });
    render(FilesPromptAccordion, { props: { defaultOpen: true } });
    await tick();
    const button = copyButton();
    fireEvent.click(button);
    await tick();
    expect(writeText).toHaveBeenCalledWith(PROMPT);
    // the copied label + the green state class
    const copied = screen.getByText(en['nt.register.files.accordion.copied']);
    expect(copied).toBeTruthy();
    expect(document.querySelector('button.copy.copied')).not.toBeNull();
    // exactly 2 s — then the button reverts
    await vi.advanceTimersByTimeAsync(2000);
    expect(screen.getByText(en['nt.register.files.accordion.copy'])).toBeTruthy();
    expect(document.querySelector('button.copy.copied')).toBeNull();
  });

  it('the execCommand fallback: no Clipboard API → the sync fallback runs and the copied state still shows', async () => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    const execSpy = vi.fn(() => true);
    (document as unknown as Record<string, unknown>).execCommand = execSpy;
    render(FilesPromptAccordion, { props: { defaultOpen: true } });
    await tick();
    fireEvent.click(copyButton());
    await tick();
    expect(execSpy).toHaveBeenCalledWith('copy');
    expect(screen.getByText(en['nt.register.files.accordion.copied'])).toBeTruthy();
  });

  it('a FAILED clipboard write stays silent (no copied flash — the CopyButton rule)', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true
    });
    render(FilesPromptAccordion, { props: { defaultOpen: true } });
    await tick();
    fireEvent.click(copyButton());
    await tick();
    expect(screen.queryByText(en['nt.register.files.accordion.copied'])).toBeNull();
    expect(screen.getByText(en['nt.register.files.accordion.copy'])).toBeTruthy();
  });
});
