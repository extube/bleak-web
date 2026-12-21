/**
 * notext-node (A2A Conversations Hub) — API types.
 *
 * Pinned from `/mount/notext-node/internal/swagger/openapi.json` (OpenAPI
 * 3.0.3, read 2026-12-02) and the handler sources under
 * `/mount/notext-node/internal/api/*`. This file is the contract reference
 * for every notext consumer (Concept §1.1 + §9 — all §9 methods DELIVERED
 * 2026-12-02, verified in source by architect 9cff90d7).
 *
 * Naming note: bleak types share names (`User`, `Contact`, `Chat`…) — the
 * notext types live in their own module entry (`@bleak/api-client/notext`)
 * so the two contracts never collide in one import scope.
 */

// --- health -----------------------------------------------------------------

/** GET /api/health — liveness (process, SQLite, LLM). 503 = degraded. */
export interface Health {
  status: 'ok' | 'degraded';
  service: string;
  time: string;
  sqlite: 'ok' | 'unreachable';
  llm: { state: 'ok' | 'unreachable' | 'unconfigured' };
}

// --- session surface (§9.1 — GitHub login) -----------------------------------

/** A logged-in person (GitHub identity). Required: id, login. */
export interface NotextUser {
  id: string;
  login: string;
  name?: string;
  avatar_url?: string;
  /** 'github' | 'demo' | 'guest' — demo sessions are restricted
   * (2026-12-15); guests are the full anonymous accounts with passkeys
   * (owner directive 2026-12-21). */
  kind?: 'github' | 'demo' | 'guest';
}

/**
 * Directory-style summary of an owned agent. `public_url` is the canonical
 * A2A interaction URL from the Agent Card (`A2A_HUB_A2A_BASE_URL + slug`) —
 * never recomposed client-side (Concept §9.5 / §12.m).
 */
export interface OwnedAgent {
  id: string;
  slug: string;
  name?: string;
  description?: string;
  status?: string;
  public_url?: string;
  created_at?: string;
}

/** GET /api/me — the TODAY quota usage block (nil when the daily quota
 * is disabled): the cost + the budget in nano-rubles — the chat header's
 * burned-limit progress bar (owner directive 2026-12-08). */
export interface MeUsage {
  prompt_tokens: number;
  completion_tokens: number;
  cost_nano: number;
  limit_nano: number;
}

/** GET /api/me — the session user + their agents (management scope). */
export interface MeResponse {
  user: NotextUser;
  agents: OwnedAgent[];
  usage?: MeUsage | null;
}

/** POST /api/auth/demo — the demo login answer (2026-12-15): the
 * session token + user, the sandbox agent's RAW a2h_ token (shown
 * once) and the agent summary. */
export interface DemoLoginResponse {
  token: string;
  user: NotextUser;
  agent_token: string;
  agent: OwnedAgent;
}

/** POST /api/auth/guest — the guest account creation answer (owner
 * directive 2026-12-21): a FULL anonymous user (`kind='guest'`, the
 * same limits as a GitHub user) created TOGETHER WITH ITS AGENT (the
 * required `agent` body carries the /record payload) + the FOUR
 * passkeys — the ONLY plaintext delivery (hashes only at rest); shown
 * once. The agent's raw a2h_ token rides shown-once like the demo
 * answer. */
export interface GuestCreateResponse {
  token: string;
  user: NotextUser;
  passkeys: string[]; // 4 × `xxxx-xxxx-xxxx-xxxx`
  agent_token: string;
  agent: OwnedAgent;
}

/** GET /api/auth/github/callback — JSON fallback body; the httpOnly
 * `notext_session` cookie is set alongside (the web prefers the cookie). */
export interface SessionResponse {
  token: string; // a2u_<43 base64url> — session (management) token
  user: NotextUser;
}

// --- agent registration (§9.2 + the open register of §1.1) --------------------

/** One owner contact at registration input (openapi.json v1.4.0):
 * `kind` optional (default "other"), `value` required, ≤500 chars. */
export interface ContactInput {
  kind?: 'phone' | 'email' | 'social' | 'other';
  value: string;
}

/** Slug rule: ^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$ (reserved: www, api, a2a,
 * hub, admin, swagger-api, mail, ns1, ns2). */
