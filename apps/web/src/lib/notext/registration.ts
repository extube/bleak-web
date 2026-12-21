/**
 * The registration machine (DESIGN §4.4, TZ §8.3) — PURE: the transport,
 * token custody, timers and clipboard are injected, so the slug rule, the
 * pinned submit sequence and the partial-upload accounting are unit-testable
 * without a browser. i18n-free: it returns copy KEYS; the page translates.
 *
 * The pinned sequence (TZ §8.3): POST /api/me/agents (session) → 201
 * {id, slug, token} (token once) → auto-save saveAgentToken(id, token)
 * BEFORE any copy → sequential PUT /api/agents/{id}/files/{path} {content,
 * kind} for each picked file with the issued token → then the reveal.
 * Any file PUT failure after creation: the agent EXISTS — the page shows
 * the partial warning (nt.register.upload_partial) and CONTINUES to the
 * reveal. Token discipline (TZ §I4): the token is never logged, never in
 * URLs, never in error copy; the only write to `notext.agentToken.<id>`
 * happens through the owning module (saveAgentToken).
 */
import type {
  FileKind,
  NotextApiError,
  NotextNetworkError,
  RegisterRequest,
  RegisterResponse
} from '@bleak/api-client/notext';
import type { Mode } from '#lib/notext/flags';

/** The API slug rule, rendered as human text in the slug field's helper. */
export const SLUG_RE = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;

export function isSlugShapeValid(slug: string): boolean {
  return SLUG_RE.test(slug);
}

/** The live-check debounce (DESIGN §4.4): 400 ms after a shape-valid value. */
export const SLUG_CHECK_DEBOUNCE_MS = 400;

/**
 * §13.4.1 (pinned, one removal with the register form's Address-mode
 * choice): the submitted `url_mode` follows the deployment MODE, never a
 * user choice — Path exists in DEV mode only; STAGE/PROD always
 * Subdomain. Pure (unit-tested); the pages pass `MODE` from
 * #lib/notext/flags.ts.
 */
export function modeUrlMode(mode: Mode): 'path' | 'subdomain' {
  return mode === 'DEV' ? 'path' : 'subdomain';
}

// --- the Contacts field (DESIGN §25.2 — owner §28.1) ----------------------------

export type ContactKind = 'phone' | 'email' | 'social' | 'other';

/** §25.2 (pinned): the server's `maxItems` on `contacts` — the add-another
 * button's hard client cap (it disables at 10 rows). */
export const CONTACT_MAX_ITEMS = 10;

/** §25.2 (pinned): the client-side row cap — aligned with the server's 48
 * (the owner directive 2026-12-18: tightened from 64; phone-shaped values
 * are REJECTED — see the submit gate in the /record page). */
export const CONTACT_MAX_CHARS = 48;

/**
 * §25.2 (pinned): the known-social host suffixes. The host of a URL-shaped
 * value ending with one of these → kind `social`. A pinned const —
 * extendable only by a later owner item.
 */
export const CONTACT_SOCIAL_SUFFIXES: readonly string[] = [
  't.me',
  'telegram.me',
  'x.com',
  'twitter.com',
  'instagram.com',
  'facebook.com',
  'tiktok.com',
  'youtube.com',
  'reddit.com',
  'linkedin.com',
  'vk.com',
  'github.com',
  'discord.com',
  'discord.gg',
  'wa.me',
  'whatsapp.com',
  'threads.net'
];

