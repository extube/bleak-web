/**
 * /profile/agent page + sub-page tests (owner directive 2026-12-21 — the
 * /profile hub absorbs the old /harness/agents surface; the files/contacts
 * blocks moved to the /profile/account/agent/<id>/{md,contacts} sub-views)
 * (TZ §8.4, DESIGN §4.5, §18.2; §26.2):
 * the editor save/delete rules (custom-only delete, protected-kind lock,
 * unsaved-changes guard), the identity edit PUT, the block-description
 * footers (§26.2.1 — verbatim copy, geometry pinned; the prompt-preview
 * button + modal are REMOVED, §26.2.2),
 * the delete typed-slug gate +
 * local-key cleanup + navigation, the export-only portability (§18.2: ONE
 * icon button with the owner-pinned arrow-up glyph; import and "New file"
 * have no UI anywhere — the bundle machinery stays a tested pure library),
 * and the degradation states (token-invalid panels + Settings link;
 * session 401 redirect). The transport is a controllable fake — no real
 * network.
 */
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor, within } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { join, sep } from 'node:path';

/* --- the controllable fake transport ------------------------------------ */

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

const { state, calls, fetchFake, pageMock, gotoMock, replaceStateMock } = vi.hoisted(() => {
  const state = {
    agentStatus: 200 as number,
    filesStatus: 200 as number,
    fileStatus: 200 as number,
    promptStatus: 200 as number,
    deleteStatus: 204 as number,
    registerStatus: 201 as number,
    registerCode: '' as string,
    putStatus: 200 as number,
    profileStatus: 201 as number,
    cardStatus: 200 as number,
    /** A promise the profiles GET awaits — a controllable in-flight gate. */
    profileGate: null as Promise<void> | null,
    meAgents: [] as Array<Record<string, unknown>>,
    /** The OWNER contacts (the session surface) + their statuses. */
    contacts: [] as Array<Record<string, unknown>>,
    contactsStatus: 200 as number,
    contactWriteStatus: 201 as number,
    nextContactId: 100
  };
  const calls: Array<{ method: string; path: string; body: unknown; auth: string | null }> = [];
  const respond = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

  const fetchFake = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const path = String(input).replace(/^https?:\/\/[^/]+/, '');
    const method = (init?.method ?? 'GET').toUpperCase();
    const headers = (init?.headers ?? {}) as Record<string, string>;
    let body: unknown;
    try {
      body = init?.body !== undefined ? JSON.parse(String(init.body)) : undefined;
    } catch {
      body = init?.body;
    }
    calls.push({ method, path, body, auth: headers['Authorization'] ?? null });

    // --- agent-token surface ---
    if (path === '/api/agents/a1' && method === 'GET') {
      if (state.agentStatus !== 200) {
        return respond(state.agentStatus, {
          error: { code: state.agentStatus === 401 ? 'unauthorized' : 'suspended', message: 'nope' }
        });
      }
      return respond(200, {
        id: 'a1',
        slug: 'ada',
        name: 'Ada',
        description: 'The first agent',
        status: 'active',
        url_mode: 'path',
        created_at: '2026-12-01T10:00:00Z'
      });
    }
    if (path === '/api/agents/a1' && method === 'PUT') {
      return respond(200, {
        id: 'a1',
        slug: 'ada',
        name: (body as { name?: string })?.name ?? 'Ada',
        description: (body as { description?: string })?.description ?? '',
        status: 'active'
      });
    }
    if (path === '/api/agents/a1/files' && method === 'GET') {
      if (state.filesStatus !== 200) {
        return respond(state.filesStatus, { error: { code: 'unauthorized', message: 'x' } });
      }
      return respond(200, {
        files: [
          { id: 'f1', agent_id: 'a1', path: 'SOUL.md', kind: 'soul', updated_at: '2026-12-01T10:00:00Z' },
          { id: 'f2', agent_id: 'a1', path: 'notes/custom.md', kind: 'custom', updated_at: '2026-12-02T10:00:00Z' },
          { id: 'f3', agent_id: 'a1', path: 'IDENTITY.md', kind: 'identity', updated_at: '2026-12-01T11:00:00Z' },
          { id: 'f4', agent_id: 'a1', path: 'prompts/system-en.md', kind: 'system', updated_at: '2026-12-01T09:00:00Z' },
          { id: 'f5', agent_id: 'a1', path: 'prompts/system-ru.md', kind: 'custom', updated_at: '2026-12-01T09:00:00Z' }
        ]
      });
    }
    const fileMatch = /^\/api\/agents\/a1\/files\/(.+)$/.exec(path);
    if (fileMatch !== null) {
      const filePath = decodeURIComponent(fileMatch[1] ?? '');
      if (method === 'GET') {
        if (state.fileStatus !== 200) {
          return respond(state.fileStatus, { error: { code: 'unauthorized', message: 'x' } });
        }
        return respond(200, {
          id: 'f1',
          agent_id: 'a1',
          path: filePath,
          kind: filePath === 'notes/custom.md' ? 'custom' : 'soul',
          content: `# content of ${filePath}`
        });
      }
      if (method === 'PUT') {
        if (state.putStatus !== 200) {
          return respond(state.putStatus, { error: { code: 'invalid_path', message: 'bad' } });
        }
        return respond(200, {
          id: 'f9',
          agent_id: 'a1',
          path: filePath,
          kind: (body as { kind?: string })?.kind ?? 'custom',
          content: (body as { content?: string })?.content ?? ''
        });
      }
      if (method === 'DELETE') {
        return new Response(null, { status: 204 });
      }
    }
    if (path === '/api/agents/a1/prompt' && method === 'GET') {
      if (state.promptStatus !== 200) {
        return respond(state.promptStatus, { error: { code: 'unauthorized', message: 'x' } });
      }
      return respond(200, { prompt: 'You are Ada.', tokens: 42 });
    }
    if (path === '/api/agents/a1/profiles' && method === 'GET') {
      if (state.profileGate !== null) await state.profileGate;
      return respond(200, {
        profiles: [{ id: 'p1', agent_id: 'a1', kind: 'about', text: 'I am Ada.', tags: ['ai'] }]
      });
    }

    // --- session surface ---
    if (path === '/api/me' && method === 'GET') {
      return respond(200, { user: USER_MOCK, agents: state.meAgents });
    }
    // the OWNER contacts (the session surface — the cookie flows)
    if (path === '/api/me/agents/a1/contacts' && method === 'GET') {
      if (state.contactsStatus !== 200) {
        return respond(state.contactsStatus, {
          error: { code: 'unauthorized', message: 'contacts-down' }
        });
      }
      return respond(200, { contacts: state.contacts });
    }
    if (path === '/api/me/agents/a1/contacts' && method === 'POST') {
      if (state.contactWriteStatus !== 201) {
        return respond(state.contactWriteStatus, { error: { code: 'bad_request', message: 'no' } });
      }
      state.nextContactId += 1;
      const created = {
        id: `c${state.nextContactId}`,
        agent_id: 'a1',
        kind: (body as { kind?: string })?.kind ?? 'other',
        value: (body as { value?: string })?.value ?? ''
      };
      state.contacts = [...state.contacts, created];
      return respond(201, created);
    }
    const contactMatch = /^\/api\/me\/agents\/a1\/contacts\/([^/]+)$/.exec(path);
    if (contactMatch !== null && contactMatch[1] !== undefined) {
      const contactId = contactMatch[1];
      if (method === 'PUT') {
        if (state.contactWriteStatus !== 201) {
          return respond(state.contactWriteStatus, { error: { code: 'bad_request', message: 'no' } });
        }
        const updated = {
          id: contactId,
          agent_id: 'a1',
          kind: (body as { kind?: string })?.kind ?? 'other',
          value: (body as { value?: string })?.value ?? ''
        };
        state.contacts = state.contacts.map((c) => (c.id === contactId ? updated : c));
        return respond(200, updated);
      }
      if (method === 'DELETE') {
        state.contacts = state.contacts.filter((c) => c.id !== contactId);
        return new Response(null, { status: 204 });
      }
    }
    if (path === '/api/me/agents' && method === 'POST') {
      if (state.registerStatus !== 201) {
        return respond(state.registerStatus, {
          error: { code: state.registerCode, message: 'nope' }
        });
      }
      return respond(201, { id: 'a-new', slug: (body as { slug?: string })?.slug ?? 'ada', token: 'a2h_bundletoken99' });
    }
    if (path === '/api/me/agents/a1' && method === 'DELETE') {
      if (state.deleteStatus !== 204) {
        return respond(state.deleteStatus, { error: { code: 'not_found', message: 'gone' } });
      }
      return new Response(null, { status: 204 });
    }

    // --- public A2A ---
    if (path === '/a2a/ada/.well-known/agent-card.json' && method === 'GET') {
      if (state.cardStatus !== 200) return respond(404, { error: { code: 'not_found', message: 'no card' } });
      return respond(200, {
        protocolVersion: '1.0',
        name: 'Ada',
        supportedInterfaces: [{ url: 'https://a2a.notext.me/ada', protocolBinding: 'a2a' }]
      });
    }
    // (§20.1: the public A2A JSON-RPC POST branch is gone — the page makes
    // no such call anymore; the api-client package surface is untouched.)
    return respond(404, { error: { code: 'not_found', message: 'unmocked' } });
  };

  // the sub-pages resolve the agent from the <id> route param
  const pageMock = { url: new URL('http://localhost/profile/agent'), params: { id: 'a1' } };
  const gotoMock = vi.fn();
  const replaceStateMock = vi.fn();
  const USER_MOCK = { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' };
  return { state, calls, fetchFake, pageMock, gotoMock, replaceStateMock, USER_MOCK };
});

