/**
 * /harness/agents page + component tests (TZ §8.4, DESIGN §4.5): the
 * editor save/delete rules (custom-only delete, protected-kind lock,
 * path validation, unsaved-changes guard), the identity edit PUT, the
 * prompt-preview modal, the network panel (list rows, expansion +
 * counterparty pin, RPC-error codes → error state, Load more, filters),
 * the delete typed-slug gate + local-key cleanup + navigation, the import
 * blocked-if-owned (no API call), and the degradation states (token-invalid
 * panels + Settings link; session 401 redirect). The transport is a
 * controllable fake — no real network.
 */
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor, within } from '@testing-library/svelte';
import { get } from 'svelte/store';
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
    listStatus: 'ok' as 'ok' | 'rpc-error',
    listRpcCode: -32001 as number,
    getRpcCode: -32001 as number | null,
    /** A promise the profiles GET awaits — a controllable in-flight gate. */
    profileGate: null as Promise<void> | null,
    tasks: [] as Array<Record<string, unknown>>,
    meAgents: [] as Array<Record<string, unknown>>
  };
  const calls: Array<{ method: string; path: string; body: unknown; auth: string | null }> = [];
  const respond = (status: number, body: unknown): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const rpcOk = (result: unknown): Response =>
    respond(200, { jsonrpc: '2.0', id: 1, result });
  const rpcErr = (code: number, message: string): Response =>
    respond(200, { jsonrpc: '2.0', id: 1, error: { code, message } });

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
    if (path === '/a2a/ada' && method === 'POST') {
      const rpcMethod = (body as { method?: string })?.method;
      if (rpcMethod === 'tasks/list') {
        if (state.listStatus === 'rpc-error') {
          return rpcErr(state.listRpcCode, 'agent not found');
        }
        const params = (body as { params?: { cursor?: string } })?.params ?? {};
        const firstPage = params.cursor === undefined;
        return rpcOk({
          tasks: firstPage
            ? state.tasks
            : [{ id: 'p2task9999', contextId: 'ctx-9', status: { state: 'completed', timestamp: '2026-12-02T12:00:00Z' } }],
          nextCursor: firstPage ? '20' : null
        });
      }
      if (rpcMethod === 'tasks/get') {
        if (state.getRpcCode !== null) {
          return rpcErr(state.getRpcCode, 'task not found');
        }
        return rpcOk({
          id: (body as { params?: { id?: string } })?.params?.id,
          contextId: 'ctx-1',
          status: { state: 'completed', timestamp: '2026-12-02T10:00:00Z' },
          history: [
            { role: 'user', parts: [{ kind: 'text', text: 'hello agent' }], metadata: { from: 'rex' } },
            { role: 'agent', parts: [{ kind: 'text', text: 'hello human' }] }
          ],
          artifacts: [{ name: 'summary', parts: [{ kind: 'data', data: { words: 42 } }] }]
        });
      }
    }
    return respond(404, { error: { code: 'not_found', message: 'unmocked' } });
  };

  const pageMock = { url: new URL('http://localhost/harness/agents') };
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

import Page from '../src/routes/harness/agents/+page.svelte';
import IdentityCard from '../src/lib/components/notext/agents/IdentityCard.svelte';
import NetworkPanel from '../src/lib/components/notext/agents/NetworkPanel.svelte';
import PortabilityPanel from '../src/lib/components/notext/agents/PortabilityPanel.svelte';
import { session } from '../src/lib/notext/session';
import { activeAgent as activeAgentStore, setActiveAgent } from '../src/lib/notext/activeAgent';
import { saveAgentToken, clearAgentToken, agentTokenKey } from '../src/lib/notext/agentTokens';
import { assembleBundle, importBundle } from '../src/lib/notext/bundle';
import { notext } from '#lib/notext/api';
import { MODE } from '#lib/notext/flags';
import { en } from '../src/lib/i18n/en';
import { setLocale } from '#lib/i18n/locale';

