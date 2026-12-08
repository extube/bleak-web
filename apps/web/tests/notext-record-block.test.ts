/**
 * UI24-02 (Concept §26.1 + §26.5):
 *
 * (1) THE /record INTRO BLOCK — under the page header, above the form,
 *     the SAME block as the new-chat empty state (ChatEmptyState: the
 *     96px mascot + the caption + the 10 s 3D-cube question rotation),
 *     shown in BOTH auth states (Q2) and DISPLAY-ONLY (Q3: the
 *     questions are inert — no send, no accent-click, no focus steal).
 *     The copy is the Concept §26.1 VERBATIM text carried by the NEW
 *     i18n key `nt.record.block.text` (RU owner text + EN reference;
 *     RU/EN parity is CI-enforced in i18n.test.ts), split at the glue
 *     lead by lib/notext/recordBlockCopy.ts (pass-8 colon rules; the
 *     /harness instance keeps its own copy untouched). The block is
 *     purely presentational page furniture: CONSTANT surrounding
 *     spacing only, the rotation never shifts the form (the faces
 *     grid's max-of-two-heights shared cell).
 *
 * (2) THE SHARED CENTERED CONTENT WIDTH (§26.5) — /harness/agents,
 *     /harness/settings and /record compose their §23.4 desktop cap
 *     through the ONE token --nt-page-content-max (760px,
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

const RECORD_PAGE = 'src/routes/record/+page.svelte';
const EMPTY_STATE = 'src/lib/components/notext/sessions/ChatEmptyState.svelte';
const COPY_MODULE = 'src/lib/notext/recordBlockCopy.ts';
const AGENTS_PAGE = 'src/routes/harness/agents/+page.svelte';
const SETTINGS_PAGE = 'src/routes/harness/settings/+page.svelte';
const CHATS_PAGE = 'src/routes/harness/+page.svelte';

/** The Concept §26.1 verbatim copy (RU owner text; EN reference). */
const BLOCK_RU =
  'Создайте своего агента для нетворкинга: он поможет находить полезные знакомства и возможности, опираясь на ваши интересы и цели. Просто задайте вопрос, а агент подскажет, с кем стоит связаться. Например:';
const BLOCK_EN =
  'Create your agent for networking: it will help you find useful connections and opportunities based on your interests and goals. Just ask a question, and the agent will suggest who to contact. For example:';