vi.mock('$app/state', () => ({ page: pageMock }));
vi.mock('$app/navigation', () => ({ goto: gotoMock, replaceState: replaceStateMock }));
vi.mock('$app/paths', () => ({ resolve: (route: string) => route }));
vi.mock('#lib/notext/api', async () => {
  const { NotextClient: Client } = await import('@bleak/api-client/notext');
  return { notext: new Client({ fetch: fetchFake as typeof fetch }) };
});

import Page from '../src/routes/profile/agent/+page.svelte';
import FilesPage from '../src/routes/profile/account/agent/[id]/md/+page.svelte';
import ContactsPage from '../src/routes/profile/account/agent/[id]/contacts/+page.svelte';
import IdentityCard from '../src/lib/components/notext/agents/IdentityCard.svelte';
import { session } from '../src/lib/notext/session';
import { activeAgent as activeAgentStore, setActiveAgent } from '../src/lib/notext/activeAgent';
import { saveAgentToken, clearAgentToken, agentTokenKey } from '../src/lib/notext/agentTokens';
import { en } from '../src/lib/i18n/en';
import { ru } from '../src/lib/i18n/ru';
import { agentAddressUrl, agentCardUrl } from '../src/lib/config';
import { setLocale } from '#lib/i18n/locale';

// TZ §8.7 sweep: the RU dictionary is fully translated now (the mirrors are
// gone) — these suites pin the EN locale explicitly (they assert the
// DESIGN §6.2 EN copy verbatim); the RU values are audited in i18n.test.ts.
setLocale('en');

