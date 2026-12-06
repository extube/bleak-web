/**
 * lib/notext/bundle tests (TZ §8.4, DESIGN §4.5.5, §18.2): the export shape
 * is EXACT (pinned schema — only the pinned fields, ids/timestamps dropped),
 * the import validation table (bad-json / shape / version / kind / slug /
 * file-path), the ROUND-TRIP (export → import → same slug/name/description,
 * files with kinds preserved, profiles), the blocked-if-owned short-circuit
 * (no API call), the ≤2 MB rejection and the file-path rule. The transport
 * is a spy — nothing real.
 *
 * §18.2 (owner §17.2.1): the import machinery has NO UI entry any more —
 * this suite is the retention proof: the library stays intact and green
 * with zero UI importers (sweep-pinned in tests/sweep.test.ts).
 */
import { describe, expect, it, vi } from 'vitest';

import {
  BUNDLE_FILE_PATH_RE,
  BUNDLE_KIND,
  MAX_BUNDLE_BYTES,
  assembleBundle,
  bundleFileName,
  importBundle,
  isBundlePathValid,
  isWithinBundleLimit,
  parseBundle,
  validateBundle,
  type BundleImportDeps
} from '../src/lib/notext/bundle';
import { NotextApiError } from '@bleak/api-client/notext';

const FIXED_NOW = () => '2026-12-02T12:00:00.000Z';

const AGENT = {
  slug: 'ada',
  name: 'Ada',
  description: 'A thinking agent',
  primary_language: 'en',
  url_mode: 'path' as const
};

const FILES = [
  { path: 'SOUL.md', kind: 'soul' as const, language: 'en', content: '# soul' },
  { path: 'SKILL.md', kind: 'skill' as const, content: '# skill' },
  { path: 'notes/intro.md', kind: 'custom' as const, language: 'en', content: 'hello' }
];

const PROFILES = [
  { kind: 'about' as const, text: 'I am Ada.', tags: ['ai', 'helper'] },
  { kind: 'offers' as const, text: 'I offer help.' }
];

/* ------------------------------------------------------------------ */
/* (a) export shape exact (pinned schema)                              */
/* ------------------------------------------------------------------ */

