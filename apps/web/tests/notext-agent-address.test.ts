/**
 * The agent-address + agent-card resolvers and the §23.2 compose pins
 * (pass 10, owner §24.2; task 222).
 *
 * - `agentAddressUrl(slug, mode)` (DESIGN §23.2): re-pointed at the
 *   THREE-mode matrix — DEV (LOCAL) → the hub directly
 *   `http://localhost:8080/a2a/<slug>`, STAGE (DEVELOP) →
 *   `http://0.0.0.0:8080/a2a/<slug>`, PROD → the production subdomain AT
 *   ITS ROOT `https://<slug>.notext.me/` (explicit trailing `/`,
 *   §21.1.2). The pass-8 `LOCAL_DEV_PORT = 5173` constant is RETIRED —
 *   `NOTEXT_NODE_PORT = 8080` replaces it (the hub's listen port, the
 *   vite dev-proxy default target).
 * - `agentCardUrl(slug, mode)` (NEW, §23.2): the per-tenant Agent Card
 *   URL, same matrix with the `.well-known/agent-card.json` card path;
 *   PROD https is assumed and pinned.
 * - The compose sites: the Sessions header link (harness/+page.svelte),
 *   the IdentityCard address link + copy, and the IdentityCard "Agent
 *   Card" link (NEWLY mode-composed through agentCardUrl). Source-pinned
 *   here (the sweep.test.ts §18.5a pins keep covering the resolver use).
 * - The JSON view (View JSON / JsonModal) is UNCHANGED (§23.2.5): its
 *   data path stays the same-origin client fetch (notext.agentCard);
 *   no composed address appears in or opens from the modal.
 * - SubdomainPanel was REMOVED entirely (task 223 / DESIGN §23.3) — the
 *   settings address card died with pass 10; nothing re-homed (the
 *   agents IdentityCard surfaces represent the address/card compose).
 * - a2aView.ts's counterpartyCardUrl is retained-library code with ZERO
 *   UI importers (Concept §19.1 / DESIGN §20.1 — pinned by
 *   notext-a2a-view.test.ts): excluded from the compose sweeps too.
 * - NODE_ENV → MODE: the SPA never reads a runtime NODE_ENV; the mode
 *   driver is the build-time MODE flag (flags.ts resolveMode). The
 *   owner's "verified in each NODE_ENV" = the three resolution paths,
 *   unit-pinned below (dev default → the LOCAL row;
 *   PUBLIC_NODE_ENV=STAGE → the DEVELOP row; no-var build → the PROD
 *   row); the manual three-run check is the owner's acceptance step.
 * - The DEV→LOCAL rename (§22.5.1): the nt.login.dev.* VALUES re-valued
 *   EN+RU, key NAMES kept (pass-3 lesson).
 * - The STAGE→DEVELOP standing mapping rule (§22.5.1): zero user-visible
 *   STAGE strings exist today (§22.0h); the rule is recorded — the
 *   moment a STAGE label is ever surfaced, it reads "DEVELOP"
 *   ("РАЗРАБОТКА" in RU). Code identifiers (Mode/MODE/modeUrlMode/
 *   nt.login.dev.*) keep their spellings.
 * - The backend root landing (Concept §22) is ESCALATED to notext-node —
 *   NOT implemented here: no subdomain-root route/template anywhere.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  A2A_BASE_DOMAIN,
  agentAddressUrl,
  agentCardUrl
} from '../src/lib/config';
import { resolveMode } from '../src/lib/notext/flags';
import { en } from '../src/lib/i18n/en';
import { ru } from '../src/lib/i18n/ru';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');
const SRC_ROOT = join(WEB_ROOT, 'src');

function collectFiles(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      const st = statSync(full);
      if (st.isDirectory()) walk(full);
      else if (entry.endsWith('.svelte') || entry.endsWith('.ts')) out.push(full);
    }
  };
  walk(root);
  return out;
}

const ALL_SOURCE = collectFiles(SRC_ROOT);
const rel = (file: string): string => relative(WEB_ROOT, file).split(sep).join('/');

/** Comment-stripped source — prose may name the forms, only code counts. */
const noComments = (src: string): string =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .split('\n')
    .filter((line) => !line.trim().startsWith('//'))
    .join('\n');