// TZ §8.7 sweep: the RU dictionary is fully translated now (the mirrors are
// gone) — these suites pin the EN locale explicitly (they assert the
// DESIGN §6.2 EN copy verbatim); the RU values are audited in i18n.test.ts.
setLocale('en');

const USER = { id: 'u1', login: 'octo', name: 'Octo', avatar_url: '' };
const AGENT = { id: 'a1', slug: 'ada', name: 'Ada', public_url: 'https://a2a.notext.me/ada' };
const TOKEN = 'a2h_testtoken1234';

const TASK = {
  id: 'task-1234567890abcdef',
  contextId: 'ctx-1',
  status: { state: 'completed', timestamp: '2026-12-02T10:00:00Z' }
};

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
  state.listStatus = 'ok';
  state.listRpcCode = -32001;
  state.getRpcCode = null;
  state.tasks = [TASK];
  state.meAgents = [AGENT];
  state.profileGate = null;
  pageMock.url = new URL('http://localhost/harness/agents');
});

afterEach(() => {
  cleanup();
});

const t = (key: keyof typeof en): string => en[key];

/* ------------------------------------------------------------------ */
/* (a) identity: render + the edit PUT                                  */
/* ------------------------------------------------------------------ */

describe('page — identity card (render + edit PUT)', () => {
  it('renders the identity (name, slug chip, domain block + copy, card links)', async () => {
    render(Page);
    await waitFor(() => {
      expect(screen.getByText(t('nt.agents.identity.title'))).toBeTruthy();
    });
    expect(screen.getByText('ada')).toBeTruthy();
    expect(screen.getByText('ada.notext.me')).toBeTruthy();
    expect(screen.getByText(t('nt.agents.domain.caption'))).toBeTruthy();
    const card = screen.getByText(t('nt.agents.identity.card')).closest('a');
    expect(card?.getAttribute('href')).toBe('/a2a/ada/.well-known/agent-card.json');
    expect(card?.getAttribute('rel')).toBe('external');
    expect(screen.getByText(t('nt.agents.status.active'))).toBeTruthy();
  });

  it('§13.1.2 + §14.1.1: the meta-row label reads "Username"; no "Slug" and NO url-mode row remains', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.identity.title')));
    expect(screen.getByText('Username')).toBeTruthy();
    expect(screen.queryByText('Slug')).toBeNull();
    // §14.1.1: the read-only url_mode chip is REMOVED — the meta list is
    // exactly Username · Status · Created; no "Address mode" affordance,
    // and the key is gone from the dictionary it was labeled by
    expect(en).not.toHaveProperty('nt.agents.identity.url_mode');
    expect(screen.queryByText('Address mode')).toBeNull();
    expect(screen.queryByText('path')).toBeNull();
  });

  it('§14.1.1: no address-mode affordance in the RU render either (the key is gone from both dictionaries)', async () => {
    try {
      setLocale('ru');
      render(Page);
      await waitFor(() => screen.getByText('Личность'));
      expect(screen.queryByText('Режим адреса')).toBeNull();
      expect(screen.queryByText('path')).toBeNull();
      // the meta list keeps its RU labels: Username · Status · Created
      expect(screen.getByText('Имя пользователя')).toBeTruthy();
      expect(screen.getByText('Создан')).toBeTruthy();
    } finally {
      setLocale('en');
    }
  });

  it('§13.1.2: the inline edit form mirrors the register relabels (Agent name / Bio)', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.identity.edit')));
    await fireEvent.click(screen.getByText(t('nt.agents.identity.edit')));
    expect(screen.getByLabelText(t('nt.agents.identity.name'))).toBeTruthy();
    expect(screen.getByLabelText(t('nt.agents.identity.description'))).toBeTruthy();
    expect(en['nt.agents.identity.name']).toBe('Agent name');
    expect(en['nt.agents.identity.description']).toBe('Bio');
  });

  it('the pencil edit opens the form; Save PUTs /api/agents/{id} with the agent token', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.identity.edit')));
    await fireEvent.click(screen.getByText(t('nt.agents.identity.edit')));
    const name = screen.getByLabelText(t('nt.agents.identity.name')) as HTMLInputElement;
    expect(name.value).toBe('Ada');
    fireEvent.input(name, { target: { value: 'Ada Lovelace' } });
    await fireEvent.click(screen.getByText(t('nt.agents.identity.save')));
    await waitFor(() => {
      const put = calls.find((c) => c.method === 'PUT' && c.path === '/api/agents/a1');
      expect(put).toBeTruthy();
      expect((put?.body as { name?: string })?.name).toBe('Ada Lovelace');
      expect(put?.auth).toBe(`Bearer ${TOKEN}`);
    });
  });

  it('"View JSON" fetches the public card and shows the pretty JSON in a focus-trapped modal', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.identity.view_json')));
    await fireEvent.click(screen.getByText(t('nt.agents.identity.view_json')));
    await waitFor(() => {
      const get = calls.find(
        (c) => c.method === 'GET' && c.path === '/a2a/ada/.well-known/agent-card.json'
      );
      expect(get).toBeTruthy();
      expect(screen.getByRole('dialog')).toBeTruthy();
      expect(screen.getByText(/"protocolVersion": "1.0"/)).toBeTruthy();
    });
  });

  it('§13.1.4: the View JSON block has the bottom-right copy icon (pretty JSON → clipboard, green-check announce)', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
      writable: true
    });
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.identity.view_json')));
    await fireEvent.click(screen.getByText(t('nt.agents.identity.view_json')));
    await waitFor(() => screen.getByRole('dialog'));
    const dialog = screen.getByRole('dialog');
    const pre = (dialog as HTMLElement).querySelector('pre');
    expect(pre).toBeTruthy();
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
});