describe('assembleBundle — the pinned schema (DESIGN §4.5.5)', () => {
  it('produces exactly {version, kind, exported_at, agent{5}, files[{4}], profiles[{2-3}]}', () => {
    const bundle = assembleBundle({ agent: AGENT, files: FILES, profiles: PROFILES }, FIXED_NOW);
    expect(Object.keys(bundle).sort()).toEqual(
      ['agent', 'exported_at', 'files', 'kind', 'profiles', 'version'].sort()
    );
    expect(bundle.version).toBe(1);
    expect(bundle.kind).toBe('notext-a2a-bundle');
    expect(bundle.exported_at).toBe('2026-12-02T12:00:00.000Z');
    expect(Object.keys(bundle.agent).sort()).toEqual(
      ['description', 'name', 'primary_language', 'slug', 'url_mode'].sort()
    );
    expect(bundle.files[0]).toEqual({
      path: 'SOUL.md',
      kind: 'soul',
      language: 'en',
      content: '# soul'
    });
    // language omitted when absent (not null)
    expect(Object.keys(bundle.files[1] ?? {}).sort()).toEqual(['content', 'kind', 'path'].sort());
    expect(bundle.profiles[0]).toEqual({
      kind: 'about',
      text: 'I am Ada.',
      tags: ['ai', 'helper']
    });
    expect(Object.keys(bundle.profiles[1] ?? {}).sort()).toEqual(['kind', 'text'].sort());
  });

  it('defaults exported_at to the real clock (ISO-8601)', () => {
    const bundle = assembleBundle({ agent: { slug: 'ada' }, files: [], profiles: [] });
    expect(bundle.exported_at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
  });

  it('omits undefined agent fields entirely (JSON-clean)', () => {
    const bundle = assembleBundle({ agent: { slug: 'ada' }, files: [], profiles: [] }, FIXED_NOW);
    expect(Object.keys(bundle.agent)).toEqual(['slug']);
  });

  it('bundleFileName: {slug}-a2a-bundle.json', () => {
    expect(bundleFileName('ada')).toBe('ada-a2a-bundle.json');
  });
});

/* ------------------------------------------------------------------ */
/* (b) ≤2 MB rejection + the file-path rule                            */
/* ------------------------------------------------------------------ */

describe('size + path rules', () => {
  it('isWithinBundleLimit rejects >2 MB client-side', () => {
    expect(isWithinBundleLimit(MAX_BUNDLE_BYTES)).toBe(true);
    expect(isWithinBundleLimit(MAX_BUNDLE_BYTES - 1)).toBe(true);
    expect(isWithinBundleLimit(MAX_BUNDLE_BYTES + 1)).toBe(false);
  });

  it('BUNDLE_FILE_PATH_RE is exactly the pinned rule ^[A-Za-z0-9/_.-]+\\.md$', () => {
    expect(BUNDLE_FILE_PATH_RE.source).toBe('^[A-Za-z0-9/_.-]+\\.md$');
    expect(isBundlePathValid('SOUL.md')).toBe(true);
    expect(isBundlePathValid('notes/intro.md')).toBe(true);
    expect(isBundlePathValid('a.b_c-d.md')).toBe(true);
    expect(isBundlePathValid('intro.txt')).toBe(false);
    expect(isBundlePathValid('intro.MD')).toBe(false);
    expect(isBundlePathValid('no-ext.md ')).toBe(false);
    expect(isBundlePathValid('weird name.md')).toBe(false);
    // the pinned class allows dots+slashes verbatim (no beyond-regex rule):
    expect(isBundlePathValid('../escape.md')).toBe(true);
  });
});

/* ------------------------------------------------------------------ */
/* (c) import validation table                                         */
/* ------------------------------------------------------------------ */

describe('validateBundle / parseBundle — the import validation table', () => {
  const valid = assembleBundle({ agent: AGENT, files: FILES, profiles: PROFILES }, FIXED_NOW);

  it('accepts the exact export (parse → validate → same bundle)', () => {
    const parsed = parseBundle(JSON.stringify(valid));
    expect(parsed).toEqual({ ok: true, bundle: valid });
  });

  it('rejects non-JSON text as bad-json', () => {
    expect(parseBundle('not json')).toEqual({ ok: false, reject: 'bad-json' });
  });

  it.each([
    ['not an object', 'null', 'shape'],
    ['not an object', '42', 'shape'],
    ['missing agent', JSON.stringify({ version: 1, kind: BUNDLE_KIND, exported_at: 'x', files: [], profiles: [] }), 'shape'],
    ['missing exported_at', JSON.stringify({ version: 1, kind: BUNDLE_KIND, agent: { slug: 'ada' }, files: [], profiles: [] }), 'shape'],
    ['files not an array', JSON.stringify({ version: 1, kind: BUNDLE_KIND, exported_at: 'x', agent: { slug: 'ada' }, files: {}, profiles: [] }), 'shape'],
    ['file entry missing content', JSON.stringify({ version: 1, kind: BUNDLE_KIND, exported_at: 'x', agent: { slug: 'ada' }, files: [{ path: 'a.md', kind: 'custom' }], profiles: [] }), 'shape'],
    ['file entry not an object', JSON.stringify({ version: 1, kind: BUNDLE_KIND, exported_at: 'x', agent: { slug: 'ada' }, files: [7], profiles: [] }), 'shape'],
    ['profile entry missing text', JSON.stringify({ version: 1, kind: BUNDLE_KIND, exported_at: 'x', agent: { slug: 'ada' }, files: [], profiles: [{ kind: 'about' }] }), 'shape'],
    ['version 2', JSON.stringify({ ...valid, version: 2 }), 'version'],
    ['version absent', JSON.stringify({ kind: BUNDLE_KIND, exported_at: 'x', agent: { slug: 'ada' }, files: [], profiles: [] }), 'version'],
    ['wrong kind', JSON.stringify({ ...valid, kind: 'other-bundle' }), 'kind'],
    ['kind absent', JSON.stringify({ version: 1, exported_at: 'x', agent: { slug: 'ada' }, files: [], profiles: [] }), 'kind'],
    ['bad slug', JSON.stringify({ ...valid, agent: { ...valid.agent, slug: 'Ada!' } }), 'slug'],
    ['empty slug', JSON.stringify({ ...valid, agent: { ...valid.agent, slug: '' } }), 'slug'],
    ['bad file path', JSON.stringify({ ...valid, files: [{ ...valid.files[0], path: 'nope.txt' }] }), 'file-path']
  ])('%s → reject %s', (_label, raw, reject) => {
    expect(validateBundle(JSON.parse(raw as string))).toEqual({ ok: false, reject });
  });
});

/* ------------------------------------------------------------------ */
/* (d) round-trip (export → import → same everything)                   */
/* ------------------------------------------------------------------ */

describe('round-trip — export → import yields the same agent', () => {
  function depsOver(): { deps: BundleImportDeps; calls: string[] } {
    const calls: string[] = [];
    const deps: BundleImportDeps = {
      owned: () => false,
      register: async (body) => {
        calls.push(`register:${JSON.stringify(body)}`);
        return { id: 'a-new', slug: body.slug, token: 'a2h_bundletoken99' };
      },
      saveToken: (agentId, token) => {
        calls.push(`saveToken:${agentId}:${token.startsWith('a2h_')}`);
        return true;
      },
      putFile: async (agentId, path, content, kind, language) => {
        calls.push(`put:${agentId}:${path}:${kind}:${String(language)}:${content}`);
      },
      upsertProfile: async (agentId, kind, text, tags) => {
        calls.push(`profile:${agentId}:${kind}:${text}:${tags?.join('|') ?? ''}`);
      },
      urlMode: () => 'subdomain'
    };
    return { deps, calls };
  }

  it('registers from agent{}, PUTs every file with its kind, POSTs every profile', async () => {
    const exported = assembleBundle({ agent: AGENT, files: FILES, profiles: PROFILES }, FIXED_NOW);
    const parsed = parseBundle(JSON.stringify(exported));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const { deps, calls } = depsOver();
    const result = await importBundle(deps, parsed.bundle);
    expect(result.kind).toBe('imported');
    if (result.kind !== 'imported') return;
    expect(result.agentId).toBe('a-new');
    expect(result.slug).toBe('ada');
    expect(result.tokenSaved).toBe(true);
    expect(result.failedFiles).toEqual([]);
    expect(result.failedProfiles).toEqual([]);
    // register body carries the same slug/name/description — and the
    // §13.4.1 MODE-ruled url_mode (the bundle's own url_mode overridden)
    expect(calls[0]).toBe(
      `register:${JSON.stringify({
        slug: 'ada',
        name: 'Ada',
        description: 'A thinking agent',
        primary_language: 'en',
        url_mode: 'subdomain'
      })}`
    );
    // the token is auto-saved BEFORE the uploads
    expect(calls[1]).toBe('saveToken:a-new:true');
    // every file PUT carries the entry's kind (identity/soul/skill restored)
    expect(calls[2]).toBe('put:a-new:SOUL.md:soul:en:# soul');
    expect(calls[3]).toBe('put:a-new:SKILL.md:skill:undefined:# skill');
    expect(calls[4]).toBe('put:a-new:notes/intro.md:custom:en:hello');
    // every profile POST carries kind/text/tags
    expect(calls[5]).toBe('profile:a-new:about:I am Ada.:ai|helper');
    expect(calls[6]).toBe('profile:a-new:offers:I offer help.:');
  });

  it('§13.4.1: a DEV-exported bundle (url_mode path) cannot carry Path into production — the dep-ruled value wins', async () => {
    const exported = assembleBundle(
      { agent: { ...AGENT, url_mode: 'path' }, files: [], profiles: [] },
      FIXED_NOW
    );
    const parsed = parseBundle(JSON.stringify(exported));
    if (!parsed.ok) throw new Error('expected valid');
    const { deps, calls } = depsOver(); // urlMode: () => 'subdomain' (STAGE/PROD rule)
    const result = await importBundle(deps, parsed.bundle);
    expect(result.kind).toBe('imported');
    const registerBody = JSON.parse((calls[0] ?? '').replace('register:', '')) as Record<
      string,
      unknown
    >;
    expect(registerBody.url_mode).toBe('subdomain');
  });

  it('empty files/profiles produce no upload calls', async () => {
    const exported = assembleBundle({ agent: { slug: 'zoe' }, files: [], profiles: [] }, FIXED_NOW);
    const parsed = parseBundle(JSON.stringify(exported));
    if (!parsed.ok) throw new Error('expected valid');
    const { deps, calls } = depsOver();
    const result = await importBundle(deps, parsed.bundle);
    expect(result.kind).toBe('imported');
    expect(calls.filter((c) => c.startsWith('put:'))).toEqual([]);
    expect(calls.filter((c) => c.startsWith('profile:'))).toEqual([]);
  });

  it('partial file/profile failure reports the failed paths, never blocks the reveal', async () => {
    const exported = assembleBundle({ agent: AGENT, files: FILES, profiles: PROFILES }, FIXED_NOW);
    const deps: BundleImportDeps = {
      owned: () => false,
      register: async () => ({ id: 'a-new', slug: 'ada', token: 'a2h_bundletoken99' }),
      saveToken: () => true,
      putFile: async (_id, path) => {
        if (path === 'SKILL.md') throw new Error('boom');
      },
      upsertProfile: async (_id, kind) => {
        if (kind === 'offers') throw new Error('boom');
      },
      urlMode: () => 'subdomain'
    };
    const result = await importBundle(deps, exported);
    expect(result.kind).toBe('imported');
    if (result.kind !== 'imported') return;
    expect(result.failedFiles).toEqual(['SKILL.md']);
    expect(result.failedProfiles).toEqual(['offers']);
    expect(result.token).toBe('a2h_bundletoken99');
  });

  it('a registration 409 maps as §8.3 (the page reuses mapRegisterError)', async () => {
    const exported = assembleBundle({ agent: AGENT, files: [], profiles: [] }, FIXED_NOW);
    const deps: BundleImportDeps = {
      owned: () => false,
      register: async () => {
        throw new NotextApiError(409, 'conflict', '/api/me/agents', 'taken');
      },
      saveToken: vi.fn(),
      putFile: vi.fn(),
      upsertProfile: vi.fn(),
      urlMode: () => 'subdomain'
    };
    const result = await importBundle(deps, exported);
    expect(result.kind).toBe('http');
    if (result.kind !== 'http') return;
    expect(result.error.status).toBe(409);
    expect(result.error.code).toBe('conflict');
    expect(deps.saveToken).not.toHaveBeenCalled();
  });
});

/* ------------------------------------------------------------------ */
/* (e) blocked-if-owned — no API call                                   */
/* ------------------------------------------------------------------ */

describe('blocked-if-owned (one-per-person, DESIGN §4.5 §5)', () => {
  it('returns blocked-owned BEFORE any API call when the user owns an agent', async () => {
    const register = vi.fn();
    const putFile = vi.fn();
    const upsertProfile = vi.fn();
    const saveToken = vi.fn();
    const deps: BundleImportDeps = {
      owned: () => true,
      register,
      saveToken,
      putFile,
      upsertProfile,
      urlMode: () => 'subdomain'
    };
    const bundle = assembleBundle({ agent: AGENT, files: FILES, profiles: PROFILES }, FIXED_NOW);
    const result = await importBundle(deps, bundle);
    expect(result).toEqual({ kind: 'blocked-owned' });
    expect(register).not.toHaveBeenCalled();
    expect(putFile).not.toHaveBeenCalled();
    expect(upsertProfile).not.toHaveBeenCalled();
    expect(saveToken).not.toHaveBeenCalled();
  });
});
