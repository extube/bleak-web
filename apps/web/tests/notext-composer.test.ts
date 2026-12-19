/**
 * Composer tests (TZ §8.2, DESIGN §4.3.4): Enter sends / Shift+Enter
 * newlines (IME-composition guarded), Send disabled while empty/whitespace
 * or in-flight, the attachment button is visible-DISABLED with the v1
 * tooltip (aria-disabled + title + sr-only note), the textarea keeps the
 * unsent text (the caller decides when to clear), the in-flight spinner.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import Composer from '../src/lib/components/notext/sessions/Composer.svelte';
import { setLocale } from '#lib/i18n/locale';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

// TZ §8.7 sweep: the RU dictionary is fully translated now (the mirrors are
// gone) — these suites pin the EN locale explicitly (they assert the
// DESIGN §6.2 EN copy verbatim); the RU values are audited in i18n.test.ts.
setLocale('en');

afterEach(() => {
  cleanup();
});

function setup(props: Partial<{ agentName: string; busy: boolean; onsend: (m: string) => void; value: string }> = {}) {
  const onsend = vi.fn();
  const { container } = render(Composer, {
    props: { agentName: 'ada', onsend, ...props }
  });
  const textarea = screen.getByLabelText(/Message ada/) as HTMLTextAreaElement;
  return { onsend, container, textarea };
}

describe('Composer', () => {
  it('renders the labeled textarea with the placeholder', () => {
    const { textarea } = setup();
    expect(textarea.getAttribute('placeholder')).toBe('Message ada…');
    expect(textarea.getAttribute('rows')).toBe('1');
  });

  it('Enter sends the trimmed message', async () => {
    const { onsend, textarea } = setup({ value: '  hello agent  ' });
    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(onsend).toHaveBeenCalledTimes(1);
    expect(onsend).toHaveBeenCalledWith('hello agent');
  });

  it('Shift+Enter inserts a newline (never sends)', async () => {
    const { onsend, textarea } = setup({ value: 'hello' });
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true });
    expect(onsend).not.toHaveBeenCalled();
  });

  it('Enter during IME composition never sends (the guard)', async () => {
    const { onsend, textarea } = setup({ value: 'にほんご' });
    fireEvent.keyDown(textarea, { key: 'Enter', isComposing: true });
    fireEvent.keyDown(textarea, { key: 'Enter', keyCode: 229 });
    expect(onsend).not.toHaveBeenCalled();
  });

  it('Send is disabled while empty or whitespace-only', () => {
    const empty = setup({ value: '' });
    expect((empty.container.querySelector('.send') as HTMLButtonElement).disabled).toBe(true);
    cleanup();
    const whitespace = setup({ value: '   ' });
    expect((whitespace.container.querySelector('.send') as HTMLButtonElement).disabled).toBe(true);
    // a whitespace Enter never fires onsend either
    cleanup();
    const { onsend, textarea } = setup({ value: '   ' });
    fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(onsend).not.toHaveBeenCalled();
  });

  it('in-flight: the textarea is disabled and the Send button shows the spinner', () => {
    const { container, textarea } = setup({ busy: true, value: 'pending' });
    expect(textarea.disabled).toBe(true);
    expect(container.querySelector('.send .spinner')).not.toBeNull();
  });

  it('the attachment button is visible-disabled with the v1 tooltip (aria-disabled + title + sr-only note)', () => {
    const { container } = setup();
    const attach = container.querySelector('.attach') as HTMLButtonElement;
    expect(attach.getAttribute('aria-disabled')).toBe('true');
    expect(attach.getAttribute('title')).toContain("Attachments aren't supported yet");
    // the sr-only note carries the same copy for screen readers
    const notes = [...container.querySelectorAll('.sr-only')].map((el) => el.textContent);
    expect(notes.some((text) => (text ?? '').startsWith("Attachments aren't supported yet"))).toBe(
      true
    );
  });

  it('documents Enter/Shift+Enter in the sr-only help text (aria-describedby)', () => {
    const { container, textarea } = setup();
    expect(textarea.getAttribute('aria-describedby')).toBe('nt-composer-help');
    const help = container.querySelector('#nt-composer-help');
    expect(help?.textContent).toContain('Enter sends the message');
    expect(help?.textContent).toContain('Shift+Enter inserts a new line');
  });

  it('the textarea keeps its text (the unsent text is never lost — the caller clears on success)', () => {
    // nothing in the component wipes the value on a failed send — it is
    // $bindable and only the page clears it after a successful one
    const { textarea } = setup({ value: 'message that fails' });
    expect(textarea.value).toBe('message that fails');
  });
});

/* ------------------------------------------------------------------ */
/* §17.6: the chat INPUT box stays PLAIN TEXT (owner §16.4.4) — no      */
/* markdown preview, no rendering in the field; typed markdown syntax   */
/* stays literal in the field and renders only once displayed.          */
/* ------------------------------------------------------------------ */

describe('§17.6 — the Composer stays plain text (owner §16.4.4)', () => {
  it('typed markdown syntax stays LITERAL in the textarea (no preview, no rendering in the field)', () => {
    const { textarea } = setup();
    fireEvent.input(textarea, { target: { value: '**bold** and `code` and # heading' } });
    // the value (and its rendered text content) keeps every markdown
    // character verbatim — the field renders plain text only
    expect((textarea as HTMLTextAreaElement).value).toBe('**bold** and `code` and # heading');
    expect((textarea as HTMLTextAreaElement).textContent).toBe('');
    expect(screen.queryByText('bold')).toBeNull();
  });

  it('the Composer imports NOTHING from the markdown module — the renderer is display-only (source pin)', () => {
    const src = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/sessions/Composer.svelte'),
      'utf8'
    );
    expect(src).not.toMatch(/markdown/i);
    expect(src).toMatch(/<textarea\b/);
    expect(src).not.toMatch(/\{@html/);
  });
});
