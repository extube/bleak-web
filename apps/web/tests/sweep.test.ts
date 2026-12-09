/**
 * TZ-10 sweep automation — cross-cutting rules pinned as CI-enforceable tests.
 *
 * Sources: docs/TZ.md §2 TZ-10 (item 2), docs/ARCHITECTURE.md §1/§5/§8,
 * docs/DESIGN.md §2.2/§2.4/§3.5 AC 13/§3.6 AC 13, Concept §1c ruling 4.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web'); // apps/web/ (cwd-safe under happy-dom)
const SRC_ROOT = join(WEB_ROOT, 'src');

/** Collect every source file under a root (no node_modules, no build). */
function collectFiles(root: string, exts: string[]): string[] {
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      const st = statSync(full);
      if (st.isDirectory()) walk(full);
      else if (exts.some((e) => entry.endsWith(e))) out.push(full);
    }
  };
  walk(root);
  return out;
}

const SVELTE_FILES = collectFiles(SRC_ROOT, ['.svelte']);
const TS_FILES = collectFiles(SRC_ROOT, ['.ts']);
const ALL_SOURCE = [...SVELTE_FILES, ...TS_FILES];

const rel = (file: string): string => relative(WEB_ROOT, file).split(sep).join('/');
const ROUTE_FILES = ALL_SOURCE.filter((f) => f.includes(`${sep}routes${sep}`));
const mdModuleFile = ALL_SOURCE.find((f) => rel(f) === 'src/lib/notext/markdown.ts');

describe('sweep: polling etiquette (DESIGN §2.2, ARCHITECTURE §5)', () => {
  it('new Poller appears ONLY in route files (plus the ONE pinned component exception: the ChatEmptyState rotation, DESIGN §22.4.1) — never in other lib/components or lib modules', () => {
    const offenders = ALL_SOURCE
      .filter((f) => /new\s+Poller\b/.test(readFileSync(f, 'utf8')))
      .filter((f) => !ROUTE_FILES.includes(f))
      // §22.4.1 (pass 8): the 10 s empty-state question rotation is a
      // local `Poller({ intervalMs: 10000, tick })` instance in
      // ChatEmptyState (started on mount, stopped in the $effect
      // teardown) — the repo primitive, pinned there BY DESIGN; the
      // route-file rule keeps guarding every other component/module.
      .filter((f) => rel(f) !== 'src/lib/components/notext/sessions/ChatEmptyState.svelte')
      .map(rel);
    expect(offenders, `new Poller outside route files: ${offenders.join(', ')}`).toEqual([]);
    // The rule is not vacuous: the polling routes really do instantiate it.
    const pollingRoutes = ROUTE_FILES
      .filter((f) => /new\s+Poller\b/.test(readFileSync(f, 'utf8')))
      .map(rel)
      .sort();
    expect(pollingRoutes).toEqual([
      // §4.1 (the §8.6 landing re-content): the landing polls stats +
      // interactions every 60 s while the document is visible (paused
      // hidden) — the Poller lives in the route file, TZ §I7.
      'src/routes/+page.svelte',
      'src/routes/chats/+page.svelte',
      'src/routes/chats/[address]/+page.svelte',
      // TZ §8.2 (harness shell + sessions): the layout polls the saved-
      // sessions list at 15 s while the document is visible (paused
      // hidden) — the Poller lives in the route file, TZ §I7.
      'src/routes/harness/+layout.svelte',
      // rev. 4 §2.2 row (TZ13-03): the admin panel polls members 5 s, and
      // the statistics fan-out runs on every third tick of that Poller.
      'src/routes/host/[room_address]/+page.svelte',
      // rev. 4 §3.7.3 (TZ13-04): the invite route polls the room-token
      // listInvites every 15 s; each tick re-merges the rule-C ledger.
      'src/routes/host/[room_address]/invite/+page.svelte',
      // §4.40.G (TZ16-03): the notifications feed page — one 4 s Poller
      // over the already-polled snapshots (listRoomUsers +
      // listHandshakesOfUser + listContactsSharedWith + listChatsOfUser);
      // the event DETECTION rides those existing ticks (no new poller kind).
      'src/routes/notifications/+page.svelte',
      // §4.40.E (TZ16-04): the /people route is REMOVED — the radar is the
      // browse surface; the searching badge lives on /chats now.
      // §4.41.A (TZ17-01): the /contacts route is REMOVED too — its
      // listContactsSharedWith read lives on in the /chats poller and the
      // layout's mount read (§4.41.A-3).
      'src/routes/profile/+page.svelte',
      'src/routes/room/+page.svelte'
      // rev. 4 (TZ13-02): `/host` is the ENTRY route — no poller. The 5 s
      // host panel poller moved to `src/routes/host/[room_address]/…`
      // (TZ13-03, §3.7.2); TZ13-05 re-verifies the §2.2 table.
    ]);
  });

  it('the join entry `/invite`, the room intro `/invite/[code]` and the create route use NO poller (§2.2 cadence table — mount-time fetches only; tz12-02 re-homing; §4.34.A route map; the landing left the no-poller list for the §4.1 60 s stats refresh)', () => {
    for (const file of [
      'src/routes/invite/+page.svelte',
      'src/routes/invite/[code]/+page.svelte',
      'src/routes/invite/[code]/create/+page.svelte'
    ]) {
      const source = readFileSync(join(WEB_ROOT, file), 'utf8');
      expect(source, `${file} must not poll`).not.toMatch(/new\s+Poller\b/);
    }
  });

  it('poll cadences match the §2.2 table (60s landing stats, 4s room/chats/profile, 2s transcript, 5s host)', () => {
    const expected: Record<string, string> = {
      // §4.1: the landing's stats/graph refresh — 60 s while visible,
      // matching the server's 60 s cache (paused when hidden).
      'src/routes/+page.svelte': '60000',
      'src/routes/room/+page.svelte': '4000',
      'src/routes/chats/+page.svelte': '4000',
      'src/routes/chats/[address]/+page.svelte': '2000',
      // TZ §8.2 (harness shell + sessions): the layout's session-list
      // refresh — 15 s while visible, matching the DESIGN §4.3 cadence.
      'src/routes/harness/+layout.svelte': '15000',
      // rev. 4 (TZ13-02 + TZ13-03): the 5 s host cadence lives on the
      // admin panel route — members 5 s, the statistics fan-out on every
      // third tick of the same Poller (⇒ 15 s; host-stats/host-panel
      // tests). The entry route polls nothing (TZ13-02).
      'src/routes/host/[room_address]/+page.svelte': '5000',
      // rev. 4 §3.7.3 row (TZ13-04): the invite route polls the room-token
      // listInvites at 15 s (each tick re-merges the rule-C ledger).
      'src/routes/host/[room_address]/invite/+page.svelte': '15000',
      // rev. 3 §2.2 row: /profile polls the token-gated getRoomUser at 4 s
      // for the badge live-QR liveness flag (TZ2-07 Part A).
      'src/routes/profile/+page.svelte': '4000'
    };
    for (const [file, ms] of Object.entries(expected)) {
      const source = readFileSync(join(WEB_ROOT, file), 'utf8');
      expect(source, `${file} interval`).toMatch(new RegExp(`intervalMs:\\s*${ms}`));
    }
  });
});