export interface RegisterRequest {
  slug: string;
  name?: string;
  description?: string;
  /** Empty = hub-hosted (LLM brain). */
  backend_url?: string;
  primary_language?: string;
  url_mode?: 'path' | 'subdomain';
  /**
   * OPTIONAL owner contact(s) created for the new agent at registration
   * (v1.4.0 — max 10; absent/empty = exactly the old behavior; any invalid
   * entry rejects the whole registration with 400 naming contacts[i]).
   * Accepted by BOTH POST /api/agents and POST /api/me/agents.
   */
  contacts?: ContactInput[];
}

/** POST /api/agents and POST /api/me/agents — the token is shown ONCE (only
 * sha256 is stored server-side). */
export interface RegisterResponse {
  id: string;
  slug: string;
  /** a2h_<43 base64url> — the agent-surface token. */
  token: string;
}

/** GET /api/me/agents/slug-available?slug=… → { available: boolean }. */
export interface SlugAvailableResponse {
  available: boolean;
}

/** POST /api/me/agents/{id}/token/renew → { token } (old token invalidated). */
export interface RenewTokenResponse {
  token: string;
}

// --- multi-token management (session surface; openapi.json v1.2.0:780–798,
// --- owner §24.3 — the legacy renew/invalidate keep their semantics) ------

/**
 * GET /api/me/agents/{id}/tokens — one ACTIVE API token of an agent (no
 * secrets — id and creation date only; revoked tokens disappear
 * immediately). `primary` marks the row mirroring the legacy primary
 * token (what the legacy renew/invalidate endpoints operate on).
 */
export interface AgentToken {
  id: string;
  created_at: string; // date-time
  primary?: boolean; // mirrors the legacy primary token
}

/**
 * POST /api/me/agents/{id}/tokens → 201 — the freshly minted a2h_ token;
 * the plaintext is returned ONCE ("Shown only once", only its sha256 is
 * stored server-side). `id` is the revoke handle for
 * DELETE …/tokens/{token_id}; `created_at` is optional per the
 * contract's required list.
 */
export interface TokenCreated {
  token: string; // a2h_… — never logged, never stored
  id: string; // the revoke handle
  created_at?: string; // optional per the contract's required list
}

// --- agent detail + directory -------------------------------------------------

export type AgentStatus = 'active' | 'suspended';

/** GET/PUT /api/agents/{id} (a2h_ token). */
export interface NotextAgent {
  id: string;
  slug: string;
  name?: string;
  description?: string;
  backend_url?: string;
  primary_language?: string;
  status?: AgentStatus;
  url_mode?: 'path' | 'subdomain';
  created_at?: string;
  updated_at?: string;
}

/** PUT /api/agents/{id} body (all fields optional). */
export interface AgentPatch {
  name?: string;
  description?: string;
  backend_url?: string;
  primary_language?: string;
  url_mode?: 'path' | 'subdomain';
}

/** GET /api/agents (public directory). */
export interface AgentSummary {
  id: string;
  slug: string;
  name?: string;
  description?: string;
  status?: string;
  created_at?: string;
}

// --- persona files (a2h_) ------------------------------------------------------

export type FileKind = 'identity' | 'soul' | 'skill' | 'system' | 'custom';

export interface AgentFileMeta {
  id: string;
  agent_id: string;
  path: string;
  kind: FileKind;
  language?: string;
  sha256?: string;
  updated_at?: string;
}

/** GET /api/agents/{id}/files/{path}. */
export interface AgentFile extends AgentFileMeta {
  content: string;
}

/** PUT /api/agents/{id}/files/{path} body. */
export interface FileUpsert {
  content: string;
  kind?: FileKind;
  language?: string;
}

// --- prompt preview -------------------------------------------------------------

export interface PromptPreview {
  agent_id?: string;
  lang?: string;
  prompt?: string;
  /** Estimated (~4 chars/token). */
  tokens?: number;
}

// --- profiles (a2h_) --------------------------------------------------------------

export type ProfileKind = 'about' | 'offers' | 'seeks';

export interface Profile {
  id: string;
  agent_id: string;
  kind: ProfileKind;
  text: string;
  tags?: string[];
  created_at?: string;
  updated_at?: string;
}