const USER = { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' };
const AGENT = { id: 'a1', slug: 'ada', name: 'Ada', public_url: 'https://a2a.notext.me/ada' };
const TOKEN = 'a2h_testtoken1234';

beforeEach(() => {
  localStorage.clear();
  saveAgentToken('a1', TOKEN); // the stored agent token (agent surface)
  session.set({ user: USER, agents: [AGENT], viaFallbackToken: false });
  setActiveAgent('a1');
  calls.length = 0;
  state.agentStatus = 200;
  state.filesStatus = 200;
  state.fileStatus = 200;
  state.promptStatus = 200;
  state.deleteStatus = 204;
  state.registerStatus = 201;
  state.registerCode = '';
  state.putStatus = 200;
  state.profileStatus = 201;
  state.cardStatus = 200;
  state.meAgents = [AGENT];
  state.profileGate = null;
  state.contacts = [];
  state.contactsStatus = 200;
  state.contactWriteStatus = 201;
  pageMock.url = new URL('http://localhost/profile/agent');
  pageMock.params = { id: 'a1' };
});

afterEach(() => {
  cleanup();
});

const t = (key: keyof typeof en): string => en[key];

/* ------------------------------------------------------------------ */
/* (a) identity: the §25.1 display-only rebuild (reference-2.png LAYOUT) */
/* ------------------------------------------------------------------ */

describe('page — identity card (§25.1 redesign)', () => {
  it('§25.1: the Persona header (h2) and the top-right public-card link — the §23.2 agentAddressUrl matrix (the address AT ITS ROOT; DEV opens the hub form), rel=external, title = the full URL, aria = nt.agents.identity.public', async () => {
    render(Page);
    await waitFor(() => {
      expect(screen.getByText(t('nt.agents.identity.title'))).toBeTruthy();
    });
    // §25.4: the title re-valued EN "Persona" / RU «Личность»
    expect(screen.getByText('Persona')).toBeTruthy();
    expect(ru['nt.agents.identity.title']).toBe('Личность');
    const link = screen.getByRole('link', { name: t('nt.agents.identity.public') });
    expect(link.getAttribute('href')).toBe(agentAddressUrl('ada', 'DEV'));
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('external');
    // §18.5a: the full URL as the title
    expect(link.getAttribute('title')).toBe(agentAddressUrl('ada', 'DEV'));
  });

  it('§25.1: the removed card anatomy is GONE — no edit button/form, no Username row, no .domain boxed block, no caption node, no View-JSON button; the six keys are out of BOTH dictionaries', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.identity.title')));
    // the disclosed removals (§25.1.8 + the flagged retirements)
    expect(screen.queryByRole('button', { name: t('nt.agents.identity.card') })).toBeNull();
    expect(screen.queryByText('Edit name and description')).toBeNull();
    expect(screen.queryByText('Username')).toBeNull();
    expect(screen.queryByText(t('nt.agents.identity.card_error'))).toBeNull(); // happy path
    expect(document.querySelector('.domain')).toBeNull();
    // the View-JSON action button is gone — the JSON view's ONLY card
    // entry is the @{slug} button now (same tooltip/aria, new home)
    expect(document.querySelector('.view-json')).toBeNull();
    const viewJsonButtons = screen.getAllByRole('button', {
      name: t('nt.agents.identity.view_json')
    });
    expect(viewJsonButtons).toHaveLength(1);
    expect(viewJsonButtons[0]?.textContent).toBe('@ada');
    // the six removed keys (§25.4): edit/save/name/description/slug +
    // nt.agents.domain.caption — absent from BOTH dictionaries
    for (const dict of [en, ru]) {
      for (const key of [
        'nt.agents.identity.edit',
        'nt.agents.identity.save',
        'nt.agents.identity.name',
        'nt.agents.identity.description',
        'nt.agents.identity.slug',
        'nt.agents.domain.caption'
      ] as const) {
        expect(Object.hasOwn(dict, key)).toBe(false);
      }
    }
  });

  it('§25.1: the head is the pixel-agent avatar LEFT (decorative) + the text column — line 1 @{slug} is a real <button> with the view_json tooltip, line 2 the canonical domain link + kept copy', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.identity.title')));
    // line 1: the heading carries @ + slug; the button opens the JSON view
    expect(screen.getByText('@ada')).toBeTruthy();
    const slugButton = screen.getByRole('button', { name: t('nt.agents.identity.view_json') });
    expect(slugButton.textContent).toBe('@ada');
    expect(slugButton.getAttribute('title')).toBe(t('nt.agents.identity.view_json'));
    // line 2: the canonical display text in EVERY mode (§22.1.2); the DEV
    // href opens the localhost hub form (§22.5.2/§23.2)
    const address = screen.getByText('ada.notext.me').closest('a');
    expect(address?.getAttribute('href')).toBe(agentAddressUrl('ada', 'DEV'));
    expect(address?.getAttribute('target')).toBe('_blank');
    expect(address?.getAttribute('rel')).toBe('external');
    expect(address?.getAttribute('title')).toBe(agentAddressUrl('ada', 'DEV'));
    expect(address?.getAttribute('aria-label')).toBe(t('nt.agents.domain.open'));
    // source pins (happy-dom cannot compute scoped styles): the pixel
    // avatar is the agent.png artwork (the 2026-12-10 mascot swap, 56px, display-only);
    // the @{slug} button is transparent/borderless with cursor:pointer,
    // 16px/600; ≤600px the head STAYS a row (the column-stack rule dropped)
    const src = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/agents/IdentityCard.svelte'),
      'utf8'
    );
    expect(src).toMatch(/<img src=\{agentIcon\} alt="" width="56" height="56" \/>/);
    expect(src).not.toMatch(/linear-gradient/); // the gradient-initial circle is gone
    const slugRule = src.match(/\.slug-btn\s*\{[^}]*\}/)?.[0] ?? '';
    expect(slugRule).toContain('cursor: pointer');
    expect(slugRule).toContain('font-size: 16px');
    expect(slugRule).toContain('font-weight: 600');
    expect(src).not.toMatch(/@media[^{]*600px[^{]*\{[^}]*flex-direction:\s*column/);
  });

  it('§25.1: clicking @{slug} fetches the public card and opens the SAME focus-trapped JsonModal the removed View-JSON button opened — title = view_json, the pinned bottom-right copy icon (§17.1) stays', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
      writable: true
    });
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.identity.title')));
    await fireEvent.click(screen.getByRole('button', { name: t('nt.agents.identity.view_json') }));
    await waitFor(() => {
      const get = calls.find(
        (c) => c.method === 'GET' && c.path === '/a2a/ada/.well-known/agent-card.json'
      );
      expect(get).toBeTruthy();
      expect(screen.getByRole('dialog')).toBeTruthy();
      expect(screen.getByText(/"protocolVersion": "1.0"/)).toBeTruthy();
    });
    // the modal's pinned copy icon (§17.1) — the same data, one GET per click
    const dialog = screen.getByRole('dialog');
    const copyButton = within(dialog).getByRole('button', { name: t('nt.common.copy') });
    await fireEvent.click(copyButton);
    expect(writeText).toHaveBeenCalledWith(
      JSON.stringify(
        {
          protocolVersion: '1.0',
          name: 'Ada',
          supportedInterfaces: [{ url: 'https://a2a.notext.me/ada', protocolBinding: 'a2a' }]
        },
        null,
        2
      )
    );
    await waitFor(() => {
      expect((dialog as HTMLElement).querySelector('[role="status"]')?.textContent).toBe('Copied');
    });
  });

  it('§25.1: the Information section — exactly TWO rows, label left / value right: Status + the SAME green-Active chip, Created + the iso date part', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.identity.title')));
    expect(screen.getByText(t('nt.agents.identity.info'))).toBeTruthy();
    expect(ru['nt.agents.identity.info']).toBe('Информация');
    const rows = document.querySelectorAll('.info > .row');
    expect(rows).toHaveLength(2);
    expect(screen.getByText(t('nt.agents.identity.status'))).toBeTruthy();
    expect(screen.getByText(t('nt.agents.status.active'))).toBeTruthy();
    expect(screen.getByText(t('nt.agents.identity.created'))).toBeTruthy();
    expect(screen.getByText('2026-12-01')).toBeTruthy();
    // label left / value right (§25.1.7 — the space-between rule)
    const rowRule = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/agents/IdentityCard.svelte'),
      'utf8'
    ).match(/\.row\s*\{[^}]*\}/)?.[0];
    expect(rowRule).toContain('justify-content: space-between');
  });

  it('§25.1: the bottom links row keeps exactly ONE item — the mode-composed Agent Card external link (the §23.2 agentCardUrl matrix)', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.identity.title')));
    const card = screen.getByText(t('nt.agents.identity.card')).closest('a');
    expect(card?.getAttribute('href')).toBe(agentCardUrl('ada', 'DEV'));
    expect(card?.getAttribute('target')).toBe('_blank');
    expect(card?.getAttribute('rel')).toBe('external');
    expect(card?.getAttribute('title')).toBe(agentCardUrl('ada', 'DEV'));
    // exactly ONE item in the links row (the View-JSON button is gone)
    const links = document.querySelectorAll('.links > a');
    expect(links).toHaveLength(1);
    expect(document.querySelector('.links > button')).toBeNull();
  });

  it('§25.1: the line-2 copy affordance copies the composed URL with the green-check feedback (§13.0) — exactly ONE IconCopyButton on the card', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
      writable: true
    });
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.identity.title')));
    const copyButton = screen.getByRole('button', { name: t('nt.common.copy') });
    expect(copyButton.classList.contains('icon-copy')).toBe(true);
    expect(screen.queryByText(t('nt.common.copy'))).toBeNull();
    await fireEvent.click(copyButton);
    expect(writeText).toHaveBeenCalledWith(agentAddressUrl('ada', 'DEV'));
    await waitFor(() => {
      expect(document.querySelector('[role="status"]')?.textContent).toBe(t('nt.reveal.copied'));
    });
  });

  it('§25.1: the RU render — «Личность», «Информация», «Статус», «Создан»; the retired labels are gone', async () => {
    try {
      setLocale('ru');
      render(Page);
      await waitFor(() => screen.getByText('Личность'));
      expect(screen.getByText('Информация')).toBeTruthy();
      expect(screen.getByText('Статус')).toBeTruthy();
      expect(screen.getByText('Создан')).toBeTruthy();
      expect(screen.queryByText('Имя пользователя')).toBeNull();
      expect(screen.queryByText('Режим адреса')).toBeNull();
    } finally {
      setLocale('en');
    }
  });
});

/* ------------------------------------------------------------------ */
/* (b) persona files: save/delete rules + path validation + guard        */
/* ------------------------------------------------------------------ */

