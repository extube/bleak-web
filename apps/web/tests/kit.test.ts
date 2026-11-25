/** Kit render tests (TZ-02): Chip, SegmentedControl, ErrorBanner, StatTile,
 * ShareContactSlide, CopyButton — @testing-library/svelte over happy-dom. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import ChipFixture from './fixtures/ChipFixture.svelte';
import SegmentedControl from '../src/lib/components/SegmentedControl.svelte';
import ErrorBanner from '../src/lib/components/ErrorBanner.svelte';
import StatTile from '../src/lib/components/StatTile.svelte';
import ShareContactSlide from '../src/lib/components/ShareContactSlide.svelte';
import { ICON_RECTS } from '../src/lib/components/icons/registry';
import CopyButton from '../src/lib/components/CopyButton.svelte';
import EmptyState from '../src/lib/components/EmptyState.svelte';
import SkeletonBlock from '../src/lib/components/SkeletonBlock.svelte';
import { ru } from '../src/lib/i18n/ru';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Chip', () => {
  it('renders the label and the variant class', () => {
    render(ChipFixture, { props: { variant: 'fill-accent', label: 'Общаемся' } });
    const chip = screen.getByText('Общаемся').closest('.chip');
    expect(chip).not.toBeNull();
    expect(chip?.classList.contains('fill-accent')).toBe(true);
  });

  it('defaults to the outline-muted variant', () => {
    render(ChipFixture, { props: { label: 'Отправлено' } });
    expect(screen.getByText('Отправлено').closest('.chip')?.classList.contains('outline-muted')).toBe(
      true
    );
  });

  it('never uses the pixel-corner clip (pills stay smooth, §4.5)', () => {
    render(ChipFixture, { props: { variant: 'outline-accent', label: 'x' } });
    expect(screen.getByText('x').closest('.chip')?.classList.contains('pixel-corners')).toBe(false);
  });
});

describe('SegmentedControl', () => {
  const options = [
    { value: 'ru', label: 'RU' },
    { value: 'en', label: 'EN' }
  ];

  it('renders a labelled radiogroup with all options', () => {
    render(SegmentedControl, {
      props: { options, value: 'ru', label: 'Язык интерфейса' }
    });
    const group = screen.getByRole('radiogroup', { name: 'Язык интерфейса' });
    expect(group).not.toBeNull();
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    expect(screen.getByRole('radio', { name: 'RU' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByRole('radio', { name: 'EN' }).getAttribute('aria-checked')).toBe('false');
  });

  it('fires onchange with the selected value', async () => {
    const onchange = vi.fn();
    render(SegmentedControl, { props: { options, value: 'ru', label: 'L', onchange } });
    const en = screen.getByRole('radio', { name: 'EN' });
    await en.click();
    expect(onchange).toHaveBeenCalledWith('en');
  });
});

describe('ErrorBanner', () => {
  it('network kind shows the §2.1 NetworkError copy', () => {
    render(ErrorBanner, { props: { kind: 'network' } });
    expect(screen.getByText(ru['common.error.network'])).toBeTruthy();
  });

  it('api kind shows the server body under the server-error title', () => {
    render(ErrorBanner, { props: { kind: 'api', message: 'room not found' } });
    expect(screen.getByText(ru['common.error.api'])).toBeTruthy();
    expect(screen.getByText('room not found')).toBeTruthy();
  });

  it('renders a Retry button when a retry handler is given', async () => {
    const onretry = vi.fn();
    render(ErrorBanner, { props: { kind: 'network', onretry } });
    const retry = screen.getByRole('button', { name: ru['common.retry'] });
    await retry.click();
    expect(onretry).toHaveBeenCalledTimes(1);
  });

  it('is announced as an alert', () => {
    render(ErrorBanner, { props: { kind: 'network' } });
    expect(screen.getByRole('alert')).toBeTruthy();
  });
});

describe('StatTile', () => {
  it('exposes the full value pair as the accessible name', () => {
    render(StatTile, { props: { value: 7, label: 'Хендшейков' } });
    const tile = screen.getByRole('img', { name: 'Хендшейков: 7' });
    expect(tile).toBeTruthy();
    expect(screen.getByText('7')).toBeTruthy();
    expect(screen.getByText('Хендшейков')).toBeTruthy();
  });
});

describe('ShareContactSlide v2 (DESIGN §4.15.A — glass pill, marquee candy trail, 85% snap)', () => {
  const base = {
    label: ru['chat.contact_share.label'],
    sharedLabel: ru['chat.contact_share.shared'],
    disabledHint: ru['chat.contact_share.locked']
  };

  // Source-level CSS assertions (§4.14.1/§4.15.A) read the component file —
  // happy-dom resolves no component CSS (same pattern as chats-page).
  const WEB_ROOT = process.cwd().endsWith(sep + 'apps' + sep + 'web')
    ? process.cwd()
    : join(process.cwd(), 'apps', 'web');
  function source(relativePath: string): string {
    return readFileSync(join(WEB_ROOT, relativePath), 'utf8');
  }

  // Behavioral drag tests stub the real §4.15.A geometry (happy-dom does
  // no layout): 288px track (padding box) / 66px thumb → maxDx
  // 288 − 66 − 8 = 214, snapPoint 0.85×214 ≈ 181.9.
  const TRACK_W = 288;
  const THUMB_W = 66;
  function stubGeometry(): void {
    const track = document.querySelector('.slide .track') as HTMLElement;
    const thumb = document.querySelector('.slide .thumb') as HTMLElement;
    Object.defineProperty(track, 'clientWidth', {
      configurable: true,
      value: TRACK_W
    });
    Object.defineProperty(thumb, 'clientWidth', {
      configurable: true,
      value: THUMB_W
    });
  }

  function pointer(
    el: Element,
    type: 'pointerdown' | 'pointermove' | 'pointerup',
    clientX: number
  ): void {
    el.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        button: 0,
        pointerId: 1,
        clientX
      })
    );
  }

  it('armed: renders the hint and completes via the thumb activation — the accessible click/Enter path is EXEMPT from the 85% rule (§4.15.A)', async () => {
    const oncomplete = vi.fn();
    render(ShareContactSlide, { props: { ...base, oncomplete } });
    stubGeometry();
    const thumb = screen.getByRole('button', { name: base.label }) as HTMLButtonElement;
    expect(thumb.disabled).toBe(false);
    // dx = 0 (far below the ~181.9px snap point) — activation completes anyway
    await thumb.click();
    await tick();
    expect(oncomplete).toHaveBeenCalledTimes(1);
    // the completion animates the thumb to the nested end (§4.15.1.1)
    expect(thumb.style.transform).toBe('translateX(214px)');
  });

  it('disabled: the thumb is inert and the hint replaces the label', async () => {
    const oncomplete = vi.fn();
    render(ShareContactSlide, { props: { ...base, disabled: true, oncomplete } });
    const slide = document.querySelector('.slide');
    expect(slide?.getAttribute('aria-disabled')).toBe('true');
    const thumb = screen.getByRole('button', { name: base.disabledHint }) as HTMLButtonElement;
    expect(thumb.disabled).toBe(true);
    await thumb.click();
    expect(oncomplete).not.toHaveBeenCalled();
  });

  it('pending: the thumb cannot be re-gripped while the request is in flight', async () => {
    const oncomplete = vi.fn();
    render(ShareContactSlide, { props: { ...base, pending: true, oncomplete } });
    const thumb = screen.getByRole('button', { name: base.label }) as HTMLButtonElement;
    expect(thumb.disabled).toBe(true);
  });

  it('shared: the done glyph + the shared copy — the thumb locks right, the terminal non-interactive state', () => {
    const oncomplete = vi.fn();
    render(ShareContactSlide, { props: { ...base, shared: true, oncomplete } });
    expect(screen.getByText(base.sharedLabel)).toBeTruthy();
    const slide = document.querySelector('.slide');
    expect(slide?.classList.contains('shared')).toBe(true);
    const thumb = screen.getByRole('button', { name: base.sharedLabel }) as HTMLButtonElement;
    expect(thumb.disabled).toBe(true);
    expect(thumb.querySelector('svg')).toBeTruthy();
  });

  it('§4.15.1.1 armed: the candy trail is an aria-hidden WRAPPING pill bound to the drag (the thumb ring + 8px + dx)', async () => {
    const oncomplete = vi.fn();
    render(ShareContactSlide, { props: { ...base, oncomplete } });
    stubGeometry();
    const candy = document.querySelector('.slide .candy') as HTMLElement;
    expect(candy).toBeTruthy();
    expect(candy.getAttribute('aria-hidden')).toBe('true');
    // at rest the fill already WRAPS the circle: the thumb's padding-box
    // diameter (height − 2 × border − ... as a CSS calc) + the two 4px rings
    expect(candy.style.width).toBe(
      'calc(var(--slide-height) - 2 * var(--slide-border-w) + 0px)'
    );
    expect(document.querySelector('.slide .confetti')).toBeNull();
    // drag to dx = 110 → the cap travels with the thumb (concentric, +110px)
    const thumb = screen.getByRole('button', { name: base.label });
    pointer(thumb, 'pointerdown', 0);
    await tick();
    pointer(thumb, 'pointermove', 110);
    await tick();
    expect(candy.style.width).toBe(
      'calc(var(--slide-height) - 2 * var(--slide-border-w) + 110px)'
    );
    // release below the snap point → spring back to the wrapping rest
    pointer(thumb, 'pointerup', 110);
    await tick();
    expect(candy.style.width).toBe(
      'calc(var(--slide-height) - 2 * var(--slide-border-w) + 0px)'
    );
    expect(oncomplete).not.toHaveBeenCalled();
  });

  it('§4.15.A: the trail renders ONLY in the armed state (disabled/pending/shared stay plain)', () => {
    render(ShareContactSlide, { props: { ...base, disabled: true } });
    expect(document.querySelector('.slide .candy')).toBeNull();
    cleanup();
    render(ShareContactSlide, { props: { ...base, pending: true } });
    expect(document.querySelector('.slide .candy')).toBeNull();
    cleanup();
    render(ShareContactSlide, { props: { ...base, shared: true } });
    expect(document.querySelector('.slide .candy')).toBeNull();
  });

  it('§4.15.A release rule: below 85% springs back, at/past 85% completes once', async () => {
    const oncomplete = vi.fn();
    render(ShareContactSlide, { props: { ...base, oncomplete } });
    stubGeometry();
    const thumb = screen.getByRole('button', { name: base.label });
    // 110px of the 214px drag range (51.4% — below the ~181.9px snap point)
    pointer(thumb, 'pointerdown', 100);
    pointer(thumb, 'pointermove', 210);
    pointer(thumb, 'pointerup', 210);
    await tick();
    expect(oncomplete).not.toHaveBeenCalled();
    expect((thumb as HTMLElement).style.transform).toBe('translateX(0px)');
    // 200px of 214px (93.5% — past the snap point) → complete, exactly once
    pointer(thumb, 'pointerdown', 100);
    pointer(thumb, 'pointermove', 300);
    pointer(thumb, 'pointerup', 300);
    await tick();
    expect(oncomplete).toHaveBeenCalledTimes(1);
    expect((thumb as HTMLElement).style.transform).toBe('translateX(214px)');
  });

  it('§4.15.A: dragging all the way to the end mid-gesture completes at once', async () => {
    const oncomplete = vi.fn();
    render(ShareContactSlide, { props: { ...base, oncomplete } });
    stubGeometry();
    const thumb = screen.getByRole('button', { name: base.label });
    pointer(thumb, 'pointerdown', 0);
    pointer(thumb, 'pointermove', 214); // dx = maxDx → immediate completion
    await tick();
    expect(oncomplete).toHaveBeenCalledTimes(1);
    expect((thumb as HTMLElement).style.transform).toBe('translateX(214px)');
    pointer(thumb, 'pointerup', 214);
    await tick();
    expect(oncomplete).toHaveBeenCalledTimes(1); // the release adds nothing
  });

  it('§4.15.1.1: the hint fades BY the center — fully gone as the thumb passes the midpoint', async () => {
    render(ShareContactSlide, { props: base });
    stubGeometry();
    const hint = document.querySelector('.slide .hint') as HTMLElement;
    const thumb = document.querySelector('.slide .thumb') as HTMLElement;
    expect(hint.style.opacity).toBe('1');
    pointer(thumb, 'pointerdown', 0);
    pointer(thumb, 'pointermove', 53.5); // a quarter of the range → opacity 0.5
    await tick();
    expect(hint.style.opacity).toBe('0.5');
    pointer(thumb, 'pointermove', 107); // the midpoint → fully faded
    await tick();
    expect(hint.style.opacity).toBe('0');
    pointer(thumb, 'pointerup', 107); // spring back → fully visible again
    await tick();
    expect(hint.style.opacity).toBe('1');
  });

  it('§4.15.A variant API: base scope by default, the sheet scope class ships', () => {
    render(ShareContactSlide, { props: base });
    let slide = document.querySelector('.slide');
    expect(slide?.classList.contains('variant-base')).toBe(true);
    expect(slide?.classList.contains('variant-sheet')).toBe(false);
    cleanup();
    render(ShareContactSlide, { props: { ...base, variant: 'sheet' } });
    slide = document.querySelector('.slide');
    expect(slide?.classList.contains('variant-sheet')).toBe(true);
    expect(slide?.classList.contains('variant-base')).toBe(false);
  });

  it('§4.15.A markup contract: the thumb glyph follows the variant — base phone, sheet arrow-right', () => {
    render(ShareContactSlide, { props: base });
    expect(
      document.querySelector('.slide .thumb')?.querySelector('svg')
    ).toBeTruthy();
    cleanup();
    render(ShareContactSlide, { props: { ...base, variant: 'sheet' } });
    expect(
      document.querySelector('.slide .thumb')?.querySelector('svg')
    ).toBeTruthy();
    const css = source('src/lib/components/ShareContactSlide.svelte');
    expect(css).toMatch(/\{:else if variant === 'sheet'\}\s*<PixelIcon name="arrow-right"/);
    expect(css).toMatch(/\{:else\}\s*<PixelIcon name="phone"/);
  });

  it('§4.15.A the phone glyph is registered with in-grid 16×16 rect data', () => {
    const rects = ICON_RECTS.phone;
    expect(rects.length).toBeGreaterThan(0);
    for (const [x, y, w, h] of rects) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + w).toBeLessThanOrEqual(16);
      expect(y + h).toBeLessThanOrEqual(16);
    }
  });

  it('§4.39.C (TZ15-02) the share + import glyphs are registered with in-grid 16×16 rect data, spanning x1..x14 / y1..y14', () => {
    // §4.38.1 construction format: rect data inside the 16×16 grid, every
    // wall a 2-cell-thick stroke, the pair centered on (7.5, 7.5)
    for (const glyph of ['share', 'import'] as const) {
      const rects = ICON_RECTS[glyph];
      expect(rects.length).toBeGreaterThan(0);
      for (const [x, y, w, h] of rects) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(x + w).toBeLessThanOrEqual(16);
        expect(y + h).toBeLessThanOrEqual(16);
        // 2-cell-weight strokes: every rect is at least 2 cells thick
        expect(Math.min(w, h)).toBeGreaterThanOrEqual(2);
      }
      // the set's span: x1..x14 / y1..y14 INCLUSIVE (the (7.5, 7.5)
      // centering) — the max exclusive coordinate is 15
      const xs: number[] = [];
      const ys: number[] = [];
      for (const [x, y, w, h] of rects) {
        xs.push(x, x + w);
        ys.push(y, y + h);
      }
      expect(Math.min(...xs)).toBe(1);
      expect(Math.max(...xs)).toBe(15);
      expect(Math.min(...ys)).toBe(1);
      expect(Math.max(...ys)).toBe(15);
    }
    // mirrored pair semantics: same tray walls, arrow heads at opposite y
    expect(ICON_RECTS.share[1]).toEqual([4, 3, 3, 2]);
    expect(ICON_RECTS.import[1]).toEqual([4, 6, 3, 2]);
  });

  it('§4.39.F (TZ15-03) the email + at glyphs are registered with in-grid 16×16 rect data (2-cell strokes)', () => {
    for (const glyph of ['email', 'at'] as const) {
      const rects = ICON_RECTS[glyph];
      expect(rects.length).toBeGreaterThan(0);
      for (const [x, y, w, h] of rects) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(x + w).toBeLessThanOrEqual(16);
        expect(y + h).toBeLessThanOrEqual(16);
        // 2-cell-weight strokes: every rect is at least 2 cells thick
        expect(Math.min(w, h)).toBeGreaterThanOrEqual(2);
      }
      const xs: number[] = [];
      const ys: number[] = [];
      for (const [x, y, w, h] of rects) {
        xs.push(x, x + w);
        ys.push(y, y + h);
      }
      // the (7.5, 7.5) centering: the max exclusive coordinate is 15 on
      // both axes for `at` (y1..y14), and on x for `email` (x1..x14)
      expect(Math.max(...xs)).toBe(15);
      if (glyph === 'at') {
        expect(Math.min(...ys)).toBe(1);
        expect(Math.max(...ys)).toBe(15);
      } else {
        expect(Math.min(...xs)).toBe(1);
      }
    }
    // the verbatim §4.39.F-5 geometry: the envelope's top wall and the
    // ring's top wall lead their rect tables
    expect(ICON_RECTS.email[0]).toEqual([1, 3, 14, 2]);
    expect(ICON_RECTS.at[0]).toEqual([5, 1, 6, 2]);
  });

  it('§4.39.G (TZ15-04) the handshake glyph is registered with in-grid 16×16 rect data (2-cell strokes)', () => {
    const rects = ICON_RECTS.handshake;
    expect(rects.length).toBeGreaterThan(0);
    for (const [x, y, w, h] of rects) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + w).toBeLessThanOrEqual(16);
      expect(y + h).toBeLessThanOrEqual(16);
      // 2-cell-weight strokes: every rect is at least 2 cells thick
      expect(Math.min(w, h)).toBeGreaterThanOrEqual(2);
    }
    const xs: number[] = [];
    const ys: number[] = [];
    for (const [x, y, w, h] of rects) {
      xs.push(x, x + w);
      ys.push(y, y + h);
    }
    // the (7.5, 7.5) centering on x: the set spans x1..x14 — the max
    // exclusive coordinate is 15, the min is 1
    expect(Math.min(...xs)).toBe(1);
    expect(Math.max(...xs)).toBe(15);
    // the verbatim §4.39.G-3 geometry: the left arm's upper run leads the
    // rect table, the right grip step closes it
    expect(ICON_RECTS.handshake[0]).toEqual([1, 4, 4, 2]);
    expect(ICON_RECTS.handshake[8]).toEqual([8, 8, 2, 2]);
  });

  it('§4.14.1 confetti: an already-shared mount never replays (keyed to gesture → shared)', () => {
    render(ShareContactSlide, { props: { ...base, shared: true } });
    expect(document.querySelector('.slide .confetti')).toBeNull();
  });

  it('§4.15.A/§4.15.1.1 CSS contract: the glass pill — 76px base track at min(100%, 288px), the sheet track at the full modal-relative width and a literal 64px, blur backdrop, token surfaces', () => {
    const css = source('src/lib/components/ShareContactSlide.svelte');
    // geometry: the ~3.8:1 base pill (288 / 76) at full radius
    expect(css).toMatch(/--slide-height:\s*76px/);
    expect(css).toMatch(/width:\s*min\(100%,\s*288px\)/);
    expect(css).toMatch(/border-radius:\s*var\(--radius-pill\)/);
    // §4.15.1.1 sheet geometry: the track spans the FULL content column
    // (the modal-relative width, aligned with the checklist/summary text
    // edges) at a literal 64px height, and the border width is a token
    expect(css).toMatch(/\.variant-sheet \.track\s*\{[^}]*width:\s*100%/);
    expect(css).toMatch(/\.variant-sheet \.track\s*\{[^}]*--slide-height:\s*64px/);
    expect(css).toMatch(/--slide-border-w:\s*1px/);
    expect(css).toMatch(/\.variant-sheet \.track\s*\{[^}]*--slide-border-w:\s*2px/);
    // glassmorphism: the -webkit- prefixed twin ships with the standard
    expect(css).toMatch(/backdrop-filter:\s*blur\(12px\)/);
    expect(css).toMatch(/-webkit-backdrop-filter:\s*blur\(12px\)/);
    // translucent token surfaces — color-mix over existing tokens only
    expect(css).toMatch(
      /--slide-track-bg:\s*color-mix\(in srgb, var\(--color-bg\) 45%, transparent\)/
    );
    expect(css).toMatch(
      /--slide-track-border:\s*color-mix\(in srgb, var\(--color-text\) 18%, transparent\)/
    );
    // no raw hex anywhere — token discipline (§4.1)
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it('§4.15.A/§4.15.1.1 CSS contract: the thumb is the padding-box − 8px circle with the green phone ink', () => {
    const css = source('src/lib/components/ShareContactSlide.svelte');
    expect(css).toMatch(/--slide-thumb:\s*var\(--color-text\)/);
    expect(css).toMatch(/--slide-thumb-ink:\s*var\(--color-check-green\)/);
    // the invariant (§4.15.1.1): thumb = the track's PADDING-BOX height −
    // 8px (border-agnostic via the border-width token) — the wrapping
    // fill's concentric cap keeps a uniform 4px ring around the circle
    expect(css).toMatch(
      /\.thumb\s*\{[\s\S]*?width:\s*calc\(var\(--slide-height\) - 2 \* var\(--slide-border-w\) - 8px\)/
    );
    expect(css).toMatch(
      /\.thumb\s*\{[\s\S]*?height:\s*calc\(var\(--slide-height\) - 2 \* var\(--slide-border-w\) - 8px\)/
    );
    // clientWidth is pinned to the CSS width (the drag math reads it)
    expect(css).toMatch(/\.thumb\s*\{[\s\S]*?padding:\s*0/);
  });

  it('§4.15.A/§4.15.1.1 CSS contract: candy trail — the WRAPPING pill cap at the full radius, 12px token stripes, the seamless 33.941px marquee loop, transform-only', () => {
    const css = source('src/lib/components/ShareContactSlide.svelte');
    // WIDER + brighter than the §4.14.1 band: full-opacity 12px stripes,
    // red-white candy via the internal tokens (never raw hex)
    expect(css).toMatch(
      /repeating-linear-gradient\(\s*45deg,\s*var\(--slide-stripe-a\)\s+0\s+12px,\s*var\(--slide-stripe-b\)\s+12px\s+24px\s*\)/
    );
    // the striped container is a rounded WRAPPING pill (no flat edge):
    // full pill radius on the fill itself, overflow-clipped to it
    expect(css).toMatch(/\.candy\s*\{[^}]*overflow:\s*hidden/);
    expect(css).toMatch(/\.candy\s*\{[^}]*border-radius:\s*var\(--radius-pill\)/);
    // the fill is bound to the drag: width = the thumb's padding-box
    // diameter + the two 4px rings + dx (the cap hugs the thumb's edge)
    expect(css).toMatch(
      /style:width="calc\(var\(--slide-height\) - 2 \* var\(--slide-border-w\) \+ \{dx\}px\)"/
    );
    // seamless loop: the 24px stripe period ÷ sin45° ≈ 33.941px horizontal
    // shift, 1.1s linear infinite, transform-only (§4.6)
    expect(css).toMatch(/@keyframes candy-move\s*\{[^}]*translateX\(0\)/);
    expect(css).toMatch(
      /@keyframes candy-move\s*\{[\s\S]*?translateX\(-33\.941px\)/
    );
    expect(css).toMatch(/animation:\s*candy-move\s+1\.1s\s+linear\s+infinite/);
    expect(css).not.toMatch(/background-position:/);
    // no standalone filter animation (the glass blur is backdrop-filter)
    expect(css).not.toMatch(/(?<!-)filter:/);
  });

  it('§4.15.A/§4.15.1.1 CSS contract: the hint fades inline (by the center) and carries the 2.4s transform-only shimmer', () => {
    const css = source('src/lib/components/ShareContactSlide.svelte');
    // the fade is the inline opacity binding through hintFade (1 − 2×progress:
    // fully gone as the thumb passes the midpoint, §4.15.1.1)
    expect(css).toMatch(/style:opacity=\{`\$\{armed \? 1 - hintFade : 1\}`\}/);
    expect(css).toMatch(/const hintFade = \$derived\(Math\.min\(progress \* 2, 1\)\)/);
    // the sheen sweeps the hint text only while armed, transform-only
    expect(css).toMatch(/\.armed \.hint::after/);
    expect(css).toMatch(/animation:\s*hint-sheen\s+2\.4s\s+linear\s+infinite/);
    expect(css).toMatch(/@keyframes hint-sheen\s*\{[^}]*translateX/);
    expect(css).not.toMatch(/prefers-reduced-motion/);
  });

  it('§4.15.1.1 CSS contract: the wrapping geometry — centered placeholder, fill > text > thumb, nested completion', () => {
    const css = source('src/lib/components/ShareContactSlide.svelte');
    // the placeholder is STRICTLY centered (both axes) in the full track
    expect(css).toMatch(/\.track\s*\{[^}]*display:\s*flex/);
    expect(css).toMatch(/\.track\s*\{[^}]*align-items:\s*center/);
    expect(css).toMatch(/\.hint\s*\{[^}]*text-align:\s*center/);
    // z-order: the hint paints BELOW the candy fill, the thumb on top of
    // the fill — positioned siblings, so DOM order is the paint order
    expect(css).toMatch(
      /<span class="hint"[\s\S]*?class="candy"[\s\S]*?class="thumb"/
    );
    // the completed thumb nests at the uniform 4px margin (instant swap)
    expect(css).toMatch(/\.shared \.thumb\s*\{[^}]*right:\s*var\(--slide-pad\)/);
    expect(css).toMatch(/\.shared \.thumb\s*\{[^}]*transition:\s*none/);
    // the drag range ends at the mirrored 4px padding edge (nesting)
    expect(css).toMatch(/Math\.max\(track - thumb - 8, 0\)/);
  });

  it('§4.15.1.1 layering: the fill paints ABOVE the placeholder and the thumb ABOVE the fill (DOM order)', () => {
    render(ShareContactSlide, { props: base });
    const hint = document.querySelector('.slide .hint') as HTMLElement;
    const candy = document.querySelector('.slide .candy') as HTMLElement;
    const thumb = document.querySelector('.slide .thumb') as HTMLElement;
    // all three are positioned — DOM order is the paint order:
    // the hint precedes the candy, the candy precedes the thumb
    expect(
      candy.compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_PRECEDING
    ).toBeTruthy();
    expect(
      thumb.compareDocumentPosition(candy) &
        Node.DOCUMENT_POSITION_PRECEDING
    ).toBeTruthy();
  });

  it('§4.15.A CSS contract: the 85% snap / spring-back transitions', () => {
    const css = source('src/lib/components/ShareContactSlide.svelte');
    // default release = the 160ms ease-out completion snap
    expect(css).toMatch(/transition:\s*transform\s+160ms\s+ease-out/);
    // below the snap point: the 240ms light-overshoot spring on the thumb
    expect(css).toMatch(
      /transition:\s*transform\s+240ms\s+cubic-bezier\(0\.34, 1\.56, 0\.64, 1\)/
    );
    // the trail mirrors the same release pair
    expect(css).toMatch(/transition:\s*width\s+160ms\s+ease-out/);
    expect(css).toMatch(
      /transition:\s*width\s+240ms\s+cubic-bezier\(0\.34, 1\.56, 0\.64, 1\)/
    );
  });

  it('§4.14.1 CSS contract: confetti falls from the top in the Deepa family, transform/opacity only', () => {
    const css = source('src/lib/components/ShareContactSlide.svelte');
    // varied colors — all five Deepa tokens are flake fills
    for (let n = 1; n <= 5; n += 1) {
      expect(css).toMatch(
        new RegExp(`\\.flake\\.deepa-${n}\\s*\\{[^}]*var\\(--color-deepa-${n}\\)`)
      );
    }
    // the fall is translate/rotate/opacity only (§4.6); the container is
    // pointer-transparent decoration anchored to the container's top
    expect(css).toMatch(/@keyframes confetti-fall\s*\{[\s\S]*translate\(var\(--flake-x\)/);
    expect(css).toMatch(/\.confetti\s*\{[^}]*pointer-events:\s*none/);
    // no standalone filter animation — the glass backdrop-filter is the
    // only `filter` in the file (negative lookbehind over `backdrop-`)
    expect(css).not.toMatch(/(?<!-)filter:/);
    // reduced-motion: no local override — the base.css catch-all governs
    expect(css).not.toMatch(/prefers-reduced-motion/);
  });
});

describe('CopyButton', () => {
  it('shows the copy label, then the transient copied feedback', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true
    });
    render(CopyButton, { props: { value: '123456' } });
    const button = screen.getByRole('button', { name: ru['common.copy'] });
    await button.click();
    await tick();
    expect(writeText).toHaveBeenCalledWith('123456');
    expect(screen.getByRole('button', { name: ru['common.copied'] })).toBeTruthy();
    await vi.advanceTimersByTimeAsync(2100);
    await tick();
    expect(screen.getByRole('button', { name: ru['common.copy'] })).toBeTruthy();
    vi.useRealTimers();
  });
});

describe('EmptyState', () => {
  it('renders message and an optional CTA', () => {
    render(EmptyState, { props: { message: ru['people.empty'] } });
    expect(screen.getByText(ru['people.empty'])).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
  });
});

describe('SkeletonBlock', () => {
  it('renders an aria-hidden skeleton with the pixel-corner clip', () => {
    const { container } = render(SkeletonBlock, { props: {} });
    const block = container.querySelector('.skeleton');
    expect(block).toBeTruthy();
    expect(block?.getAttribute('aria-hidden')).toBe('true');
    expect(block?.classList.contains('pixel-corners')).toBe(true);
  });
});