const MAILTO_RE = /^mailto:/i;
const EMAIL_SHAPE_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// §25.2 rule 2 shape — an optional leading `(` is tolerated so the pinned
// `(999) 1234567` example maps to `phone` (the section's test table).
const PHONE_SHAPE_RE = /^\(?[+\d][\d\s().-]*$/;
const URL_PREFIX_RE = /^(https?:\/\/|www\.)/i;
const BARE_HOST_RE = /^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#]|$)/i;

/** Is the (URL-shaped) value's host a pinned social host? */
function isSocialUrl(value: string): boolean {
  if (!URL_PREFIX_RE.test(value) && !BARE_HOST_RE.test(value)) return false;
  const host = value.replace(/^https?:\/\//i, '').split(/[/?#]/)[0]?.toLowerCase() ?? '';
  return CONTACT_SOCIAL_SUFFIXES.some((suffix) => host.endsWith(suffix));
}

/**
 * §25.2 (pinned): the ordered kind-inference table, FIRST MATCH WINS:
 * 1. `mailto:` (case-insensitive) or the email shape → `email`;
 * 2. the phone shape (`[+\d]` then digits/spaces/`().-`) with at least one
 *    digit (any letter can never match the shape) → `phone`;
 * 3. a URL-shaped value (`https?://`, `www.`, or bare `host/path`) whose
 *    host ends with a pinned social suffix → `social`;
 * 4. everything else → `other` (sent EXPLICITLY — the server default is
 *    never relied on for user-filled rows).
 * Pure (unit-tested); input is trimmed by the caller (contactRows).
 */
export function inferContactKind(value: string): ContactKind {
  if (MAILTO_RE.test(value) || EMAIL_SHAPE_RE.test(value)) return 'email';
  if (PHONE_SHAPE_RE.test(value) && /\d/.test(value)) return 'phone';
  if (isSocialUrl(value)) return 'social';
  return 'other';
}

/** One surviving contacts row: the mapped payload input + the UI index it
 * came from (remembered so a 400 `contacts[i]` can point back after the
 * blank-dropping). */
export interface ContactRow {
  kind: ContactKind;
  value: string;
  /** The row's index in the ORIGINAL UI list (pre blank-dropping). */
  uiIndex: number;
}

/**
 * §25.2 (pinned): trim every row; blank/whitespace-only rows are DROPPED;
 * each survivor maps to `{ kind: inferContactKind(value), value }`. Pure
 * (unit-tested); used by BOTH submitRegistration (the payload) and the page
 * (the per-row 400 index mapping — one source of truth).
 */
export function contactRows(rows: readonly string[]): ContactRow[] {
  const surviving: ContactRow[] = [];
  rows.forEach((row, uiIndex) => {
    const value = row.trim();
    if (value === '') return;
    surviving.push({ kind: inferContactKind(value), value, uiIndex });
  });
  return surviving;
}

// --- the required persona files + the Bio cap (§13.4.2, §13.4.3) ---------------

/**
 * §13.4.2 (pinned): the "Agent files" upload is REQUIRED — all three
 * slots (SOUL.md, SKILL.md, IDENTITY.md) must be filled before the agent
 * can be created. Submit is NOT disabled for it (it stays enabled while
 * the slug is shape-valid); the check runs at submit time and the alert
 * (nt.register.files.required) shows above the submit button with no API
 * call. Pure (unit-tested); the page passes its picked-slot record.
 */
export function areFilesComplete(
  picked: Record<string, PickedPersonaFile | null>
): boolean {
  return FILE_SLOTS.every((slot) => picked[slot.path] !== null);
}

/** §13.4.3 (pinned): the Bio (API field `description`) is hard-capped at
 * 120 chars client-side (`maxlength="120"` on the textarea). */
export const BIO_MAX_CHARS = 120;

export type BioCounterState = 'empty' | 'normal' | 'warn' | 'danger';

/**
 * §13.4.3 (pinned): the live counter's color progression — empty field →
 * `empty` (--text-tertiary, decorative "0/120"); `normal`
 * (--text-secondary); ≤20 remaining → `warn` (--warning); at exactly the
 * cap → `danger` (--danger). Pure (unit-tested); the counter itself is
 * aria-hidden — the helper line carries the limit for AT.
 */
export function bioCounterState(length: number): BioCounterState {
  if (length <= 0) return 'empty';
  if (length >= BIO_MAX_CHARS) return 'danger';
  if (BIO_MAX_CHARS - length <= 20) return 'warn';
  return 'normal';
}

// --- the three persona-file slots (DESIGN §4.4 §4) ----------------------------

export type PersonaSlotPath = 'SOUL.md' | 'SKILL.md' | 'IDENTITY.md';
export type PersonaSlotKind = Extract<FileKind, 'soul' | 'skill' | 'identity'>;

export interface PersonaSlot {
  path: PersonaSlotPath;
  kind: PersonaSlotKind;
  /** The slot's i18n label key (DESIGN §6.2 — nt.register.files.slot.*). */
  labelKey: string;
}

export const FILE_SLOTS: readonly PersonaSlot[] = [
  { path: 'SOUL.md', kind: 'soul', labelKey: 'nt.register.files.slot.soul' },
  { path: 'SKILL.md', kind: 'skill', labelKey: 'nt.register.files.slot.skill' },
  { path: 'IDENTITY.md', kind: 'identity', labelKey: 'nt.register.files.slot.identity' }
];

/** A picked file. TZ §8.3's "no IndexedDB/localStorage for files; the
 * content dies with the page" constraint is SUPERSEDED by owner §17.6.2
 * (DESIGN §18.6b): the /record page persists the picked slots' content
 * strings through lib/notext/registerDraft.ts (key `notext.registerDraft`
 * — that module is the only writer) so the form survives the GitHub
 * sign-in round-trip; the in-memory pick semantics here are unchanged. */
export interface PickedPersonaFile {
  path: PersonaSlotPath;
  kind: PersonaSlotKind;
  content: string;
  fileName: string;
  size: number;
}

/** The `.md`-only slot rule (DESIGN §4.4): extension validated client-side. */
export function isMarkdownFileName(fileName: string): boolean {
  return fileName.toLowerCase().endsWith('.md');
}

// --- live slug check (debounce 400 ms, submit NEVER gated) ---------------------

export type SlugCheckState =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'available' }
  | { kind: 'taken' };

export interface SlugCheckDeps {
  /** GET /api/me/agents/slug-available?slug=… → {available}. */
  check(slug: string): Promise<boolean>;
  /** setTimeout analogue; returns the cancel fn (injectable in tests). */
  schedule(fn: () => void, ms: number): () => void;
}

/**
 * The live-uniqueness machine: every shape-valid input arms a 400 ms
 * debounce ('checking…' shows immediately), the latest value wins, stale
 * responses are dropped by a sequence counter. The check is advisory only —
 * submit is NEVER gated on it (the server is the authority; a 409 on
 * submit shows the same message class).
 */
export class SlugCheckMachine {
  private readonly subscribers = new Set<(state: SlugCheckState) => void>();
  private current: SlugCheckState = { kind: 'idle' };
  private cancelTimer: (() => void) | null = null;
  private sequence = 0;

  /** The readable store of check states (subscribe returns the unsubscribe). */
  readonly state = {
    subscribe: (run: (state: SlugCheckState) => void): (() => void) => {
      this.subscribers.add(run);
      run(this.current);
      return () => {
        this.subscribers.delete(run);
      };
    }
  };

  constructor(private readonly deps: SlugCheckDeps) {}

  /** Feed the current slug value (each keystroke). Shape-invalid → idle. */
  input(slug: string): void {
    this.sequence += 1; // invalidates any in-flight response
    if (this.cancelTimer !== null) {
      this.cancelTimer();
      this.cancelTimer = null;
    }
    if (!SLUG_RE.test(slug)) {
      this.set({ kind: 'idle' });
      return;
    }
    this.set({ kind: 'checking' });
    const ticket = this.sequence;
    this.cancelTimer = this.deps.schedule(() => void this.fire(slug, ticket), SLUG_CHECK_DEBOUNCE_MS);
  }

  /** Unmount: cancel the pending debounce (no stray checks). */
  destroy(): void {
    this.sequence += 1;
    if (this.cancelTimer !== null) {
      this.cancelTimer();
      this.cancelTimer = null;
    }
    this.set({ kind: 'idle' });
    this.subscribers.clear();
  }

  private async fire(slug: string, ticket: number): Promise<void> {
    this.cancelTimer = null;
    let available: boolean;
    try {
      available = await this.deps.check(slug);
    } catch {
      // The check is advisory — a failed lookup leaves the last known state
      // (never blocks anything; the server decides at submit time).
      if (ticket === this.sequence) this.set({ kind: 'idle' });
      return;
    }
    if (ticket !== this.sequence) return; // stale — a newer input won
    this.set(available ? { kind: 'available' } : { kind: 'taken' });
  }

  private set(state: SlugCheckState): void {
    this.current = state;
    for (const subscriber of this.subscribers) subscriber(state);
  }
}

// --- the pinned submit sequence ------------------------------------------------

export interface RegistrationInput {
  slug: string;
  name?: string;
  description?: string;
  /** §25.2: the RAW contacts rows (one entry per UI row, blanks included) —
   * trimmed/blank-dropped/kind-mapped HERE so the payload rule has one
   * source of truth; when nothing survives the key is OMITTED (absent =
   * exactly the old behavior). */
  contacts?: readonly string[];
  urlMode: 'path' | 'subdomain';
  files: readonly PickedPersonaFile[];
}

export interface RegistrationDeps {
  /** POST /api/me/agents (session cookie). */
  register(body: RegisterRequest): Promise<RegisterResponse>;
  /** saveAgentToken — the ONLY writer of `notext.agentToken.<id>` (TZ §I4). */
  saveToken(agentId: string, token: string): boolean;
  /** PUT /api/agents/{id}/files/{path} with the issued agent token. */
  uploadFile(
    agentId: string,
    path: string,
    content: string,
    kind: PersonaSlotKind,
    agentToken: string
  ): Promise<void>;
}

export type RegistrationResult =
  | {
      kind: 'created';
      agentId: string;
      slug: string;
      token: string;
      tokenSaved: boolean;
      /** Paths that failed AFTER creation — the agent exists; the page warns
       * (nt.register.upload_partial) and continues to the reveal. */
      failedFiles: string[];
    }
  | { kind: 'http'; error: NotextApiError }
  | { kind: 'network'; error: NotextNetworkError };

/**
 * The pinned sequence. Registration failure short-circuits (nothing was
 * created — no uploads, no save); upload failures are absorbed per file
 * (sequential) and reported in failedFiles.
 */
export async function submitRegistration(
  deps: RegistrationDeps,
  input: RegistrationInput
): Promise<RegistrationResult> {
  let response: RegisterResponse;
  try {
    // §25.2: the contacts payload — trim + blank-drop + explicit kind on
    // EVERY item (including "other"); nothing survives → the key is OMITTED
    // (absent/empty = EXACTLY the old behavior, test-pinned).
    const contacts = input.contacts === undefined ? [] : contactRows(input.contacts);
    response = await deps.register({
      slug: input.slug,
      ...(input.name !== undefined && input.name !== '' ? { name: input.name } : {}),
      ...(input.description !== undefined && input.description !== ''
        ? { description: input.description }
        : {}),
      ...(contacts.length > 0
        ? { contacts: contacts.map((row) => ({ kind: row.kind, value: row.value })) }
        : {}),
      url_mode: input.urlMode
    });
  } catch (error) {
    return registrationFailure(error);
  }
  // Auto-save BEFORE any copy (DESIGN §4.4) — via the owning module.
  const tokenSaved = deps.saveToken(response.id, response.token);
  const failedFiles: string[] = [];
  for (const file of input.files) {
    try {
      await deps.uploadFile(response.id, file.path, file.content, file.kind, response.token);
    } catch {
      failedFiles.push(file.path); // the agent exists — never block the reveal
    }
  }
  return {
    kind: 'created',
    agentId: response.id,
    slug: response.slug,
    token: response.token,
    tokenSaved,
    failedFiles
  };
}

export function registrationFailure(error: unknown): RegistrationResult {  // Imported lazily-ish: the error classes are structurally matched (no
  // instanceof coupling) so a mock transport's plain rejects map too.
  if (isNotextApiError(error)) return { kind: 'http', error };
  return { kind: 'network', error: error as NotextNetworkError };
}

function isNotextApiError(error: unknown): error is NotextApiError {
  return (
    error instanceof Error &&
    error.name === 'NotextApiError' &&
    typeof (error as NotextApiError).code === 'string' &&
    typeof (error as NotextApiError).status === 'number'
  );
}

// --- the 409/400 map (DESIGN §4.4 table, TZ §I5 — reused verbatim) --------------

/** The mapped copy key per server code (nt.errors.* — DESIGN §4.4's table).
 * `conflict`/`reserved_slug` interpolate {slug}; unknown codes → null (the
 * page falls back to nt.common.error.unexpected). */
export const REGISTER_ERROR_COPY: Record<string, string> = {
  agent_limit: 'nt.errors.agent_limit',
  conflict: 'nt.errors.conflict',
  reserved_slug: 'nt.errors.reserved_slug',
  slug_cooldown: 'nt.errors.slug_cooldown',
  invalid_slug: 'nt.errors.invalid_slug'
};

/** The codes whose copy interpolates the slug. */
const SLUG_PARAM_CODES = new Set(['conflict', 'reserved_slug']);

export interface RegisterErrorCopy {
  key: string;
  params?: Record<string, string>;
}

/** Map a submit failure to its copy key (i18n-free; the page translates).
 * `slug` interpolates the conflict/reserved_slug copy. The 401 case is
 * handled by the page BEFORE mapping (the session redirect). */
export function mapRegisterError(error: RegistrationResult, slug = ''): RegisterErrorCopy {
  if (error.kind !== 'http') {
    return { key: 'nt.common.error.generic' };
  }
  const mapped = REGISTER_ERROR_COPY[error.error.code];
  if (mapped !== undefined) {
    return SLUG_PARAM_CODES.has(error.error.code)
      ? { key: mapped, params: { slug } }
      : { key: mapped };
  }
  // Unexpected codes → the server's human message verbatim (TZ §I5).
  return { key: 'nt.common.error.unexpected', params: { message: serverMessage(error.error) } };
}

/** The server's human message, verbatim: NotextApiError composes
 * `notext-node <status> (<code>) on <endpoint>: <message>` — strip the
 * transport prefix so only the server's own text is shown. */
function serverMessage(error: NotextApiError): string {
  const prefix = `notext-node ${error.status} (${error.code}) on ${error.endpoint}: `;
  return error.message.startsWith(prefix) ? error.message.slice(prefix.length) : error.message;
}

// --- the per-row 400 map (DESIGN §25.2 — owner §28.1) ---------------------------

/** A 400 `bad_request` naming `contacts[i]`, mapped to the offending UI row. */
export interface ContactRowError {
  /** The offending row's index in the page's UI row list. */
  uiIndex: number;
  /** The server's human text (transport prefix stripped), rendered next to
   * the row. */
  message: string;
}

/**
 * §25.2 (pinned): a 400 `bad_request` naming `contacts[i]` → the transport
 * prefix is stripped → the index is parsed from the message → the server's
 * human text maps back to the surviving row's remembered UI index, so the
 * page can render it NEXT TO THE OFFENDING ROW (`role="alert"` under input
 * i). An unparsable message (or an out-of-range index) → null — the caller
 * falls to the general submit-error area (the mapRegisterError path).
 * Pure (unit-tested); NO auto-retry is wired anywhere — a 5xx always takes
 * the generic error card (the slug may already exist).
 */
export function mapContactRowError(
  result: RegistrationResult,
  rows: readonly string[]
): ContactRowError | null {
  if (result.kind !== 'http') return null;
  const error = result.error;
  if (error.status !== 400 || error.code !== 'bad_request') return null;
  const message = serverMessage(error);
  const match = /contacts\[(\d+)\]/.exec(message);
  if (match === null) return null;
  const offending = contactRows(rows)[Number(match[1])];
  if (offending === undefined) return null;
  return { uiIndex: offending.uiIndex, message };
}