describe('page — agent files (editor rules)', () => {
  it('§13.1.1: the list EXCLUDES system prompt files (kind system + the prompts/system-*.md path backstop)', async () => {
    render(FilesPage);
    await waitFor(() => screen.getByText('SOUL.md'));
    // the user's persona files render…
    expect(screen.getByText('IDENTITY.md')).toBeTruthy();
    expect(screen.getByText('notes/custom.md')).toBeTruthy();
    // …the seeded system prompt files never do
    expect(screen.queryByText('prompts/system-en.md')).toBeNull();
    expect(screen.queryByText('prompts/system-ru.md')).toBeNull();
  });

  it('lists the rows; expanding a protected row shows the lock hint, custom shows Delete', async () => {
    render(FilesPage);
    await waitFor(() => screen.getByText('SOUL.md'));
    await fireEvent.click(screen.getByText('SOUL.md'));
    await waitFor(() => {
      expect(screen.getByText(t('nt.agents.files.locked'))).toBeTruthy();
      expect(screen.queryByText(t('nt.agents.files.delete'))).toBeNull();
    });
    await fireEvent.click(screen.getByText('notes/custom.md'));
    await waitFor(() => {
      expect(screen.getByText(t('nt.agents.files.delete'))).toBeTruthy();
    });
  });

  it('Save PUTs the file with kind preserved (the agent token attached)', async () => {
    render(FilesPage);
    await waitFor(() => screen.getByText('SOUL.md'));
    await fireEvent.click(screen.getByText('SOUL.md'));
    await waitFor(() => {
      const area = screen.getByLabelText('SOUL.md') as HTMLTextAreaElement;
      expect(area.value).toBe('# content of SOUL.md');
    });
    const area = screen.getByLabelText('SOUL.md') as HTMLTextAreaElement;
    fireEvent.input(area, { target: { value: '# new soul' } });
    await fireEvent.click(screen.getByText(t('nt.agents.files.save')));
    await waitFor(() => {
      const put = calls.find(
        (c) => c.method === 'PUT' && c.path === '/api/agents/a1/files/SOUL.md'
      );
      expect(put).toBeTruthy();
      expect((put?.body as { content?: string })?.content).toBe('# new soul');
      expect((put?.body as { kind?: string })?.kind).toBe('soul');
      expect(put?.auth).toBe(`Bearer ${TOKEN}`);
    });
  });

  it('the owner directive 2026-12-24: ABOUT.md is creatable on /md — the "+ Create ABOUT.md" row PUTs the optional slot (kind custom, starter content) while it is missing', async () => {
    render(FilesPage);
    // the fixture has NO ABOUT.md — the create row renders
    const createBtn = await waitFor(() => screen.getByRole('button', { name: t('nt.agents.files.create') }));
    expect(createBtn).toBeTruthy();
    await fireEvent.click(createBtn);
    await waitFor(() => {
      const put = calls.find(
        (c) => c.method === 'PUT' && c.path === '/api/agents/a1/files/ABOUT.md'
      );
      expect(put).toBeTruthy();
      expect((put?.body as { content?: string })?.content).toBe('# About\n\n');
      expect((put?.body as { kind?: string })?.kind).toBe('custom');
      expect(put?.auth).toBe(`Bearer ${TOKEN}`);
    });
  });

  it('§18.2c + §26.2.2: "New file" AND the prompt-preview button are deleted — the footer keeps NO interactive controls (the §26.2.1 description footer only)', async () => {
    render(FilesPage);
    await waitFor(() => screen.getByText('SOUL.md'));
    // the buttons and their whole flows are gone
    expect(screen.queryByText('New file')).toBeNull();
    expect(screen.queryByText(t('nt.agents.files.save'))).toBeNull();
    expect(document.querySelector('form')).toBeNull();
    expect(document.querySelector('.new-file')).toBeNull();
    // the prompt-preview i18n keys are GONE from both dictionaries (§26.4)
    expect(en).not.toHaveProperty('nt.agents.files.prompt');
    expect(en).not.toHaveProperty('nt.agents.files.prompt_title');
    expect(ru).not.toHaveProperty('nt.agents.files.prompt');
    expect(ru).not.toHaveProperty('nt.agents.files.prompt_title');
    // the removed label renders nowhere
    expect(screen.queryByText('Preview persona prompt')).toBeNull();
    // the footer keeps NO interactive controls: the §26.2.1 description
    // footer (verbatim) is the only footer content
    const blockDesc = document.querySelector('.files > p.block-desc');
    expect(blockDesc?.textContent).toBe(t('nt.agents.files.desc'));
    expect(blockDesc?.querySelectorAll('button, a, input')).toHaveLength(0);
    // list/edit/delete behavior is unchanged: a row still expands into the editor
    await fireEvent.click(screen.getByText('SOUL.md'));
    await waitFor(() => {
      expect(screen.getByLabelText('SOUL.md')).toBeTruthy();
    });
  });

  it('custom-only Delete goes through the confirm dialog → DELETE', async () => {
    render(FilesPage);
    await waitFor(() => screen.getByText('notes/custom.md'));
    await fireEvent.click(screen.getByText('notes/custom.md'));
    await waitFor(() => screen.getByText(t('nt.agents.files.delete')));
    await fireEvent.click(screen.getByText(t('nt.agents.files.delete')));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(t('nt.agents.files.delete_body'))).toBeTruthy();
    await fireEvent.click(within(dialog).getByText(t('nt.agents.files.delete_confirm')));
    await waitFor(() => {
      expect(calls.find((c) => c.method === 'DELETE' && c.path.includes('custom.md'))).toBeTruthy();
    });
  });

  it('the unsaved-changes guard: switching rows with a dirty editor asks first, then loads the other row', async () => {
    render(FilesPage);
    await waitFor(() => screen.getByText('SOUL.md'));
    await fireEvent.click(screen.getByText('SOUL.md'));
    await waitFor(() => screen.getByLabelText('SOUL.md'));
    const area = screen.getByLabelText('SOUL.md') as HTMLTextAreaElement;
    fireEvent.input(area, { target: { value: '# dirty' } });
    await fireEvent.click(screen.getByText('notes/custom.md'));
    // the guard fires (confirm dialog), the editor is NOT switched yet
    await waitFor(() => screen.getByText(t('nt.agents.files.unsaved_body')));
    await fireEvent.click(screen.getByText(t('nt.agents.files.unsaved_confirm')));
    await waitFor(() => {
      expect(screen.getByLabelText('notes/custom.md')).toBeTruthy();
    });
  });
});

/* ------------------------------------------------------------------ */
/* UI26-02 (§26.2) — block-description footers + the prompt removal       */
/* ------------------------------------------------------------------ */