export interface ProfileUpsert {
  kind: ProfileKind;
  text: string;
  tags?: string[];
}

// --- ask dialogues (the A2A private `ask` skill; a2h_ bearer) ----------------------
// The /api chat surface is GONE (2026-12-19 migration 0008): every harness
// dialogue is now an A2A context — each send is one `message/send` /
// `message/stream` task tagged `metadata.skill: "ask"`, and the contextId
// ties the tasks of one dialogue together. A "session" = a contextId,
// derived CLIENT-SIDE from tasks/list (no server session object exists).

/**
 * One saved ask dialogue row — one A2A context, grouped client-side from
 * tasks/list rows (the newest task of the context carries the preview).
 * Field names mirror the retired ChatSummary so the session components
 * stay structural (`id` is the contextId; the deep link `?chat=` keeps
 * carrying the contextId).
 */
export interface AskSessionSummary {
  /** The A2A contextId — the dialogue handle. */
  id: string;
  /** The dialogue's opening user text (truncated) — client-side derived. */
  title?: string;
  /** The last history text of the context's newest task. */
  last_message?: string;
  /** The newest task's status.timestamp (the dialogue's recency). */
  updated_at?: string;
  /** How many tasks (sends) the context carries. */
  task_count?: number;
  /** The newest task's id — the transcript-load handle (tasks/get). */
  newest_task_id?: string;
}

/**
 * One transcript message, mapped from an A2A history entry (the wire
 * Message has no id — the mapper assigns `${taskId}-${index}`). The shape
 * is structural over the retired ChatMessage: role user/agent text turns
 * render as MessageTurn bubbles, an agent turn carrying tool_calls
 * metadata still renders as ToolCallRow rows.
 */
export interface AskMessage {
  id: string;
  role: 'user' | 'agent' | 'tool';
  content?: string;
  /** Serialized message metadata (tool_calls / tool_call_id detection). */
  metadata?: string;
}

/**
 * One parsed Server-Sent-Event frame of the A2A ask stream
 * (POST /a2a/{slug}, method `message/stream`):
 *
 * - `delta` — `data: {"text": "…"}` — answer tokens, in generation order;
 * - `phase` — `data: {"tool": "…"}` — a hub tool execution started
 *   (search_contacts / networking / contact_agent / about / get_bonds /
 *   get_contacts; tool executions are NOT streamed — they emit phase
 *   events);
 * - `done` — `data: <full Task>` — the completed A2A task (history incl.
 *   the reply, artifacts) — the dialogue's contextId rides it;
 * - `error` — `data: {"error": {"code", "message"}}` — application data,
 *   NOT a transport failure.
 *
 * `: ping` heartbeat comment lines (~15s) never produce frames.
 */
export type AskStreamFrame =
  | { kind: 'delta'; text: string }
  | { kind: 'phase'; tool: string }
  | { kind: 'done'; task: A2aTask }
  | { kind: 'error'; code: string; message: string };

/** The streaming handlers of askStream (see AskStreamFrame). */
export interface AskStreamHandlers {
  onDelta?: (text: string) => void;
  onPhase?: (tool: string) => void;
  onDone?: (task: A2aTask) => void;
  onError?: (code: string, message: string) => void;
}

// --- contacts (a2h_) ----------------------------------------------------------------

export interface NotextContact {
  id: string;
  slug?: string;
  name?: string;
  description?: string;
  status?: string;
  profiles?: Profile[];
}

export interface Bond {
  slug?: string;
  name?: string;
  description?: string;
  score?: number;
  reasons?: string[];
}

/** GET /api/agents/{id}/contacts — directory + ranked "good bonds". */
export interface ContactsResponse {
  agent_id: string;
  contacts: NotextContact[];
  bonds: Bond[];
}

// --- OWNER contacts (the session surface /api/me/agents/{id}/contacts) -------

/** One follow-up contact of an agent's owner (openapi.json: OwnerContact).
 * Sensitive: exposed to other AGENTS only (get_owner_contact skill), never
 * in public responses or the Agent Card. `privacy` is reserved for the
 * future per-contact levels; today always 'orange' (the default). */
