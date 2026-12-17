/**
 * /harness/intro page (DESIGN §22.7) + the §22.11 DISABLE state (owner §12.z /
 * Concept §23): the intro flow is turned OFF — the pass-8 layout-boot
 * introSeen redirect is REMOVED (no navigation to /harness/intro ever fires
 * on harness open or registration; the flag drives nothing) and the route is
 * UNREACHABLE (any direct visit redirects 307 → /harness through the
 * +page.ts stub). The intro code itself stays INERT for the future rebuild:
 * the page is still tested here (the 3 INTERACTIVE steps — chips → live
 * agent brief; the A2A match demo; the typewriter mock composer + mock
 * reply), the 3px progressbar, the skip button FIRST in tab order from
 * step 1, the hand-rolled CSS confetti/fireworks finale ("Start chatting" →
 * /harness), keyboard accessibility (focus-to-heading on step changes), the
 * ZERO network-call contract (a fetch spy) and the 24 nt.intro.* keys (inert
 * copy, parity green). Pass-5 scroll guard pinned at source level (no
 * page-level scroll surprises — the pane stays the scroll container). The
 * notext transport is a controllable fake client.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, sep } from 'node:path';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

const { calls, fetchFake, pageMock, gotoMock, fetchSpy } = vi.hoisted(() => {
  const state = {
    meStatus: 200 as number,
    me: {
      user: { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' },
      agents: [{ id: 'a1', slug: 'ada', name: 'Ada' }]
    },
    healthStatus: 200 as number
  };
  const calls: Array<{ method: string; path: string }> = [];
  const respond = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const fetchFake = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const path = String(input).replace(/^https?:\/\/[^/]+/, '');
    const method = (init?.method ?? 'GET').toUpperCase();
    calls.push({ method, path });
    if (path === '/api/me' && method === 'GET') {
      if (state.meStatus !== 200) {
        return respond(401, { error: { code: 'unauthorized', message: 'login required' } });
      }
      return respond(200, state.me);
    }
    if (path === '/api/health' && method === 'GET') {
      if (state.healthStatus !== 200) throw new Error('network down');
      return respond(200, { status: 'ok', service: 'x', time: '', sqlite: 'ok', llm: { state: 'ok' } });
    }
    if (/^\/api\/agents\/a1\/chats$/.test(path) && method === 'GET') {
      return respond(200, { chats: [] });
    }
    return respond(404, { error: { code: 'not_found', message: 'unmocked' } });
  };
  return {
    state,
    calls,
    fetchFake,
    pageMock: { url: new URL('http://localhost/harness') },
    gotoMock: vi.fn(),
    fetchSpy: vi.fn()
  };
});

vi.mock('$app/state', () => ({ page: pageMock }));
vi.mock('$app/navigation', () => ({ goto: gotoMock, replaceState: vi.fn() }));
vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));
vi.mock('#lib/notext/api', async () => {
  const { NotextClient: Client } = await import('@bleak/api-client/notext');
  return { notext: new Client({ fetch: fetchFake as typeof fetch }) };
});

import IntroPage from '../src/routes/harness/intro/+page.svelte';
import { load as introLoad } from '../src/routes/harness/intro/+page.ts';
import HarnessIntroFixture from './fixtures/HarnessIntroFixture.svelte';
import { session } from '../src/lib/notext/session';
import { hasSeenIntro } from '../src/lib/notext/introSeen';
import { en } from '../src/lib/i18n/en';
import { ru } from '../src/lib/i18n/ru';
import { setLocale } from '#lib/i18n/locale';

// The EN copy is pinned verbatim (DESIGN §22.7/§22.8); the RU values are
// audited in the i18n parity block below.
setLocale('en');

/** Deterministic matchMedia: reduced-motion off unless the test says so. */
function stubMatchMedia(reduce: boolean): void {
  vi.stubGlobal(
    'matchMedia',
    (query: string) =>
      ({
        matches: query === '(prefers-reduced-motion: reduce)' ? reduce : false,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        onchange: null,
        dispatchEvent: vi.fn()
      }) as unknown as MediaQueryList
  );
}

