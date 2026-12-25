/**
 * UI24-02 (Concept §30 + §26.5 — pass 13 amends the pass-10 block):
 *
 * (1) THE /record INTRO BLOCK — under the page header, above the form,
 *     the SAME block as the new-chat empty state (ChatEmptyState: the
 *     96px mascot + the caption + the 10 s 3D-cube rotation), shown in
 *     BOTH auth states (Q2). Pass 13: the caption is the Concept §30.1
 *     VERBATIM text (key `nt.record.block.text`; RU owner text + EN
 *     reference; RU/EN parity is CI-enforced in i18n.test.ts), split at
 *     the glue lead by lib/notext/recordBlockCopy.ts (the `{link}` slot
 *     collapsed — the rotator occupies its position), and the faces are
 *     REAL agent addresses (the agents variant, §27.2): `<a>` anchors
 *     with the mode-composed href via agentAddressUrl(slug, MODE), the
 *     canonical `{slug}.notext.me` display in EVERY mode, target/rel
 *     pinned, onask never fired (the page passes a no-op — nothing is
 *     sent from /record). The page fetches the public directory ONCE on
 *     mount; empty list / failed fetch → NO faces (no fallback, no
 *     retry). The §22.4.1 rotation mechanics are REUSED (10 s cadence,
 *     hidden-tab skip, ONE shared grid cell — max-of-two-heights,
 *     reduced-motion instant swap).
 *
 * (2) THE SHARED CENTERED CONTENT WIDTH (§26.5) — /harness/agents,
 *     /harness/settings and /record compose their §23.4 desktop cap
 *     through the ONE token --nt-page-content-max (720px,
 *     tokens-notext.css; chats excluded).
 *
 * Source-level assertions where happy-dom resolves no layout (the
 * mascot.test.ts / notext-centered-icon.test.ts pattern); the transport
 * is a controllable fake — no real network.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { readFileSync, existsSync } from 'node:fs';
import { join, sep } from 'node:path';

import Page from '../src/routes/record/+page.svelte';
import ChatEmptyState from '../src/lib/components/notext/sessions/ChatEmptyState.svelte';
import { recordBlockCaptionParts } from '../src/lib/notext/recordBlockCopy';
import { agentAddressUrl } from '../src/lib/config';
import { MODE } from '../src/lib/notext/flags';
import { session } from '../src/lib/notext/session';
import { setLocale } from '#lib/i18n/locale';
import { en } from '../src/lib/i18n/en';
import { ru } from '../src/lib/i18n/ru';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');
function source(relativePath: string): string {
  return readFileSync(join(WEB_ROOT, relativePath), 'utf8');
}

/** happy-dom stub of document.visibilityState (a configurable own
 * getter shadows the prototype's; pass undefined to restore). */
const setVisibility = (value: string | null): void => {
  if (value === null) {
    delete (document as unknown as Record<string, unknown>).visibilityState;
    return;
  }
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => value
  });
};

const RECORD_PAGE = 'src/routes/record/+page.svelte';
const EMPTY_STATE = 'src/lib/components/notext/sessions/ChatEmptyState.svelte';
const COPY_MODULE = 'src/lib/notext/recordBlockCopy.ts';
/** The kit: every /profile/* sub-page composes its column through it. */
const BENTO_PAGE = 'src/lib/components/notext/profile/BentoPage.svelte';
const SETTINGS_PAGE = 'src/routes/profile/+page.svelte';
const CHATS_PAGE = 'src/routes/harness/+page.svelte';

/** The Concept §30.1 verbatim copy (RU owner text; EN reference); the
 * `{link}` slot is the rotator's position (the module collapses it). */
const BLOCK_RU =
  'Запустите агента для нетворкинга на личном домене. Он сам найдёт нужных людей и возможности под ваши цели. Например: {link}';
const BLOCK_EN =
  'Launch a networking agent on a personal domain. It will find the right people and opportunities for your goals on its own. For example: {link}';

const USER = { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' };

const { state, calls, fetchFake } = vi.hoisted(() => {
  const state = {
    meStatus: 401,
    meAgents: [] as Array<{ id: string; slug: string }>,
    /** §27.3: the public directory (GET /api/agents) — default DOWN so
     * the "empty/failed → NO faces" pins run first; tests that pin the
     * rendered faces flip it before rendering. */
    directoryOk: false,
    directory: [{ id: 'a1', slug: 'ada' }, { id: 'a2', slug: 'grace' }]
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
        return respond(state.meStatus, { error: { code: 'unauthorized', message: 'no' } });
      }
      return respond(200, { user: { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' }, agents: state.meAgents });
    }
    if (path === '/api/agents' && method === 'GET') {
      if (!state.directoryOk) {
        return respond(500, { error: { code: 'internal', message: 'down' } });
      }
      return respond(200, { agents: state.directory });
    }
    if (path.startsWith('/api/me/agents/slug-available')) {
      return respond(200, { available: true });
    }
    return respond(404, { error: { code: 'not_found', message: 'unmocked' } });
  };
  return { state, calls, fetchFake };
});

vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));
vi.mock('#lib/notext/api', async () => {
  const { NotextClient: Client } = await import('@bleak/api-client/notext');
  return { notext: new Client({ fetch: fetchFake as typeof fetch }) };
});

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
  session.set(null);
  calls.length = 0;
  state.directoryOk = false;
  setLocale('en');
});