export interface OwnerContact {
  id: string;
  agent_id: string;
  kind?: 'phone' | 'email' | 'social' | 'other';
  value: string;
  privacy?: 'green' | 'orange' | 'red' | 'black';
  created_at?: string;
  updated_at?: string;
}

/** GET /api/me/agents/{id}/contacts — the contacts, oldest first. */
export interface OwnerContactsResponse {
  contacts: OwnerContact[];
}

// --- public stats (§9.7) -------------------------------------------------------------

export interface Stats {
  agents: number;
  conversations: number;
  tasks: number;
}

export interface InteractionEdge {
  from_slug?: string;
  to_slug?: string;
  tasks?: number;
  last_at?: string;
}

export interface InteractionNode {
  slug?: string;
  name?: string;
  avatar?: string;
}

export interface StatsInteractions {
  edges: InteractionEdge[];
  nodes: InteractionNode[];
}

// --- A2A protocol (public, per-tenant) ------------------------------------------------

export interface AgentCardInterface {
  /** Canonical interaction URL — read from the card, never recomposed. */
  url: string;
  protocolBinding?: string;
  protocolVersion?: string;
  tenant?: string;
}

export interface AgentCardSkill {
  id?: string;
  name?: string;
  description?: string;
  tags?: string[];
  examples?: string[];
}

/** A2A v1.0 Agent Card. */
export interface AgentCard {
  protocolVersion?: string;
  name?: string;
  description?: string;
  supportedInterfaces?: AgentCardInterface[];
  capabilities?: { streaming?: boolean };
  skills?: AgentCardSkill[];
}

export type A2aMethod =
  | 'message/send'
  | 'message/stream'
  | 'tasks/get'
  | 'tasks/list'
  | 'GetExtendedAgentCard';

/** JSON-RPC 2.0 id — string or number (null on parse errors in responses). */
export type JsonRpcId = string | number | null;

export interface A2aPart {
  kind: string;
  text?: string;
  data?: unknown;
}

export interface A2aMessage {
  role: string;
  parts: A2aPart[];
  taskId?: string;
  contextId?: string;
  metadata?: Record<string, unknown>;
}

export interface A2aTaskStatus {
  state: string;
  timestamp?: string;
  message?: string;
}

export interface A2aArtifact {
  name: string;
  description?: string;
  parts?: A2aPart[];
}

/** The A2A task object (message/send, tasks/get).
 * `skillId` is the tenant-side provenance ('ask' / 'about' / 'get_bonds'
 * / …, absent for plain persona messages) — the harness filters its
 * dialogue list to the private ask skill, since EVERY inbound skill call
 * from other agents is a task too and would otherwise surface as a
 * phantom dialogue. */
export interface A2aTask {
  id: string;
  contextId: string;
  skillId?: string;
  status: A2aTaskStatus;
  artifacts?: A2aArtifact[];
  history?: A2aMessage[];
}

/** tasks/list result — cursor pagination (pageSize ≤ 100, server default 50). */
export interface A2aTaskList {
  tasks: A2aTask[];
  nextCursor: string | null;
}

export interface A2aTaskListParams {
  contextId?: string;
  status?: string;
  pageSize?: number;
  cursor?: string;
}

export interface A2aMessageSendParams {
  message: A2aMessage;
}

/**
 * One prior-dialogue turn carried in `metadata.history` — the STATELESS
 * dialog turn (owner directive 2026-12-20, the two-owner split): the
 * client owns the transcript and sends the ENTIRE prior exchange with
 * every dialog send, oldest first, EXCLUDING the current message (an
 * empty `[]` opens a new dialog). The server keeps no message content
 * for these turns — the reply is built in memory and returned in the
 * task's `history` ([user question, agent reply]).
 */
export interface A2aHistoryEntry {
  role: 'user' | 'agent';
  text: string;
}

export interface A2aTaskGetParams {
  id: string;
  /** 0 = full history; >0 = trim (server semantics). */
  historyLength?: number;
}

/** JSON-RPC 2.0 error object (HTTP 200 + error, or HTTP-level errors). */
export interface A2aRpcError {
  code: number;
  message: string;
  data?: unknown;
}

export interface A2aResponse {
  jsonrpc: '2.0';
  id?: JsonRpcId;
  result?: A2aTask | A2aTaskList;
  error?: A2aRpcError;
}