describe('UI26-02 §26.2 — the agent-page block-description footers', () => {
  /** The §26.2.1 verbatim footers, keyed by the block shell — the
   * selector/identity/danger blocks live on the /profile/agent hub, the
   * files block on the /profile/account/agent/<id>/md sub-view. */
  const HUB_FOOTERS: Array<[string, string]> = [
    ['.selector', 'nt.agents.selector.desc'],
    ['.card', 'nt.agents.identity.desc'],
    ['.danger', 'nt.agents.danger.desc']
  ];
  const FILES_FOOTERS: Array<[string, string]> = [['.files', 'nt.agents.files.desc']];

  it('every block carries the verbatim §26.2.1 description footer as its LAST child — muted small text, no interactive elements (purely additive: title + content precede it, geometry pinned)', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.identity.title')));
    for (const [shell, key] of HUB_FOOTERS) {
      const block = document.querySelector(shell) as HTMLElement;
      expect(block, `shell ${shell} renders`).toBeTruthy();
      const footer = block.querySelector(':scope > p.block-desc') as HTMLElement;
      expect(footer, `footer in ${shell}`).toBeTruthy();
      expect(footer.textContent).toBe(t(key as keyof typeof en));
      // the footer is the LAST element child of the block shell
      expect(Array.from(block.children).at(-1)).toBe(footer);
      // NO interactive elements in the footer (a plain muted paragraph)
      expect(footer.querySelectorAll('button, a, input')).toHaveLength(0);
      // everything existing precedes the footer (no push/shift): the title
      // (the block's first content node) is BEFORE the footer
      const title = block.querySelector('.panel-title, h2');
      if (title) {
        expect(
          (title as HTMLElement).compareDocumentPosition(footer) &
            Node.DOCUMENT_POSITION_FOLLOWING
        ).toBeTruthy();
      }
    }
    // the AgentSelector's chips row keeps its position (the footer is below it)
    const selector = document.querySelector('.selector') as HTMLElement;
    const row = selector.querySelector(':scope > .row');
    expect(row).toBeTruthy();
    expect(
      (row as HTMLElement).compareDocumentPosition(selector.querySelector(':scope > p.block-desc') as Element) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    // the FILES footer moved with the files surface (the md sub-view)
    cleanup();
    render(FilesPage);
    await waitFor(() => screen.getByText('SOUL.md'));
    for (const [shell, key] of FILES_FOOTERS) {
      const block = document.querySelector(shell) as HTMLElement;
      expect(block, `shell ${shell} renders`).toBeTruthy();
      const footer = block.querySelector(':scope > p.block-desc') as HTMLElement;
      expect(footer, `footer in ${shell}`).toBeTruthy();
      expect(footer.textContent).toBe(t(key as keyof typeof en));
      expect(Array.from(block.children).at(-1)).toBe(footer);
      expect(footer.querySelectorAll('button, a, input')).toHaveLength(0);
    }
  });

  it('the §26.2.1 footers carry the verbatim RU copy (UI26-02 §26.4 — RU mirrors §26.2 exactly)', async () => {
    setLocale('ru');
    render(Page);
    await waitFor(() => screen.getByText(ru['nt.agents.identity.title']));
    const FOOTERS_RU: Array<[string, string, string]> = [
      ['.selector', 'nt.agents.selector.desc', 'ru'],
      ['.card', 'nt.agents.identity.desc', 'ru'],
      ['.danger', 'nt.agents.danger.desc', 'ru']
    ];
    for (const [shell, key] of FOOTERS_RU) {
      const footer = document.querySelector(`${shell} > p.block-desc`);
      expect(footer, `RU footer in ${shell}`).toBeTruthy();
      expect(footer?.textContent).toBe(ru[key as keyof typeof ru]);
    }
    // the files footer on the md sub-view
    cleanup();
    render(FilesPage);
    await waitFor(() => screen.getByText('SOUL.md'));
    const filesFooter = document.querySelector('.files > p.block-desc');
    expect(filesFooter, 'RU files footer').toBeTruthy();
    expect(filesFooter?.textContent).toBe(ru['nt.agents.files.desc']);
    setLocale('en');
  });
});

describe('UI26-02 §26.2.2 — the prompt-preview removal (sanctioned rewrite, the §18 precedent)', () => {
  it('PromptPreviewModal.svelte is GONE and nothing references it (the only importer — PersonaFiles — was cleaned; the load-File machinery STAYS for the file viewer)', () => {
    const modalPath = join(WEB_ROOT, 'src/lib/components/notext/agents/PromptPreviewModal.svelte');
    expect(() => readFileSync(modalPath, 'utf8')).toThrow();
    const personaSrc = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/agents/PersonaFiles.svelte'),
      'utf8'
    );
    expect(personaSrc).not.toMatch(/import PromptPreviewModal/);
    expect(personaSrc).not.toMatch(/promptLabel|promptOpen|files\.prompt/);
    // the per-file loader prop STAYS (the file viewer's machinery)
    expect(personaSrc).toMatch(/loadFile/);
    const pageSrc = readFileSync(
      join(WEB_ROOT, 'src/routes/profile/account/agent/[id]/md/+page.svelte'),
      'utf8'
    );
    expect(pageSrc).not.toMatch(/import PromptPreviewModal/);
    // the GET …/prompt endpoint stays dropped from this UI (§13.1.5)
    expect(pageSrc).toMatch(/filesLoadFile/);
  });
});

/* ------------------------------------------------------------------ */
/* (c) §19.1/§20.1 — the Network block is DELETED (negative pin)         */
/* ------------------------------------------------------------------ */

