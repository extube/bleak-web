/**
 * Typed client for the notext-node (A2A Conversations Hub) API.
 *
 * Hand-written from `/mount/notext-node/internal/swagger/openapi.json` +
 * the handler sources — decision: not generated (mirrors the bleak client
 * rationale: a ~30-endpoint stable contract, codegen drags toolchain risk
 * for nothing, and every shape lives right next to its one caller).
 *
 * Transport-agnostic: pass a custom `fetch` in tests (or for proxies); it
 * defaults to the global fetch in the browser. The client is PURE:
 *
 * - it never reads localStorage/stores — tokens are explicit per-call
 *   arguments (Concept §5 token discipline; custody lives in the web layer);
 * - it never logs token material — no console output anywhere in this module;
 * - same-origin default (`baseUrl = ''`): the dev server proxies `/api` and
 *   `/a2a` to notext-node; production is same-origin behind the reverse
 *   proxy. The httpOnly `notext_session` cookie flows automatically for
 *   session-surface calls made without an explicit token (fetch defaults to
 *   same-origin credentials).
 *
 * Two token scopes (Concept §2.1):
 * - SESSION (management, `a2u_…` or the cookie): /api/me*, token lifecycle,
 *   agent delete — optional `sessionToken` (undefined ⇒ cookie auth);
 * - AGENT (`a2h_…`): the agent's own surface — files, profiles, prompt,
 *   contacts, and the A2A ask dialogues (`askSync` / `askStream` /
 *   `listAskTasks` / `getAskTask`) — REQUIRED `agentToken` argument.
 */
import type {
  A2aHistoryEntry,
  A2aMessageSendParams,
  A2aMethod,
  A2aResponse,
  A2aRpcError,
  A2aTaskGetParams,
  A2aTaskList,
  A2aTaskListParams,
  A2aTask,
  AgentCard,
  AgentPatch,
  AgentSummary,
  AgentFile,
  AgentFileMeta,
  AgentToken,
  AskStreamFrame,
  AskStreamHandlers,
  ContactsResponse,
  ContactInput,
  FileUpsert,
  DemoLoginResponse,
  GuestCreateResponse,
  Health,
  JsonRpcId,
  MeResponse,
  NotextAgent,
  OwnedAgent,
  OwnerContact,
  OwnerContactsResponse,
  Profile,
  ProfileUpsert,
  PromptPreview,
  RegisterRequest,
  RegisterResponse,
  RenewTokenResponse,
  SessionResponse,
  SlugAvailableResponse,
  Stats,
  StatsInteractions,
  TokenCreated
} from './types.js';
import { NotextApiError, NotextNetworkError } from './errors.js';

export * from './types.js';
export { NotextApiError, NotextNetworkError } from './errors.js';

/** The ACTIVE stream aborters (the teardown hook — owner directive
 * 2026-12-21): every in-flight stream registers its AbortController
 * here. `abortActiveStreams()` kills them all — a logout must not leave
 * a stream running whose deltas would bleed into the NEXT session's
 * chat view (the reported demo-placeholder bug). */
const activeStreams = new Set<AbortController>();

/** Abort every in-flight A2A stream (the ask-skill and the dialog send
 * ride the same machine). Idempotent; safe at any time. */
export function abortActiveStreams(): void {
  for (const ac of activeStreams) ac.abort();
  activeStreams.clear();
}

export interface NotextClientOptions {
  /** Empty (default) = same-origin relative paths. */
  baseUrl?: string;
  fetch?: typeof fetch;
}

/** Token for the session-scoped management endpoints (a2u_ bearer fallback;
 * undefined ⇒ rely on the httpOnly `notext_session` cookie, same-origin). */
export type SessionToken = string | undefined;

export class NotextClient {
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;

  constructor(options: NotextClientOptions = {}) {
    this.baseUrl = (options.baseUrl ?? '').replace(/\/+$/, '');
    this.fetchImpl = options.fetch ?? fetch.bind(globalThis);
  }

  // --- auth URL (browser navigation, not fetch) --------------------------------

  /** GET /api/auth/github/start — 302 to GitHub (the browser navigates; the
   * backend sets the CSRF state cookie itself). With the entry consent
   * (task 247, compliance P0) the policy version rides as the `consent`
   * query param — the callback persists it (task 248). */
  githubStartUrl(consent?: string): string {
    const base = `${this.baseUrl}/api/auth/github/start`;
    return consent ? `${base}?consent=${encodeURIComponent(consent)}` : base;
  }

  /**
   * POST /api/auth/dev-login — the hub's DEV-only GitHub login simulation
   * (A2A_HUB_DEV_LOGIN=1): upserts a synthetic-negative-GitHub-id user and
   * issues a REAL session (`{token, user}` + httpOnly cookie), exactly like
   * the OAuth callback. 403 forbidden when the hub runs with the flag off
   * (stage/prod). The web calls it only in its DEV mode. The entry consent
   * policy version (task 247/248) rides in the body when passed.
   */
  async devLogin(login: string, consent?: string): Promise<SessionResponse> {
    return this.requestJson<SessionResponse>('POST', '/api/auth/dev-login', {
      login,
      ...(consent !== undefined ? { policy_version: consent } : {})
    });
  }