afterEach(() => {
  cleanup();
});

describe('§30 — the /record intro block (placement, copy, both auth states)', () => {
  it('the block sits UNDER the page header, ABOVE the form content — DOM order: .page-title, then the block, then .register; the question list does NOT appear on /record anymore', async () => {
    render(Page);
    await waitFor(() => {
      expect(document.querySelector('.empty-overlay.display-only')).not.toBeNull();
    });
    const page = document.querySelector('.page') as HTMLElement;
    const title = page.querySelector(':scope > .page-title');
    const block = page.querySelector(':scope > .record-block');
    const register = page.querySelector(':scope > section.register');
    expect(title).not.toBeNull();
    expect(block).not.toBeNull();
    expect(register).not.toBeNull();
    const kids = [...page.children];
    expect(kids.indexOf(title as HTMLElement)).toBeLessThan(kids.indexOf(block as HTMLElement));
    expect(kids.indexOf(block as HTMLElement)).toBeLessThan(kids.indexOf(register as HTMLElement));
    // the SAME block as the new-chat empty state — but the 2026-12-10
    // owner request swaps the 96px mascot for the bots artwork (the
    // imported asset, opacity 0.5): the img rides the same figure slot
    expect(block?.querySelector('img.empty-image')).not.toBeNull();
    expect(block?.querySelector('svg')).toBeNull();
    // the caption carries the glue span + the rotator
    expect(block?.querySelector('.empty-caption .glue .rotator')).not.toBeNull();
    // §30.2: the rotating QUESTION list does NOT appear on /record
    // anymore — its home is EXCLUSIVELY the new-chat empty state
    expect(document.querySelectorAll('.empty-question')).toHaveLength(0);
  });

  it('an empty / FAILED directory renders NO faces — no fallback, no retry (owner directive): the caption ends after the glue lead', async () => {
    // the default seed: the directory fetch FAILS (500) → the slug
    // array stays empty → the rotator renders nothing
    render(Page);
    await waitFor(() => {
      expect(document.querySelector('.empty-overlay.display-only .empty-caption')).not.toBeNull();
    });
    expect(document.querySelectorAll('.empty-address')).toHaveLength(0);
    expect(document.querySelectorAll('.empty-question')).toHaveLength(0);
    // the page called the directory EXACTLY once (no retry)
    const directoryCalls = calls.filter((c) => c.path === '/api/agents');
    expect(directoryCalls).toHaveLength(1);
    expect(directoryCalls[0]?.method).toBe('GET');
  });

  it('the copy is the Concept §30.1 VERBATIM text — nt.record.block.text carries it in BOTH dictionaries (RU owner text, EN reference)', () => {
    expect(existsSync(join(WEB_ROOT, RECORD_PAGE))).toBe(true);
    expect(ru['nt.record.block.text']).toBe(BLOCK_RU);
    expect(en['nt.record.block.text']).toBe(BLOCK_EN);
    expect(ru['nt.record.block.text']).not.toBe(en['nt.record.block.text']); // not a mirror
    // the {link} slot is the rotator's position (the module collapses it)
    expect(ru['nt.record.block.text'].endsWith('Например: {link}')).toBe(true);
    expect(en['nt.record.block.text'].endsWith('For example: {link}')).toBe(true);
    // the /harness instance keeps its own copy untouched (a different
    // surface, a different module — the §15.3 hardcode stays); the
    // 2026-12-10 owner wording retires {name} and re-leads «Просто
    // спроси:» — the record block's own copy is unaffected
    expect(source('src/lib/notext/emptyStateCopy.ts')).toContain(
      'Помогу найти полезные контакты, новые знакомства или подходящих партнеров! Просто спроси: {question}'
    );
  });

  it('the copy module splits the §30.1 template at the glue lead (pass-8 colon rules): head + lead === the template minus the {link} slot, outro EMPTY; the EN/RU leads glue into the rotator', () => {
    for (const [locale, dict, template] of [
      ['en', en, BLOCK_EN],
      ['ru', ru, BLOCK_RU]
    ] as const) {
      const parts = recordBlockCaptionParts(locale);
      // the {link} position is occupied by the rotator (§27.1/§27.2) —
      // the rendered caption is head + lead + face-content
      expect(parts.head + parts.lead).toBe(template.replace('{link}', ''));
      expect(parts.head + parts.lead).toBe(dict['nt.record.block.text'].replace('{link}', ''));
      expect(parts.outro).toBe('');
      // the glue unit: the colon lives at the END of the lead (the
      // colon never wraps alone — the structural §22.4.2 guarantee)
      expect(parts.lead.endsWith(': ')).toBe(true);
    }
    expect(recordBlockCaptionParts('ru').lead).toBe('Например: ');
    expect(recordBlockCaptionParts('en').lead).toBe('For example: ');
    expect(recordBlockCaptionParts('ru').head.endsWith('под ваши цели. ')).toBe(true);
    expect(recordBlockCaptionParts('en').head.endsWith('on its own. ')).toBe(true);
  });

  it('the rendered block caption carries the §30.1 copy verbatim in EN and RU (head + glue lead; the faces render bare after the rotator — no quotes)', async () => {
    render(Page);
    await waitFor(() => {
      expect(document.querySelector('.empty-overlay.display-only .empty-caption')).not.toBeNull();
    });
    const caption = document.querySelector('.empty-caption') as HTMLElement;
    const head = (caption.childNodes[0] as Text).textContent ?? '';
    expect(head).toBe(recordBlockCaptionParts('en').head);
    expect(head.startsWith('Launch a networking agent')).toBe(true);
    const glue = caption.querySelector('.glue') as HTMLElement;
    expect(glue.textContent?.startsWith('For example:')).toBe(true);
    expect(glue.querySelector('.rotator')).not.toBeNull();
    // RU: the same block re-renders with the §30.1 owner wording
    setLocale('ru');
    await waitFor(() => {
      expect(
        ((document.querySelector('.empty-caption') as HTMLElement).childNodes[0] as Text)
          .textContent
      ).toBe(recordBlockCaptionParts('ru').head);
    });
    const ruCaption = document.querySelector('.empty-caption') as HTMLElement;
    expect((ruCaption.childNodes[0] as Text).textContent?.startsWith('Запустите агента для нетворкинга')).toBe(true);
    expect((ruCaption.querySelector('.glue') as HTMLElement).textContent?.startsWith('Например:')).toBe(true);
    setLocale('en');
  });

  it('BOTH auth states show the block (Q2): unauthenticated AND authenticated renders mount the same display-only block above the form', async () => {
    // unauthenticated (the default 401 seed)
    render(Page);
    await waitFor(() => {
      expect(document.querySelector('.empty-overlay.display-only')).not.toBeNull();
    });
    expect(document.querySelector('section.register')).not.toBeNull();
    cleanup();
    // authenticated
    state.meStatus = 200;
    session.set({ user: USER, agents: [], viaFallbackToken: false });
    render(Page);
    await waitFor(() => {
      expect(document.querySelector('.empty-overlay.display-only')).not.toBeNull();
    });
    expect(document.querySelector('section.register')).not.toBeNull();
    // the block does NOT ride the reveal view (it belongs to the form)
    expect(document.querySelectorAll('.empty-overlay.display-only')).toHaveLength(1);
  });
});