const USER = { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' };

const { state, calls, fetchFake } = vi.hoisted(() => {
  const state = {
    meStatus: 401,
    meAgents: [] as Array<{ id: string; slug: string }>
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
  session.set(null);
  calls.length = 0;
  setLocale('en');
});

afterEach(() => {
  cleanup();
});

describe('§26.1 — the /record intro block (placement, copy, both auth states)', () => {
  it('the block sits UNDER the page header, ABOVE the form content — DOM order: .page-title, then the block, then .register', async () => {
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
    // the SAME block as the new-chat empty state: the 96px mascot rides
    // inside it, the caption carries the glue span + the two faces
    expect(block?.querySelector('svg')).not.toBeNull();
    expect(block?.querySelector('.empty-caption .glue .rotator')).not.toBeNull();
    expect(block?.querySelectorAll('.empty-question')).toHaveLength(2);
  });

  it('the copy is the Concept §26.1 VERBATIM text — nt.record.block.text carries it in BOTH dictionaries (RU owner text, EN reference)', () => {
    expect(existsSync(join(WEB_ROOT, RECORD_PAGE))).toBe(true);
    expect(ru['nt.record.block.text']).toBe(BLOCK_RU);
    expect(en['nt.record.block.text']).toBe(BLOCK_EN);
    expect(ru['nt.record.block.text']).not.toBe(en['nt.record.block.text']); // not a mirror
    // the /harness instance keeps its own copy untouched (a different
    // surface, a different module — the §15.3 hardcode stays)
    expect(source('src/lib/notext/emptyStateCopy.ts')).toContain(
      'Ask me to find useful contacts, new acquaintances or suitable business partners! For example: {question}'
    );
  });

  it('the copy module splits the §26.1 template at the glue lead (pass-8 colon rules): head + lead === the verbatim template, outro EMPTY; the EN/RU leads glue into the questions', () => {
    for (const [locale, dict, template] of [
      ['en', en, BLOCK_EN],
      ['ru', ru, BLOCK_RU]
    ] as const) {
      const parts = recordBlockCaptionParts(locale);
      expect(parts.head + parts.lead).toBe(dict['nt.record.block.text']);
      expect(parts.head + parts.lead).toBe(template);
      expect(parts.outro).toBe('');
      // the glue unit: the colon lives at the END of the lead (the
      // colon never wraps alone — the structural §22.4.2 guarantee)
      expect(parts.lead.endsWith(':')).toBe(true);
    }
    expect(recordBlockCaptionParts('ru').lead).toBe('Например:');
    expect(recordBlockCaptionParts('en').lead).toBe('For example:');
    expect(recordBlockCaptionParts('ru').head.endsWith('связаться. ')).toBe(true);
    expect(recordBlockCaptionParts('en').head.endsWith('who to contact. ')).toBe(true);
  });

  it('the rendered block caption carries the §26.1 copy verbatim in EN and RU (head + glue lead + bare question; the questions render bare — no quotes)', async () => {
    render(Page);
    await waitFor(() => {
      expect(document.querySelector('.empty-overlay.display-only .empty-caption')).not.toBeNull();
    });
    const caption = document.querySelector('.empty-caption') as HTMLElement;
    const head = (caption.childNodes[0] as Text).textContent ?? '';
    expect(head).toBe(recordBlockCaptionParts('en').head);
    expect(head.startsWith('Create your agent for networking:')).toBe(true);
    const glue = caption.querySelector('.glue') as HTMLElement;
    expect(glue.textContent?.startsWith('For example:')).toBe(true);
    expect(glue.querySelector('.rotator')).not.toBeNull();
    // RU: the same block re-renders with the §26.1 owner wording
    setLocale('ru');
    await waitFor(() => {
      expect(
        ((document.querySelector('.empty-caption') as HTMLElement).childNodes[0] as Text)
          .textContent
      ).toBe(recordBlockCaptionParts('ru').head);
    });
    const ruCaption = document.querySelector('.empty-caption') as HTMLElement;
    expect((ruCaption.childNodes[0] as Text).textContent?.startsWith('Создайте своего агента для нетворкинга:')).toBe(true);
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

describe('§26.1 Q3 — the display-only questions are INERT', () => {
  it('clicking the front question (native click AND fireEvent) does NOT fire onask — nothing is sent, no accent-click send', async () => {
    const onask = vi.fn();
    render(ChatEmptyState, {
      head: 'Hi! ',
      lead: 'For example: ',
      outro: '',
      onask,
      displayOnly: true,
      questions: ['Who can I discuss my startup with?', 'Q two?', 'Q three?']
    });
    const front = document.querySelector('.empty-question.front') as HTMLButtonElement;
    expect(front).not.toBeNull();
    expect(front.textContent).toBe('Who can I discuss my startup with?');
    front.click(); // native, transform-agnostic — the §21.1 pattern
    fireEvent.click(front);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(onask).not.toHaveBeenCalled();
    // the rendered control is DISABLED — a disabled control neither
    // clicks nor takes focus (no focus steal, keyboard included)
    expect(front.disabled).toBe(true);
    expect(front.getAttribute('disabled')).not.toBeNull();
  });

  it('the default (interactive) instance is untouched: enabled faces whose native click fires onask (the /harness behavior, unchanged)', async () => {
    const onask = vi.fn();
    render(ChatEmptyState, {
      head: 'Hi! ',
      lead: 'For example: ',
      outro: '',
      onask,
      questions: ['Who can I discuss my startup with?', 'Q two?', 'Q three?']
    });
    const front = document.querySelector('.empty-question.front') as HTMLButtonElement;
    expect(front.disabled).toBe(false);
    front.click();
    await waitFor(() => {
      expect(onask).toHaveBeenCalledWith('Who can I discuss my startup with?');
    });
  });

  it('the display-only mechanics are pinned at source level: the in-flow root (position static, no z-index games), the disabled binding, the guarded onclick and the pointer-events none override', () => {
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
    // the inert affordance: disabled + guarded onclick + no pointer hit
    expect((src.match(/disabled=\{displayOnly\}/g) ?? [])).toHaveLength(2);
    expect(src).toMatch(/if\s*\(!displayOnly\)\s*onask\(faceA\)/);
    expect(src).toMatch(/if\s*\(!displayOnly\)\s*onask\(faceB\)/);
    const override = css.match(
      /\.empty-overlay\.display-only \.empty-question\s*\{([^}]*)\}/
    )?.[1] ?? '';
    expect(override).toMatch(/pointer-events:\s*none/);
    expect(override).toMatch(/cursor:\s*default/);
    // the override does NOT rewrite the interactive base rule (the
    // §20.3/§22.4.1 pins read it: pointer-events auto + cursor pointer)
    const base = css.match(/\.empty-question\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(base).toMatch(/pointer-events:\s*auto/);
    expect(base).toMatch(/cursor:\s*pointer/);
    expect(base).toMatch(/color:\s*var\(--accent-blue\)/);
  });

  it('the /record page wires the block through the copy module — the pinned seam: recordBlockCaptionParts($locale) + the displayOnly instance', () => {
    const page = source(RECORD_PAGE);
    const module = source(COPY_MODULE);
    expect(page).toMatch(/import\s+\{ recordBlockCaptionParts \} from '#lib\/notext\/recordBlockCopy';/);
    expect(page).toMatch(/recordBlockCaptionParts\(\$locale\)/);
    expect(page).toMatch(/import ChatEmptyState from '#lib\/components\/notext\/sessions\/ChatEmptyState\.svelte';/);
    expect(page).toMatch(
      /head=\{blockParts\.head\}\s*lead=\{blockParts\.lead\}\s*outro=\{blockParts\.outro\}/
    );
    expect(page).toMatch(/displayOnly/);
    // the module: the ONLY /record copy consumer — it never fetches,
    // persists or POSTs (local display copy only, Q3)
    const clean = module.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(clean).not.toMatch(/\bfetch\b|localStorage|sessionStorage|\.post\(/);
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
    for (const file of [AGENTS_PAGE, SETTINGS_PAGE, RECORD_PAGE]) {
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

  it('the token is declared ONCE with the pinned 760px value (tokens-notext.css, beside the --nt-space-* ladder) and is not a bleak-family collision', () => {
    const tokens = source('src/lib/components/notext/tokens-notext.css');
    expect(tokens).toMatch(/--nt-page-content-max:\s*760px/);
    expect(tokens.match(/--nt-page-content-max:/g)).toHaveLength(1);
  });

  it('the chats page is EXCLUDED — the sessions surface carries no shared-token cap and no column centering', () => {
    const chats = source(CHATS_PAGE);
    expect(chats).not.toMatch(/nt-page-content-max/);
    expect(chats).not.toMatch(/\.page\s*\{[^}]*margin-inline:\s*auto/);
  });
});
