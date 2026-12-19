/**
 * The A2A bundle (DESIGN §4.5.5 — the PINNED schema, TZ §8.4; §18.2
 * retention): PURE export assembly + import validation + the pinned import
 * sequence. i18n-free — it returns copy KEYS / reject codes; the caller
 * translates.
 *
 * §18.2 (owner §17.2.1, recorded decision): the bundle IMPORT machinery
 * has NO UI entry any more — the "Import bundle" button (and the
 * "New file" flow that consumed `isBundlePathValid` in the UI) is deleted,
 * but this module is RETAINED as tested pure library code (the §14.1.2
 * ratified consequence — "intact and tested … for a future relaxation"):
 * zero components/routes import it, `isBundlePathValid` stays used
 * internally by `parseBundle`, `bundleFileName` serves the export
 * download. The sweep test pins the boundary.
 *
 * Schema (pinned — adopts ARCHITECTURE §8.7's proposal with two amendments:
 * `version` semantics and per-file `kind`, which putFile needs to restore
 * identity/soul/skill on import):
 *
 *   { version: 1, kind: "notext-a2a-bundle", exported_at,
 *     agent: { slug, name, description, primary_language, url_mode },
 *     files:   [ { path, kind, language, content } ],
 *     profiles:[ { kind, text, tags? } ] }
 *
 * Round-trip is the acceptance bar: export → import yields an agent with
 * the same slug/name/description, the same files (kinds preserved) and the
 * same profiles. Import is BLOCKED with no API call when the session user
 * already owns an agent (one-per-person), the file is client-checked to
 * ≤ 2 MB, and the pinned sequence mirrors registration (§8.3): POST
 * /api/me/agents → auto-save the token BEFORE anything → sequential file
 * PUTs (kind from the entry) → sequential profile POSTs → the reveal.
 * Token discipline (TZ §I4): the token is never logged, never in URLs,
 * never in error copy.
 */
import type {
  FileKind,
  NotextApiError,
  NotextNetworkError,
  ProfileKind,
  RegisterRequest,
  RegisterResponse
} from '@bleak/api-client/notext';
import { SLUG_RE } from './registration';

export const BUNDLE_VERSION = 1;
export const BUNDLE_KIND = 'notext-a2a-bundle';

/** The bundle file-path rule (DESIGN §4.5 §3/§5) — used internally by
 * `parseBundle`/`validateBundle` (the UI's "New file" consumer is gone,
 * §18.2c; the library keeps the rule for the import validation). */
export const BUNDLE_FILE_PATH_RE = /^[A-Za-z0-9/_.-]+\.md$/;

/** The client-side import size check (TZ §8.4 constraint). */
export const MAX_BUNDLE_BYTES = 2 * 1024 * 1024;

export function isWithinBundleLimit(bytes: number): boolean {
  return bytes <= MAX_BUNDLE_BYTES;
}

export function isBundlePathValid(path: string): boolean {
  return BUNDLE_FILE_PATH_RE.test(path);
}

// --- the pinned schema ------------------------------------------------------------

export interface BundleFile {
  path: string;
  kind: FileKind;
  language?: string;
  content: string;
}

export interface BundleProfile {
  kind: ProfileKind;
  text: string;
  tags?: string[];
}

export interface BundleAgent {
  slug: string;
  name?: string;
  description?: string;
  primary_language?: string;
  url_mode?: 'path' | 'subdomain';
}

export interface A2aBundle {
  version: typeof BUNDLE_VERSION;
  kind: typeof BUNDLE_KIND;
  exported_at: string;
  agent: BundleAgent;
  files: BundleFile[];
  profiles: BundleProfile[];
}

// --- export assembly ---------------------------------------------------------------

/** Minimal input shapes — the API detail types structurally satisfy them. */
export interface BundleExportAgent {
  slug: string;
  name?: string;
  description?: string;
  primary_language?: string;
  url_mode?: 'path' | 'subdomain';
}

export interface BundleExportInput {
  agent: BundleExportAgent;
  /** GET files meta + per-file GET contents — entries carry content. */
  files: ReadonlyArray<{ path: string; kind: FileKind; language?: string; content: string }>;
  profiles: ReadonlyArray<{ kind: ProfileKind; text: string; tags?: string[] }>;
  /** The exported_at clock — injectable in tests (defaults to now, ISO-8601). */
  now?: () => string;
}

/** Assemble the bundle in the exact pinned shape: only the pinned agent
 * fields, only {path, kind, language?, content} per file, only
 * {kind, text, tags?} per profile (ids/timestamps are dropped). */