/* ------------------------------------------------------------------ */
/* (b) persona files: save/delete rules + path validation + guard        */
/* ------------------------------------------------------------------ */

describe('page — agent files (editor rules)', () => {
  it('§13.1.1: the list EXCLUDES system prompt files (kind system + the prompts/system-*.md path backstop)', async () => {
    render(Page);
    await waitFor(() => screen.getByText('SOUL.md'));
    // the user's persona files render…
    expect(screen.getByText('IDENTITY.md')).toBeTruthy();
    expect(screen.getByText('notes/custom.md')).toBeTruthy();
    // …the seeded system prompt files never do
    expect(screen.queryByText('prompts/system-en.md')).toBeNull();
    expect(screen.queryByText('prompts/system-ru.md')).toBeNull();
  });

  it('lists the rows; expanding a protected row shows the lock hint, custom shows Delete', async () => {
    render(Page);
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
    render(Page);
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

  it('the "New file" path rule: an invalid path is refused, a valid one PUTs with kind custom', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.files.new')));
    await fireEvent.click(screen.getByText(t('nt.agents.files.new')));
    await waitFor(() => screen.getByLabelText(t('nt.agents.files.new_path')));
    const pathInput = screen.getByLabelText(t('nt.agents.files.new_path')) as HTMLInputElement;
    const content = screen.getAllByRole('textbox').find((el) => el.tagName === 'TEXTAREA') as HTMLTextAreaElement;

    fireEvent.input(pathInput, { target: { value: 'bad path.txt' } });
    fireEvent.input(content, { target: { value: 'hello' } });
    await fireEvent.click(screen.getByText(t('nt.agents.files.save')));
    expect(screen.getByText(t('nt.agents.files.path_invalid'))).toBeTruthy();
    expect(calls.find((c) => c.method === 'PUT' && c.path.includes('/files/'))).toBeUndefined();

    fireEvent.input(pathInput, { target: { value: 'notes/intro.md' } });
    await fireEvent.click(screen.getByText(t('nt.agents.files.save')));
    await waitFor(() => {
      const put = calls.find((c) => c.method === 'PUT' && c.path === '/api/agents/a1/files/notes%2Fintro.md');
      expect(put).toBeTruthy();
      expect((put?.body as { kind?: string })?.kind).toBe('custom');
      expect((put?.body as { content?: string })?.content).toBe('hello');
    });
  });

  it('custom-only Delete goes through the confirm dialog → DELETE', async () => {
    render(Page);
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
    render(Page);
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

  it('§13.1.5: the prompt preview assembles the persona prompt client-side (IDENTITY → SOUL → SKILL); GET …/prompt is dropped', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.files.prompt')));
    expect(en['nt.agents.files.prompt']).toBe('Preview persona prompt');
    await fireEvent.click(screen.getByText(t('nt.agents.files.prompt')));
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeTruthy();
      // the documented assembly order, joined with one blank line
      const pre = (screen.getByRole('dialog') as HTMLElement).querySelector('pre');
      expect(pre?.textContent?.trim()).toBe(
        '# content of IDENTITY.md\n\n# content of SOUL.md\n\n# content of SKILL.md'
      );
    });
    // NO GET /api/agents/{id}/prompt — the endpoint left this UI
    expect(calls.find((c) => c.path === '/api/agents/a1/prompt' && c.method === 'GET')).toBeUndefined();
    // the persona file GETs went out instead
    expect(calls.find((c) => c.path === '/api/agents/a1/files/IDENTITY.md' && c.method === 'GET')).toBeTruthy();
    expect(calls.find((c) => c.path === '/api/agents/a1/files/SOUL.md' && c.method === 'GET')).toBeTruthy();
    expect(calls.find((c) => c.path === '/api/agents/a1/files/SKILL.md' && c.method === 'GET')).toBeTruthy();
    // the token-count line is dropped (the endpoint's {tokens} covers the
    // full assembly — an invented estimate would be dishonest)
    expect(screen.queryByText(/tokens/)).toBeNull();
  });

  it('§13.1.5: the persona-prompt preview has the bottom-right copy icon (clipboard + green-check announce)', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
      writable: true
    });
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.files.prompt')));
    await fireEvent.click(screen.getByText(t('nt.agents.files.prompt')));
    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeTruthy();
      expect((screen.getByRole('dialog') as HTMLElement).querySelector('pre')).toBeTruthy();
    });
    const dialog = screen.getByRole('dialog');
    // §17.1: the icon lives in the wrapper's copy-slot, NOT inside the pre
    const pre = (dialog as HTMLElement).querySelector('pre');
    const slot = (dialog as HTMLElement).querySelector('.code-wrap > .copy-slot');
    expect(slot).toBeTruthy();
    expect(pre?.contains(slot ?? null)).toBe(false);
    const copyButton = within(dialog).getByRole('button', {
      name: t('nt.common.copy')
    });
    await fireEvent.click(copyButton);
    expect(writeText).toHaveBeenCalledWith(
      '# content of IDENTITY.md\n\n# content of SOUL.md\n\n# content of SKILL.md'
    );
    await waitFor(() => {
      expect((dialog as HTMLElement).querySelector('[role="status"]')?.textContent).toBe('Copied');
    });
  });

  it('§17.1 source pins (happy-dom cannot compute scoped styles): the prompt pre is the INNER element of a non-scrolling relative wrapper; the copy slot pins to the wrapper — absolute bottom-right, z-index 1; no 40px reservation remains', () => {
    const src = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/agents/PromptPreviewModal.svelte'),
      'utf8'
    );
    // markup: the pre and the copy slot are SIBLINGS inside .code-wrap
    expect(src).toMatch(/<div class="code-wrap">\s*<pre class="prompt">\{prompt\}<\/pre>\s*<span class="copy-slot"><IconCopyButton value=\{prompt\} \/><\/span>\s*<\/div>/);
    const wrap = src.match(/\.code-wrap\s*\{[^}]*\}/)?.[0] ?? '';
    expect(wrap).toMatch(/position:\s*relative/);
    expect(wrap).not.toMatch(/overflow/); // the wrapper NEVER scrolls
    const pre = src.match(/\.prompt\s*\{[^}]*\}/)?.[0] ?? '';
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