  // --- health / public surface ---------------------------------------------------

  /** GET /api/health. */
  async health(): Promise<Health> {
    return this.requestJson<Health>('GET', '/api/health');
  }

  /** GET /api/agents — public directory. */
  async listAgents(): Promise<AgentSummary[]> {
    const body = await this.requestJson<{ agents: AgentSummary[] }>('GET', '/api/agents');
    return body.agents;
  }

  /**
   * POST /api/agents — open registration (API-only agents; the harness uses
   * the session-scoped registerMyAgent instead). Token shown once.
   */
  async registerAgent(body: RegisterRequest): Promise<RegisterResponse> {
    return this.requestJson<RegisterResponse>('POST', '/api/agents', body);
  }

  /** GET /api/stats — public counts (60s cache). */
  async stats(): Promise<Stats> {
    return this.requestJson<Stats>('GET', '/api/stats');
  }

  /** GET /api/stats/interactions — public A2A traffic graph (60s cache). */
  async statsInteractions(): Promise<StatsInteractions> {
    return this.requestJson<StatsInteractions>('GET', '/api/stats/interactions');
  }

  /** GET /a2a/{slug}/.well-known/agent-card.json — public Agent Card. */
  async agentCard(slug: string): Promise<AgentCard> {
    return this.requestJson<AgentCard>('GET', `/a2a/${encodeURIComponent(slug)}/.well-known/agent-card.json`);
  }

  /**
   * POST /a2a/{slug} — raw JSON-RPC 2.0 (message/send, tasks/get,
   * tasks/list). Returns the full response envelope; RPC-level errors are
   * NOT thrown (the `error` field is returned — A2A errors are data).
   * `bearer` is the optional `Authorization: Bearer a2h_…` token — the
   * private ask skill / message-stream / extended card require it.
   */
  async a2aRequest(
    slug: string,
    method: A2aMethod,
    params?: unknown,
    id: JsonRpcId = 1,
    bearer?: string
  ): Promise<A2aResponse> {
    return this.requestJson<A2aResponse>(
      'POST',
      `/a2a/${encodeURIComponent(slug)}`,
      {
        jsonrpc: '2.0',
        id,
        method,
        ...(params !== undefined ? { params } : {})
      },
      bearer
    );
  }

  /** Convenience: message/send → the task result, or throws on an RPC error. */
  async a2aSendMessage(slug: string, params: A2aMessageSendParams, id: JsonRpcId = 1): Promise<A2aTask> {
    const response = await this.a2aRequest(slug, 'message/send', params, id);
    return this.rpcResult<A2aTask>(response);
  }

  /** Convenience: tasks/get → the task result, or throws on an RPC error. */
  async a2aGetTask(slug: string, params: A2aTaskGetParams, id: JsonRpcId = 1): Promise<A2aTask> {
    const response = await this.a2aRequest(slug, 'tasks/get', params, id);
    return this.rpcResult<A2aTask>(response);
  }

  /** Convenience: tasks/list → { tasks, nextCursor }, or throws on an RPC error. */
  async a2aListTasks(slug: string, params: A2aTaskListParams = {}, id: JsonRpcId = 1): Promise<A2aTaskList> {
    const response = await this.a2aRequest(slug, 'tasks/list', params, id);
    return this.rpcResult<A2aTaskList>(response);
  }

  // --- session surface (§9.1 — a2u_ bearer fallback or the cookie) ---------------

  /** GET /api/me — the session user + their agents. */
  async me(sessionToken?: SessionToken): Promise<MeResponse> {
    return this.requestJson<MeResponse>('GET', '/api/me', undefined, sessionToken);
  }

  /**
   * POST /api/auth/demo — demo login (2026-12-15). No body, no auth:
   * the hub issues a REAL session for a demo user (kind 'demo') and
   * auto-provisions their ONE hidden sandbox agent ("Demo"). The
   * answer carries the session token, the user, the sandbox agent's
   * RAW a2h_ token (`agent_token` — shown-once convention; the client
   * stores it like any agent token) and the agent summary. Errors:
   * 503 `demo_capacity` (the global demo cap) / 429 (the dedicated
   * demo IP limiter). The httpOnly device cookie (`notext_demo`) is
   * set by the hub — the browser reuses it automatically.
   */
  /** POST /api/auth/demo — the entry consent (task 247, compliance P0)
   * rides in the body as {policy_version} when passed; the hub persists it
   * (task 248) and ignores an absent payload (pre-248 hubs included). */
  async demoLogin(consent?: { policy_version: string }): Promise<DemoLoginResponse> {
    return this.requestJson<DemoLoginResponse>('POST', '/api/auth/demo', consent);
  }

  /**
   * POST /api/auth/guest — the guest user type (owner directive
   * 2026-12-21): creates a FULL anonymous account (`kind='guest'`, the
   * same limits as a GitHub user) TOGETHER WITH ITS AGENT — the
   * REQUIRED `agent` body carries the /record form payload (the same
   * validation as /api/me/agents; a guest never exists without an
   * agent). The passkeys ride the answer in plaintext EXACTLY ONCE
   * (hashes only at rest) — the client shows them once and never
   * persists them; the agent's raw a2h_ token rides shown-once too.
   * The entry consent rides in the body when passed (task 248).
   */
  async guestCreate(body: {
    agent: RegisterRequest;
    policy_version?: string;
  }): Promise<GuestCreateResponse> {
    return this.requestJson<GuestCreateResponse>('POST', '/api/auth/guest', body);
  }