export function assembleBundle(input: BundleExportInput, now: () => string = defaultNow): A2aBundle {
  return {
    version: BUNDLE_VERSION,
    kind: BUNDLE_KIND,
    exported_at: now(),
    agent: {
      slug: input.agent.slug,
      ...(input.agent.name !== undefined ? { name: input.agent.name } : {}),
      ...(input.agent.description !== undefined ? { description: input.agent.description } : {}),
      ...(input.agent.primary_language !== undefined
        ? { primary_language: input.agent.primary_language }
        : {}),
      ...(input.agent.url_mode !== undefined ? { url_mode: input.agent.url_mode } : {})
    },
    files: input.files.map((file) => ({
      path: file.path,
      kind: file.kind,
      ...(file.language !== undefined ? { language: file.language } : {}),
      content: file.content
    })),
    profiles: input.profiles.map((profile) => ({
      kind: profile.kind,
      text: profile.text,
      ...(profile.tags !== undefined ? { tags: profile.tags } : {})
    }))
  };
}

function defaultNow(): string {
  return new Date().toISOString();
}

/** The download file name: {slug}-a2a-bundle.json. */
export function bundleFileName(slug: string): string {
  return `${slug}-a2a-bundle.json`;
}

// --- import validation ---------------------------------------------------------------

export type BundleReject =
  | 'shape' // not an object / missing required fields
  | 'version' // version !== 1
  | 'kind' // kind !== "notext-a2a-bundle"
  | 'slug' // agent.slug doesn't match the slug regex
  | 'file-path'; // a files[].path doesn't match the path rule

export type BundleParseResult =
  | { ok: true; bundle: A2aBundle }
  | { ok: false; reject: 'bad-json' | BundleReject };

/** Parse + validate a bundle's text (the file input's content). Order:
 * JSON parse → shape → version → kind → slug → file-path rule. */
export function parseBundle(text: string): BundleParseResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text) as unknown;
  } catch {
    return { ok: false, reject: 'bad-json' };
  }
  return validateBundle(raw);
}

/** Validate an already-parsed value against the pinned schema. */
export function validateBundle(raw: unknown): { ok: true; bundle: A2aBundle } | { ok: false; reject: BundleReject } {
  if (typeof raw !== 'object' || raw === null) return { ok: false, reject: 'shape' };
  const candidate = raw as Record<string, unknown>;
  if (candidate.version !== BUNDLE_VERSION) return { ok: false, reject: 'version' };
  if (candidate.kind !== BUNDLE_KIND) return { ok: false, reject: 'kind' };
  const agent = candidate.agent;
  const files = candidate.files;
  const profiles = candidate.profiles;
  if (
    typeof agent !== 'object' ||
    agent === null ||
    !Array.isArray(files) ||
    !Array.isArray(profiles) ||
    typeof (agent as Record<string, unknown>).slug !== 'string' ||
    typeof candidate.exported_at !== 'string'
  ) {
    return { ok: false, reject: 'shape' };
  }
  const bundleAgent = agent as Record<string, unknown>;
  if (!SLUG_RE.test(bundleAgent.slug as string)) return { ok: false, reject: 'slug' };
  for (const entry of files) {
    if (typeof entry !== 'object' || entry === null) return { ok: false, reject: 'shape' };
    const file = entry as Record<string, unknown>;
    if (
      typeof file.path !== 'string' ||
      typeof file.content !== 'string' ||
      typeof file.kind !== 'string'
    ) {
      return { ok: false, reject: 'shape' };
    }
    if (!isBundlePathValid(file.path)) return { ok: false, reject: 'file-path' };
  }
  for (const entry of profiles) {
    if (typeof entry !== 'object' || entry === null) return { ok: false, reject: 'shape' };
    const profile = entry as Record<string, unknown>;
    if (typeof profile.kind !== 'string' || typeof profile.text !== 'string') {
      return { ok: false, reject: 'shape' };
    }
  }
  return {
    ok: true,
    bundle: {
      version: BUNDLE_VERSION,
      kind: BUNDLE_KIND,
      exported_at: candidate.exported_at,
      agent: {
        slug: bundleAgent.slug as string,
        ...optionalString(bundleAgent.name, 'name'),
        ...optionalString(bundleAgent.description, 'description'),
        ...optionalString(bundleAgent.primary_language, 'primary_language'),
        ...optionalUrlMode(bundleAgent.url_mode)
      },
      files: (files as Array<Record<string, unknown>>).map((file) => ({
        path: file.path as string,
        kind: file.kind as FileKind,
        ...optionalString(file.language, 'language'),
        content: file.content as string
      })),
      profiles: (profiles as Array<Record<string, unknown>>).map((profile) => ({
        kind: profile.kind as ProfileKind,
        text: profile.text as string,
        ...(Array.isArray(profile.tags)
          ? { tags: (profile.tags as unknown[]).filter((tag): tag is string => typeof tag === 'string') }
          : {})
      }))
    }
  };
}