describe('page — network deleted (Concept §19.1, DESIGN §20.1 — negative pin)', () => {
  /** All 19 removed `nt.agents.network.*` keys (DESIGN §20.5). */
  const NETWORK_KEYS = [
    'nt.agents.network.title',
    'nt.agents.network.explainer',
    'nt.agents.network.filter_status',
    'nt.agents.network.filter_context',
    'nt.agents.network.refresh',
    'nt.agents.network.load_more',
    'nt.agents.network.empty',
    'nt.agents.network.counterparty.unknown',
    'nt.agents.network.counterparty.with',
    'nt.agents.network.role.local',
    'nt.agents.network.role.remote',
    'nt.agents.network.artifacts',
    'nt.agents.network.data',
    'nt.agents.network.error',
    'nt.agents.network.status.all',
    'nt.agents.network.status.queued',
    'nt.agents.network.status.working',
    'nt.agents.network.status.completed',
    'nt.agents.network.status.failed'
  ];

  it('the with-agent page renders NO Network section: no network copy, no panel between persona files and the danger zone', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.identity.title')));
    // the panel is gone — no "Network" heading, no explainer, no A2A copy
    expect(screen.queryByText('Network')).toBeNull();
    expect(screen.queryByText('Сеть')).toBeNull();
    expect(screen.queryByText('No A2A traffic yet.')).toBeNull();
    expect(screen.queryByText('Трафика A2A пока нет.')).toBeNull();
    expect(screen.queryByLabelText('Status')).toBeNull();
    expect(screen.queryByLabelText('Context ID')).toBeNull();
    // the surviving panel order is pinned: selector → identity →
    // persona files → danger zone (the network slot between the persona
    // block and the danger zone disappears)
    const pageSrc = readFileSync(
      join(WEB_ROOT, 'src/routes/profile/agent/+page.svelte'),
      'utf8'
    );
    expect(pageSrc).not.toMatch(/NetworkPanel/);
    // the hub's panel order is pinned: selector → identity → the per-agent
    // menu rows (the sub-view links) → danger zone (the files/contacts
    // surfaces moved to the /profile/account/agent/<id> sub-views)
    const order = [
      '<AgentSelector',
      '<IdentityCard',
      '<BlockCard',
      '<DangerZone'
    ].map((needle) => pageSrc.indexOf(needle));
    for (const index of order) expect(index, 'all four panels render').toBeGreaterThan(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('no network transport call happens on any render state of the page', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.identity.title')));
    await new Promise((resolve) => setTimeout(resolve, 50)); // settle effects
    // the Agent Card link (IdentityCard) still fires — the JSON-RPC calls do not
    const rpc = calls.filter((c) => c.path === '/a2a/ada');
    expect(rpc, 'no tasks/list or tasks/get call to /a2a/{slug}').toEqual([]);
    expect(
      calls.some((c) => JSON.stringify(c.body ?? null).includes('tasks/list'))
    ).toBe(false);
  });

  it('the 19 nt.agents.network.* keys are absent from BOTH dictionaries (§20.5 — 0 new · 0 re-valued · 19 removed)', () => {
    for (const key of NETWORK_KEYS) {
      expect(en, key).not.toHaveProperty(key);
      expect(ru, key).not.toHaveProperty(key);
    }
  });
});

/* ------------------------------------------------------------------ */
/* (d) portability (§18.2): export-only — the import entry is gone       */
/* ------------------------------------------------------------------ */

describe('page — portability (§13.1.6 icon button, §18.2 export-only)', () => {
  it('§18.2a: exactly ONE icon button renders — Export — with its native-title tooltip (no import affordance anywhere)', async () => {
    render(FilesPage);
    await waitFor(() => {
      const exportIcon = screen.getByRole('button', {
        name: t('nt.agents.portability.export')
      });
      expect(exportIcon.getAttribute('title')).toBe(t('nt.agents.portability.export'));
    });
    // the import button is DELETED outright — no UI entry for bundle import
    expect(screen.queryByRole('button', { name: 'Import bundle' })).toBeNull();
    expect(document.querySelector('input[type="file"]')).toBeNull();
    // the blue text buttons are gone (the labels live only in title/aria)
    expect(screen.queryByText(t('nt.agents.portability.export'))).toBeNull();
    // the removed keys cannot resurface as copy anywhere (§18.8)
    expect(en).not.toHaveProperty('nt.agents.portability.import');
    expect(en).not.toHaveProperty('nt.agents.portability.blocked');
    expect(en).not.toHaveProperty('nt.agents.portability.imported_partial');
  });

  it('§18.9-4: the export glyph is the owner-pinned arrow-up-out-of-tray path the Import button used (source pin — happy-dom cannot inspect scoped SVG paths)', () => {
    const src = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/agents/PortabilityPanel.svelte'),
      'utf8'
    );
    // §18.0 evidence: the import glyph `M8 9V2M5 4.5l3-3 3 3M2.5 10.5v3h11v-3`
    // IS the correct export icon (the previous iterations' icons were swapped)
    expect(src).toMatch(/M8 9V2M5 4\.5l3-3 3 3M2\.5 10\.5v3h11v-3/);
    // the old arrow-down-into-tray export glyph is gone
    expect(src).not.toMatch(/M8 2v7M5 6\.5l3 3 3-3/);
    // the whole import side is deleted: no hidden .json input, no import
    // machinery props/handlers (no orphaned wiring)
    expect(src).not.toMatch(/type="file"/);
    expect(src).not.toMatch(
      /runImport|onimported|exportable|importLabel|pickFile|handleFile|applyResult|importing|importMessage/
    );
    // the remaining props contract is `{ onexport }` only
    expect(src).toMatch(/let \{ onexport \}: Props = \$props\(\);/);
  });

  it('§18.2a: zero import affordance in EVERY render state — no-agent state and the token-degraded states too', async () => {
    // the no-agent state (§14.1.2): the panel is not rendered at all — no
    // export button, no import button, no hidden file input (the hub's
    // no-agent card — the sub-views have no no-agent branch)
    session.set({ user: USER, agents: [], viaFallbackToken: false });
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.no_agent')));
    expect(screen.queryByRole('button', { name: t('nt.agents.portability.export') })).toBeNull();
    expect(document.querySelector('input[type="file"]')).toBeNull();
    cleanup();
    // the token-degraded state: the persona panel is token-gated — no
    // portability controls render there either
    session.set({ user: USER, agents: [AGENT], viaFallbackToken: false });
    state.agentStatus = 401;
    render(FilesPage);
    await waitFor(() => {
      expect(screen.getAllByText(t('nt.agents.token.invalid')).length).toBeGreaterThan(0);
    });
    expect(screen.queryByRole('button', { name: t('nt.agents.portability.export') })).toBeNull();
    expect(document.querySelector('input[type="file"]')).toBeNull();
  });

  it('export assembles the bundle from fresh GETs and downloads {slug}-a2a-bundle.json', async () => {
    const created: Blob[] = [];
    const objectUrls: string[] = [];
    const revokeSpy = vi.fn();
    const original = {
      create: URL.createObjectURL,
      revoke: URL.revokeObjectURL
    };
    URL.createObjectURL = ((blob: Blob) => {
      created.push(blob);
      const url = `blob:fake-${created.length}`;
      objectUrls.push(url);
      return url;
    }) as typeof URL.createObjectURL;
    URL.revokeObjectURL = revokeSpy as typeof URL.revokeObjectURL;

    try {
      render(FilesPage);
      const exportIcon = await screen.findByRole('button', {
        name: t('nt.agents.portability.export')
      });
      await fireEvent.click(exportIcon);
      await waitFor(() => {
        expect(created.length).toBe(1);
      });
      // the bundle GETs went out with the agent token
      expect(calls.find((c) => c.path === '/api/agents/a1/profiles')?.auth).toBe(`Bearer ${TOKEN}`);
      expect(
        calls.find((c) => c.path === '/api/agents/a1/files/SOUL.md' && c.method === 'GET')
      ).toBeTruthy();
      const text = await created[0]?.text();
      const bundle = JSON.parse(text ?? '{}') as Record<string, unknown>;
      expect(bundle.version).toBe(1);
      expect(bundle.kind).toBe('notext-a2a-bundle');
      expect((bundle.agent as Record<string, unknown>).slug).toBe('ada');
      expect(revokeSpy).toHaveBeenCalledWith(objectUrls[0]);
    } finally {
      URL.createObjectURL = original.create;
      URL.revokeObjectURL = original.revoke;
    }
  });

  it('the export button disables while the operation runs (the 16px spinner replaces the icon)', async () => {
    // the export's profiles GET gates on this promise — the operation
    // stays in flight while the assertions run
    const gate: { release: (() => void) | null } = { release: null };
    let created = 0;
    const originalCreate = URL.createObjectURL;
    URL.createObjectURL = ((_blob: Blob) => {
      created += 1;
      return `blob:fake-${created}`;
    }) as typeof URL.createObjectURL;
    try {
      state.profileGate = new Promise<void>((resolve) => {
        gate.release = resolve;
      });
      render(FilesPage);
      const exportIcon = await screen.findByRole('button', {
        name: t('nt.agents.portability.export')
      });
      void exportIcon.click();
      await waitFor(() => {
        expect(
          (screen.getByRole('button', { name: t('nt.agents.portability.export') }) as HTMLButtonElement)
            .disabled
        ).toBe(true);
        // the spinner replaces the icon while the operation runs
        expect(document.querySelector('.portability .spinner')).toBeTruthy();
      });
    } finally {
      gate.release?.();
      URL.createObjectURL = originalCreate;
    }
  });

  it('§18.9-5: bundle import has NO UI entry — the panel renders no file input and the import machinery is library-only (tests/notext-bundle.test.ts keeps it green)', async () => {
    render(FilesPage);
    await waitFor(() => screen.getByText(t('nt.agents.files.title')));
    // no hidden .json input anywhere on the page (the old import opener)
    expect(document.querySelector('input[type="file"]')).toBeNull();
    // dropping a bundle file through the DOM would have no handler — the
    // library round-trip (parseBundle → importBundle, blocked-if-owned,
    // ≤2 MB) is pinned at lib level, zero UI importers (sweep-pinned)
  });

  it('§14.1.2: the no-agent state renders NO portability controls at all (no export, no import, no hidden input)', async () => {
    session.set({ user: USER, agents: [], viaFallbackToken: false });
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.no_agent')));
    // both bundle icons are meaningless without an agent — the
    // PortabilityPanel is not rendered in this branch (§14.1.2)
    expect(
      screen.queryByRole('button', { name: t('nt.agents.portability.export') })
    ).toBeNull();
    expect(document.querySelector('input[type="file"]')).toBeNull();
    // the card keeps only the note + the Register link
    expect(screen.getByText(t('nt.agents.no_agent'))).toBeTruthy();
    expect(screen.getByText(t('nt.harness.empty.button'))).toBeTruthy();
  });
});

/* ------------------------------------------------------------------ */
/* (e) danger zone: typed-slug gate + cleanup + navigation               */
/* ------------------------------------------------------------------ */