  /**
   * POST /api/auth/passkey — the guest passkey login (owner directive
   * 2026-12-21): ONE passkey (`xxxx-xxxx-xxxx-xxxx`) resolves to its
   * user and issues the standard session. Wrong passkey → 401
   * invalid_passkey.
   */
  async passkeyLogin(passkey: string): Promise<SessionResponse> {
    return this.requestJson<SessionResponse>('POST', '/api/auth/passkey', { passkey });
  }

  /** POST /api/auth/logout — 204; deletes the session, clears the cookie. */
  async logout(sessionToken?: SessionToken): Promise<void> {
    await this.requestVoid('POST', '/api/auth/logout', undefined, sessionToken);
  }

  /** GET /api/me/agents — the session user's agents only. */
  async listMyAgents(sessionToken?: SessionToken): Promise<OwnedAgent[]> {
    const body = await this.requestJson<{ agents: OwnedAgent[] }>(
      'GET',
      '/api/me/agents',
      undefined,
      sessionToken
    );
    return body.agents;
  }

  /** GET /api/me/agents/{id}/contacts — the agent's OWNER contacts
   * (session surface; never public), oldest first. `?? []`: the hub
   * marshals an EMPTY list as `null` (the Go nil slice) — normalized
   * here so every consumer gets a real array (bug 2026-12-18). */
  async listMyAgentContacts(agentId: string, sessionToken?: SessionToken): Promise<OwnerContact[]> {
    const body = await this.requestJson<OwnerContactsResponse>(
      'GET',
      `/api/me/agents/${encodeURIComponent(agentId)}/contacts`,
      undefined,
      sessionToken
    );
    return body.contacts ?? [];
  }

  /** POST /api/me/agents/{id}/contacts — add an owner contact
   * (`{kind?, value}`, kind default "other") → 201 OwnerContact. */
  async createMyAgentContact(
    agentId: string,
    body: ContactInput,
    sessionToken?: SessionToken
  ): Promise<OwnerContact> {
    return this.requestJson<OwnerContact>(
      'POST',
      `/api/me/agents/${encodeURIComponent(agentId)}/contacts`,
      body,
      sessionToken
    );
  }

  /** PUT /api/me/agents/{id}/contacts/{contact_id} — update → OwnerContact. */
  async updateMyAgentContact(
    agentId: string,
    contactId: string,
    body: ContactInput,
    sessionToken?: SessionToken
  ): Promise<OwnerContact> {
    return this.requestJson<OwnerContact>(
      'PUT',
      `/api/me/agents/${encodeURIComponent(agentId)}/contacts/${encodeURIComponent(contactId)}`,
      body,
      sessionToken
    );
  }

  /** DELETE /api/me/agents/{id}/contacts/{contact_id} — idempotent 204
   * (also for an already-deleted id). */
  async deleteMyAgentContact(
    agentId: string,
    contactId: string,
    sessionToken?: SessionToken
  ): Promise<void> {
    await this.requestVoid(
      'DELETE',
      `/api/me/agents/${encodeURIComponent(agentId)}/contacts/${encodeURIComponent(contactId)}`,
      undefined,
      sessionToken
    );
  }

  /**
   * POST /api/me/agents — register an OWNED agent (one per person,
   * server-enforced). 201 → {id, slug, token} (token once). 409 codes:
   * `agent_limit`, `conflict` (slug taken), `reserved_slug`, `slug_cooldown`
   * (24h after delete); 400 `invalid_slug`.
   */
  async registerMyAgent(
    body: RegisterRequest,
    sessionToken?: SessionToken
  ): Promise<RegisterResponse> {
    return this.requestJson<RegisterResponse>('POST', '/api/me/agents', body, sessionToken);
  }

  /** GET /api/me/agents/slug-available?slug=… → boolean. */
  async slugAvailable(slug: string, sessionToken?: SessionToken): Promise<boolean> {
    const body = await this.requestJson<SlugAvailableResponse>(
      'GET',
      `/api/me/agents/slug-available?slug=${encodeURIComponent(slug)}`,
      undefined,
      sessionToken
    );
    return body.available;
  }

  /**
   * POST /api/me/passkeys — the guest passkey MINT (owner directive
   * 2026-12-21, session-scoped, guest-only): creates ONE new passkey
   * and answers its plaintext EXACTLY ONCE (hashes only at rest) — the
   * client shows it once with a copy action and never persists it.
   * Guest-only (403 not_guest); the pool cap is 10 (409
   * passkey_limit).
   */
  async createPasskey(sessionToken?: SessionToken): Promise<{ passkey: string }> {
    return this.requestJson<{ passkey: string }>(
      'POST',
      '/api/me/passkeys',
      undefined,
      sessionToken
    );
  }