describe('agentAddressUrl — the §23.2 resolver unit table (three modes)', () => {
  it("DEV (LOCAL) → the hub directly: http://localhost:8080/a2a/<slug> (NOTEXT_NODE_PORT; the 5173 dev-server port is retired)", () => {
    expect(agentAddressUrl('ada', 'DEV')).toBe('http://localhost:8080/a2a/ada');
    expect(agentAddressUrl('ada-lovelace', 'DEV')).toBe(
      'http://localhost:8080/a2a/ada-lovelace'
    );
    // the slug is path-encoded (the §22.5.2 signature composes encodeURIComponent)
    expect(agentAddressUrl('a b', 'DEV')).toBe('http://localhost:8080/a2a/a%20b');
  });

  it("STAGE (DEVELOP) → the hub on its listen address: http://0.0.0.0:8080/a2a/<slug>", () => {
    expect(agentAddressUrl('ada', 'STAGE')).toBe('http://0.0.0.0:8080/a2a/ada');
    expect(agentAddressUrl('ada-lovelace', 'STAGE')).toBe(
      'http://0.0.0.0:8080/a2a/ada-lovelace'
    );
    expect(agentAddressUrl('a b', 'STAGE')).toBe('http://0.0.0.0:8080/a2a/a%20b');
  });

  it('PROD → the production subdomain AT ITS ROOT: https://<slug>.notext.me/ (the explicit trailing `/`, §21.1.2 — disclosed, kept)', () => {
    expect(agentAddressUrl('ada', 'PROD')).toBe('https://ada.notext.me/');
    expect(agentAddressUrl('ada-lovelace', 'PROD')).toBe(
      'https://ada-lovelace.notext.me/'
    );
    // the PROD row is byte-identical to the pass-8 production links
    // (§21.8): built from the ONE A2A_BASE_DOMAIN literal (§18.5a)
    expect(agentAddressUrl('ada', 'PROD')).toBe(`https://ada.${A2A_BASE_DOMAIN}/`);
  });
});