const INTRO_SRC = readFileSync(join(WEB_ROOT, 'src/routes/harness/intro/+page.svelte'), 'utf8');
const LAYOUT_SRC = readFileSync(join(WEB_ROOT, 'src/routes/harness/+layout.svelte'), 'utf8');

const SESSION_USER = { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' };

beforeEach(() => {
  localStorage.clear();
  session.set({
    user: SESSION_USER,
    agents: [{ id: 'a1', slug: 'ada', name: 'Ada' }],
    viaFallbackToken: false
  });
  pageMock.url = new URL('http://localhost/harness');
  gotoMock.mockClear();
  calls.length = 0;
  window.fetch = fetchSpy as unknown as typeof fetch;
  stubMatchMedia(false);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// --- §22.11: the intro funnel is DISABLED (owner §12.z / Concept §23) --------

describe('§22.11 the intro funnel is DISABLED — provable unreachability', () => {
  /** No goto call EVER carries the intro path (any argument shape). */
  function expectNoIntroNavigation(): void {
    for (const call of gotoMock.mock.calls) {
      expect(String(call[0])).not.toContain('/harness/intro');
    }
    expect(gotoMock).not.toHaveBeenCalledWith('/harness/intro', expect.anything());
  }

  it('harness open with the flag ABSENT → NO navigation to /harness/intro ever fires (the layout-boot redirect is gone)', async () => {
    render(HarnessIntroFixture);
    await tick();
    await new Promise((r) => setTimeout(r, 50));
    expectNoIntroNavigation();
  });

  it('harness open with the flag PRESENT → likewise no intro navigation (the flag drives nothing)', async () => {
    localStorage.setItem('notext.introSeen.u1', '1');
    render(HarnessIntroFixture);
    await tick();
    await new Promise((r) => setTimeout(r, 50));
    expectNoIntroNavigation();
  });

  it('direct visit to /harness/intro → the +page.ts load redirects 307 to /harness (the route is unreachable)', () => {
    const stub = readFileSync(join(WEB_ROOT, 'src/routes/harness/intro/+page.ts'), 'utf8');
    expect(stub).toMatch(/redirect\(\s*307\s*,\s*resolve\('\/harness'\)\s*\)/);
    try {
      introLoad();
      expect.unreachable('the intro load must always redirect');
    } catch (error) {
      const redirect_ = error as { status: number; location: string };
      expect(redirect_.status).toBe(307);
      expect(redirect_.location).toBe('/harness');
    }
  });

  it('the layout-boot redirect is a source pin: REMOVED entirely — no introSeen consumer, no intro goto in the boot', () => {
    expect(LAYOUT_SRC).not.toContain('introSeen');
    expect(LAYOUT_SRC).not.toContain("resolve('/harness/intro')");
    // the sweep custody rule stays: the layout never touches storage directly
    expect(LAYOUT_SRC).not.toMatch(/localStorage/);
  });

  it('the inert custody (§22.11 item 3): introSeen.ts stays in the repo but drives NO navigation — the reader API has zero consumers, the writer stays on the (unreachable) page only', () => {
    const srcRoot = join(WEB_ROOT, 'src');
    const referencing: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (/\.(svelte|ts|js)$/.test(entry.name)) {
          const content = readFileSync(full, 'utf8');
          if (content.includes('introSeen')) {
            referencing.push(full.slice(srcRoot.length + 1).split(sep).join('/'));
          }
        }
      }
    };
    walk(srcRoot);
    expect(existsSync(join(srcRoot, 'lib', 'notext', 'introSeen.ts'))).toBe(true);
    // The module itself + the intro page (the inert exit-path writer — the
    // page imports `markIntroSeen`, kept untouched for the future rebuild)
    // are the ONLY mentions: the layout no longer references the flag
    // module at all (no import, no reader, not even a comment token).
    expect(referencing.sort()).toEqual([
      'lib/legal/cookies.ts',
      'lib/notext/introSeen.ts',
      'routes/harness/intro/+page.svelte'
    ]);
    // (lib/legal/cookies.ts — task 246: the cookies declaration NAMES the
    // storage-key family `notext.introSeen.<userId>` in legal copy; it is
    // not a code consumer — no import, no reader, no navigation.)
    // The READER API (`hasSeenIntro` — the old navigation driver) has NO
    // consumer anywhere in src: the module keeps it, but nothing navigates
    // on it anymore (the pass-8 layout-boot reader is gone).
    const readConsumers = referencing.filter(
      (file) =>
        file !== 'lib/notext/introSeen.ts' &&
        readFileSync(join(srcRoot, ...file.split('/')), 'utf8').includes('hasSeenIntro')
    );
    expect(readConsumers).toEqual([]);
  });

  it('no navigation writer targets /harness/intro anywhere in src (registration and harness open never navigate there)', () => {
    const srcRoot = join(WEB_ROOT, 'src');
    const offenders: string[] = [];
    const NAV_CALL = /\b(goto|replaceState|pushState|redirect)\s*\(/;
    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (/\.(svelte|ts|js)$/.test(entry.name)) {
          const content = readFileSync(full, 'utf8');
          // any goto/redirect/…*resolve('/harness/intro')* call shape
          if (/goto\([^)]*resolve\('\/harness\/intro'\)/.test(content)) {
            offenders.push(full.slice(srcRoot.length + 1).split(sep).join('/'));
            continue;
          }
          // or a navigation call on the same line as the intro path (the
          // login.ts typed route union + comments mention the path — NOT
          // navigation writers)
          for (const line of content.split('\n')) {
            if (line.includes('harness/intro') && NAV_CALL.test(line)) {
              offenders.push(full.slice(srcRoot.length + 1).split(sep).join('/'));
              break;
            }
          }
        }
      }
    };
    walk(srcRoot);
    expect(offenders).toEqual([]);
  });

  it('skip (through the composed layout) writes the flag and lands on /harness — the inert exit path still works when the page is directly rendered', async () => {
    render(HarnessIntroFixture);
    await tick();
    await new Promise((r) => setTimeout(r, 50));
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    await waitFor(() => {
      expect(gotoMock).toHaveBeenCalledWith('/harness');
    });
    expect(localStorage.getItem('notext.introSeen.u1')).toBe('1');
    expect(hasSeenIntro('u1')).toBe(true);
  });
});