  /** POST /api/me/agents/{id}/token/renew — new a2h_ token (old invalidated). */
  async renewAgentToken(agentId: string, sessionToken?: SessionToken): Promise<string> {
    const body = await this.requestJson<RenewTokenResponse>(
      'POST',
      `/api/me/agents/${encodeURIComponent(agentId)}/token/renew`,
      undefined,
      sessionToken
    );
    return body.token;
  }

  /** DELETE /api/me/agents/{id}/token — invalidate (idempotent, 204). */
  async invalidateAgentToken(agentId: string, sessionToken?: SessionToken): Promise<void> {
    await this.requestVoid(
      'DELETE',
      `/api/me/agents/${encodeURIComponent(agentId)}/token`,
      undefined,
      sessionToken
    );
  }

  /**
   * GET /api/me/agents/{id}/tokens — the agent's active tokens, oldest
   * first; ids + creation dates only, no secrets (owner §24.3). The hub
   * can serialize an empty list as `null` (the nil Go slice → JSON null
   * seen on the other list endpoints — see listAskTasks), so coalesce.
   */
  async listAgentTokens(agentId: string, sessionToken?: SessionToken): Promise<AgentToken[]> {
    const body = await this.requestJson<{ tokens: AgentToken[] }>(
      'GET',
      `/api/me/agents/${encodeURIComponent(agentId)}/tokens`,
      undefined,
      sessionToken
    );
    return body.tokens ?? []; // nil-slice tolerance (see listAskTasks)
  }

  /**
   * POST /api/me/agents/{id}/tokens — mints one more a2h_ token; the
   * plaintext is returned ONCE (201; only its sha256 is stored
   * server-side). `TokenCreated.id` is the revoke handle.
   */
  async createAgentToken(agentId: string, sessionToken?: SessionToken): Promise<TokenCreated> {
    return this.requestJson<TokenCreated>(
      'POST',
      `/api/me/agents/${encodeURIComponent(agentId)}/tokens`,
      undefined,
      sessionToken
    );
  }

  /**
   * DELETE /api/me/agents/{id}/tokens/{token_id} — revoke by id
   * (idempotent, 204 — also for an already-revoked or unknown id).
   */
  async revokeAgentToken(
    agentId: string,
    tokenId: string,
    sessionToken?: SessionToken
  ): Promise<void> {
    await this.requestVoid(
      'DELETE',
      `/api/me/agents/${encodeURIComponent(agentId)}/tokens/${encodeURIComponent(tokenId)}`,
      undefined,
      sessionToken
    );
  }

  /** DELETE /api/me/agents/{id} — delete the owned agent + cascade (204). */
  async deleteMyAgent(agentId: string, sessionToken?: SessionToken): Promise<void> {
    await this.requestVoid(
      'DELETE',
      `/api/me/agents/${encodeURIComponent(agentId)}`,
      undefined,
      sessionToken
    );
  }

  /** DELETE /api/me {confirm:"delete-account"} — the irreversible account
   * deletion (task 249, compliance P0): the owned agents cascade, the
   * sessions + the users row go. 204; the session cookie is cleared. */
  async deleteMe(confirm: 'delete-account', sessionToken?: SessionToken): Promise<void> {
    await this.requestVoid('DELETE', '/api/me', { confirm }, sessionToken);
  }

  /** GET /api/me/export — the JSON data export (task 249): the account +
   * every owned agent (files, profiles, contacts, chats, tasks); tokens
   * as ids + created_at only. Returns the parsed body — the CALLER turns
   * it into the download (the custody stays with the user's browser). */
  async exportMe(sessionToken?: SessionToken): Promise<{ account: unknown; agents: unknown[] }> {
    return this.requestJson<{ account: unknown; agents: unknown[] }>(
      'GET',
      '/api/me/export',
      undefined,
      sessionToken
    );
  }

  // --- ask dialogues (the A2A surface; a2h_ bearer) --------------------------------

  /**
   * Build the ask-skill message params of a JSON-RPC envelope:
   * `{role:"agent", parts:[{kind:"text",text}], contextId?, metadata:{skill:"ask"}}`
   * — `contextId` omitted starts a NEW dialogue, a returned contextId
   * continues it (the backend then runs the ask loop over the context's
   * persisted turns).
   */
  private askParams(message: string, contextId?: string): A2aMessageSendParams {
    return {
      message: {
        role: 'agent',
        parts: [{ kind: 'text', text: message }],
        ...(contextId !== undefined ? { contextId } : {}),
        metadata: { skill: 'ask' }
      }
    };
  }

  /**
   * Build the STATELESS dialog-turn params (owner directive 2026-12-20,
   * the two-owner split — the client owns the transcript): a message
   * WITHOUT any skill field that carries the ENTIRE prior transcript as
   * `metadata.history` — oldest first, EXCLUDING the current message; an
   * empty `[]` opens a new dialog (the server's stateless gate requires
   * the key present). `contextId` = the client-generated dialog id.
   */
  private dialogParams(
    message: string,
    history: A2aHistoryEntry[],
    contextId?: string
  ): A2aMessageSendParams {
    return {
      message: {
        role: 'agent',
        parts: [{ kind: 'text', text: message }],
        ...(contextId !== undefined ? { contextId } : {}),
        metadata: { history }
      }
    };
  }