describe('agentCardUrl — the §23.2 card-resolver unit table (NEW, same matrix)', () => {
  it("DEV (LOCAL) → the hub's card: http://localhost:8080/a2a/<slug>/.well-known/agent-card.json", () => {
    expect(agentCardUrl('ada', 'DEV')).toBe(
      'http://localhost:8080/a2a/ada/.well-known/agent-card.json'
    );
    expect(agentCardUrl('a b', 'DEV')).toBe(
      'http://localhost:8080/a2a/a%20b/.well-known/agent-card.json'
    );
  });

  it("STAGE (DEVELOP) → the hub's card on its listen address: http://0.0.0.0:8080/a2a/<slug>/.well-known/agent-card.json", () => {
    expect(agentCardUrl('ada', 'STAGE')).toBe(
      'http://0.0.0.0:8080/a2a/ada/.well-known/agent-card.json'
    );
  });

  it('PROD → the subdomain card, https ASSUMED and pinned (no scheme-free href is ever rendered)', () => {
    expect(agentCardUrl('ada', 'PROD')).toBe(
      `https://ada.${A2A_BASE_DOMAIN}/.well-known/agent-card.json`
    );
    expect(agentCardUrl('ada-lovelace', 'PROD')).toBe(
      'https://ada-lovelace.notext.me/.well-known/agent-card.json'
    );
    // every row carries a scheme (the UI never renders a scheme-free href)
    for (const mode of ['DEV', 'STAGE', 'PROD'] as const) {
      expect(agentCardUrl('ada', mode)).toMatch(/^https?:\/\//);
    }
  });

  it('the card URL is the address URL + the pinned card path (the matrix is one shape)', () => {
    // DEV/STAGE addresses end at the slug — the card appends the slash +
    // path; the PROD address already carries its trailing `/` (§21.1.2)
    expect(agentCardUrl('ada', 'DEV')).toBe(
      `${agentAddressUrl('ada', 'DEV')}/.well-known/agent-card.json`
    );
    expect(agentCardUrl('ada', 'STAGE')).toBe(
      `${agentAddressUrl('ada', 'STAGE')}/.well-known/agent-card.json`
    );
    expect(agentCardUrl('ada', 'PROD')).toBe(
      `${agentAddressUrl('ada', 'PROD')}.well-known/agent-card.json`
    );
  });

  it('both resolvers live in lib/config.ts next to A2A_BASE_DOMAIN, with NOTEXT_NODE_PORT = 8080 (the 5173 constant retired)', () => {
    const config = readFileSync(join(WEB_ROOT, 'src/lib/config.ts'), 'utf8');
    expect(config).toMatch(/export const A2A_BASE_DOMAIN = 'notext\.me'/);
    expect(config).toMatch(
      /export function agentAddressUrl\(slug: string, mode: 'DEV' \| 'STAGE' \| 'PROD'\): string/
    );
    expect(config).toMatch(
      /export function agentCardUrl\(slug: string, mode: 'DEV' \| 'STAGE' \| 'PROD'\): string/
    );
    expect(config).toMatch(/const NOTEXT_NODE_PORT = 8080/);
    // the pass-8 dev-server port constant is retired — no 5173 in the
    // config CODE (comment-stripped; the doc note may name the retired
    // constant)
    expect(noComments(config)).not.toMatch(/5173/);
    expect(noComments(config)).toMatch(/http:\/\/localhost:\$\{NOTEXT_NODE_PORT\}\/a2a/);
    expect(noComments(config)).toMatch(/http:\/\/0\.0\.0\.0:\$\{NOTEXT_NODE_PORT\}\/a2a/);
  });
});

describe('§23.2 — the three compose sites consume the resolvers (source pins)', () => {
  it('site 1 — the Sessions header link composes through agentAddressUrl(slug, MODE); the https template is GONE from the /harness page', () => {
    const pageSrc = noComments(
      readFileSync(join(WEB_ROOT, 'src/routes/harness/+page.svelte'), 'utf8')
    );
    expect(pageSrc).toMatch(/import \{ agentAddressUrl \} from '#lib\/config'/);
    expect(pageSrc).toMatch(/import \{ MODE \} from '#lib\/notext\/flags'/);
    expect(pageSrc).toMatch(/agentAddressUrl\(currentAgent\.slug, MODE\)/);
    expect(pageSrc).not.toMatch(/https:\/\/\$\{currentAgent\.slug\}/);
    // the served-card machinery still does not feed the header link
    expect(pageSrc).not.toMatch(/\.agentCard\(/);
    expect(pageSrc).not.toMatch(/public_url/);
  });

  it('site 2 — the IdentityCard address link + copy compose through agentAddressUrl(agent.slug, MODE); the copy copies the same composed URL', () => {
    const cardSrc = noComments(
      readFileSync(
        join(WEB_ROOT, 'src/lib/components/notext/agents/IdentityCard.svelte'),
        'utf8'
      )
    );
    expect(cardSrc).toMatch(
      /import \{ A2A_BASE_DOMAIN, agentAddressUrl, agentCardUrl \} from '#lib\/config'/
    );
    expect(cardSrc).toMatch(/agentAddressUrl\(agent\.slug, MODE\)/);
    expect(cardSrc).not.toMatch(/https:\/\/\$\{agent\.slug\}/);
    // the copy rides the same composed URL (the IconCopyButton value)
    expect(cardSrc).toMatch(/value=\{domainUrl\}/);
    expect(cardSrc).toMatch(/const domainUrl = \$derived\(agentAddressUrl\(agent\.slug, MODE\)\)/);
    // the task-214 coordination note is gone (the unification happened)
    expect(cardSrc).not.toMatch(/COORDINATION \(task 216\)/);
  });

  it('site 3 — the IdentityCard "Agent Card" link is NEWLY mode-composed through agentCardUrl(agent.slug, MODE) with the §18.5a external-link machinery (replaced the removed SubdomainPanel site — §23.3)', () => {
    const cardSrc = noComments(
      readFileSync(
        join(WEB_ROOT, 'src/lib/components/notext/agents/IdentityCard.svelte'),
        'utf8'
      )
    );
    expect(cardSrc).toMatch(/const cardUrl = \$derived\(agentCardUrl\(agent\.slug, MODE\)\)/);
    // the in-component same-origin card compose is REMOVED
    expect(cardSrc).not.toMatch(/\/a2a\/\$\{encodeURIComponent\(agent\.slug\)\}/);
    // the §18.5a external-link pattern: href + target=_blank + rel=external
    // + the full URL as the title
    expect(cardSrc).toMatch(
      /href=\{cardUrl\} target="_blank" rel="external" title=\{cardUrl\}/
    );
  });

  it('§23.3 — the SubdomainPanel is DELETED: the file is gone and NOTHING references it (no dead imports, no sweeps named after it)', () => {
    expect(
      existsSync(join(WEB_ROOT, 'src/lib/components/notext/settings/SubdomainPanel.svelte')),
      'SubdomainPanel.svelte was deleted by DESIGN §23.3'
    ).toBe(false);
    const offenders = ALL_SOURCE.filter((f) =>
      /SubdomainPanel(\.svelte)?['"]/.test(readFileSync(f, 'utf8'))
    ).map(rel);
    expect(offenders, `SubdomainPanel referenced by: ${offenders.join(', ')}`).toEqual([]);
  });

  it('the subdomain compose template lives ONLY in config.ts — no `https://${…}.${A2A_BASE_DOMAIN}` remains outside it (the §18.5a one-literal rule extended to the compose)', () => {
    const offenders = ALL_SOURCE.filter((f) => rel(f) !== 'src/lib/config.ts')
      .filter((f) => !rel(f).startsWith('src/lib/i18n/'))
      .filter((f) =>
        /https:\/\/\$\{[^}]*\}\.\$\{A2A_BASE_DOMAIN\}/.test(noComments(readFileSync(f, 'utf8')))
      )
      .map(rel);
    expect(offenders, `in-component subdomain compose in: ${offenders.join(', ')}`).toEqual([]);
  });

  it('no :5173 address compose remains — the retired port survives nowhere in config.ts CODE or in any component/route (the legacy gated bleak QR base in profile/qr.ts is a separate product surface, not an agent address)', () => {
    expect(noComments(readFileSync(join(WEB_ROOT, 'src/lib/config.ts'), 'utf8'))).not.toMatch(
      /5173/
    );
    const offenders = ALL_SOURCE.filter((f) => rel(f).endsWith('.svelte')).filter((f) =>
      /:5173/.test(noComments(readFileSync(f, 'utf8')))
    ).map(rel);
    expect(offenders, `:5173 compose in: ${offenders.join(', ')}`).toEqual([]);
  });

  it('no inline `.well-known/agent-card.json` compose remains outside config.ts (excluded: a2aView — retained library, zero UI importers; i18n prose; the /docs portal content — user documentation quoting the discovery paths, same prose category as the i18n dictionaries; the SubdomainPanel exclusion is LIFTED — the panel was deleted, §23.3)', () => {
    const offenders = ALL_SOURCE.filter((f) => rel(f) !== 'src/lib/config.ts')
      .filter((f) => !rel(f).startsWith('src/lib/i18n/'))
      .filter((f) => !rel(f).startsWith('src/routes/docs/'))
      .filter((f) => rel(f) !== 'src/lib/notext/a2aView.ts')
      .filter((f) =>
        /\.well-known\/agent-card\.json/.test(noComments(readFileSync(f, 'utf8')))
      )
      .map(rel);
    expect(offenders, `inline card compose in: ${offenders.join(', ')}`).toEqual([]);
  });
});

describe('§23.2 — the JSON view is UNCHANGED (the disclosed §23.2.5 interpretation)', () => {
  it('the persona card is OFF the /profile/agent hub (owner directive 2026-12-24): the page wires NO loadCard and composes NO card URL — the IdentityCard component keeps its page-wired loadCard contract for future hosts', () => {
    const pageSrc = noComments(
      readFileSync(join(WEB_ROOT, 'src/routes/profile/agent/+page.svelte'), 'utf8')
    );
    // the hub keeps only the selector chips + the per-agent rows + the
    // danger zone — no identity card, no card fetch, no URL compose
    expect(pageSrc).not.toMatch(/loadCard|IdentityCard/);
    expect(pageSrc).not.toMatch(/\.well-known/);
    expect(pageSrc).not.toMatch(/agentAddressUrl|agentCardUrl/);
    // the component's own contract is unchanged (props only; the card
    // fetch is page-wired — the compose stays in lib/config)
    const cardSrc = noComments(
      readFileSync(join(WEB_ROOT, 'src/lib/components/notext/agents/IdentityCard.svelte'), 'utf8')
    );
    expect(cardSrc).toMatch(/loadCard: \(\) => Promise<AgentCard>;/);
    expect(cardSrc).not.toMatch(/\.well-known/);
  });

  it('JsonModal composes no address: it renders the fetched value only — no resolver import, no card-path, no scheme-free or absolute href machinery', () => {
    const modalSrc = noComments(
      readFileSync(join(WEB_ROOT, 'src/lib/components/notext/kit/JsonModal.svelte'), 'utf8')
    );
    expect(modalSrc).not.toMatch(/agentAddressUrl|agentCardUrl/);
    expect(modalSrc).not.toMatch(/\.well-known/);
    expect(modalSrc).not.toMatch(/https?:\/\//);
  });
});

describe('§23.2 — NODE_ENV → MODE → the matrix row (verified per environment, source pins + unit)', () => {
  /**
   * The SPA never reads a runtime NODE_ENV — the mode driver is the
   * build-time MODE flag (flags.ts): PUBLIC_NODE_ENV wins
   * (case-insensitive), then VITE_NODE_ENV, else the dev server → DEV /
   * a build → PROD. The owner's three environments map to the three
   * matrix rows; the resolver is pure, so the rows are pinned without
   * three CI builds (the manual three-run check is the owner's
   * acceptance step, DESIGN §23.2 / §23.8).
   */
  it('the source pin: MODE = resolveMode(PUBLIC_NODE_ENV, VITE_NODE_ENV, import.meta.env.DEV) in flags.ts', () => {
    const flags = noComments(
      readFileSync(join(WEB_ROOT, 'src/lib/notext/flags.ts'), 'utf8')
    );
    expect(flags).toMatch(
      /export const MODE: Mode = resolveMode\(\s*import\.meta\.env\.PUBLIC_NODE_ENV,\s*import\.meta\.env\.VITE_NODE_ENV,\s*import\.meta\.env\.DEV\s*\)/
    );
  });

  it('dev default (no env vars, dev server) → DEV → the LOCAL row (localhost:8080)', () => {
    expect(resolveMode(undefined, undefined, true)).toBe('DEV');
    expect(agentAddressUrl('ada', resolveMode(undefined, undefined, true))).toBe(
      'http://localhost:8080/a2a/ada'
    );
    expect(agentCardUrl('ada', resolveMode(undefined, undefined, true))).toBe(
      'http://localhost:8080/a2a/ada/.well-known/agent-card.json'
    );
  });

  it('PUBLIC_NODE_ENV=STAGE (case-insensitive) → STAGE → the DEVELOP row (0.0.0.0:8080)', () => {
    expect(resolveMode('stage', undefined, true)).toBe('STAGE');
    expect(resolveMode('STAGE', 'DEV', false)).toBe('STAGE');
    expect(agentAddressUrl('ada', resolveMode('STAGE', undefined, true))).toBe(
      'http://0.0.0.0:8080/a2a/ada'
    );
    expect(agentCardUrl('ada', resolveMode('STAGE', undefined, true))).toBe(
      'http://0.0.0.0:8080/a2a/ada/.well-known/agent-card.json'
    );
  });

  it('no-var build → PROD → the PROD row (the https subdomain + the subdomain card)', () => {
    expect(resolveMode(undefined, undefined, false)).toBe('PROD');
    expect(agentAddressUrl('ada', resolveMode(undefined, undefined, false))).toBe(
      'https://ada.notext.me/'
    );
    expect(agentCardUrl('ada', resolveMode(undefined, undefined, false))).toBe(
      'https://ada.notext.me/.well-known/agent-card.json'
    );
  });
});

describe('§22.5.1 — the DEV→LOCAL rename (values re-valued, key names kept)', () => {
  it('nt.login.dev.badge reads LOCAL — EN + RU', () => {
    expect(en['nt.login.dev.badge']).toBe('LOCAL — simulated GitHub login');
    expect(ru['nt.login.dev.badge']).toBe('LOCAL — симуляция входа GitHub');
  });

  it('nt.login.dev.hint reads Local mode / LOCAL-режим — the dev-login mechanics sentence is byte-kept', () => {
    expect(en['nt.login.dev.hint']).toBe(
      'Local mode — the hub issues a real session for this login without GitHub (POST /api/auth/dev-login).'
    );
    expect(ru['nt.login.dev.hint']).toBe(
      'LOCAL-режим — хаб выдаёт настоящую сессию для этого логина без GitHub (POST /api/auth/dev-login).'
    );
  });

  it('the nt.login.dev.* key NAMES are unchanged (the pass-3 blanket-rename lesson — code identifiers are NOT renamed)', () => {
    for (const dict of [en, ru] as const) {
      const keys = Object.keys(dict).filter((k) => k.startsWith('nt.login.dev.'));
      expect(keys.sort()).toEqual(
        [
          'nt.login.dev.authorize',
          'nt.login.dev.badge',
          'nt.login.dev.hint',
          'nt.login.dev.login',
          'nt.login.dev.title',
          'nt.login.dev.working'
        ].sort()
      );
    }
  });

  it('no user-visible DEV/STAGE mode string remains in either dictionary (§22.0h — the ONLY DEV strings were the badge/hint; zero STAGE strings ever existed)', () => {
    for (const [name, dict] of [['en', en], ['ru', ru]] as const) {
      for (const [key, value] of Object.entries(dict)) {
        expect(value, `${name} ${key}`).not.toMatch(/(^|[^A-Za-z])(DEV|STAGE)([^A-Za-z]|$)/);
      }
    }
  });
});

describe('§22.5.1 — the STAGE→DEVELOP standing mapping rule (recorded)', () => {
  /**
   * STANDING RULE (DESIGN §22.5.1, verified §22.0h): user-visible copy
   * NEVER spells the mode "STAGE" — when a STAGE label is ever surfaced,
   * it reads "DEVELOP" (EN) / "РАЗРАБОТКА" (RU). The `Mode` type /
   * `MODE` / `modeUrlMode` / the `nt.login.dev.*` key names keep their
   * code-identifier spellings. Zero occurrences today — the test below
   * pins that the state did not drift. (All user-visible copy flows
   * through the nt.* dictionaries — the translate pattern — so the
   * dictionaries are the complete user-visible surface.)
   */
  it('no STAGE/Stage label exists in user-visible copy (the rule stands at zero)', () => {
    for (const [name, dict] of [['en', en], ['ru', ru]] as const) {
      for (const [key, value] of Object.entries(dict)) {
        expect(value, `${name} ${key}`).not.toMatch(/STAGE|РАЗРАБОТК/);
      }
    }
  });
});

describe('Concept §22 — the backend root landing is ESCALATED, NOT implemented (pin)', () => {
  it('no subdomain-root landing template/route exists anywhere in src — the §22.5.3 record stands', () => {
    // the owner's verbatim centered text (Concept §21.5/§22) appears
    // NOWHERE in the front-end source (2026-12-12: the hub root landing
    // carries the tenant-template STRUCTURE with the JSON-map label and
    // the stats counter REMOVED by owner directive — none of the pinned
    // strings below)
    const offenders = ALL_SOURCE.filter((f) =>
      /intended for AI agents|Agent JSON map|create their own card here/.test(
        readFileSync(f, 'utf8')
      )
    ).map(rel);
    expect(offenders, `subdomain-root landing in: ${offenders.join(', ')}`).toEqual([]);
    // no static template machinery for the subdomain root was added —
    // the agent card JSON (the existing same-origin absolute path) stays
    // the only /a2a surface the front-end composes
    const routes = ALL_SOURCE.filter((f) => rel(f).startsWith('src/routes/'));
    for (const route of routes) {
      const src = noComments(readFileSync(route, 'utf8'));
      expect(src, rel(route)).not.toMatch(/html-template|static template/);
    }
  });
});
