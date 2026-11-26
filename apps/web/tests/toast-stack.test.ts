/** ToastStack component tests (DESIGN §4.40.H, TZ16-05): the pop-up stack —
 * the slide-in from the top (transform/opacity only, instant under reduced
 * motion), the newest-on-top cap of 3 with the oldest collapse, the labeled
 * close button removing only its own card, the transparent inert scrim
 * dismissing ALL on a pointer press outside the cards, Escape (keyboard
 * parity), tapping a card → /notifications (H5), and the live-region roles
 * (role="status" + aria-live="polite"; the scrim aria-hidden, not focusable;
 * cards are buttons). Spawn/dismiss never move or trap focus (H9). */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { get } from 'svelte/store';
import ToastStack from '../src/lib/components/toast/ToastStack.svelte';
import {
  resetToasts,
  spawnToast,
  TOAST_TYPES,
  toasts,
  type ToastType
} from '../src/lib/stores/toastPrefs';
import { ru } from '../src/lib/i18n/ru';

vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

beforeEach(() => {
  localStorage.clear();
  resetToasts();
});

afterEach(() => {
  cleanup();
});

describe('ToastStack — spawn (H1)', () => {
  it.each(TOAST_TYPES)(
    'a spawned %s pop-up renders INSIDE the live region — the §4.40.G glyph pair, title + description, the pixel-corners card button',
    async (type: ToastType) => {
      render(ToastStack, { props: {} });
      spawnToast(type, 'Алиса', 'Добавил вас');
      await tick();
      const stack = document.querySelector('.stack');
      expect(stack?.getAttribute('role')).toBe('status');
      expect(stack?.getAttribute('aria-live')).toBe('polite');
      const card = document.querySelector(`[data-toast-type="${type}"]`);
      expect(card?.tagName).toBe('BUTTON');
      expect(card?.classList.contains('pixel-corners')).toBe(true);
      expect(card?.textContent).toContain('Алиса');
      expect(card?.textContent).toContain('Добавил вас');
      // the §4.40.G glyph pair rides the card (an svg, decorative)
      expect(card?.querySelector('svg')).toBeTruthy();
      // the spawn slide-in: transform/opacity only — the intro keyframes
      // run 200ms ease-out from translateY(-100%) (source-level §4.40.H-1)
      const source = readFileSync(
        join(WEB_ROOT, 'src/lib/components/toast/ToastStack.svelte'),
        'utf8'
      );
      expect(source).toContain('animation: toast-in 200ms ease-out');
      expect(source).toContain('transition:');
      const kfIndex = source.indexOf('@keyframes toast-in');
      expect(kfIndex).toBeGreaterThan(-1);
      const keyframes = source.slice(kfIndex, source.indexOf('@media', kfIndex));
      expect(keyframes).toContain('translateY(-100%)');
      expect(keyframes).toContain('opacity: 0');
      // reduced motion → instant (no animation, no transition)
      const motion = source.match(/@media \(prefers-reduced-motion: reduce\)\s*\{[\s\S]*?\n {2}\}/)?.[0] ?? '';
      expect(motion).toContain('.toast-card');
      expect(motion).toContain('animation: none');
    }
  );

  it('the stack renders (and stays mounted) while EMPTY — spawns announce reliably', () => {
    render(ToastStack, { props: {} });
    const stack = document.querySelector('.stack');
    expect(stack?.getAttribute('role')).toBe('status');
    expect(stack?.children.length).toBe(0);
    // no scrim while nothing is on the stack
    expect(document.querySelector('.scrim')).toBeNull();
  });
});

describe('ToastStack — the stack cap (H2)', () => {
  it('three pop-ups are visible; a 4th collapses the oldest out', async () => {
    render(ToastStack, { props: {} });
    for (const title of ['первый', 'второй', 'третий', 'четвёртый']) {
      spawnToast('handshake', title, 'Добавил вас');
      await tick();
    }
    // during the slide-up-out the oldest is still in the DOM (leaving)…
    expect(document.querySelectorAll('.toast-card').length).toBe(4);
    // …then it leaves: three pop-ups remain, newest on top
    await waitFor(() => expect(document.querySelectorAll('.toast-card').length).toBe(3));
    const titles = [...document.querySelectorAll('.toast-card .title')].map((el) => el.textContent);
    expect(titles).toEqual(['четвёртый', 'третий', 'второй']);
  });
});

describe('ToastStack — the close button (H3)', () => {
  it('removes only its own pop-up, labeled toast.close, 48px target, pixel close glyph', async () => {
    render(ToastStack, { props: {} });
    spawnToast('handshake', 'первый', 'Добавил вас');
    spawnToast('handshake', 'второй', 'Добавил вас');
    await tick();
    const closes = screen.getAllByRole('button', { name: ru['toast.close'] });
    expect(closes).toHaveLength(2);
    // 48px hit target (token var(--touch-target)), the pixel close glyph
    for (const close of closes) {
      expect(close.querySelector('svg')).toBeTruthy();
    }
    const source = readFileSync(
      join(WEB_ROOT, 'src/lib/components/toast/ToastStack.svelte'),
      'utf8'
    );
    const closeRule = source.match(/\.close\s*\{[\s\S]*?\}/)?.[0] ?? '';
    expect(closeRule).toContain('width: var(--touch-target)');
    expect(closeRule).toContain('height: var(--touch-target)');
    // the FIRST close button belongs to the newest card («второй»)
    const newest = closes[0];
    if (!newest) throw new Error('close buttons missing');
    newest.click();
    await waitFor(() => {
      const titles = [...document.querySelectorAll('.toast-card .title')].map(
        (el) => el.textContent
      );
      return expect(titles).toEqual(['первый']);
    });
  });
});