/* ------------------------------------------------------------------ */
/* (c) network: rows, expansion + counterparty pin, RPC errors, paging   */
/* ------------------------------------------------------------------ */

describe('page — network panel', () => {
  it('lists tasks (truncated mono id, status, counterparty-unknown) and expands the transcript with the counterparty fill', async () => {
    render(Page);
    await waitFor(() => screen.getByText('task-12345…'));
    expect(screen.getAllByText('completed').length).toBeGreaterThan(0);
    expect(
      screen.getByText(t('nt.agents.network.counterparty.unknown'))
    ).toBeTruthy();
    await fireEvent.click(screen.getByText('task-12345…'));
    await waitFor(() => {
      expect(screen.getByText('hello agent')).toBeTruthy();
      expect(screen.getByText('hello human')).toBeTruthy();
    });
    // the COUNTERPARTY PIN: the label fills AFTER expansion from the
    // history's inbound message metadata.from
    expect(screen.getByText(t('nt.agents.network.counterparty.with').replace('{slug}', 'rex'))).toBeTruthy();
    const cardLink = screen
      .getByText(t('nt.agents.network.counterparty.with').replace('{slug}', 'rex'))
      .closest('a');
    expect(cardLink?.getAttribute('href')).toBe('/a2a/rex/.well-known/agent-card.json');
    expect(cardLink?.getAttribute('rel')).toBe('external');
    // artifacts under the sub-header; data parts collapsed as JSON
    expect(screen.getByText(t('nt.agents.network.artifacts'))).toBeTruthy();
    const jsonText = JSON.stringify({ words: 42 }, null, 2);
    const pres = Array.from(document.querySelectorAll('pre'));
    expect(pres.some((pre) => pre.textContent === jsonText)).toBe(true);
  });

  it('the tasks/get request carries {id} with historyLength OMITTED', async () => {
    render(Page);
    await waitFor(() => screen.getByText('task-12345…'));
    await fireEvent.click(screen.getByText('task-12345…'));
    await waitFor(() => {
      expect(screen.getByText('hello agent')).toBeTruthy();
    });
    const rpc = calls
      .filter((c) => c.path === '/a2a/ada')
      .map((c) => c.body as { method?: string; params?: Record<string, unknown> })
      .find((b) => b.method === 'tasks/get');
    expect(rpc?.method).toBe('tasks/get');
    expect(rpc?.params?.['id']).toBe('task-1234567890abcdef');
    expect(Object.hasOwn(rpc?.params ?? {}, 'historyLength')).toBe(false);
  });

  it('RPC errors are data: -32001/-32002/-32003/-32601/-32602 → the panel error state + Refresh', async () => {
    state.listStatus = 'rpc-error';
    for (const code of [-32001, -32002, -32003, -32601, -32602]) {
      state.listRpcCode = code;
      cleanup();
      calls.length = 0;
      render(Page);
      await waitFor(() => {
        // HTTP 200 + error.code → NotextApiError('a2a_-32001') → the panel's
        // error card with the server's human message + the code in tertiary
        expect(screen.getByRole('alert')).toBeTruthy();
        expect(screen.getByText(`a2a_${code}`)).toBeTruthy();
      });
      expect(screen.getByText(t('nt.common.retry'))).toBeTruthy();
    }
  });

  it('"Load more" appends the second page via the cursor param', async () => {
    render(Page);
    await waitFor(() => screen.getByText(t('nt.agents.network.load_more')));
    await fireEvent.click(screen.getByText(t('nt.agents.network.load_more')));
    await waitFor(() => {
      expect(screen.getByText('p2task9999')).toBeTruthy();
    });
    const second = calls
      .filter((c) => c.path === '/a2a/ada')
      .map((c) => c.body as { method?: string; params?: { cursor?: string; pageSize?: number } })
      .at(-1);
    expect(second?.method).toBe('tasks/list');
    expect(second?.params?.cursor).toBe('20');
    expect(second?.params?.pageSize).toBe(20);
  });

  it('the filters pass through to the params (status + contextId)', async () => {
    render(Page);
    await waitFor(() => screen.getByText('task-12345…'));
    const select = screen.getByLabelText(t('nt.agents.network.filter_status')) as HTMLSelectElement;
    await fireEvent.change(select, { target: { value: 'failed' } });
    const context = screen.getByLabelText(t('nt.agents.network.filter_context')) as HTMLInputElement;
    fireEvent.input(context, { target: { value: 'ctx-7' } });
    await fireEvent.click(screen.getByText(t('nt.agents.network.refresh')));
    await waitFor(() => {
      const latest = calls
        .filter((c) => c.path === '/a2a/ada')
        .map((c) => c.body as { method?: string; params?: Record<string, unknown> })
        .at(-1);
      expect(latest?.method).toBe('tasks/list');
      expect(latest?.params?.status).toBe('failed');
      expect(latest?.params?.contextId).toBe('ctx-7');
    });
  });

  it('an empty list renders the designed empty state', async () => {
    state.tasks = [];
    render(Page);
    await waitFor(() => {
      expect(screen.getByText(t('nt.agents.network.empty'))).toBeTruthy();
    });
  });
});