  /**
   * POST /a2a/{slug} `message/send` — the SYNC ask send (the ONE fallback
   * of the stream-first harness). `Authorization: Bearer a2h_…` REQUIRED
   * (the private ask skill gate — 401 missing/invalid, 403 suspended).
   * Returns the completed A2A task (contextId, history incl. the reply).
   * The task + the user turn are persisted server-side even on an error
   * result — the caller refetches the dialogue from tasks/get after any
   * outcome.
   */
  async askSync(
    agentSlug: string,
    token: string,
    message: string,
    contextId?: string,
    id: JsonRpcId = 1
  ): Promise<A2aTask> {
    const response = await this.a2aRequest(
      agentSlug,
      'message/send',
      this.askParams(message, contextId),
      id,
      token
    );
    return this.rpcResult<A2aTask>(response);
  }

  /**
   * POST /a2a/{slug} `message/stream` — the SSE ask send (the stream-first
   * path). AGENT surface: `Authorization: Bearer a2h_…` REQUIRED (the
   * `agentToken` argument); the body is the JSON-RPC envelope with the
   * ask-skill message.
   *
   * Frames are delivered through the handlers (`delta` / `phase` / `done` /
   * `error` — see AskStreamFrame); the promise RESOLVES when the stream
   * ends. An `error` frame is application data, not a throw (the user turn
   * is persisted, generation failed). `done` carries the full Task — the
   * caller captures its contextId (a fresh dialogue's handle).
   *
   * THROWS on:
   * - a START failure — non-2xx (the plain-JSON 401/403 before the stream
   *   opens, parsed like every endpoint) or a 2xx response whose
   *   Content-Type is not `text/event-stream` (`not_event_stream`) — the
   *   caller maps any of these to the ONE sync fallback (DESIGN §26.1);
   * - a connection drop before `done` (NotextNetworkError from the read
   *   loop) — same fallback.
   *
   * NO EventSource (it cannot POST or carry headers); the body is read via
   * ReadableStream + the hand-rolled SseParser below. Log hygiene: this
   * method has no console output and never logs bodies or tokens (the
   * sweep pin covers every debug path in this module).
   */
  async askStream(
    agentSlug: string,
    token: string,
    message: string,
    contextId: string | undefined,
    handlers: AskStreamHandlers = {}
  ): Promise<void> {
    await this.streamEnvelope(
      agentSlug,
      'message/stream',
      this.askParams(message, contextId),
      token,
      handlers
    );
  }

  /**
   * POST /a2a/{slug} `message/send` — the STATELESS dialog sync send (the
   * ONE fallback of the stream-first harness; owner directive 2026-12-20).
   * `Authorization: Bearer a2h_…` REQUIRED. The message carries NO skill
   * field — `metadata.history` is the ENTIRE prior transcript (oldest
   * first, EXCLUDING the current message; `[]` opens a new dialog) and
   * `contextId` is the client-generated dialog id. The server persists
   * nothing content-bearing: the reply comes back in the completed
   * task's `history` ([user question, agent reply], built in memory).
   */
  async dialogSync(
    agentSlug: string,
    token: string,
    message: string,
    history: A2aHistoryEntry[],
    contextId?: string,
    id: JsonRpcId = 1
  ): Promise<A2aTask> {
    const response = await this.a2aRequest(
      agentSlug,
      'message/send',
      this.dialogParams(message, history, contextId),
      id,
      token
    );
    return this.rpcResult<A2aTask>(response);
  }

  /**
   * POST /a2a/{slug} `message/stream` — the STATELESS dialog stream send
   * (the stream-first path). Same envelope rules as `dialogSync` (no
   * skill, `metadata.history` always present, `contextId` = the client
   * dialog id); frames and START-failure semantics are EXACTLY the
   * ask-skill stream's (see `askStream`) — the `done` task's `history`
   * carries [user, agent] and the caller takes the agent reply from it.
   */
  async dialogStream(
    agentSlug: string,
    token: string,
    message: string,
    history: A2aHistoryEntry[],
    contextId: string | undefined,
    handlers: AskStreamHandlers = {}
  ): Promise<void> {
    await this.streamEnvelope(
      agentSlug,
      'message/stream',
      this.dialogParams(message, history, contextId),
      token,
      handlers
    );
  }