describe('sweep: no-composer invariant (Concept §1c ruling 4 — permanent)', () => {
  const COMPOSER_PATTERN = /<input\b|<textarea\b|type="text"|sendMessage\(/;

  it('the transcript route and its components contain no composer markup', () => {
    const files = ALL_SOURCE.filter(
      (f) => f.includes(`${sep}routes${sep}chats${sep}`) || f.includes(`${sep}components${sep}chats${sep}`)
    );
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const source = readFileSync(file, 'utf8');
      expect(rel(file)).not.toMatch(COMPOSER_PATTERN);
      expect(source, `${rel(file)} contains composer markup`).not.toMatch(COMPOSER_PATTERN);
    }
  });

  it('POST /api/message is never wired into any UI source (comments excluded)', () => {
    // Comments naming the rule are allowed; actual call sites are not.
    const offenders = ALL_SOURCE
      .map((f) => ({ f, src: readFileSync(f, 'utf8') }))
      .filter(({ src }) => {
        const withoutComments = src
          .split('\n')
          .filter((line) => !line.trim().startsWith('*') && !line.trim().startsWith('//') && !line.trim().startsWith('<!--'))
          .join('\n');
        return /sendUserChatMessage|sendMessage|['"`]\/api\/message/.test(withoutComments);
      })
      .map(({ f }) => rel(f));
    expect(offenders).toEqual([]);
  });
});

describe('sweep: interests v3 shape adherence (DESIGN §4.13.1 + §23.2 5.5 themes model)', () => {
  it('displayInterests renders EXACTLY the {key, title, emoji} chip shape — no extra keys', async () => {
    const { displayInterests } = await import('#lib/stores/interests');
    const rows = [
      { title: 'food:coffee', group: 2, key: 13, user_address: '0xme' },
      { title: 'art:books', group: 3, key: 22, user_address: '0xme' }
    ];
    const chips = displayInterests(rows, 'en');
    expect(chips).toHaveLength(2);
    for (const chip of chips) {
      expect(Object.keys(chip).sort()).toEqual(['emoji', 'key', 'title']);
      expect(typeof chip.key).toBe('number');
      expect(typeof chip.title).toBe('string');
      expect(typeof chip.emoji).toBe('string');
    }
  });

  it('every catalog entry carries group + key + slug + emoji + titleKey (numeric API pair + the §23.2 5.5 slug)', async () => {
    const { INTEREST_CATALOG, INTEREST_GROUPS } = await import('#lib/interests/catalog');
    // §23.2 5.5: 6–10 theme badges; the catalog ships 8 themes × 6 topics.
    expect(INTEREST_GROUPS.length).toBeGreaterThanOrEqual(6);
    expect(INTEREST_GROUPS.length).toBeLessThanOrEqual(10);
    expect(INTEREST_CATALOG.length).toBeGreaterThanOrEqual(8);
    for (const entry of INTEREST_CATALOG) {
      expect(Object.keys(entry).sort()).toEqual(['emoji', 'group', 'key', 'slug', 'titleKey']);
      expect(typeof entry.group).toBe('number');
      expect(typeof entry.key).toBe('number');
      expect(entry.emoji.length).toBeGreaterThan(0);
      expect(entry.titleKey.startsWith('interests.')).toBe(true);
      // The §23.2 5.5 slugs are lowercase ids (theme:topic composition).
      expect(entry.slug).toMatch(/^[a-z_]+$/);
    }
  });
});

describe('sweep: QR module placement (DESIGN §3.8 AC 14, §3.6 AC 13)', () => {
  it('jsqr is only ever DYNAMICALLY imported (no static from-jsqr import anywhere)', () => {
    const offenders = ALL_SOURCE.filter((f) => /from\s+['"]jsqr['"]/.test(readFileSync(f, 'utf8'))).map(rel);
    expect(offenders, 'static jsqr import found').toEqual([]);
    // And the dynamic import exists exactly once, in the scanner decoder.
    const dynamic = ALL_SOURCE.filter((f) => /import\(\s*['"]jsqr['"]\s*\)/.test(readFileSync(f, 'utf8'))).map(rel);
    expect(dynamic).toEqual(['src/lib/scanner/decode.ts']);
  });

  it('uqr is imported only by the shared lib/qr module (TZ13-01 extraction — profile + host chunks share it)', () => {
    const offenders = ALL_SOURCE.filter((f) => /from\s+['"]uqr['"]/.test(readFileSync(f, 'utf8')))
      .filter((f) => !f.endsWith(`${sep}svgQr.ts`))
      .map(rel);
    expect(offenders, 'uqr imported outside the shared lib/qr module').toEqual([]);
  });
});

describe('sweep: token discipline (DESIGN §2.4 — no hardcoded hex in components)', () => {
  /* §4.15.5 (2026-11-20 owner amendment, Concept §15.3 + §15.4): the sheet
   * background is token-driven again (the derived Deepa hue) — the former
   * whole-`.arcade-sheet`-block hex exception is DISSOLVED (the superseded
   * #8a12ff purple is gone from the component). The sheet-variant slide's
   * charcoal/yellow palette (§4.15.C-8, self-contained contrast on any
   * hue) remains the sheet's ONLY sanctioned raw hexes — the four locked
   * declarations below, still confined to SummarySheet's scope block.
   * Every other file, and every other line, obeys §2.4. */
  const SHEET_SCOPE_FILE = 'src/lib/components/SummarySheet.svelte';
  const LOCKED_SHEET_DECLARATIONS = [
    '--sheet-charcoal: #18181b',
    '--sheet-yellow: #facc15',
    '--sheet-white: #ffffff',
    '--sheet-orange: #ff8a00'
  ];
  const withoutLockedHexes = (file: string, src: string): string =>
    rel(file) === SHEET_SCOPE_FILE
      ? LOCKED_SHEET_DECLARATIONS.reduce(
          (acc, line) => acc.split(line).join(''),
          // comments are prose (they may cite the hexes) — stripped, same
          // pattern as the summary-sheet source assertions
          src.replace(/\/\*[\s\S]*?\*\//g, '')
        )
      : src;

  it('no .svelte file contains a raw color literal outside the four sanctioned slide-palette declarations (§4.15.C-8)', () => {
    const offenders = SVELTE_FILES
      .filter(
        (f) =>
          /#[0-9a-fA-F]{3,8}\b/.test(withoutLockedHexes(f, readFileSync(f, 'utf8')))
      )
      .map(rel);
    expect(offenders, `hardcoded hex in: ${offenders.join(', ')}`).toEqual([]);
  });

  it('the remaining locked hexes are exactly the slide palette; the superseded #8a12ff background is gone', () => {
    const src = readFileSync(join(WEB_ROOT, SHEET_SCOPE_FILE), 'utf8');
    // §4.15.5: the owner-locked purple background is superseded — no
    // #8a12ff in the component (comments are prose — stripped)
    expect(src.replace(/\/\*[\s\S]*?\*\//g, '')).not.toContain('#8a12ff');
    // the slide palette's locked declarations stay verbatim in the scope
    const scopeBlock = src.match(/\.arcade-sheet\s*\{[\s\S]*?\}/)?.[0] ?? '';
    for (const declaration of LOCKED_SHEET_DECLARATIONS) {
      expect(scopeBlock).toContain(declaration);
    }
  });

  it('the only light-surface exception (--color-qr-frame) is declared in tokens.css', () => {
    const tokens = readFileSync(join(WEB_ROOT, 'src/lib/styles/tokens.css'), 'utf8');
    expect(tokens).toMatch(/--color-qr-frame:\s*#F0F0F0/i);
  });
});

/* ------------------------------------------------------------------ */
/* TZ §8.7 verification sweep — the notext pivot's own invariants      */
/* (TZ §I7 + §8.7; task 177). Verification-only: these audits gate the */
/* notext sources, they add no features.                               */
/* ------------------------------------------------------------------ */
describe('sweep: notext invariants (TZ §I7 + §8.7 — token custody, routing, transcript honesty)', () => {
  const API_NOTEXT_ROOT = join(WEB_ROOT, '..', '..', 'packages', 'api-client', 'src', 'notext');
  const API_NOTEXT_ABS = collectFiles(API_NOTEXT_ROOT, ['.ts']);
  const API_NOTEXT_FILES = API_NOTEXT_ABS.map(rel);

  /** notext sources = the lib/notext modules + the notext components + the
   * harness routes (the tree the pivot owns inside apps/web). */
  const NOTEXT_WEB = ALL_SOURCE.filter(
    (f) =>
      f.includes(`${sep}lib${sep}notext${sep}`) ||
      f.includes(`${sep}components${sep}notext${sep}`) ||
      f.includes(`${sep}routes${sep}harness${sep}`)
  );

  /** Prose lines are allowed to name the rules — only call sites count. */
  const withoutComments = (src: string): string =>
    src
      .split('\n')
      .filter((line) => {
        const t = line.trim();
        return !t.startsWith('*') && !t.startsWith('//') && !t.startsWith('<!--');
      })
      .join('\n');

  it('notext source sets are real (the audits below are not vacuous)', () => {
    expect(NOTEXT_WEB.length).toBeGreaterThan(10);
    expect(API_NOTEXT_FILES.length).toBeGreaterThan(3);
    expect(NOTEXT_WEB.some((f) => rel(f).includes('routes/harness/'))).toBe(true);
    expect(NOTEXT_WEB.some((f) => rel(f).includes('components/notext/'))).toBe(true);
    expect(NOTEXT_WEB.some((f) => rel(f).includes('lib/notext/'))).toBe(true);
  });

  it('no console.* call anywhere in apps/web/src or packages/api-client/src (token material is never logged, Concept §5/§2.3)', () => {
    const offenders = [...ALL_SOURCE, ...API_NOTEXT_ABS]
      .map((f) => ({ f, src: readFileSync(f, 'utf8') }))
      .filter(({ src }) => /console\.(log|debug|info|warn|error|trace|dir)\(/.test(withoutComments(src)))
      .map(({ f }) => rel(f));
    expect(offenders, `console.* in: ${offenders.join(', ')}`).toEqual([]);
  });

  it('the notext storage writers are EXACTLY agentTokens.ts + activeAgent.ts + sidebar.ts + registerDraft.ts + introSeen.ts — the family is notext.session / notext.agentToken.* / notext.activeAgent / notext.sidebar / notext.registerDraft / notext.introSeen.* (TZ §I4 + DESIGN §14.2.2; §14.4.1 retired the onboarding module and its notext.onboarded.* key; §18.6b added the /record draft custody; §22.6 added the per-user intro flag)', () => {
    // no notext component or harness route touches storage directly
    const storageTouchers = NOTEXT_WEB.filter((f) => !f.includes(`${sep}lib${sep}notext${sep}`))
      .filter((f) => /localStorage|sessionStorage/.test(withoutComments(readFileSync(f, 'utf8'))))
      .map(rel);
    expect(storageTouchers, `storage touched outside lib/notext: ${storageTouchers.join(', ')}`).toEqual([]);
    // inside lib/notext, the only writer files are the owning modules
    const writers = NOTEXT_WEB.filter((f) =>
      /localStorage\.setItem\(/.test(withoutComments(readFileSync(f, 'utf8')))
    ).map(rel);
    expect(writers.sort()).toEqual([
      'src/lib/notext/activeAgent.ts',
      'src/lib/notext/agentTokens.ts',
      'src/lib/notext/introSeen.ts',
      'src/lib/notext/registerDraft.ts',
      'src/lib/notext/sidebar.ts'
    ]);
    // and the family literals live in exactly those modules
    const tokens = readFileSync(join(WEB_ROOT, 'src/lib/notext/agentTokens.ts'), 'utf8');
    expect(tokens).toContain("'notext.agentToken.'");
    expect(tokens).toContain("'notext.session'");
    const active = readFileSync(join(WEB_ROOT, 'src/lib/notext/activeAgent.ts'), 'utf8');
    expect(active).toContain("'notext.activeAgent'");
    // §14.2.2: the drawer preference key is owned by the sidebar module
    const sidebar = readFileSync(join(WEB_ROOT, 'src/lib/notext/sidebar.ts'), 'utf8');
    expect(sidebar).toContain("'notext.sidebar'");
    // §18.6b: the /record form draft key is owned by the registerDraft module
    const draft = readFileSync(join(WEB_ROOT, 'src/lib/notext/registerDraft.ts'), 'utf8');
    expect(draft).toContain("'notext.registerDraft'");
    // §22.6 + §22.11: the per-user intro flag is owned by the introSeen
    // module — the intro page's exit paths write it; §22.11 DISABLED the
    // funnel, so NO navigation reader exists anymore (the module is kept
    // inert custody for the future rebuild — disclosed in the page tests)
    const intro = readFileSync(join(WEB_ROOT, 'src/lib/notext/introSeen.ts'), 'utf8');
    expect(intro).toContain("'notext.introSeen.'");
    // §18.3 (UI17-03): the new token-portability module is storage-free —
    // the custody stays EXACTLY the agentTokens writer family member above
    const tokenFiles = readFileSync(join(WEB_ROOT, 'src/lib/notext/tokenFiles.ts'), 'utf8');
    expect(tokenFiles).not.toMatch(/localStorage|sessionStorage/);
    // and the export/import helpers really live there (not vacuous)
    expect(tokenFiles).toMatch(/export function tokenFileName/);
    expect(tokenFiles).toMatch(/export function readImportedToken/);
    expect(tokenFiles).toMatch(/AGENT_TOKEN_RE/);
  });

  it('no raw hex in the notext .svelte components either (the §2.4 audit above covers all of src/ — pinned non-vacuously for notext)', () => {
    const notextSvelte = SVELTE_FILES.filter((f) => f.includes(`${sep}notext${sep}`));
    expect(notextSvelte.length).toBeGreaterThan(20);
    const offenders = notextSvelte
      .filter((f) => /#[0-9a-fA-F]{3,8}\b/.test(withoutComments(readFileSync(f, 'utf8'))))
      .map(rel);
    expect(offenders, `hardcoded hex in notext components: ${offenders.join(', ')}`).toEqual([]);
  });

  it('the only notext Pollers are the harness layout route poller (TZ §I7) and the pinned ChatEmptyState rotation (DESIGN §22.4.1 — the 10 s question rotation is a local Poller in the component, sanctioned)', () => {
    const notextPollers = NOTEXT_WEB.filter((f) => /new\s+Poller\b/.test(readFileSync(f, 'utf8'))).map(rel);
    expect(notextPollers.sort()).toEqual([
      'src/lib/components/notext/sessions/ChatEmptyState.svelte',
      'src/routes/harness/+layout.svelte'
    ]);
  });

  it('internal harness navigation is resolve()-ed — no literal internal-route href in notext sources', () => {
    const offenders = NOTEXT_WEB
      .filter((f) => /href\s*=\s*["'{]\s*["']\/(harness|login)/.test(readFileSync(f, 'utf8')))
      .map(rel);
    expect(offenders, `literal internal hrefs in: ${offenders.join(', ')}`).toEqual([]);
    // and the resolve()-based navigation is real (not vacuous)
    const resolvers = NOTEXT_WEB.filter((f) =>
      /\bresolve\(\s*['"]\/harness/.test(readFileSync(f, 'utf8'))
    ).map(rel);
    expect(resolvers.length).toBeGreaterThan(2);
  });

  it('backend (A2A / Agent Card) links are computed strings on rel="external" — never resolved client routes', () => {
    // the surfaces that link out to the hub, pinned by name: IdentityCard
    // (the Agent Card link) and AgentHeader (the canonical interaction
    // URL). TaskRow (the counterparty card) is GONE (Concept §19.1,
    // DESIGN §20.1 — the Network block was deleted) and SubdomainPanel is
    // GONE too (pass 10 §23.3 — the settings address card was removed).
    const BACKEND_LINK_SURFACES = ['agents/IdentityCard.svelte', 'sessions/AgentHeader.svelte'];
    for (const suffix of BACKEND_LINK_SURFACES) {
      const file = NOTEXT_WEB.find((f) => rel(f).endsWith(`components/notext/${suffix}`));
      expect(file, `expected a backend-link surface: ${suffix}`).toBeTruthy();
      const src = readFileSync(file ?? '', 'utf8');
      expect(src, `${suffix} missing rel="external"`).toMatch(/rel\s*=\s*"external"/);
      // the href is a computed/prop value — never a string literal route
      for (const line of src.split('\n').filter((l) => /<a\b/.test(l) && /href=/.test(l))) {
        expect(line, `string-literal href in ${suffix}: ${line}`).not.toMatch(
          /href\s*=\s*"(?!#)[^"{]/
        );
      }
    }
  });

  it('the sendMessage token is absent from the notext client too (packages/api-client/src/notext — the method is postChatMessage)', () => {
    const offenders = API_NOTEXT_ABS.filter((f) =>
      /\bsendMessage\b/.test(withoutComments(readFileSync(f, 'utf8')))
    ).map(rel);
    expect(offenders, `sendMessage in: ${offenders.join(', ')}`).toEqual([]);
    const client = readFileSync(join(API_NOTEXT_ROOT, 'client.ts'), 'utf8');
    expect(client).toMatch(/async\s+postChatMessage\s*\(/);
  });

  /* -------------------------------------------------------------- */
  /* §17.6 (pass 3): the chat markdown module — the ONE authorized    */
  /* dependency, wired only through lib/notext/markdown.ts.           */
  /* -------------------------------------------------------------- */
  it('markdown-it is imported ONLY by lib/notext/markdown.ts, which is consumed ONLY by MessageTurn (the renderer stays inside the /harness chunk; §17.6, §17.9 item 21)', () => {
    const mdImporters = ALL_SOURCE.filter((f) =>
      /from\s+['"]markdown-it['"]/.test(withoutComments(readFileSync(f, 'utf8')))
    ).map(rel);
    expect(mdImporters).toEqual(['src/lib/notext/markdown.ts']);
    const mdModuleUsers = ALL_SOURCE.filter((f) => f !== mdModuleFile)
      .filter((f) => /lib\/notext\/markdown/.test(withoutComments(readFileSync(f, 'utf8'))))
      .map(rel);
    expect(mdModuleUsers).toEqual(['src/lib/components/notext/sessions/MessageTurn.svelte']);
  });

  it('transcript honesty (amended DESIGN §4.3, architect consult on task 173): no /harness turn renders a derived or fabricated per-turn timestamp', () => {
    // MessageTurn is instantiated ONLY by the transcript renderer…
    const turnUsers = ALL_SOURCE.filter((f) => /<MessageTurn\b/.test(readFileSync(f, 'utf8'))).map(rel);
    expect(turnUsers).toEqual(['src/lib/components/notext/sessions/Transcript.svelte']);
    // …and never with a timestamp prop (title-only prop stays optional for
    // a future created_at in the chat-message schema — no code path maps
    // the chat-level timestamps onto turns)
    const transcript = readFileSync(join(WEB_ROOT, 'src/lib/components/notext/sessions/Transcript.svelte'), 'utf8');
    for (const line of transcript.split('\n').filter((l) => /<MessageTurn\b/.test(l))) {
      expect(line, `timestamp prop on a MessageTurn: ${line}`).not.toMatch(/timestamp\s*=/);
    }
    // no /harness route and no sessions-pane component reads the chat-level
    // created_at/updated_at (chatState.ts sorts the session list by them —
    // legitimate, chat-level; the TURN surface carries none). The agents
    // surface's own dates (IdentityCard's agent created date, FileRow's
    // file updated_at) are not chat turns.
    const chatTimeTouchers = NOTEXT_WEB.filter(
      (f) =>
        (f.includes(`${sep}routes${sep}harness${sep}`) ||
          f.includes(`${sep}sessions${sep}`)) &&
        /created_at|updated_at/.test(withoutComments(readFileSync(f, 'utf8')))
    ).map(rel);
    expect(chatTimeTouchers, `chat timestamps mapped in: ${chatTimeTouchers.join(', ')}`).toEqual([]);
  });
});

/* ------------------------------------------------------------------ */
/* §17.1 (pass 4, DESIGN §18.1): the copy-icon sweep — every remaining  */
/* text "Copy" button became the kit IconCopyButton; the kit CopyButton */
/* is deleted; TokenReveal's green CTA is pinned EXCLUDED.              */
/* ------------------------------------------------------------------ */
describe('sweep: copy-icon pattern (Concept §17.1, DESIGN §18.1)', () => {
  /** Prose lines are allowed to name the rules — only call sites count. */
  const withoutComments = (src: string): string =>
    src
      .split('\n')
      .filter((line) => {
        const t = line.trim();
        return !t.startsWith('*') && !t.startsWith('//') && !t.startsWith('<!--');
      })
      .join('\n');

  it('the kit CopyButton is deleted and nothing references it (no dead imports)', () => {
    expect(
      existsSync(join(WEB_ROOT, 'src/lib/components/notext/kit/CopyButton.svelte')),
      'kit CopyButton.svelte was deleted by DESIGN §18.1'
    ).toBe(false);
    const offenders = ALL_SOURCE.filter((f) =>
      /notext\/kit\/CopyButton(\.svelte)?['"]/.test(withoutComments(readFileSync(f, 'utf8')))
    ).map(rel);
    expect(offenders, `kit CopyButton referenced by: ${offenders.join(', ')}`).toEqual([]);
  });

  it('the four straggler sites render the kit IconCopyButton with the pinned values (same data copied)', () => {
    const SITES: Record<string, RegExp[]> = {
      'agents/IdentityCard.svelte': [
        /import IconCopyButton from '#lib\/components\/notext\/kit\/IconCopyButton\.svelte';/,
        // §25.1 (pass 11): the bare-slug copy chip retired with the
        // Username row — the ONE remaining site is the domain line: it
        // copies the same composed URL the §22.1 link opens (§22.1.2)
        /<IconCopyButton value=\{domainUrl\} label=\{copyLabel\} copiedLabel=\{copiedLabel\} \/>/
      ]
    };
    for (const [suffix, patterns] of Object.entries(SITES)) {
      const file = ALL_SOURCE.find((f) => rel(f).endsWith(`components/notext/${suffix}`));
      expect(file, `expected the sweep site: ${suffix}`).toBeTruthy();
      const src = readFileSync(file ?? '', 'utf8');
      for (const pattern of patterns) {
        expect(src, `${suffix} missing the §18.1 pin: ${String(pattern)}`).toMatch(pattern);
      }
      // and no text CopyButton markup survives at the site
      expect(src, `${suffix} still renders a kit CopyButton`).not.toMatch(/<CopyButton\b/);
    }
  });

  it('no text copy button remains anywhere in notext surfaces — the old "{copied ? copiedLabel : label}" text-swap shape is gone (TokenReveal pinned excluded)', () => {
    const notextSvelte = SVELTE_FILES.filter((f) => f.includes(`${sep}notext${sep}`));
    expect(notextSvelte.length).toBeGreaterThan(20); // not vacuous
    const textSwappers = notextSvelte
      .filter((f) => /\{copied\s*\?\s*\w+\s*:\s*\w+\}/.test(withoutComments(readFileSync(f, 'utf8'))))
      .map(rel);
    expect(textSwappers, `text-swap copy labels in: ${textSwappers.join(', ')}`).toEqual([]);
    // The exclusion pin (DESIGN §18.1, recorded decision): TokenReveal keeps
    // its pass-3-pinned green text "Copy" CTA (its own reveal machine; the
    // token line already carries the inline icon→check affordance).
    const reveal = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/register/TokenReveal.svelte'),
      'utf8'
    );
    expect(reveal).toMatch(/class="copy"[\s\S]{0,160}\{copyLabel\}/);
  });
});

/* ------------------------------------------------------------------ */
/* §18.2 (pass 4, owner §17.2): the bundle-import retention pin — the    */
/* machinery lives on as TESTED PURE LIBRARY code in lib/notext/bundle   */
/* with ZERO UI importers (no component, no route); the export side      */
/* keeps only `bundleFileName` + `assembleBundle`.                       */
/* ------------------------------------------------------------------ */
describe('sweep: bundle-import retention boundary (Concept §17.2, DESIGN §18.2)', () => {
  /** Prose lines are allowed to name the rules — only call sites count. */
  const noComments = (src: string): string =>
    src
      .split('\n')
      .filter((line) => {
        const t = line.trim();
        return !t.startsWith('*') && !t.startsWith('//') && !t.startsWith('<!--');
      })
      .join('\n');

  it('no file outside lib/notext/bundle.ts imports the import machinery (parseBundle / isWithinBundleLimit / importBundle / validateBundle) — the §18.2 recorded decision: retained, tested, zero UI entry', () => {
    const BUNDLE_MODULE = 'src/lib/notext/bundle.ts';
    const MACHINERY =
      /\b(parseBundle|isWithinBundleLimit|importBundle|validateBundle|BundleImportResult)\b/;
    const offenders = ALL_SOURCE.filter((f) => rel(f) !== BUNDLE_MODULE).filter((f) => {
      const src = noComments(readFileSync(f, 'utf8'));
      return MACHINERY.test(src);
    });
    expect(offenders, `bundle import machinery referenced by: ${offenders.join(', ')}`).toEqual(
      []
    );
    // not vacuous: the module itself defines the machinery
    const bundle = readFileSync(join(WEB_ROOT, BUNDLE_MODULE), 'utf8');
    expect(bundle).toMatch(/export function parseBundle/);
    expect(bundle).toMatch(/export async function importBundle/);
    expect(bundle).toMatch(/export function isWithinBundleLimit/);
    // the internal usage survives: parseBundle still routes through
    // validateBundle / the path rule (isBundlePathValid keeps its caller)
    expect(bundle).toMatch(/validateBundle\(raw\)/);
    expect(bundle).toMatch(/isBundlePathValid\(/);
  });

  it('the UI portability surface is export-only: no component or route renders an import control (no file input, no import button, no runImport/onimported wiring)', () => {
    const offenders = ALL_SOURCE.filter((f) => {
      const src = noComments(readFileSync(f, 'utf8'));
      const isThePanel = rel(f) === 'src/lib/components/notext/agents/PortabilityPanel.svelte';
      // the panel must be the ONLY portability surface; nothing else may
      // wire import props at all
      if (!isThePanel && /runImport|onimported|exportable/.test(src)) return true;
      if (!isThePanel && /accept\s*=\s*["'`{].*\.json/.test(src)) return true;
      return false;
    }).map(rel);
    expect(offenders, `import wiring outside the panel: ${offenders.join(', ')}`).toEqual([]);
    const panel = noComments(
      readFileSync(
        join(WEB_ROOT, 'src/lib/components/notext/agents/PortabilityPanel.svelte'),
        'utf8'
      )
    );
    expect(panel).not.toMatch(/type="file"/);
    expect(panel).not.toMatch(/runImport|onimported|exportable|parseBundle|isWithinBundleLimit/);
  });

  it('PersonaFiles has no "New file" flow: no new-file state/handlers and no bundle import at all (§18.2c)', () => {
    const src = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/agents/PersonaFiles.svelte'),
      'utf8'
    );
    expect(noComments(src)).not.toMatch(/newMode|newPath|newContent|startNew|closeNew|saveNew|openNew/);
    expect(noComments(src)).not.toMatch(/notext\/bundle/);
  });
});

/* ------------------------------------------------------------------ */
/* §19.1 (pass 6, owner §19.1): the Network-block retention boundary —  */
/* the whole agent↔agent A2A section is DELETED (NetworkPanel + its    */
/* sole consumers TaskRow/TaskTranscript), while lib/notext/a2aView.ts */
/* stays a TESTED PURE LIBRARY with ZERO UI importers (the pass-4      */
/* bundle.ts discipline); the api-client A2A surface is NOT touched.   */
/* ------------------------------------------------------------------ */
describe('sweep: the Network-block retention boundary (Concept §19.1, DESIGN §20.1)', () => {
  it('the three Network components do not exist and nothing references them (no dead imports)', () => {
    for (const file of ['NetworkPanel.svelte', 'TaskRow.svelte', 'TaskTranscript.svelte']) {
      expect(
        existsSync(join(WEB_ROOT, 'src/lib/components/notext/agents', file)),
        `${file} was deleted by Concept §19.1`
      ).toBe(false);
    }
    const offenders = ALL_SOURCE.filter((f) =>
      /(NetworkPanel|TaskRow|TaskTranscript)(\.svelte)?['"]/.test(readFileSync(f, 'utf8'))
    ).map(rel);
    expect(offenders, `Network components referenced by: ${offenders.join(', ')}`).toEqual([]);
  });

  it('lib/notext/a2aView.ts is retained as tested pure library code with ZERO UI importers (the §18.2 bundle.ts pattern)', () => {
    const A2A_VIEW = 'src/lib/notext/a2aView.ts';
    // not vacuous: the module really is there with its pinned surface
    const view = readFileSync(join(WEB_ROOT, A2A_VIEW), 'utf8');
    expect(view).toMatch(/export function taskRows/);
    expect(view).toMatch(/export function buildA2aTranscript/);
    expect(view).toMatch(/export function counterpartyFromHistory/);
    expect(view).toMatch(/export function counterpartyCardUrl/);
    expect(view).toMatch(/export interface A2aListRow/);
    expect(view).toMatch(/export interface A2aTranscript\b/);
    // zero UI importers: NO file under src imports it (the test suite in
    // tests/notext-a2a-view.test.ts is its only consumer, and tests live
    // outside src)
    const importers = ALL_SOURCE.filter((f) =>
      /notext\/a2aView['"]/.test(readFileSync(f, 'utf8'))
    ).map(rel);
    expect(importers, `a2aView imported by UI sources: ${importers.join(', ')}`).toEqual([]);
  });

  it('the network i18n family and the tasks/list transport tokens appear NOWHERE in src (§20.6 AC 1)', () => {
    const offenders = ALL_SOURCE.filter((f) => {
      const src = readFileSync(f, 'utf8');
      return /nt\.agents\.network/.test(src) || /tasks\/list/.test(src);
    }).map(rel);
    expect(offenders, `network tokens left in: ${offenders.join(', ')}`).toEqual([]);
    // …and the 19 keys are absent from BOTH dictionaries (the §20.5 delta)
    for (const dict of ['src/lib/i18n/en.ts', 'src/lib/i18n/ru.ts']) {
      const src = readFileSync(join(WEB_ROOT, dict), 'utf8');
      expect(src, `${dict} still carries the network family`).not.toMatch(
        /'nt\.agents\.network\./
      );
    }
  });

  it('notext.a2aListTasks / notext.a2aGetTask appear NOWHERE in src — the page wiring is gone (the package surface is untouched)', () => {
    const offenders = ALL_SOURCE.filter((f) =>
      /\ba2a(ListTasks|GetTask)\b/.test(readFileSync(f, 'utf8'))
    ).map(rel);
    expect(offenders, `a2a transport calls left in src: ${offenders.join(', ')}`).toEqual([]);
  });
});

/* ------------------------------------------------------------------ */
/* §18.5a (pass 4, owner §17.5) + §22.5.2 (pass 8): the A2A base domain   */
/* — ONE constant in lib/config.ts, and every agent-subdomain compose    */
/* (the Sessions header link and the IdentityCard link — SubdomainPanel    */
/* died in pass 10 §23.3)                                                  */
/* resolves through the agentAddressUrl(slug, mode) resolver there       */
/* (the owner override of the §9.5 never-recompose rule).                */
/* ------------------------------------------------------------------ */
describe('sweep: the A2A base domain constant (Concept §17.5, DESIGN §18.5a)', () => {
  /** Comment-stripped source — prose may name the domain, only code counts. */
  const noComments = (src: string): string =>
    src
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .split('\n')
      .filter((line) => !line.trim().startsWith('//'))
      .join('\n');

  /** A domain-literal occurrence: `notext.me` as a string/URL fragment —
   * NOT the `notext.me(…)` API method call (`notext` client, session.me). */
  const DOMAIN_LITERAL = /['"`]notext\.me|\.notext\.me/;

  it("the domain literal lives in EXACTLY ONE source file — lib/config.ts as A2A_BASE_DOMAIN (i18n copy templates are translation copy, not construction; pass 8 §22.1.3: the agents IdentityCard literal converted too — the one-literal rule spans the header link and the IdentityCard; the SubdomainPanel site died in pass 10 §23.3)", () => {
    const config = readFileSync(join(WEB_ROOT, 'src/lib/config.ts'), 'utf8');
    expect(config).toMatch(/export const A2A_BASE_DOMAIN = 'notext\.me'/);
    const offenders = ALL_SOURCE.filter((f) => rel(f) !== 'src/lib/config.ts')
      .filter((f) => !rel(f).startsWith('src/lib/i18n/'))
      .filter((f) => DOMAIN_LITERAL.test(noComments(readFileSync(f, 'utf8'))))
      .map(rel);
    expect(offenders, `hardcoded notext.me domain in: ${offenders.join(', ')}`).toEqual([]);
    // not vacuous: the excluded surfaces really do (still) carry the form —
    // i18n carries it inside {slug}.notext.me / a2a.notext.me copy ONLY
    for (const dict of ['src/lib/i18n/en.ts', 'src/lib/i18n/ru.ts']) {
      const lines = readFileSync(join(WEB_ROOT, dict), 'utf8')
        .split('\n')
        .filter((l) => DOMAIN_LITERAL.test(l));
      expect(lines.length, `${dict} copy templates`).toBeGreaterThan(0);
      for (const line of lines) {
        expect(line, `bare notext.me in ${dict}: ${line}`).toMatch(
          /(\{slug\}|a2a)\.notext\.me/
        );
      }
    }
    // §22.1.3 (pass 8): the former agents/ exclusion is LIFTED —
    // IdentityCard's `{agent.slug}.notext.me` construction converted to the
    // A2A_BASE_DOMAIN compose (the agents address link); the settings
    // SubdomainPanel site died in pass 10 §23.3 (the file is gone — no
    // exclusion remains).
  });

  it('the compose sites (the Sessions header link, the IdentityCard link) compose through the §22.5.2/§23.2 agentAddressUrl resolver — no in-component subdomain template remains; the public_url / agentCard driver is still GONE from the /harness page', () => {
    const pageSrc = noComments(
      readFileSync(join(WEB_ROOT, 'src/routes/harness/+page.svelte'), 'utf8')
    );
    // pass 8 §22.5.2: the header link composes through the ONE resolver
    // (DEV → the localhost form, STAGE/PROD → the https root) — the
    // in-page https template is gone (the sanctioned pass-4 rewrite)
    expect(pageSrc).toMatch(/import \{ agentAddressUrl \} from '#lib\/config'/);
    expect(pageSrc).toMatch(/agentAddressUrl\(currentAgent\.slug, MODE\)/);
    expect(pageSrc).not.toMatch(/https:\/\/\$\{currentAgent\.slug\}/);
    // the served-card machinery no longer feeds the header link
    expect(pageSrc).not.toMatch(/\.agentCard\(/);
    expect(pageSrc).not.toMatch(/public_url/);
    // the IdentityCard link composes through the same resolver (the
    // task-214 in-component https compose removed)
    const cardSrc = noComments(
      readFileSync(
        join(WEB_ROOT, 'src/lib/components/notext/agents/IdentityCard.svelte'),
        'utf8'
      )
    );
    expect(cardSrc).toMatch(/agentAddressUrl\(agent\.slug, MODE\)/);
    expect(cardSrc).not.toMatch(/https:\/\/\$\{agent\.slug\}/);
  });
});

/* ---------------------------------------------------------------------- */
/* pass 8 §22.3 — the favicon becomes the splash pixel agent (static       */
/* SVG copies of BleakMascot's BLEAK_FIGURE; asset + link-tag pins)        */
/* ---------------------------------------------------------------------- */
describe('sweep: the favicon assets (DESIGN §22.3)', () => {
  const FAVICON = join(WEB_ROOT, 'static/favicon.svg');
  const ICON = join(WEB_ROOT, 'static/icons/icon.svg');

  /** The static copy's FIGURE rects: every `<rect` WITHOUT a fill attribute
   * (the fills ride the var()-filled `<g>` groups; the plate carries its
   * own literal fill). Must equal BLEAK_FIGURE's rect count. */
  const figureRects = (src: string): string[] =>
    src
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.startsWith('<rect') && !line.includes('fill='));

  it('favicon.svg + icons/icon.svg exist and render the BLEAK figure on the #1A1C20 plate — the caret placeholder is GONE', () => {
    for (const file of [FAVICON, ICON]) {
      expect(existsSync(file), rel(file)).toBe(true);
      const src = readFileSync(file, 'utf8');
      // the pixel-agent artwork (32-grid), not the placeholder caret mark
      expect(src).toContain('viewBox="0 0 32 32"');
      expect(src).toContain('shape-rendering="crispEdges"');
      expect(src).toContain('fill="#1A1C20"');
      // the caret glyph: the old yellow-bar placeholder is retired
      expect(src, `${rel(file)} still carries the caret placeholder`).not.toMatch(
        /#FEDC5C|viewBox="0 0 64 64"/
      );
    }
  });

  it('the static copies mirror BLEAK_FIGURE — the same 7 var()-filled rect-groups, byte-equal rect count to the module', async () => {
    const { BLEAK_FIGURE } = await import('../src/lib/components/personage/bleakFigure');
    const moduleRects = BLEAK_FIGURE.parts.flatMap((part) => part.rects).length;
    expect(BLEAK_FIGURE.parts.length).toBe(7);
    for (const file of [FAVICON, ICON]) {
      const src = readFileSync(file, 'utf8');
      const rects = figureRects(src);
      expect(rects.length, `figure rects in ${rel(file)}`).toBe(moduleRects);
      // the var() fills ride the groups (unchanged component fills)
      for (const token of [
        'var(--color-surface)',
        'var(--color-art-skin-1)',
        'var(--color-surface-elevated)',
        'var(--color-text)',
        'var(--color-deepa-4)'
      ]) {
        expect(src, `${token} in ${rel(file)}`).toContain(`fill="${token}"`);
      }
    }
  });

  it('the internal <style> declares the token variables with LITERAL values — var() does not resolve in a standalone SVG image', () => {
    // the art-skin literal re-derived from the live tokens at
    // implementation time: color-mix(in srgb, #E8E000 25%, #f0f0f0)
    const tokens = readFileSync(join(WEB_ROOT, 'src/lib/styles/tokens.css'), 'utf8');
    const deepa2 = /--color-deepa-2:\s*#([0-9A-Fa-f]{6})/.exec(tokens)?.[1] ?? '';
    const text = /--color-text:\s*#([0-9A-Fa-f]{6})/.exec(tokens)?.[1] ?? '';
    expect(deepa2).not.toBe('');
    expect(text).not.toBe('');
    const [r, g, b] = [
      Math.round(
        parseInt(deepa2.toUpperCase().slice(0, 2), 16) * 0.25 +
          parseInt(text.toUpperCase().slice(0, 2), 16) * 0.75
      ),
      Math.round(
        parseInt(deepa2.toUpperCase().slice(2, 4), 16) * 0.25 +
          parseInt(text.toUpperCase().slice(2, 4), 16) * 0.75
      ),
      Math.round(
        parseInt(deepa2.toUpperCase().slice(4, 6), 16) * 0.25 +
          parseInt(text.toUpperCase().slice(4, 6), 16) * 0.75
      )
    ];
    const skinLiteral = `#${[r, g, b].map((v) => v.toString(16).toUpperCase().padStart(2, '0')).join('')}`;
    expect(skinLiteral).toBe('#EEECB4');
    for (const file of [FAVICON, ICON]) {
      const src = readFileSync(file, 'utf8');
      expect(src, `internal <style> in ${rel(file)}`).toMatch(/<style>[\s\S]*<\/style>/);
      expect(src).toContain('--color-surface: #101213');
      expect(src).toContain('--color-surface-elevated: #292c2d');
      expect(src).toContain('--color-text: #f0f0f0');
      expect(src).toContain('--color-deepa-4: #9B0CFF');
      expect(src, `literal skin value in ${rel(file)}`).toContain(
        `--color-art-skin-1: ${skinLiteral}`
      );
      // both files pin the mirror duty
      expect(src).toMatch(/bleakFigure\.ts BLEAK_FIGURE/);
    }
  });

  it('app.html link tags + the manifest keep their paths — only the artwork behind the paths changed (no PNG assets, no new deps)', () => {
    const appHtml = readFileSync(join(WEB_ROOT, 'src/app.html'), 'utf8');
    expect(appHtml).toContain('href="%sveltekit.assets%/favicon.svg"');
    expect(appHtml).toContain('rel="manifest" href="%sveltekit.assets%/manifest.webmanifest"');
    expect(appHtml).toContain('href="%sveltekit.assets%/icons/icon.svg"');
    // no PNG icon assets shipped (§22.3.3 disclosed deviation)
    for (const entry of readdirSync(join(WEB_ROOT, 'static'))) {
      expect(entry, 'no raster icons in static/').not.toMatch(/\.png$/);
    }
    for (const entry of readdirSync(join(WEB_ROOT, 'static/icons'))) {
      expect(entry, 'no raster icons in static/icons/').not.toMatch(/\.png$/);
    }
    const manifest = readFileSync(join(WEB_ROOT, 'static/manifest.webmanifest'), 'utf8');
    expect(manifest).toMatch(/"src":\s*"\/icons\/icon\.svg"/);
  });

  it('§SAFARI-26 CHROME TINT (owner directive 2026-12-09): the invisible sampler strips are mounted app-wide from the root layout and carry the canvas color with the mask hack', () => {
    const layout = readFileSync(join(WEB_ROOT, 'src/routes/+layout.svelte'), 'utf8');
    expect(layout).toContain('BrowserChromeTint');
    const src = readFileSync(
      join(WEB_ROOT, 'src/lib/components/notext/BrowserChromeTint.svelte'),
      'utf8'
    );
    // both edges, fixed, canvas-colored
    expect(src).toMatch(/class="chrome-tint top"/);
    expect(src).toMatch(/class="chrome-tint bottom"/);
    const css = src.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).toMatch(/\.chrome-tint\s*\{[^}]*position:\s*fixed/);
    expect(css).toMatch(/\.chrome-tint\s*\{[^}]*background:\s*var\(--bg-canvas\)/);
    expect(css).toMatch(/\.chrome-tint\.top\s*\{[^}]*top:\s*0/);
    expect(css).toMatch(/\.chrome-tint\.bottom\s*\{[^}]*bottom:\s*0/);
    // the mask trick: invisible to the user, sampleable by Safari 26+
    expect(css).toMatch(/mask-image:\s*linear-gradient\(to right, transparent, transparent\)/);
    // never interactive, never announced
    expect(css).toMatch(/\.chrome-tint\s*\{[^}]*pointer-events:\s*none/);
    expect(src).toMatch(/aria-hidden="true"/);
    // no raw hex in the notext tree (TZ §I7) — the color rides the token
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it('§SITE BACKGROUND (owner directive 2026-12-09): theme-color + the manifest colors = the CHAT canvas #0D1117 — the iPhone browser chrome matches the page, the old #1A1C20 is gone', () => {
    const appHtml = readFileSync(join(WEB_ROOT, 'src/app.html'), 'utf8');
    expect(appHtml).toMatch(/name="theme-color"\s+content="#0D1117"/);
    expect(appHtml).not.toMatch(/#1A1C20/i);
    const manifest = readFileSync(join(WEB_ROOT, 'static/manifest.webmanifest'), 'utf8');
    expect(manifest).toMatch(/"theme_color":\s*"#0D1117"/);
    expect(manifest).toMatch(/"background_color":\s*"#0D1117"/);
    expect(manifest).not.toMatch(/1A1C20/i);
  });
});

/**
 * The legacy-name removal sweep (Concept §24.1+§25, DESIGN §23.1 — pass 10).
 *
 * Pins: (1) a repo-wide zero-occurrence sweep over the worker-editable scope
 * (node_modules, .svelte-kit/, dist/, build/ and the generated outputs are
 * excluded; the devops-owned files — AGENTS.md, Makefile, scripts/**,
 * .opencode/** — the concept-owned docs/Concept.md, the process-owned
 * docs/DESIGN.md (§23 self-references), docs/sessions/**, the historical
 * audit-trail records (docs/verification-v*.md and docs/bugs/*.md — they
 * document the removal itself, so they necessarily carry the removed name:
 * the same category as the §24 spec text and the §23 historical lines,
 * UI23-05 bug round 1) and the local runtime artifacts (tasks.db*, *.db*,
 * *.log, data/, docs/logs/, .env) are out of scope per the §24.1 rules);
 * (2) the neutral renames survive
 * (NOTEXT_NODE_URL / VITE_NOTEXT_NODE_URL); (3) no dangling references to
 * the old identifiers anywhere, and the ApiError/NetworkError prefixes are
 * the service-neutral `api …` forms.
 *
 * NOTE: this file never spells the removed name literally — the target
 * pattern is assembled from fragments so the zero-occurrence pin cannot
 * flag its own source.
 */
describe('sweep: the legacy-name removal (Concept §24.1+§25, DESIGN §23.1)', () => {
  const REPO_ROOT = join(WEB_ROOT, '..', '..');

  const SKIP_DIRS = new Set([
    'node_modules',
    '.svelte-kit',
    'dist',
    'build',
    '.git',
    // runtime artifacts + logs (reported, never swept — §24.1.5)
    'data',
    'docs/logs',
    // devops-owned (report-only, §24.1.4)
    '.opencode',
    'scripts'
  ]);
  // the audit-trail records (verification docs + bug/CI records) document
  // the removal itself — they legitimately carry the removed name (the
  // §23.1 category: Concept §24's own spec text and DESIGN §23's historical
  // lines are excluded the same way)
  const SKIP_FILES = /^(AGENTS\.md|Makefile|tasks\.db.*|\.env|.*\.log|.*\.db.*|docs[/\\]sessions[/\\].*|docs[/\\]Concept\.md|docs[/\\]DESIGN\.md|docs[/\\]verification-v[^/\\]*\.md|docs[/\\]bugs[/\\][^/\\]*\.md)$/;

  // assembled from fragments: the sweep pin must not contain its own target
  const TARGET = new RegExp(['bleak', '-[_ ]?', 'node'].join(''), 'i');

  function collectRepoFiles(root: string): string[] {
    const out: string[] = [];
    const walk = (dir: string, relDir: string): void => {
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        const relEntry = relDir ? `${relDir}/${entry}` : entry;
        if (statSync(full).isDirectory()) {
          if (!SKIP_DIRS.has(entry)) walk(full, relEntry);
        } else if (!SKIP_FILES.test(relEntry)) {
          out.push(full);
        }
      }
    };
    walk(root, '');
    return out;
  }

  it('zero occurrences repo-wide in the sweepable scope (§24.1.1, exclusions per §23.1)', () => {
    const files = collectRepoFiles(REPO_ROOT);
    const offenders = files
      .filter((f) => {
        try {
          return TARGET.test(readFileSync(f, 'utf8'));
        } catch {
          return false; // binary/unreadable — not a content hit
        }
      })
      .map(rel);
    expect(offenders, `legacy-name occurrences: ${offenders.join(', ')}`).toEqual([]);
    // the search is not vacuous: the worker-editable scope really was scanned
    expect(files.length).toBeGreaterThan(300);
    // the audit-trail exclusion is load-bearing, not vacuous: the records
    // really exist and really are excluded by SKIP_FILES — and at least one
    // of them really carries the removed name, so without the exclusion the
    // pin above would flag it (UI23-05 bug round 1: the verification doc
    // documents the §24 removal, hence names what was removed)
    const docsDir = join(REPO_ROOT, 'docs');
    const auditRecords = readdirSync(docsDir)
      .filter((entry) => /^verification-v[^/\\]*\.md$/.test(entry))
      .map((entry) => join(docsDir, entry));
    const bugsDir = join(docsDir, 'bugs');
    if (existsSync(bugsDir)) {
      auditRecords.push(
        ...readdirSync(bugsDir)
          .filter((entry) => entry.endsWith('.md'))
          .map((entry) => join(bugsDir, entry))
      );
    }
    expect(auditRecords.length).toBeGreaterThan(0);
    for (const record of auditRecords) {
      const relRecord = relative(REPO_ROOT, record);
      expect(SKIP_FILES.test(relRecord), `${relRecord} must stay excluded`).toBe(true);
    }
    expect(
      auditRecords.some((record) => TARGET.test(readFileSync(record, 'utf8'))),
      'at least one audit record must carry the removed name (the exclusion is load-bearing)'
    ).toBe(true);
  });

  it('the neutral renames survive (NOTEXT_NODE_URL / VITE_NOTEXT_NODE_URL)', () => {
    const configSrc = readFileSync(join(WEB_ROOT, 'src/lib/config.ts'), 'utf8');
    expect(configSrc).toMatch(/import\.meta\.env\.VITE_NOTEXT_NODE_URL/);
    const viteSrc = readFileSync(join(WEB_ROOT, 'vite.config.ts'), 'utf8');
    expect(viteSrc).toMatch(/process\.env\.NOTEXT_NODE_URL \|\| 'http:\/\/localhost:8080'/);
    // both dev-proxy surfaces (/api and /a2a) are re-pointed
    expect(viteSrc.match(/process\.env\.NOTEXT_NODE_URL/g)?.length).toBe(2);
    const envExample = readFileSync(join(REPO_ROOT, '.env.example'), 'utf8');
    expect(envExample).toMatch(/^NOTEXT_NODE_URL=http:\/\/localhost:8080$/m);
    expect(envExample).toMatch(/^VITE_NOTEXT_NODE_URL=$/m);
  });

  it('the ApiError/NetworkError prefixes are the service-neutral `api …` forms (§23.1)', () => {
    const errorsSrc = readFileSync(
      join(REPO_ROOT, 'packages/api-client/src/errors.ts'),
      'utf8'
    );
    expect(errorsSrc).toMatch(/super\(`api \$\{status\} on \$\{endpoint\}: \$\{message\}`\)/);
    expect(errorsSrc).toMatch(/super\(`api unreachable on \$\{endpoint\}`\)/);
    expect(errorsSrc).not.toMatch(TARGET);
  });

  it('no dangling references: no source file reads the old identifiers (§24.1.2)', () => {
    for (const file of [...ALL_SOURCE, ...collectFiles(join(REPO_ROOT, 'packages'), ['.ts'])]) {
      const src = readFileSync(file, 'utf8');
      expect(src, `old identifier in ${rel(file)}`).not.toMatch(
        new RegExp(
          ['BLEAK', '_NODE_', 'URL|VITE_', 'BLEAK', '_NODE_URL'].join('')
        )
      );
    }
  });
});