/* ------------------------------------------------------------------ */
/* (d) portability: export GETs + import blocked / partial               */
/* ------------------------------------------------------------------ */

describe('page — portability (§13.1.6 icon buttons)', () => {
  it('export/import render as compact icon buttons with native-title tooltips (no panel, no blue text buttons)', async () => {
    render(Page);
    await waitFor(() => {
      const exportIcon = screen.getByRole('button', {
        name: t('nt.agents.portability.export')
      });
      expect(exportIcon.getAttribute('title')).toBe(t('nt.agents.portability.export'));
    });
    const importIcon = screen.getByRole('button', { name: t('nt.agents.portability.import') });
    expect(importIcon.getAttribute('title')).toBe(t('nt.agents.portability.import'));
    // the blue text buttons are gone (the labels live only in title/aria)
    expect(screen.queryByText(t('nt.agents.portability.export'))).toBeNull();
    expect(screen.queryByText(t('nt.agents.portability.import'))).toBeNull();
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
      render(Page);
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

  it('both icon buttons disable while an operation runs (the 16px spinner replaces the icon)', async () => {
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
      render(Page);
      const exportIcon = await screen.findByRole('button', {
        name: t('nt.agents.portability.export')
      });
      void exportIcon.click();
      await waitFor(() => {
        expect(
          (screen.getByRole('button', { name: t('nt.agents.portability.export') }) as HTMLButtonElement)
            .disabled
        ).toBe(true);
        expect(
          (screen.getByRole('button', { name: t('nt.agents.portability.import') }) as HTMLButtonElement)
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

  it('import is BLOCKED with the clear message when the user already owns an agent (no API call)', async () => {
    render(Page);
    await screen.findByRole('button', { name: t('nt.agents.portability.import') });
    const bundle = assembleBundle({
      agent: { slug: 'imported-agent', name: 'Imported' },
      files: [{ path: 'SOUL.md', kind: 'soul', content: '# x' }],
      profiles: []
    });
    const file = new File([JSON.stringify(bundle)], 'bundle.json', { type: 'application/json' });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    await fireEvent.change(input);
    await waitFor(() => {
      expect(screen.getByText(t('nt.agents.portability.blocked'))).toBeTruthy();
    });
    expect(calls.find((c) => c.path === '/api/me/agents' && c.method === 'POST')).toBeUndefined();
  });

  it('§14.1.2: import of a valid bundle still runs the pinned sequence through the panel (url_mode overridden by the MODE rule) and hands the once-only token over', async () => {
    // the page's zero-agent branch renders no import entry any more — the
    // pinned sequence runs through the SAME panel component with the SAME
    // page-shaped deps (owned=false is the future-relaxation path)
    session.set({ user: USER, agents: [], viaFallbackToken: false });
    const imported: { token: string; failed: string[] }[] = [];
    render(PortabilityPanel, {
      props: {
        onexport: async () => assembleBundle({ agent: { slug: 'ada' }, files: [], profiles: [] }),
        runImport: (bundle) =>
          importBundle(
            {
              owned: () => (get(session)?.agents?.length ?? 0) > 0,
              register: (body) => notext.registerMyAgent(body),
              saveToken: saveAgentToken,
              putFile: async (agentId, path, content, kind, language, agentToken) => {
                await notext.putFile(
                  agentId,
                  path,
                  { content, kind, ...(language !== undefined ? { language } : {}) },
                  agentToken
                );
              },
              upsertProfile: async (agentId, kind, text, tags, agentToken) => {
                await notext.upsertProfile(
                  agentId,
                  { kind, text, ...(tags !== undefined ? { tags } : {}) },
                  agentToken
                );
              },
              // the page's MODE rule (§13.4.1): the bundle's url_mode is overridden
              urlMode: () => (MODE === 'DEV' ? 'path' : 'subdomain')
            },
            bundle
          ),
        owned: false,
        onimported: (token, failed) => {
          imported.push({ token, failed });
        }
      }
    });
    const bundle = assembleBundle({
      agent: { slug: 'imported-agent', name: 'Imported', url_mode: 'path' },
      files: [{ path: 'SOUL.md', kind: 'soul', content: '# x' }],
      profiles: [{ kind: 'about', text: 'I am imported.', tags: ['ai'] }]
    });
    const file = new File([JSON.stringify(bundle)], 'bundle.json', { type: 'application/json' });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    await fireEvent.change(input);
    await waitFor(() => {
      const post = calls.find((c) => c.path === '/api/me/agents' && c.method === 'POST');
      const put = calls.find((c) => c.method === 'PUT' && c.path?.includes('/files/SOUL.md'));
      const profile = calls.find((c) => c.method === 'POST' && c.path?.includes('/profiles'));
      expect(post).toBeTruthy();
      expect(put).toBeTruthy();
      expect(profile).toBeTruthy();
    });
    const post = calls.find((c) => c.path === '/api/me/agents' && c.method === 'POST');
    expect((post?.body as Record<string, unknown>)?.url_mode).toBe('path'); // vitest runs in DEV mode
    // the token was auto-saved BEFORE anything (the saveToken dep, as the page wires it)
    expect(localStorage.getItem('notext.agentToken.a-new')).toBe('a2h_bundletoken99');
    // the panel hands the once-only token (+ the failed paths) to the page
    // → reveal. The fake transport serves only agent a1, so the a-new
    // uploads 404 — the partial-failure rule (never blocks the reveal).
    expect(imported).toEqual([{ token: 'a2h_bundletoken99', failed: ['SOUL.md', 'about'] }]);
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
    expect(
      screen.queryByRole('button', { name: t('nt.agents.portability.import') })
    ).toBeNull();
    expect(document.querySelector('input[type="file"]')).toBeNull();
    // the card keeps only the note + the Register link
    expect(screen.getByText(t('nt.agents.no_agent'))).toBeTruthy();
    expect(screen.getByText(t('nt.harness.empty.button'))).toBeTruthy();
  });

  it('§14.1.2: an oversized bundle is still refused client-side through the panel (≤2 MB check)', async () => {
    // the size gate lives in the panel component itself (page-shaped deps unused)
    render(PortabilityPanel, {
      props: {
        onexport: async () => assembleBundle({ agent: { slug: 'ada' }, files: [], profiles: [] }),
        runImport: async () => {
          throw new Error('must not be reached');
        },
        owned: false,
        onimported: () => {}
      }
    });
    const big = 'x'.repeat(2 * 1024 * 1024 + 1);
    const file = new File([big], 'bundle.json', { type: 'application/json' });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    await fireEvent.change(input);
    await waitFor(() => {
      expect(screen.getByText(t('nt.agents.portability.import.too_big'))).toBeTruthy();
    });
    expect(calls.find((c) => c.path === '/api/me/agents' && c.method === 'POST')).toBeUndefined();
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
    expect(localToken).toBe(TOKEN); // nothing was cleared on failure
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
    expect(links[0]?.getAttribute('href')).toBe('/harness/settings#token');
    // the session-scoped panels still render (selector + network + danger);
    // §13.1.6: the standalone portability panel is gone — its icons live
    // in the persona panel's header row, which is token-gated here.
    expect(screen.getByText(t('nt.agents.network.title'))).toBeTruthy();
    expect(screen.getByText(t('nt.agents.danger.title'))).toBeTruthy();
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
      expect(gotoMock).toHaveBeenCalledWith('/login?next=%2Fharness%2Fagents');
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
      expect(replaceStateMock).toHaveBeenCalledWith('/harness/agents?agent=a1', {});
    });
  });
});

/* ------------------------------------------------------------------ */
/* (h) component smoke — IdentityCard edit error + DangerZone 404 map    */
/* ------------------------------------------------------------------ */

describe('component smoke', () => {
  it('IdentityCard shows the mapped error when the PUT fails (not_found)', async () => {
    const failSave = async (): Promise<void> => {
      const { NotextApiError } = await import('@bleak/api-client/notext');
      throw new NotextApiError(404, 'not_found', '/api/agents/a1', 'gone');
    };
    render(IdentityCard, {
      props: {
        agent: { id: 'a1', slug: 'ada', name: 'Ada', status: 'active' },
        onSave: failSave,
        loadCard: async () => ({ name: 'Ada' }),
        copyLabel: t('nt.common.copy'),
        copiedLabel: t('nt.reveal.copied')
      }
    });
    await fireEvent.click(screen.getByText(t('nt.agents.identity.edit')));
    await fireEvent.click(screen.getByText(t('nt.agents.identity.save')));
    await waitFor(() => {
      expect(screen.getByText(t('nt.errors.not_found'))).toBeTruthy();
    });
  });

  it('IdentityCard copy controls are the §18.1 IconCopyButton (no text copy label) — the slug and the composed domain are what gets copied, announced via role=status', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
      writable: true
    });
    render(IdentityCard, {
      props: {
        agent: { id: 'a1', slug: 'ada', name: 'Ada', status: 'active' },
        onSave: async () => {},
        loadCard: async () => ({ name: 'Ada' }),
        copyLabel: t('nt.common.copy'),
        copiedLabel: t('nt.reveal.copied')
      }
    });
    // two icon controls (the slug chip + the domain block), no visible
    // text "Copy" label anywhere
    const buttons = screen.getAllByRole('button', { name: t('nt.common.copy') });
    expect(buttons).toHaveLength(2);
    expect(screen.queryByText(t('nt.common.copy'))).toBeNull();
    for (const button of buttons) {
      expect(button.classList.contains('icon-copy')).toBe(true);
      expect(button.getAttribute('title')).toBe(t('nt.common.copy'));
      expect(button.getAttribute('aria-label')).toBe(t('nt.common.copy'));
    }
    const [slugButton, domainButton] = buttons;
    if (!slugButton || !domainButton) throw new Error('expected two copy buttons');
    // site 3: the username chip copies the slug
    await fireEvent.click(slugButton);
    expect(writeText).toHaveBeenCalledWith('ada');
    await waitFor(() => {
      expect(document.querySelector('[role="status"]')?.textContent).toBe(t('nt.reveal.copied'));
    });
    // site 4: the domain block copies the composed domain
    await fireEvent.click(domainButton);
    expect(writeText).toHaveBeenCalledWith('ada.notext.me');
  });

  it('NetworkPanel alone renders the list + expansion (transport injected)', async () => {
    render(NetworkPanel, {
      props: {
        listTasks: async () => ({ tasks: [TASK as never], nextCursor: null }),
        getTask: async () =>
          ({
            id: TASK.id,
            contextId: 'ctx-1',
            status: TASK.status,
            history: [
              { role: 'user', parts: [{ kind: 'text', text: 'hi' }], metadata: { from: 'rex' } },
              { role: 'agent', parts: [{ kind: 'text', text: 'yo' }] }
            ]
          }) as never
      }
    });
    await waitFor(() => screen.getByText('task-12345…'));
    await fireEvent.click(screen.getByText('task-12345…'));
    await waitFor(() => {
      expect(screen.getByText('hi')).toBeTruthy();
      expect(screen.getByText(t('nt.agents.network.counterparty.with').replace('{slug}', 'rex'))).toBeTruthy();
    });
  });
});