describe('page — danger zone (delete)', () => {
  it('the red confirm is disabled until the slug is typed exactly; then DELETE runs', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.danger.delete')));
    await fireEvent.click(screen.getByText(t('nt.agents.danger.delete')));
    const dialog = await waitFor(() => screen.getByRole('dialog'));
    expect(
      within(dialog).getByText(
        t('nt.agents.danger.confirm_body').replace('{name}', 'Ada').replace('{slug}', 'ada')
      )
    ).toBeTruthy();
    const confirm = within(dialog).getByRole('button', { name: t('nt.agents.danger.confirm_delete') });
    expect((confirm as HTMLButtonElement).disabled).toBe(true);
    const typed = within(dialog).getByLabelText(
      t('nt.agents.danger.type').replace('{slug}', 'ada')
    ) as HTMLInputElement;
    await fireEvent.input(typed, { target: { value: 'ad' } });
    expect((confirm as HTMLButtonElement).disabled).toBe(true);
    await fireEvent.input(typed, { target: { value: 'ada' } });
    expect((confirm as HTMLButtonElement).disabled).toBe(false);
    await fireEvent.click(confirm);
    await waitFor(() => {
      const del = calls.find((c) => c.method === 'DELETE' && c.path === '/api/me/agents/a1');
      expect(del).toBeTruthy();
    });
    // 204 → the local keys are cleared + navigate /harness (state A)
    await waitFor(() => {
      expect(localStorage.getItem(agentTokenKey('a1'))).toBeNull();
      expect(localStorage.getItem('notext.activeAgent')).toBeNull();
      expect(gotoMock).toHaveBeenCalledWith('/harness');
    });
  });

  it('a 404 shows the gone copy and refreshes me (no navigation)', async () => {
    state.deleteStatus = 404;
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.danger.delete')));
    await fireEvent.click(screen.getByText(t('nt.agents.danger.delete')));
    const dialog = await waitFor(() => screen.getByRole('dialog'));
    const typed = within(dialog).getByLabelText(
      t('nt.agents.danger.type').replace('{slug}', 'ada')
    ) as HTMLInputElement;
    await fireEvent.input(typed, { target: { value: 'ada' } });
    await fireEvent.click(within(dialog).getByRole('button', { name: t('nt.agents.danger.confirm_delete') }));
    await waitFor(() => {
      expect(screen.getByText(t('nt.agents.danger.gone'))).toBeTruthy();
    });
    expect(gotoMock).not.toHaveBeenCalled();
    const localToken = localStorage.getItem(agentTokenKey('a1'));
    expect(localToken).toBe(JSON.stringify({ token: TOKEN, id: null })); // nothing was cleared on failure (the §26.3 pair)
  });
});

/* ------------------------------------------------------------------ */
/* (f) degradation (TZ §I5)                                              */
/* ------------------------------------------------------------------ */

describe('page — degradation', () => {
  it('a token-scoped 401 degrades the identity + files panels to the token-invalid state with a Settings link', async () => {
    state.agentStatus = 401;
    render(Page);
    await waitFor(() => {
      expect(screen.getAllByText(t('nt.agents.token.invalid')).length).toBeGreaterThan(0);
    });
    const links = screen.getAllByText(t('nt.agents.token.settings'));
    expect(links[0]?.getAttribute('href')).toBe('/profile/account/tokens');
    // the session-scoped panels still render (selector + danger; §20.1 —
    // the network panel is deleted); §13.1.6: the standalone portability
    // panel is gone — its icons live in the persona panel's header row,
    // which is token-gated here.
    expect(screen.getByText(t('nt.agents.danger.title'))).toBeTruthy();
    expect(screen.queryByText('Network')).toBeNull();
  });

  it('a 403 (suspended) shows the suspended state', async () => {
    state.agentStatus = 403;
    render(Page);
    await waitFor(() => {
      expect(screen.getAllByText(t('nt.agents.token.suspended')).length).toBeGreaterThan(0);
    });
  });

  it('a missing token shows the no-token state (Settings link)', async () => {
    clearAgentToken('a1');
    render(Page);
    await waitFor(() => {
      expect(screen.getAllByText(t('nt.agents.token.none')).length).toBeGreaterThan(0);
    });
  });

  it('a session 401 clears the store and redirects to /login?next=…', async () => {
    // the delete endpoint is the session call here — simulate expiry
    state.deleteStatus = 401;
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.danger.delete')));
    await fireEvent.click(screen.getByText(t('nt.agents.danger.delete')));
    const dialog = await waitFor(() => screen.getByRole('dialog'));
    const typed = within(dialog).getByLabelText(
      t('nt.agents.danger.type').replace('{slug}', 'ada')
    ) as HTMLInputElement;
    await fireEvent.input(typed, { target: { value: 'ada' } });
    await fireEvent.click(within(dialog).getByRole('button', { name: t('nt.agents.danger.confirm_delete') }));
    await waitFor(() => {
      expect(gotoMock).toHaveBeenCalledWith('/login?next=%2Fprofile%2Fagent');
    });
  });
});

/* ------------------------------------------------------------------ */
/* (g) selector + ?agent= sync                                           */
/* ------------------------------------------------------------------ */

describe('page — selector + ?agent= sync', () => {
  it('v1 = one chip, selected and non-clickable (no button)', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.identity.title')));
    const chip = document.querySelector('span.chip');
    expect(chip).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Ada' })).toBeNull();
  });

  it('the selection syncs: the active agent is persisted and ?agent= lands on the URL', async () => {
    // start with NO persisted selection (fresh entry)
    localStorage.removeItem('notext.activeAgent');
    activeAgentStore.set(null);
    render(Page);
    await waitFor(() => {
      expect(localStorage.getItem('notext.activeAgent')).toBe('a1');
      expect(replaceStateMock).toHaveBeenCalledWith('/profile/agent?agent=a1', {});
    });
  });
});

/* ------------------------------------------------------------------ */
/* (h) component smoke — IdentityCard edit error + DangerZone 404 map    */
/* ------------------------------------------------------------------ */