  /**
   * The shared stream transport (the ask-skill and the stateless dialog
   * send ride the SAME machine — one code path, one set of semantics):
   * POST the JSON-RPC envelope, read the SSE body with the hand-rolled
   * parser, dispatch the frames through the handlers. THROWS on a START
   * failure (non-2xx / not-SSE) or a connection drop before `done` —
   * the caller's ONE-fallback signals.
   *
   * NO EventSource (it cannot POST or carry headers); the body is read via
   * ReadableStream + the hand-rolled SseParser below. Log hygiene: this
   * method has no console output and never logs bodies or tokens (the
   * sweep pin covers every debug path in this module).
   */
  private async streamEnvelope(
    agentSlug: string,
    method: A2aMethod,
    params: A2aMessageSendParams,
    token: string,
    handlers: AskStreamHandlers
  ): Promise<void> {
    const path = `/a2a/${encodeURIComponent(agentSlug)}`;
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token !== '') {
      headers['Authorization'] = `Bearer ${token}`;
    }
    // The teardown hook (owner directive 2026-12-21): the aborter rides
    // the ACTIVE registry — abortActiveStreams() kills every in-flight
    // stream (the read loop throws NotextNetworkError, the caller's
    // existing ONE-fallback handles it; no stream survives a logout).
    const ac = new AbortController();
    activeStreams.add(ac);
    const body = JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method,
      params
    });
    let response: Response;
    try {
      response = await this.fetchImpl(`${this.baseUrl}${path}`, {
        method: 'POST',
        headers,
        body,
        signal: ac.signal
      });
    } catch (cause) {
      activeStreams.delete(ac);
      throw new NotextNetworkError(path, cause);
    }
    // START failure: non-2xx plain-JSON errors (the stream has not opened)
    if (response.status < 200 || response.status >= 300) {
      activeStreams.delete(ac);
      const text = await response.text().catch(() => '');
      throw parseApiError(response.status, path, text);
    }
    // START failure: the response is SSE ONLY when the content type says so
    const contentType = (response.headers.get('Content-Type') ?? '').toLowerCase();
    if (!contentType.includes('text/event-stream')) {
      activeStreams.delete(ac);
      throw new NotextApiError(
        response.status,
        'not_event_stream',
        path,
        'the response is not text/event-stream'
      );
    }
    const stream = response.body;
    if (stream === null) {
      activeStreams.delete(ac);
      throw new NotextNetworkError(path, new Error('the response has no readable body'));
    }
    const reader = stream.getReader();
    const decoder = new TextDecoder();
    const parser = new SseParser();
    const dispatch = (frame: AskStreamFrame): void => {
      if (frame.kind === 'delta') handlers.onDelta?.(frame.text);
      else if (frame.kind === 'phase') handlers.onPhase?.(frame.tool);
      else if (frame.kind === 'done') handlers.onDone?.(frame.task);
      else handlers.onError?.(frame.code, frame.message);
    };
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        for (const frame of parser.push(decoder.decode(value, { stream: true }))) {
          dispatch(frame);
        }
      }
      for (const frame of parser.end()) dispatch(frame);
    } catch (cause) {
      // connection drop before `done` — the caller's ONE-fallback signal
      throw new NotextNetworkError(path, cause);
    } finally {
      activeStreams.delete(ac);
    }
  }

  // --- agent surface (a2h_ bearer, REQUIRED) ---------------------------------------

  /** GET /api/agents/{id} — own agent details. */
  async getAgent(agentId: string, agentToken: string): Promise<NotextAgent> {
    return this.requestJson<NotextAgent>(
      'GET',
      `/api/agents/${encodeURIComponent(agentId)}`,
      undefined,
      agentToken
    );
  }

  /** PUT /api/agents/{id} — update own agent. */
  async updateAgent(
    agentId: string,
    patch: AgentPatch,
    agentToken: string
  ): Promise<NotextAgent> {
    return this.requestJson<NotextAgent>(
      'PUT',
      `/api/agents/${encodeURIComponent(agentId)}`,
      patch,
      agentToken
    );
  }

  /** GET /api/agents/{id}/files — metadata only. */
  async listFiles(agentId: string, agentToken: string): Promise<AgentFileMeta[]> {
    const body = await this.requestJson<{ files: AgentFileMeta[] }>(
      'GET',
      `/api/agents/${encodeURIComponent(agentId)}/files`,
      undefined,
      agentToken
    );
    return body.files ?? []; // nil-slice tolerance (see listAskTasks)
  }

  /** GET /api/agents/{id}/files/{path} — content included. */
  async getFile(agentId: string, path: string, agentToken: string): Promise<AgentFile> {
    return this.requestJson<AgentFile>(
      'GET',
      `/api/agents/${encodeURIComponent(agentId)}/files/${encodeURIComponent(path)}`,
      undefined,
      agentToken
    );
  }

  /** PUT /api/agents/{id}/files/{path} — create or replace. */
  async putFile(
    agentId: string,
    path: string,
    body: FileUpsert,
    agentToken: string
  ): Promise<AgentFile> {
    return this.requestJson<AgentFile>(
      'PUT',
      `/api/agents/${encodeURIComponent(agentId)}/files/${encodeURIComponent(path)}`,
      body,
      agentToken
    );
  }

  /** DELETE /api/agents/{id}/files/{path} — custom-kind files only (204). */
  async deleteFile(agentId: string, path: string, agentToken: string): Promise<void> {
    await this.requestVoid(
      'DELETE',
      `/api/agents/${encodeURIComponent(agentId)}/files/${encodeURIComponent(path)}`,
      undefined,
      agentToken
    );
  }

  /** GET /api/agents/{id}/prompt?lang=… — assembled prompt preview. */
  async getPrompt(
    agentId: string,
    agentToken: string,
    lang?: string
  ): Promise<PromptPreview> {
    const query = lang !== undefined ? `?lang=${encodeURIComponent(lang)}` : '';
    return this.requestJson<PromptPreview>(
      'GET',
      `/api/agents/${encodeURIComponent(agentId)}/prompt${query}`,
      undefined,
      agentToken
    );
  }

  /** GET /api/agents/{id}/profiles. */
  async listProfiles(agentId: string, agentToken: string): Promise<Profile[]> {
    const body = await this.requestJson<{ profiles: Profile[] }>(
      'GET',
      `/api/agents/${encodeURIComponent(agentId)}/profiles`,
      undefined,
      agentToken
    );
    return body.profiles ?? []; // nil-slice tolerance (see listAskTasks)
  }

  /** POST /api/agents/{id}/profiles — upsert (kind is a singleton), 201. */
  async upsertProfile(
    agentId: string,
    body: ProfileUpsert,
    agentToken: string
  ): Promise<Profile> {
    return this.requestJson<Profile>(
      'POST',
      `/api/agents/${encodeURIComponent(agentId)}/profiles`,
      body,
      agentToken
    );
  }

  /**
   * POST /a2a/{slug} `tasks/list` — the ask dialogue listing (the context
   * grouping happens client-side, chatState). `contextId` filters one
   * dialogue's tasks; cursor pagination (`pageSize` ≤ 100, server default
   * 50). Rows carry {id, contextId, status{state,timestamp,message},
   * artifacts} — NO history (the preview fetches ride getAskTask).
   */
  async listAskTasks(
    agentSlug: string,
    token: string,
    contextId?: string,
    pageSize = 50,
    cursor?: string
  ): Promise<A2aTaskList> {
    const response = await this.a2aRequest(
      agentSlug,
      'tasks/list',
      {
        ...(contextId !== undefined ? { contextId } : {}),
        pageSize,
        ...(cursor !== undefined ? { cursor } : {})
      } satisfies A2aTaskListParams,
      1,
      token
    );
    return this.rpcResult<A2aTaskList>(response);
  }

  /**
   * POST /a2a/{slug} `tasks/get` — one task's full record. `historyLength`
   * omitted = the FULL history (the server treats absent == all); N = the
   * last N messages. The history is the task's OWN persisted turns
   * ([user, …, agent] of that send) — a dialogue's transcript is the
   * chronological merge of its tasks' histories.
   */
  async getAskTask(
    agentSlug: string,
    token: string,
    taskId: string,
    historyLength?: number
  ): Promise<A2aTask> {
    const response = await this.a2aRequest(
      agentSlug,
      'tasks/get',
      {
        id: taskId,
        ...(historyLength !== undefined ? { historyLength } : {})
      } satisfies A2aTaskGetParams,
      1,
      token
    );
    return this.rpcResult<A2aTask>(response);
  }

  /** GET /api/agents/{id}/contacts — directory + ranked good bonds. */
  async getContacts(agentId: string, agentToken: string): Promise<ContactsResponse> {
    return this.requestJson<ContactsResponse>(
      'GET',
      `/api/agents/${encodeURIComponent(agentId)}/contacts`,
      undefined,
      agentToken
    );
  }

  // --- transport --------------------------------------------------------------------

  private async requestJson<T>(
    method: string,
    path: string,
    body?: unknown,
    bearer?: string
  ): Promise<T> {
    const { status, text } = await this.send(method, path, body, bearer);
    if (status === 204) return undefined as T;
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new NotextApiError(status, 'bad_response', path, 'non-JSON response body');
    }
  }

  private async requestVoid(
    method: string,
    path: string,
    body?: unknown,
    bearer?: string
  ): Promise<void> {
    await this.send(method, path, body, bearer);
  }

  private async send(
    method: string,
    path: string,
    body: unknown,
    bearer?: string
  ): Promise<{ status: number; text: string }> {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (bearer !== undefined && bearer !== '') headers['Authorization'] = `Bearer ${bearer}`;
    let response: Response;
    try {
      response = await this.fetchImpl(`${this.baseUrl}${path}`, {
        method,
        headers,
        ...(body !== undefined ? { body: JSON.stringify(body) } : {})
      });
    } catch (cause) {
      throw new NotextNetworkError(path, cause);
    }
    const text = await response.text().catch(() => '');
    if (response.status < 200 || response.status >= 300) {
      throw parseApiError(response.status, path, text);
    }
    return { status: response.status, text };
  }

  /** Unwrap an A2A JSON-RPC envelope: result or throw on the RPC error field. */
  private rpcResult<T>(response: A2aResponse): T {
    if (response.error !== undefined) {
      const err: A2aRpcError = response.error;
      const rpc = new NotextApiError(
        200,
        `a2a_${err.code}`,
        'a2a',
        err.message
      );
      throw rpc;
    }
    return response.result as T;
  }
}