function optionalString(
  value: unknown,
  key: string
): { [k: string]: string } | Record<string, never> {
  return typeof value === 'string' ? { [key]: value } : {};
}

function optionalUrlMode(value: unknown): { url_mode: 'path' | 'subdomain' } | Record<string, never> {
  return value === 'path' || value === 'subdomain' ? { url_mode: value } : {};
}

// --- the pinned import sequence --------------------------------------------------------

export interface BundleImportDeps {
  /** True when the session user already owns an agent — the import is
   * BLOCKED before any API call (one-per-person, DESIGN §4.5 §5). */
  owned(): boolean;
  /** POST /api/me/agents (session cookie). */
  register(body: RegisterRequest): Promise<RegisterResponse>;
  /** saveAgentToken — the ONLY writer of `notext.agentToken.<id>` (TZ §I4). */
  saveToken(agentId: string, token: string): boolean;
  /** PUT /api/agents/{id}/files/{path} with the issued token (kind from the
   * entry so identity/soul/skill are restored). */
  putFile(
    agentId: string,
    path: string,
    content: string,
    kind: FileKind,
    language: string | undefined,
    agentToken: string
  ): Promise<void>;
  /** POST /api/agents/{id}/profiles with the issued token. */
  upsertProfile(
    agentId: string,
    kind: ProfileKind,
    text: string,
    tags: string[] | undefined,
    agentToken: string
  ): Promise<void>;
  /**
   * §13.4.1: the register body's `url_mode` is OVERRIDDEN by the MODE
   * rule (Path only in DEV; STAGE/PROD always Subdomain) so a
   * DEV-exported bundle cannot carry Path into production. The page
   * wires `() => modeUrlMode(MODE)` — injected to keep this module pure.
   */
  urlMode(): 'path' | 'subdomain';
}

export type BundleImportResult =
  | { kind: 'blocked-owned' }
  | {
      kind: 'imported';
      agentId: string;
      slug: string;
      token: string;
      tokenSaved: boolean;
      /** Paths / profile kinds that failed AFTER creation — the agent
       * exists; the page warns with the failed paths and continues to the
       * reveal (no wholesale retry). */
      failedFiles: string[];
      failedProfiles: string[];
    }
  | { kind: 'http'; error: NotextApiError }
  | { kind: 'network'; error: NotextNetworkError };

/**
 * The pinned sequence. The owned-check short-circuits BEFORE any API call.
 * Registration failure short-circuits (nothing was created — no uploads).
 * File/profile failures are absorbed per entry (sequential) and reported
 * in failedFiles/failedProfiles — the agent exists; import is not retried
 * wholesale.
 */
export async function importBundle(
  deps: BundleImportDeps,
  bundle: A2aBundle
): Promise<BundleImportResult> {
  if (deps.owned()) return { kind: 'blocked-owned' };
  let response: RegisterResponse;
  try {
    const agent = bundle.agent;
    response = await deps.register({
      slug: agent.slug,
      ...(agent.name !== undefined ? { name: agent.name } : {}),
      ...(agent.description !== undefined ? { description: agent.description } : {}),
      ...(agent.primary_language !== undefined
        ? { primary_language: agent.primary_language }
        : {}),
      // §13.4.1: the MODE rule overrides the bundle's own url_mode.
      url_mode: deps.urlMode()
    });
  } catch (error) {
    return importFailure(error);
  }
  // Auto-save BEFORE any copy (the §8.3 rule — the import reuses the same
  // reveal screen, so the token must already be in localStorage).
  const tokenSaved = deps.saveToken(response.id, response.token);
  const failedFiles: string[] = [];
  for (const file of bundle.files) {
    try {
      await deps.putFile(
        response.id,
        file.path,
        file.content,
        file.kind,
        file.language,
        response.token
      );
    } catch {
      failedFiles.push(file.path); // the agent exists — never block the reveal
    }
  }
  const failedProfiles: string[] = [];
  for (const profile of bundle.profiles) {
    try {
      await deps.upsertProfile(
        response.id,
        profile.kind,
        profile.text,
        profile.tags,
        response.token
      );
    } catch {
      failedProfiles.push(profile.kind); // same partial-failure rule
    }
  }
  return {
    kind: 'imported',
    agentId: response.id,
    slug: response.slug,
    token: response.token,
    tokenSaved,
    failedFiles,
    failedProfiles
  };
}

function importFailure(error: unknown): BundleImportResult {
  // Structurally matched (no instanceof coupling) so a mock transport's
  // plain rejects map too — the same pattern as registration.ts.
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