describe('component smoke', () => {
  it('IdentityCard shows the card_error ErrorCard when the card fetch fails (§25.1 — the ErrorCard renders; no dialog)', async () => {
    render(IdentityCard, {
      props: {
        agent: { id: 'a1', slug: 'ada', name: 'Ada', status: 'active' },
        loadCard: async () => {
          throw new Error('no card');
        },
        copyLabel: t('nt.common.copy'),
        copiedLabel: t('nt.reveal.copied')
      }
    });
    await fireEvent.click(screen.getByRole('button', { name: t('nt.agents.identity.view_json') }));
    await waitFor(() => {
      expect(screen.getByText(t('nt.agents.identity.card_error'))).toBeTruthy();
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('IdentityCard copy control is the §18.1 IconCopyButton (no text copy label) — the composed address URL is what gets copied, announced via role=status; the bare-slug copy chip is NOT reproduced (§25.1 flagged)', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
      writable: true
    });
    render(IdentityCard, {
      props: {
        agent: { id: 'a1', slug: 'ada', name: 'Ada', status: 'active' },
        loadCard: async () => ({ name: 'Ada' }),
        copyLabel: t('nt.common.copy'),
        copiedLabel: t('nt.reveal.copied')
      }
    });
    // exactly ONE icon control (the domain block), no visible text
    // "Copy" label anywhere
    const buttons = screen.getAllByRole('button', { name: t('nt.common.copy') });
    expect(buttons).toHaveLength(1);
    expect(screen.queryByText(t('nt.common.copy'))).toBeNull();
    const domainButton = buttons[0];
    if (!domainButton) throw new Error('expected one copy button');
    expect(domainButton.classList.contains('icon-copy')).toBe(true);
    expect(domainButton.getAttribute('title')).toBe(t('nt.common.copy'));
    expect(domainButton.getAttribute('aria-label')).toBe(t('nt.common.copy'));
    // the domain copy copies the same composed URL the link opens
    // (§22.1.2 + §22.5.2: copy copies the same resolver URL — the LOCAL
    // form in this DEV runtime)
    await fireEvent.click(domainButton);
    expect(writeText).toHaveBeenCalledWith(agentAddressUrl('ada', 'DEV'));
  });
});

/* ------------------------------------------------------------------ */
/* (i) pass 11 §25.1 — the retired caption + the address link            */
/* ------------------------------------------------------------------ */

describe('pass 11 §25.1 — the domain link re-homed into the head text column', () => {
  it('nt.agents.domain.caption is GONE from BOTH dictionaries — the boxed address block retired with its caption; nt.agents.domain.open keeps naming the line-2 link', () => {
    expect(en).not.toHaveProperty('nt.agents.domain.caption');
    expect(ru).not.toHaveProperty('nt.agents.domain.caption');
    expect(en['nt.agents.domain.open']).toBe("Open the agent's public address");
    expect(ru['nt.agents.domain.open']).toBe('Открыть публичный адрес агента');
  });

  it('the IdentityCard address links (top-right + line 2) compose through agentAddressUrl and the card link through agentCardUrl — no in-component compose remains (the §18.5a one-literal rule covers all the sites)', () => {
    const src = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/agents/IdentityCard.svelte'),
      'utf8'
    );
    expect(src).toMatch(
      /import \{ A2A_BASE_DOMAIN, agentAddressUrl, agentCardUrl \} from '#lib\/config'/
    );
    // both address links resolve through the §23.2 agentAddressUrl resolver
    // (the display keeps the canonical `{agent.slug}.{A2A_BASE_DOMAIN}`
    // text — no inline notext.me literal, §18.5a)
    expect(src).toMatch(/agentAddressUrl\(agent\.slug, MODE\)/);
    expect(src).not.toMatch(/https:\/\/\$\{agent\.slug\}/);
    // the card link resolves through the §23.2 agentCardUrl resolver —
    // the pass-8 same-origin card compose is gone (comments stripped)
    const body = src
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/\/\/[^\n]*/g, '');
    expect(body).not.toMatch(/notext\.me/);
    expect(body).not.toMatch(/\.well-known/);
    expect(body).toMatch(/agentCardUrl\(agent\.slug, MODE\)/);
  });
});

/* ------------------------------------------------------------------ */
/* the OWNER-contacts block (the owner directive 2026-12-18)           */
/* ------------------------------------------------------------------ */

describe('page — the owner-contacts block (the session surface)', () => {
  function contactsCalls(): Array<{ method: string; auth: string | null }> {
    return calls.filter((c) => c.path.includes('/api/me/agents/a1/contacts'));
  }

  it('the block loads the contacts on mount and renders the row (kind badge + value) + the dotted + button + the desc footer', async () => {
    state.contacts = [{ id: 'c1', agent_id: 'a1', kind: 'email', value: 'owner@example.com' }];
    render(ContactsPage);
    await waitFor(() => {
      expect(screen.getByText('owner@example.com')).toBeTruthy();
    });
    expect(document.querySelector('.kind')?.textContent).toBe(t('nt.agents.contacts.kind.email'));
    expect(screen.getByRole('button', { name: t('nt.agents.contacts.add') })).toBeTruthy();
    expect(screen.getByText(t('nt.agents.contacts.desc'))).toBeTruthy();
    // the SESSION surface: NO Authorization header — the cookie flows
    for (const c of contactsCalls()) {
      expect(c.auth).toBeNull();
    }
  });

  it('add: type a value → the + button → POST …/contacts (cookie, no bearer) → the list refetches', async () => {
    render(ContactsPage);
    await waitFor(() => {
      expect(document.querySelector('.add-row input')).toBeTruthy();
    });
    const input = document.querySelector('.add-row input') as HTMLInputElement;
    // a phone-shaped value is REJECTED client-side (the phone gate) — no call
    await fireEvent.input(input, { target: { value: '+1 555 0100' } });
    await fireEvent.click(screen.getByRole('button', { name: t('nt.agents.contacts.add') }));
    expect(calls.some((c) => c.method === 'POST')).toBe(false);
    expect(screen.getByRole('alert').textContent).toBe(t('nt.agents.contacts.error.phone'));

    // a non-phone value goes through: POST (cookie, no bearer) → refetch
    await fireEvent.input(input, { target: { value: 'Just local agent' } });
    await fireEvent.click(screen.getByRole('button', { name: t('nt.agents.contacts.add') }));
    await waitFor(() => {
      const post = calls.find(
        (c) => c.method === 'POST' && c.path === '/api/me/agents/a1/contacts'
      );
      expect(post?.auth).toBeNull();
      // the kind is AUTO-DETECTED from the value (the §25.2 inference)
      expect(post?.body).toEqual({ kind: 'other', value: 'Just local agent' });
    });
    // the refetch brings the created row in
    await waitFor(() => {
      expect(screen.getByText('Just local agent')).toBeTruthy();
    });
  });

  it('edit: pencil → change → Save → PUT …/contacts/{id} (cookie, no bearer) → the refetch shows the new value', async () => {
    state.contacts = [{ id: 'c1', agent_id: 'a1', kind: 'email', value: 'owner@example.com' }];
    render(ContactsPage);
    await waitFor(() => {
      expect(screen.getByText('owner@example.com')).toBeTruthy();
    });
    await fireEvent.click(screen.getByRole('button', { name: t('nt.agents.contacts.edit') }));
    const editorInput = document.querySelector('.editor input') as HTMLInputElement;
    await fireEvent.input(editorInput, { target: { value: 'new@example.com' } });
    await fireEvent.click(screen.getByRole('button', { name: t('nt.agents.contacts.save') }));
    await waitFor(() => {
      const put = calls.find(
        (c) => c.method === 'PUT' && c.path === '/api/me/agents/a1/contacts/c1'
      );
      expect(put?.auth).toBeNull();
      expect(put?.body).toEqual({ kind: 'email', value: 'new@example.com' });
    });
    await waitFor(() => {
      expect(screen.getByText('new@example.com')).toBeTruthy();
    });
  });

  it('delete: trash → DELETE …/contacts/{id} (cookie, no bearer, idempotent 204) → the refetch drops the row', async () => {
    state.contacts = [{ id: 'c1', agent_id: 'a1', kind: 'email', value: 'owner@example.com' }];
    render(ContactsPage);
    await waitFor(() => {
      expect(screen.getByText('owner@example.com')).toBeTruthy();
    });
    await fireEvent.click(screen.getByRole('button', { name: t('nt.agents.contacts.remove') }));
    await waitFor(() => {
      expect(calls.some((c) => c.method === 'DELETE' && c.path === '/api/me/agents/a1/contacts/c1')).toBe(true);
    });
    await waitFor(() => {
      expect(screen.queryByText('owner@example.com')).toBeNull();
      expect(screen.getByText(t('nt.agents.contacts.empty'))).toBeTruthy();
    });
  });

  it('a contacts LOAD failure renders the degraded block (the other-block pattern), the rest of the page intact', async () => {
    state.contactsStatus = 500;
    render(ContactsPage);
    await waitFor(() => {
      expect(screen.getByText('contacts-down')).toBeTruthy();
    });
  });
});