describe('ToastStack — the scrim + Escape (H4)', () => {
  it('the transparent full-viewport scrim is aria-hidden and not focusable; a pointer press outside the cards dismisses ALL', async () => {
    render(ToastStack, { props: {} });
    spawnToast('handshake', 'первый', 'Добавил вас');
    spawnToast('contact', 'Контакт от 0xa', 'telegram: @x');
    await tick();
    const scrim = document.querySelector('.scrim') as HTMLElement | null;
    expect(scrim).toBeTruthy();
    expect(scrim?.getAttribute('aria-hidden')).toBe('true');
    expect(scrim?.hasAttribute('tabindex')).toBe(false);
    const source = readFileSync(
      join(WEB_ROOT, 'src/lib/components/toast/ToastStack.svelte'),
      'utf8'
    );
    const scrimRule = source.match(/\.scrim\s*\{[\s\S]*?\}/)?.[0] ?? '';
    expect(scrimRule).toContain('position: fixed');
    expect(scrimRule).toContain('inset: 0');
    expect(scrimRule).toContain('background: transparent');
    // the press dismisses every pop-up with the slide-up-out (150ms)
    fireEvent.pointerDown(scrim as HTMLElement);
    expect(get(toasts).every((t) => t.leaving)).toBe(true);
    await waitFor(() => expect(document.querySelectorAll('.toast-card').length).toBe(0));
    await waitFor(() => expect(document.querySelector('.scrim')).toBeNull());
  });

  it('Escape dismisses all (keyboard parity); other keys do not', async () => {
    render(ToastStack, { props: {} });
    spawnToast('handshake', 'Алиса', 'Добавил вас');
    await tick();
    fireEvent.keyDown(window, { key: 'Enter' });
    await tick();
    expect(get(toasts).length).toBe(1);
    fireEvent.keyDown(window, { key: 'Escape' });
    await tick();
    expect(get(toasts).every((t) => t.leaving)).toBe(true);
    await waitFor(() => expect(document.querySelectorAll('.toast-card').length).toBe(0));
  });
});

describe('ToastStack — tapping a card (H5)', () => {
  it('navigates to /notifications (which marks seen per §4.40.G-3)', async () => {
    render(ToastStack, { props: {} });
    spawnToast('handshake', 'Алиса', 'Добавил вас');
    await tick();
    const card = screen.getAllByRole('button', { name: /Алиса/ })[0];
    if (!card) throw new Error('card missing');
    await card.click();
    const { goto } = await import('$app/navigation');
    expect(vi.mocked(goto)).toHaveBeenCalledWith('/notifications');
  });
});

describe('ToastStack — a11y (H9)', () => {
  it('cards are buttons (Enter/Space native), the close button is a sibling (never nested), focus is never moved by spawn/dismiss', async () => {
    render(ToastStack, { props: {} });
    spawnToast('handshake', 'Алиса', 'Добавил вас');
    await tick();
    const wrap = document.querySelector('.card-wrap') as HTMLElement;
    const card = wrap.querySelector('.toast-card') as HTMLButtonElement;
    const close = wrap.querySelector('.close') as HTMLButtonElement;
    expect(card.tagName).toBe('BUTTON');
    expect(close.tagName).toBe('BUTTON');
    // no button nesting — the close button is NOT inside the card button
    expect(card.contains(close)).toBe(false);
    // spawn/dismiss never move focus (no .focus() call in the component)
    const source = readFileSync(
      join(WEB_ROOT, 'src/lib/components/toast/ToastStack.svelte'),
      'utf8'
    );
    expect(source).not.toMatch(/\.focus\(/);
    // dismissal leaves focus wherever the user had it
    close.click();
    await waitFor(() => expect(document.querySelectorAll('.toast-card').length).toBe(0));
    expect(document.querySelector('.stack')).toBeTruthy();
  });

  it('the toast layer is a z-60 fixed root overlay in +layout.svelte — above scanner 50 / dialogs 40 / sheets 30-31 / TabBar 10 (§4.40.H new literal)', () => {
    const source = readFileSync(join(WEB_ROOT, 'src/routes/+layout.svelte'), 'utf8');
    expect(source).toContain('<ToastStack />');
    const layer = source.match(/\.toast-layer\s*\{[\s\S]*?\}/)?.[0] ?? '';
    expect(layer).toContain('position: fixed');
    expect(layer).toContain('top: env(safe-area-inset-top, 0px)');
    expect(layer).toContain('z-index: 60');
    expect(layer).toContain('pointer-events: none');
    // the new literal is recorded with the §4.40.H comment
    expect(source).toContain('§4.40.H');
    expect(layer).toContain('scanner (50)');
  });
});