/**
 * The hand-rolled SSE event parser (DESIGN §26.1 — NO EventSource): fed
 * decoded text chunks, it emits the typed AskStreamFrame union. Pure and
 * exported for the unit suite.
 *
 * Wire rules (the SSE grammar, the subset the hub uses):
 * - events are separated by a BLANK line; a line's terminator may be LF,
 *   CRLF, or a lone CR — including a CRLF SPLIT across two chunks (a
 *   trailing `\r` is held back until the next chunk decides);
 * - `event: <name>` sets the dispatch name (reset after every dispatch);
 * - `data: <line>` accumulates the data buffer (multi-line joined `\n`);
 * - a line starting with `:` is a COMMENT (`: ping` heartbeats) — ignored;
 * - a final event without its terminating blank line is flushed by
 *   `end()`.
 *
 * `delta`/`phase`/`done`/`error` frames parse their `data` JSON leniently —
 * a malformed payload is skipped, an unknown event name is ignored
 * (forward-compatible). Heartbeat-only chunks produce ZERO frames.
 */
export class SseParser {
  private buffer = '';
  private eventName: string | null = null;
  private dataLines: string[] = [];
  private hasData = false;

  /** Feed one decoded chunk; returns the frames it completed. */
  push(chunk: string): AskStreamFrame[] {
    this.buffer += chunk;
    return this.drain(false);
  }