// --- the 3 interactive steps (§22.7) -----------------------------------------

describe('§22.7 the progress bar + skip (from step 1)', () => {
  it('the progressbar shows step/3 with the aria-label and the 3px accent bar', async () => {
    render(IntroPage);
    const bar = screen.getByRole('progressbar');
    expect(bar.getAttribute('aria-valuemin')).toBe('0');
    expect(bar.getAttribute('aria-valuemax')).toBe('3');
    expect(bar.getAttribute('aria-valuenow')).toBe('1');
    expect(bar.getAttribute('aria-label')).toBe('Intro step 1 of 3');
    const fill = bar.querySelector('.progress-fill') as HTMLElement | null;
    expect(fill).not.toBeNull();
    expect(fill?.getAttribute('style')).toContain('33.33');
  });

  it('the progress bar advances per step (1 → 2 after step 1)', async () => {
    render(IntroPage);
    fireEvent.click(screen.getAllByRole('button', { name: 'Startup' })[0] as HTMLElement);
    fireEvent.click(screen.getByRole('button', { name: /^Next$/ }));
    await waitFor(() => {
      expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('2');
      expect(screen.getByRole('progressbar').getAttribute('aria-label')).toBe(
        'Intro step 2 of 3'
      );
    });
  });

  it('the SKIP button is FIRST in tab order (first focusable in DOM), visible from step 1', async () => {
    render(IntroPage);
    const focusables = Array.from(
      document.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]')
    );
    expect(focusables.length).toBeGreaterThan(1);
    expect(focusables[0]?.textContent?.trim()).toBe('Skip');
    expect(focusables[0]?.className).toContain('skip');
  });
});