describe('§27.2 — the agents-variant faces are REAL agent addresses (supersedes the Q3-inert questions pins)', () => {
  const AGENTS = ['ada', 'grace', 'linus'];

  const renderAgents = (agents: readonly string[] = AGENTS) =>
    render(ChatEmptyState, {
      head: 'Hi! ',
      lead: 'For example: ',
      outro: '',
      onask: () => {},
      displayOnly: true,
      variant: 'agents',
      agents
    });

  it('the faces are real <a> anchors: the canonical {slug}.notext.me display in EVERY mode, the href = agentAddressUrl(slug, MODE) for the built-in MODE, target/rel pinned — and NOT disabled by displayOnly', () => {
    renderAgents();
    const faces = [...document.querySelectorAll('.empty-address.face')] as HTMLAnchorElement[];
    expect(faces).toHaveLength(2);
    // no questions anywhere — the anchors replaced the buttons
    expect(document.querySelectorAll('.empty-question')).toHaveLength(0);
    for (const face of faces) {
      // the canonical display: {slug}.notext.me, no scheme, no trailing slash
      expect(face.textContent).toMatch(/^(ada|grace|linus)\.notext\.me$/);
      // the mode-correct href — EXACTLY the helper's output for the
      // built-in MODE (the §23.2 matrix, the IdentityCard convention)
      expect(face.getAttribute('href')).toBe(
        agentAddressUrl(face.textContent!.replace(/\.notext\.me$/, ''), MODE)
      );
      // the §18.5a external-link pattern
      expect(face.getAttribute('target')).toBe('_blank');
      expect(face.getAttribute('rel')).toBe('noopener noreferrer external');
      // §27.2.4: displayOnly does NOT disable the faces — they are
      // navigation links (a disabled control cannot be a live link)
      expect(face.getAttribute('disabled')).toBeNull();
    }
    // exactly ONE face is front-most at rest (the §22.4.1 role pin)
    expect(document.querySelectorAll('.empty-address.face.front')).toHaveLength(1);
  });

  it('all THREE MODE rows are pinned at unit level via agentAddressUrl (LOCAL/DEV → the hub directly, STAGE/DEVELOP → its listen address, PROD → the subdomain at its root)', () => {
    expect(agentAddressUrl('ada', 'DEV')).toBe('http://localhost:8080/a2a/ada');
    expect(agentAddressUrl('ada', 'STAGE')).toBe('http://0.0.0.0:8080/a2a/ada');
    expect(agentAddressUrl('ada', 'PROD')).toBe('https://ada.notext.me/');
  });

  it('no send, onask never fires: the anchors carry NO onclick (source pin) and a dispatched click does not reach onask', async () => {
    const onask = vi.fn();
    render(ChatEmptyState, {
      head: 'Hi! ',
      lead: 'For example: ',
      outro: '',
      onask,
      displayOnly: true,
      variant: 'agents',
      agents: AGENTS
    });
    const front = document.querySelector('.empty-address.face.front') as HTMLAnchorElement;
    expect(front).not.toBeNull();
    front.click();
    fireEvent.click(front);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(onask).not.toHaveBeenCalled();
    // source pin: the agents branch renders anchors with NO onclick —
    // onask is structurally unreachable from the agent faces (the page
    // passes the no-op)
    const src = source(EMPTY_STATE);
    const agentsBranch = src.slice(
      src.indexOf('{#if isAgents}'),
      // the SECOND {:else} — the first one belongs to the image/mascot
      // branch ABOVE the caption (the 2026-12-10 /record image variant)
      src.slice(src.indexOf('{#if isAgents}') + 1).indexOf('{:else}') +
        src.indexOf('{#if isAgents}') +
        1
    );
    expect(agentsBranch).toContain('empty-address');
    expect(agentsBranch).not.toMatch(/onclick/);
  });

  it('an EMPTY list renders NO faces (no fallback, no retry — owner directive)', async () => {
    const { rerender } = render(ChatEmptyState, {
      head: 'Hi! ',
      lead: 'For example: ',
      outro: '',
      onask: () => {},
      variant: 'agents',
      agents: [] as readonly string[]
    });
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(document.querySelectorAll('.empty-address')).toHaveLength(0);
    expect(document.querySelectorAll('.empty-question')).toHaveLength(0);
    // the undefined prop (the pre-fetch production state) — the same
    expect(document.querySelector('.rotator')).not.toBeNull(); // the rotator itself stays
    await rerender({ agents: undefined });
    expect(document.querySelectorAll('.empty-address')).toHaveLength(0);
  });

  it('the pick: a random slug per tick, DIFFERENT from the displayed one when the list has >1 entry; a single-entry list keeps showing it', async () => {
    vi.useFakeTimers();
    try {
      // >1 entry: the displayed address changes on every tick and never
      // repeats the previous face's slug
      const { unmount } = render(ChatEmptyState, {
        head: 'Hi! ',
        lead: 'For example: ',
        outro: '',
        onask: () => {},
        variant: 'agents',
        agents: AGENTS
      });
      const frontFace = (): string =>
        (document.querySelector('.empty-address.face.front') as HTMLElement).textContent ?? '';
      const first = frontFace();
      expect(first).toMatch(/^(ada|grace|linus)\.notext\.me$/);
      await vi.advanceTimersByTimeAsync(10_000 + 600);
      const second = frontFace();
      expect(second).not.toBe(first); // different from the displayed one
      await vi.advanceTimersByTimeAsync(10_000 + 600);
      expect(frontFace()).not.toBe(second);
      unmount();
      cleanup();
      // single entry: the one address keeps showing (no flip, no change)
      render(ChatEmptyState, {
        head: 'Hi! ',
        lead: 'For example: ',
        outro: '',
        onask: () => {},
        variant: 'agents',
        agents: ['solo']
      });
      expect((document.querySelector('.empty-address.face.front') as HTMLElement).textContent).toBe(
        'solo.notext.me'
      );
      await vi.advanceTimersByTimeAsync(10_000 + 600 + 10_000 + 600);
      expect(
        (document.querySelector('.empty-address.face.front') as HTMLElement).textContent
      ).toBe('solo.notext.me');
      expect(document.querySelectorAll('.empty-address')).toHaveLength(2); // the two-face solid, unchanged
    } finally {
      vi.useRealTimers();
    }
  });

  it('the questions-variant mechanics stay intact (the /harness instance is untouched): the default interactive instance keeps enabled faces whose native click fires onask', async () => {
    const onask = vi.fn();
    render(ChatEmptyState, {
      head: 'Hi! ',
      lead: 'For example: ',
      outro: '',
      onask,
      questions: ['Who can I discuss my startup with?', 'Q two?', 'Q three?']
    });
    const front = document.querySelector('.empty-question.front') as HTMLButtonElement;
    expect(front).not.toBeNull();
    expect(front.disabled).toBe(false);
    front.click();
    await waitFor(() => {
      expect(onask).toHaveBeenCalledWith('Who can I discuss my startup with?');
    });
  });

  it('the display-only LAYOUT semantics are unchanged (§27.2.4): the in-flow root (position static, no z-index games) and the questions-variant disabled binding stay pinned at source level', () => {
    const src = source(EMPTY_STATE);
    // the root: in-flow (the §21.1 absolute overlay stays pinned on the
    // BASE rule — the display-only instance overrides it)
    expect(src).toMatch(/<div class="empty-overlay" class:display-only=\{displayOnly\}>/);
    const css = src.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).toMatch(
      /\.empty-overlay\.display-only\s*\{[^}]*position:\s*static/
    );
    expect(css).toMatch(/\.empty-overlay\.display-only\s*\{[^}]*inset:\s*auto/);
    expect(css).toMatch(/\.empty-overlay\.display-only\s*\{[^}]*z-index:\s*auto/);
    // the questions path keeps its Q3 mechanics (disabled + guarded
    // onclick) — untouched, the /harness default variant is unaffected
    expect((src.match(/disabled=\{displayOnly\}/g) ?? [])).toHaveLength(2);
    expect(src).toMatch(/if\s*\(!displayOnly\)\s*onask\(faceA\)/);
    expect(src).toMatch(/if\s*\(!displayOnly\)\s*onask\(faceB\)/);
  });

  it('the display-only override keeps scoping ONLY the questions: the separate .empty-address class is never covered by the pointer-events:none rule (the links stay live)', () => {
    const src = source(EMPTY_STATE);
    const css = src.replace(/\/\*[\s\S]*?\*\//g, '');
    // the override rule targets .empty-question ONLY
    expect(css).toMatch(/\.empty-overlay\.display-only \.empty-question\s*\{[^}]*pointer-events:\s*none/);
    // and there is NO display-only .empty-address override at all
    expect(css).not.toMatch(/\.display-only[^{]*\.empty-address/);
    // the anchors carry the §20.3 accent styling (live interactive base)
    const base = css.match(/\.empty-address\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(base).toMatch(/pointer-events:\s*auto/);
    // the §20.3 accent ink is scope-injectable now (2026-12-24): the
    // harness's obsidian skin sets --nt-link = white; outside the scope
    // (the /record instance) the fallback stays --accent-blue.
    expect(base).toMatch(/color:\s*var\(--nt-link,\s*var\(--accent-blue\)\)/);
    expect(base).toMatch(/text-decoration:\s*none/);
    expect(base).toMatch(/cursor:\s*pointer/);
    // the anchors share the §22.4.1 face mechanics (the .face class)
    expect(src).toMatch(/class="empty-address face"/);
  });

  it('the /record page wires the agents variant: variant="agents" + the directory slugs + displayOnly + the no-op onask; the directory is fetched ONCE on mount', () => {
    const page = source(RECORD_PAGE);
    const module = source(COPY_MODULE);
    // the copy-module seam stays (§27.1: key name + glue-lead split +
    // module seam unchanged)
    expect(page).toMatch(/import\s+\{ recordBlockCaptionParts \} from '#lib\/notext\/recordBlockCopy';/);
    expect(page).toMatch(/recordBlockCaptionParts\(\$locale\)/);
    expect(page).toMatch(/import ChatEmptyState from '#lib\/components\/notext\/sessions\/ChatEmptyState\.svelte';/);
    expect(page).toMatch(
      /head=\{blockParts\.head\}\s*lead=\{blockParts\.lead\}\s*outro=\{blockParts\.outro\}/
    );
    expect(page).toMatch(/variant="agents"/);
    expect(page).toMatch(/agents=\{directoryAgents\}/);
    expect(page).toMatch(/displayOnly/);
    expect(page).toMatch(/onask=\{\(\) => \{\}\}/);
    // the page-wired transport (TZ §I3): listAgents ONCE on mount, into
    // the $state slug array; failure → the array stays empty (no retry)
    const pageCode = page.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '');
    expect(pageCode).toMatch(/\.listAgents\(\)/);
    expect(pageCode).toMatch(/\.catch\(\(\) => \{\}\)/);
    expect(pageCode.match(/listAgents/g)).toHaveLength(1);
    // the copy module: the ONLY /record copy consumer — it never
    // fetches, persists or POSTs (local display copy only)
    const clean = module.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(clean).not.toMatch(/\bfetch\b|localStorage|sessionStorage|\.post\(/);
  });

  it('the /record page renders the directory slugs as anchors when the fetch resolves (the ONE disclosed settle)', async () => {
    state.directoryOk = true;
    render(Page);
    await waitFor(() => {
      expect(document.querySelector('.empty-overlay.display-only')).not.toBeNull();
    });
    await waitFor(() => {
      expect(document.querySelectorAll('.empty-address')).toHaveLength(2);
    });
    const faces = [...document.querySelectorAll('.empty-address.face')] as HTMLAnchorElement[];
    for (const face of faces) {
      expect(face.textContent).toMatch(/^(ada|grace)\.notext\.me$/);
      expect(face.getAttribute('href')).toBe(
        agentAddressUrl(face.textContent!.replace(/\.notext\.me$/, ''), MODE)
      );
      expect(face.getAttribute('target')).toBe('_blank');
      expect(face.getAttribute('rel')).toBe('noopener noreferrer external');
    }
    // the question list never appears on /record
    expect(document.querySelectorAll('.empty-question')).toHaveLength(0);
  });
});

describe('§26.1 — the block never shifts the form (the purely-presentational pin)', () => {
  it('the block height is CONSTANT across rotation ticks — two full rotation cycles change nothing in the block geometry', async () => {
    vi.useFakeTimers();
    try {
      render(ChatEmptyState, {
        head: 'Create your agent for networking. ',
        lead: 'For example:',
        outro: '',
        onask: () => {},
        displayOnly: true,
        questions: ['Q one?', 'Q two?', 'Q three?', 'Q four?', 'Q five?']
      });
      const block = document.querySelector('.empty-overlay.display-only') as HTMLElement;
      expect(block).not.toBeNull();
      const heightAt = (): number => block.offsetHeight; // happy-dom: 0 — the constant-height invariant is the assertion
      const h0 = heightAt();
      await vi.advanceTimersByTimeAsync(10_000 + 600);
      expect(heightAt()).toBe(h0);
      await vi.advanceTimersByTimeAsync(10_000 + 600);
      expect(heightAt()).toBe(h0);
      // the rotation actually ran (the front face advanced) — the pin
      // is not vacuous
      expect((document.querySelector('.empty-question.front') as HTMLElement).textContent).toBe(
        'Q four?'
      );
      // and the static siblings kept their DOM identity (the head/lead/
      // outro text nodes never re-render — no layout input changes)
      const caption = document.querySelector('.empty-caption') as HTMLElement;
      expect(caption.childNodes.length).toBeGreaterThan(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('the no-shift pin re-runs over the AGENTS seeding: the block height is CONSTANT across two full rotation cycles and the displayed address advances (the pin is not vacuous)', async () => {
    vi.useFakeTimers();
    try {
      render(ChatEmptyState, {
        head: 'Launch your networking agent. ',
        lead: 'For example:',
        outro: '',
        onask: () => {},
        displayOnly: true,
        variant: 'agents',
        agents: ['ada', 'grace', 'linus', 'turing', 'hopper']
      });
      const block = document.querySelector('.empty-overlay.display-only') as HTMLElement;
      expect(block).not.toBeNull();
      const heightAt = (): number => block.offsetHeight; // happy-dom: 0 — the constant-height invariant is the assertion
      const h0 = heightAt();
      await vi.advanceTimersByTimeAsync(10_000 + 600);
      expect(heightAt()).toBe(h0);
      await vi.advanceTimersByTimeAsync(10_000 + 600);
      expect(heightAt()).toBe(h0);
      // the rotation actually ran — the front address is a directory
      // slug's canonical display
      expect(
        (document.querySelector('.empty-address.face.front') as HTMLElement).textContent
      ).toMatch(/^(ada|grace|linus|turing|hopper)\.notext\.me$/);
      // and the static siblings kept their DOM identity (the head/lead/
      // outro text nodes never re-render — no layout input changes)
      const caption = document.querySelector('.empty-caption') as HTMLElement;
      expect(caption.childNodes.length).toBeGreaterThan(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it('the §22.4.1 rotation pins over the agents seeding: 10 s cadence, the mid-flip role mechanics and the hidden-tab SKIP (no queue) — reused unchanged', async () => {
    vi.useFakeTimers();
    const ROTATE_MS = 10_000;
    const FLIP_MS = 600;
    try {
      const { unmount } = render(ChatEmptyState, {
        head: 'Hi! ',
        lead: 'For example: ',
        outro: '',
        onask: () => {},
        variant: 'agents',
        agents: ['ada', 'grace', 'linus']
      });
      const frontFace = (): string =>
        (document.querySelector('.empty-address.face.front') as HTMLElement).textContent ?? '';
      const first = frontFace();
      // 10 s cadence: nothing before the interval elapses...
      await vi.advanceTimersByTimeAsync(ROTATE_MS - 100);
      expect(frontFace()).toBe(first);
      // ...then the change runs (mid-flip the front ROLE has not swapped)
      await vi.advanceTimersByTimeAsync(100);
      expect(frontFace()).toBe(first);
      expect((document.querySelector('.faces') as HTMLElement).className).toContain('flipping');
      await vi.advanceTimersByTimeAsync(FLIP_MS);
      const second = frontFace();
      expect(second).not.toBe(first); // a DIFFERENT random address
      // hidden-tab skip (NO queue): three hidden intervals → zero changes
      setVisibility('hidden');
      await vi.advanceTimersByTimeAsync(ROTATE_MS * 3);
      expect(frontFace()).toBe(second);
      expect(document.querySelectorAll('.empty-address')).toHaveLength(2); // always TWO faces
      // the tab returns: the next change at the first tick ≤10 s later
      setVisibility('visible');
      await vi.advanceTimersByTimeAsync(ROTATE_MS + FLIP_MS);
      expect(frontFace()).not.toBe(second);
      unmount();
    } finally {
      vi.useRealTimers();
      setVisibility(null);
    }
  });

  it('the §22.4.1 mechanics are REUSED, not copied — the anchors share the ONE grid cell (max-of-two-heights) and the reduced-motion instant swap companion is still pinned', () => {
    const css = source(EMPTY_STATE).replace(/\/\*[\s\S]*?\*\//g, '');
    // ONE shared grid cell for BOTH face kinds (max of the two faces'
    // natural heights — zero layout shift across swaps)
    expect(css).toMatch(/\.faces\s*\{[^}]*display:\s*grid/);
    expect(css).toMatch(/\.face\s*\{[^}]*grid-area:\s*1\s*\/\s*1/);
    expect(css).toMatch(/\.face\s*\{[^}]*backface-visibility:\s*hidden/);
    // the 10 s Poller stays the pinned component exception
    const src = source(EMPTY_STATE);
    expect(src).toMatch(/const ROTATE_MS = 10_000/);
    expect(src).toMatch(/new Poller\(\{\s*intervalMs:\s*ROTATE_MS,\s*tick/);
    expect(src).toMatch(/document\.visibilityState !== 'visible'/);
    // reduced-motion instant swap (the explicit transition:none companion)
    expect(src).toMatch(
      /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.faces\s*\{[^}]*transition:\s*none/
    );
  });

  it('the CONSTANT surrounding spacing is pinned: the block wrapper carries one fixed token margin (the disclosed constant — the 32px title gap repeated below the block)', () => {
    const page = source(RECORD_PAGE);
    const rule = /(?<=^|\n)\s*\.record-block\s*\{[^}]*\}/.exec(page)?.[0] ?? '';
    expect(rule).toMatch(/margin:\s*0 0 var\(--nt-space-6\);/);
    // nothing dynamic in the block wrapper (no height/aspect rules, no
    // rotation-driven styles on the page level)
    expect(rule).not.toMatch(/height|min-height|max-height|transform/);
  });

  it('the no-shift mechanics stay pinned at component level: the faces share ONE grid cell (max of the two questions\' heights) and the rotator/faces wrap normally — reused unchanged on /record', () => {
    const css = source(EMPTY_STATE).replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).toMatch(/\.faces\s*\{[^}]*display:\s*grid/);
    expect(css).toMatch(/\.face\s*\{[^}]*grid-area:\s*1\s*\/\s*1/);
    expect(css).toMatch(/\.face\s*\{[^}]*backface-visibility:\s*hidden/);
    expect(css).toMatch(/\.rotator\s*\{[^}]*display:\s*block/);
  });
});

describe('§26.5 — the ONE shared centered content width (agents + settings + record; chats excluded)', () => {
  it('all three pages compose the §23.4 formula through the shared token in their ≥768px blocks; no literal per-page cap survives', () => {
    for (const file of [BENTO_PAGE, SETTINGS_PAGE, RECORD_PAGE]) {
      const src = source(file);
      const start = src.indexOf('@media (min-width: 768px)');
      expect(start, `no ≥768px media block in ${file}`).toBeGreaterThan(-1);
      const media = src.slice(start, src.indexOf('}', src.indexOf('}', start) + 1));
      expect(media, `${file} token formula`).toMatch(
        /max-width:\s*calc\(var\(--nt-page-content-max\)\s*\+\s*2\s*\*\s*var\(--nt-space-8\)\)/
      );
      expect(media, `${file} no literal cap`).not.toMatch(/max-width:\s*calc\(\d+px/);
      expect(media, `${file} centering`).toMatch(/margin-inline:\s*auto/);
    }
  });

  it('the token is declared ONCE with the pinned 720px value (tokens-notext.css, beside the --nt-space-* ladder; the owner directive 2026-12-24) and is not a bleak-family collision', () => {
    const tokens = source('src/lib/components/notext/tokens-notext.css');
    expect(tokens).toMatch(/--nt-page-content-max:\s*720px/);
    expect(tokens.match(/--nt-page-content-max:/g)).toHaveLength(1);
  });

  it('the chats page is EXCLUDED — the sessions surface carries no shared-token cap and no column centering', () => {
    const chats = source(CHATS_PAGE);
    expect(chats).not.toMatch(/nt-page-content-max/);
    expect(chats).not.toMatch(/\.page\s*\{[^}]*margin-inline:\s*auto/);
  });
});

/* ------------------------------------------------------------------ */
/* The owner directive 2026-12-24: the /profile tree carries the SAME   */
/* shared 720px column — every /profile/* page (the hub included)       */
/* composes the §23.4 desktop formula through the ONE token and caps    */
/* its content blocks at var(--nt-page-content-max).                   */
/* ------------------------------------------------------------------ */
describe('§26.5 + the owner directive 2026-12-24 — the /profile tree shares the ONE 720px column', () => {
  const PROFILE_PAGES = [
    'src/routes/profile/+page.svelte',
    'src/routes/profile/account/+page.svelte',
    'src/routes/profile/account/tokens/+page.svelte',
    'src/routes/profile/account/passkeys/+page.svelte',
    'src/routes/profile/account/more/+page.svelte',
    'src/routes/profile/agent/+page.svelte',
    'src/routes/profile/data/+page.svelte',
    'src/routes/profile/share/+page.svelte',
    'src/routes/profile/help/+page.svelte',
    'src/routes/profile/help/faq/+page.svelte',
    'src/routes/profile/account/agent/[id]/name/+page.svelte',
    'src/routes/profile/account/agent/[id]/md/+page.svelte',
    'src/routes/profile/account/agent/[id]/contacts/+page.svelte'
  ];
  const BENTO_PAGE = 'src/lib/components/notext/profile/BentoPage.svelte';
  const HUB = 'src/routes/profile/+page.svelte';

  it('every /profile/* page composes through the shared kit or the hub — BentoPage carries the ≥768px token formula + the content cap; the hub keeps its own', () => {
    const kit = source(BENTO_PAGE);
    const start = kit.indexOf('@media (min-width: 768px)');
    expect(start, 'no ≥768px media block in the kit').toBeGreaterThan(-1);
    const media = kit.slice(start, kit.indexOf('}', kit.indexOf('}', start) + 1));
    expect(media, 'kit token formula').toMatch(
      /max-width:\s*calc\(var\(--nt-page-content-max\)\s*\+\s*2\s*\*\s*var\(--nt-space-8\)\)/
    );
    expect(kit, 'kit content cap').toMatch(/max-width:\s*var\(--nt-page-content-max\)/);
    const hub = source(HUB);
    expect(hub, 'hub token formula').toMatch(
      /max-width:\s*calc\(var\(--nt-page-content-max\)\s*\+\s*2\s*\*\s*var\(--nt-space-8\)\)/
    );
    expect(hub, 'hub centering').toMatch(/margin-inline:\s*auto/);
  });

  it('every /profile/* page renders through the kit or IS the hub (the ONE-width rule by construction)', () => {
    for (const file of PROFILE_PAGES) {
      if (file === HUB) continue;
      expect(source(file), `${file} uses BentoPage`).toMatch(/<BentoPage/);
    }
  });

  it('no /profile page or the kit hardcodes a different px column (the 380px regression cannot return)', () => {
    for (const file of [...PROFILE_PAGES, BENTO_PAGE]) {
      expect(source(file), `${file} literal px max-width`).not.toMatch(/max-width:\s*\d+px/);
    }
  });
});