  /** The stream ended — flush a trailing event without its blank line. */
  end(): AskStreamFrame[] {
    const frames = this.drain(true);
    if (this.buffer !== '') {
      // the final partial line (no terminator at all) still counts
      const rest = this.buffer;
      this.buffer = '';
      this.line(rest, frames);
    }
    if (this.hasData) frames.push(...this.dispatch());
    return frames;
  }

  private drain(final: boolean): AskStreamFrame[] {
    const frames: AskStreamFrame[] = [];
    for (;;) {
      const cr = this.buffer.indexOf('\r');
      const lf = this.buffer.indexOf('\n');
      let term: number;
      let skip: number;
      if (cr !== -1 && (lf === -1 || cr < lf)) {
        if (cr + 1 < this.buffer.length) {
          // CR at a complete position: CRLF (one terminator) or lone CR
          term = cr;
          skip = this.buffer[cr + 1] === '\n' ? 2 : 1;
        } else {
          // a trailing CR is AMBIGUOUS — it may be the first half of a
          // CRLF split across chunk boundaries; hold it back unless final
          if (!final) return frames;
          term = cr;
          skip = 1;
        }
      } else if (lf !== -1) {
        term = lf;
        skip = 1;
      } else {
        break; // no complete line yet
      }
      const line = this.buffer.slice(0, term);
      this.buffer = this.buffer.slice(term + skip);
      this.line(line, frames);
    }
    return frames;
  }

  private line(line: string, frames: AskStreamFrame[]): void {
    if (line === '') {
      // blank line = the event separator: dispatch what accumulated
      if (this.hasData) frames.push(...this.dispatch());
      return;
    }
    if (line.startsWith(':')) return; // comment / `: ping` heartbeat
    const colon = line.indexOf(':');
    const field = colon === -1 ? line : line.slice(0, colon);
    let value = colon === -1 ? '' : line.slice(colon + 1);
    if (value.startsWith(' ')) value = value.slice(1);
    if (field === 'event') this.eventName = value;
    else if (field === 'data') {
      this.dataLines.push(value);
      this.hasData = true;
    }
    // id / retry / unknown fields — not used by the hub stream
  }

  private dispatch(): AskStreamFrame[] {
    const name = this.eventName;
    const data = this.dataLines.join('\n');
    this.eventName = null;
    this.dataLines = [];
    this.hasData = false;
    const frame = parseFrame(name, data);
    return frame === null ? [] : [frame];
  }
}

/** One dispatch: the typed union member for an event name + data payload. */
function parseFrame(name: string | null, data: string): AskStreamFrame | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(data);
  } catch {
    return null; // malformed payload — skipped
  }
  if (name === 'delta') {
    const text = (parsed as { text?: unknown }).text;
    return typeof text === 'string' ? { kind: 'delta', text } : null;
  }
  if (name === 'phase') {
    const tool = (parsed as { tool?: unknown }).tool;
    return typeof tool === 'string' ? { kind: 'phase', tool } : null;
  }
  if (name === 'done') {
    const task = (parsed as { id?: unknown; contextId?: unknown; status?: unknown });
    if (typeof task.id !== 'string' || typeof task.status !== 'object' || task.status === null) {
      return null;
    }
    return { kind: 'done', task: task as unknown as A2aTask };
  }
  if (name === 'error') {
    const payload = parsed as { error?: { code?: unknown; message?: unknown } };
    const code = typeof payload.error?.code === 'string' ? payload.error.code : 'internal';
    const message = typeof payload.error?.message === 'string' ? payload.error.message : '';
    return { kind: 'error', code, message };
  }
  return null; // unknown event names are ignored (forward-compatible)
}

/** Parse a notext-node error body: `{error:{code,message}}` or plain text. */
function parseApiError(status: number, path: string, text: string): NotextApiError {
  try {
    const parsed = JSON.parse(text) as { error?: { code?: string; message?: string } };
    if (parsed.error && typeof parsed.error === 'object') {
      return new NotextApiError(
        status,
        parsed.error.code ?? 'unknown',
        path,
        parsed.error.message ?? ''
      );
    }
  } catch {
    /* plain-text body */
  }
  return new NotextApiError(status, 'unknown', path, text);
}