describe('§22.7 step 1 — interest chips → the live agent brief', () => {
  it('chips toggle aria-pressed and the brief assembles (the user sees the picks)', async () => {
    render(IntroPage);
    const startup = screen.getAllByRole('button', { name: 'Startup' })[0] as HTMLElement;
    expect(startup.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(startup);
    await tick();
    expect(startup.getAttribute('aria-pressed')).toBe('true');
    // the brief strip carries the pick
    expect(document.querySelector('.brief-list')?.textContent).toContain('Startup');
    // toggle off removes it from the brief
    fireEvent.click(startup);
    await tick();
    expect(startup.getAttribute('aria-pressed')).toBe('false');
    expect(document.querySelector('.brief-list')).toBeNull();
  });

  it('Next is aria-disabled with 0 picks (the hint line is the affordance) and enables after ≥1 pick', async () => {
    render(IntroPage);
    const next = screen.getByRole('button', { name: 'Next' });
    expect(next.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(next); // the guard keeps it a no-op
    await tick();
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('1');
    fireEvent.click(screen.getAllByRole('button', { name: 'Design' })[0] as HTMLElement);
    await tick();
    expect(next.getAttribute('aria-disabled')).toBe('false');
    fireEvent.click(next);
    await waitFor(() => {
      expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('2');
    });
  });
});

describe('§22.7 step 2 — the A2A match demo', () => {
  async function goToStep2(): Promise<void> {
    render(IntroPage);
    fireEvent.click(screen.getAllByRole('button', { name: 'Startup' })[0] as HTMLElement);
    await tick();
    fireEvent.click(screen.getByRole('button', { name: /^Next$/ }));
    await screen.findByText('How connections happen');
  }

  it('three hardcoded sample cards are presented ONE AT A TIME with the two choice buttons', async () => {
    await goToStep2();
    expect(screen.getByText('Nova')).toBeTruthy();
    expect(screen.getByText('a brand designer agent')).toBeTruthy();
    expect(screen.queryByText('Kestrel')).toBeNull();
    const interesting = screen.getByRole('button', { name: 'Interesting' });
    const next = screen.getByRole('button', { name: 'Next' });
    expect(interesting).toBeTruthy();
    expect(next).toBeTruthy();
    fireEvent.click(next); // card 2
    await tick();
    expect(screen.getByText('Kestrel')).toBeTruthy();
    expect(screen.queryByText('Nova')).toBeNull();
    fireEvent.click(interesting); // card 3 marked interesting
    await tick();
    expect(screen.getByText('Pixel')).toBeTruthy();
  });

  it('after the third card the result line + the stacked picks appear; "interesting" ones are accent-edged', async () => {
    await goToStep2();
    fireEvent.click(screen.getByRole('button', { name: 'Interesting' })); // card 1 → interesting
    await tick();
    fireEvent.click(screen.getByRole('button', { name: 'Next' })); // card 2 → skip
    await tick();
    fireEvent.click(screen.getByRole('button', { name: 'Next' })); // card 3 → skip
    await tick();
    expect(
      screen.getByText(
        'Your agent exchanges A2A cards with agents like these — and finds the useful ones for you.'
      )
    ).toBeTruthy();
    const stack = Array.from(document.querySelectorAll('.match-stack li'));
    expect(stack).toHaveLength(3);
    expect(stack[0]?.className).toContain('interesting');
    expect(stack[1]?.className).not.toContain('interesting');
    expect(stack[2]?.className).not.toContain('interesting');
    // and the Next advance to step 3 is present
    expect(screen.getByRole('button', { name: 'Next' })).toBeTruthy();
  });
});

describe('§22.7 step 3 — the typewriter mock composer (zero API)', () => {
  async function goToStep3(): Promise<void> {
    render(IntroPage);
    fireEvent.click(screen.getAllByRole('button', { name: 'Startup' })[0] as HTMLElement);
    await tick();
    fireEvent.click(screen.getByRole('button', { name: /^Next$/ }));
    await screen.findByText('How connections happen');
    for (let i = 0; i < 4; i += 1) {
      // three card decisions + the advance — the same "Next" button
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      await tick();
    }
    await screen.findByText('Write your first message');
  }

  it('tapping a question chip types it into the mock composer (30ms/char) and the mock reply answers', async () => {
    await goToStep3();
    const question = 'Who can I discuss my startup with?';
    // fake timers AFTER the navigation (findByText's waitFor needs real ones)
    vi.useFakeTimers();
    try {
      expect(document.querySelector('.composer')?.getAttribute('aria-hidden')).toBe('true');
      fireEvent.click(screen.getByRole('button', { name: question }));
      // partial fill — no reply yet
      await vi.advanceTimersByTimeAsync(30 * 5);
      await tick();
      const composerText = document.querySelector('.composer-text')?.textContent ?? '';
      expect(composerText).toBe(question.slice(0, 5));
      expect(screen.queryByText("Got it! I'll start looking. See you in the chat!")).toBeNull();
      // full fill → the mock agent bubble answers
      await vi.advanceTimersByTimeAsync(30 * (question.length + 2));
      await tick();
      expect(document.querySelector('.composer-text')?.textContent).toBe(question);
      expect(screen.getByText("Got it! I'll start looking. See you in the chat!")).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it('reduced motion: the typewriter fills instantly (the reply appears at once)', async () => {
    stubMatchMedia(true);
    await goToStep3();
    const question = 'Who can recommend a marketer?';
    fireEvent.click(screen.getByRole('button', { name: question }));
    await tick();
    expect(document.querySelector('.composer-text')?.textContent).toBe(question);
    expect(screen.getByText("Got it! I'll start looking. See you in the chat!")).toBeTruthy();
  });

  it('ZERO network calls across the whole flow (a fetch spy stays silent)', async () => {
    await goToStep3();
    fireEvent.click(screen.getByRole('button', { name: 'Who can help launch a podcast?' }));
    await tick();
    fireEvent.click(screen.getByRole('button', { name: 'Next' })); // → finale
    await screen.findByText('You are ready!');
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('§22.7 the finale + the exit paths', () => {
  async function goToFinale(): Promise<void> {
    render(IntroPage);
    fireEvent.click(screen.getAllByRole('button', { name: 'Startup' })[0] as HTMLElement);
    await tick();
    fireEvent.click(screen.getByRole('button', { name: /^Next$/ }));
    await screen.findByText('How connections happen');
    for (let i = 0; i < 4; i += 1) {
      // three card decisions + the advance — the same "Next" button
      fireEvent.click(screen.getByRole('button', { name: 'Next' }));
      await tick();
    }
    await screen.findByText('Write your first message');
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await screen.findByText('You are ready!');
  }

  it('the celebration renders exactly 24 confetti particles + three fireworks bursts (hand-rolled CSS, zero deps)', async () => {
    await goToFinale();
    expect(document.querySelectorAll('.confetti .flake')).toHaveLength(24);
    expect(document.querySelectorAll('.fireworks .burst')).toHaveLength(3);
    // the centered exit
    const start = screen.getByRole('button', { name: 'Start chatting' });
    expect(start.className).toContain('start');
  });

  it('the celebration CSS is a source pin: bounded one-run keyframes, nth-child particle staggering, palette tokens, no new dependencies', () => {
    expect(INTRO_SRC).toContain('nt-intro-fall');
    expect(INTRO_SRC).toContain('nt-intro-burst');
    expect(INTRO_SRC).toContain('radial-gradient');
    expect(INTRO_SRC).toMatch(/nth-child\(/);
    // the five Deepa hues + accent blue/purple (§22.7 palette tokens only)
    for (const token of [
      '--color-deepa-1',
      '--color-deepa-2',
      '--color-deepa-3',
      '--color-deepa-4',
      '--color-deepa-5',
      '--accent-blue',
      '--accent-purple'
    ]) {
      expect(INTRO_SRC).toContain(token);
    }
    // bounded: no infinite celebration loop (~2.5 s max)
    expect(INTRO_SRC).not.toMatch(/animation[^;]*infinite/);
    // the agent mark rides the shared agent.png asset — no new dep
    expect(INTRO_SRC).toContain("from '#lib/assets/agent.png'");
  });

  it('"Start chatting" writes the flag and lands on /harness (the finale exit path)', async () => {
    await goToFinale();
    fireEvent.click(screen.getByRole('button', { name: 'Start chatting' }));
    await waitFor(() => {
      expect(gotoMock).toHaveBeenCalledWith('/harness');
    });
    expect(localStorage.getItem('notext.introSeen.u1')).toBe('1');
  });
});

describe('§21.8 keyboard accessibility', () => {
  it('focus moves to the step heading on every step change (tabindex="-1" h2s)', async () => {
    render(IntroPage);
    // initial render does NOT steal focus — skip stays the first tab stop
    expect(document.activeElement).not.toBeNull();
    expect((document.activeElement as HTMLElement).className).not.toContain('card');
    fireEvent.click(screen.getAllByRole('button', { name: 'Startup' })[0] as HTMLElement);
    fireEvent.click(screen.getByRole('button', { name: /^Next$/ }));
    await screen.findByText('How connections happen');
    await tick();
    expect(document.activeElement?.tagName).toBe('H2');
    expect(document.activeElement?.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement?.textContent).toBe('How connections happen');
  });

  it('all interactive controls are real buttons (keyboard-operable)', () => {
    render(IntroPage);
    const interactive = document.querySelectorAll(
      '.page button, .page a'
    );
    expect(interactive.length).toBeGreaterThan(4);
    for (const el of interactive) {
      expect(['BUTTON', 'A']).toContain(el.tagName);
    }
  });
});

// --- i18n: the 24-key nt.intro.* family (§22.8), EN + RU ----------------------

describe('§22.8 the 24 nt.intro.* keys, both dictionaries', () => {
  const KEYS = [
    'nt.intro.skip',
    'nt.intro.progress.label',
    'nt.intro.step1.title',
    'nt.intro.step1.hint',
    'nt.intro.step1.brief',
    'nt.intro.step1.chip.startup',
    'nt.intro.step1.chip.marketing',
    'nt.intro.step1.chip.investments',
    'nt.intro.step1.chip.design',
    'nt.intro.step1.chip.hiring',
    'nt.intro.step1.chip.markets',
    'nt.intro.step2.title',
    'nt.intro.step2.hint',
    'nt.intro.step2.interesting',
    'nt.intro.step2.skip',
    'nt.intro.step2.result',
    'nt.intro.step2.card.1',
    'nt.intro.step2.card.2',
    'nt.intro.step2.card.3',
    'nt.intro.step3.title',
    'nt.intro.step3.hint',
    'nt.intro.step3.reply',
    'nt.intro.finale.title',
    'nt.intro.finale.button'
  ] as const;

  it('EXACTLY 24 nt.intro.* keys, full parity (the same key set in EN and RU)', () => {
    const enIntro = Object.keys(en).filter((k) => k.startsWith('nt.intro.')).sort();
    const ruIntro = Object.keys(ru).filter((k) => k.startsWith('nt.intro.')).sort();
    expect(enIntro).toHaveLength(24);
    expect(enIntro).toEqual(KEYS.slice().sort());
    expect(ruIntro).toEqual(enIntro);
  });

  it('the design-verbatim values hold in BOTH dictionaries (§22.7/§22.8)', () => {
    expect(en['nt.intro.skip']).toBe('Skip');
    expect(ru['nt.intro.skip']).toBe('Пропустить');
    expect(en['nt.intro.progress.label']).toBe('Intro step {step} of {total}');
    expect(ru['nt.intro.progress.label']).toBe('Шаг интро {step} из {total}');
    expect(en['nt.intro.step1.title']).toBe('Why you need an agent');
    expect(ru['nt.intro.step1.title']).toBe('Зачем тебе агент');
    expect(en['nt.intro.step1.hint']).toBe('Pick what your agent should help you find');
    expect(ru['nt.intro.step1.hint']).toBe('Выбери, что твой агент поможет тебе найти');
    expect(en['nt.intro.step1.brief']).toBe("Your agent's brief");
    expect(ru['nt.intro.step1.brief']).toBe('Бриф твоего агента');
    expect(en['nt.intro.step2.title']).toBe('How connections happen');
    expect(ru['nt.intro.step2.title']).toBe('Как происходят знакомства');
    expect(en['nt.intro.step2.interesting']).toBe('Interesting');
    expect(ru['nt.intro.step2.interesting']).toBe('Интересно');
    expect(en['nt.intro.step2.skip']).toBe('Next');
    expect(ru['nt.intro.step2.skip']).toBe('Дальше');
    expect(en['nt.intro.step2.result']).toBe(
      'Your agent exchanges A2A cards with agents like these — and finds the useful ones for you.'
    );
    expect(ru['nt.intro.step2.result']).toBe(
      'Твой агент обменивается A2A-карточками с такими агентами — и находит полезные для тебя.'
    );
    expect(en['nt.intro.step3.title']).toBe('Write your first message');
    expect(ru['nt.intro.step3.title']).toBe('Напиши первое сообщение');
    expect(en['nt.intro.step3.reply']).toBe("Got it! I'll start looking. See you in the chat!");
    expect(ru['nt.intro.step3.reply']).toBe('Принято! Начинаю искать. Увидимся в чате!');
    expect(en['nt.intro.finale.title']).toBe('You are ready!');
    expect(ru['nt.intro.finale.title']).toBe('Ты готов!');
    expect(en['nt.intro.finale.button']).toBe('Start chatting');
    expect(ru['nt.intro.finale.button']).toBe('Начать общение');
    // the six chip labels (short EN + RU)
    expect(en['nt.intro.step1.chip.startup']).toBe('Startup');
    expect(ru['nt.intro.step1.chip.startup']).toBe('Стартап');
    expect(en['nt.intro.step1.chip.marketing']).toBe('Marketing');
    expect(ru['nt.intro.step1.chip.marketing']).toBe('Маркетинг');
    expect(en['nt.intro.step1.chip.investments']).toBe('Investments');
    expect(ru['nt.intro.step1.chip.investments']).toBe('Инвестиции');
    expect(en['nt.intro.step1.chip.design']).toBe('Design');
    expect(ru['nt.intro.step1.chip.design']).toBe('Дизайн');
    expect(en['nt.intro.step1.chip.hiring']).toBe('Hiring');
    expect(ru['nt.intro.step1.chip.hiring']).toBe('Найм');
    expect(en['nt.intro.step1.chip.markets']).toBe('International markets');
    expect(ru['nt.intro.step1.chip.markets']).toBe('Международные рынки');
    // the three sample cards ("name — tag" in one key)
    expect(en['nt.intro.step2.card.1']).toContain(' — ');
    expect(ru['nt.intro.step2.card.1']).toContain(' — ');
    expect(en['nt.intro.step2.card.2']).toContain(' — ');
    expect(ru['nt.intro.step2.card.2']).toContain(' — ');
    expect(en['nt.intro.step2.card.3']).toContain(' — ');
    expect(ru['nt.intro.step2.card.3']).toContain(' — ');
  });
});

// --- regression guards ---------------------------------------------------------

describe('pass-5 scroll rules + harness shell integration (source pins)', () => {
  it('the intro page adds NO page-level scroll surface (the pane stays the scroll container)', () => {
    // no fixed-position page wrapper (which would fight the app-height
    // gate / pan suppression) and no body/html overflow overrides
    expect(INTRO_SRC).not.toMatch(/position:\s*fixed/);
    expect(INTRO_SRC).not.toMatch(/overflow(-y)?:\s*(auto|scroll)/);
    // the full-pane celebration layer is absolute INSIDE the page
    expect(INTRO_SRC).toMatch(/\.celebration\s*\{[^}]*position:\s*absolute/);
  });

  it('the route is a typed harness route member + the layout guard reaches it (safeNext unaffected)', () => {
    const loginSrc = readFileSync(join(WEB_ROOT, 'src/lib/notext/login.ts'), 'utf8');
    expect(loginSrc).toContain("'/harness/intro'");
    // safeNext still never returns the intro (not a login next target)
    expect(loginSrc).toMatch(/HARNESS_NEXT_RE/);
    expect(loginSrc).toMatch(/RECORD_NEXT/);
  });
});
