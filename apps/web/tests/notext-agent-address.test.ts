/**
 * The agent-address resolver + the §22.5 subdomain-frontend pins (pass 8,
 * owner §21.5 frontend; task 216).
 *
 * - `agentAddressUrl(slug, mode)` (DESIGN §22.5.2): the ONE compose —
 *   DEV → the LOCALHOST equivalent `http://localhost:5173/a2a/<slug>`
 *   (the pinned vite dev-server port; `/a2a` proxies to notext-node),
 *   STAGE/PROD → the production subdomain AT ITS ROOT
 *   `https://<slug>.notext.me/` (explicit trailing `/`, §21.1.2) —
 *   byte-identical to the pre-§22.5 links modulo that slash, so the
 *   production links are unaffected (§21.8).
 * - The three compose sites adopt the resolver: the Sessions header link
 *   (harness/+page.svelte), SubdomainPanel's display+copy domain, and the
 *   IdentityCard address link (the task-214 in-component compose is
 *   removed). Source-pinned here AND in sweep.test.ts (§18.5a rewrite).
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
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import { A2A_BASE_DOMAIN, agentAddressUrl } from '../src/lib/config';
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

describe('agentAddressUrl — the §22.5.2 resolver unit table', () => {
  it('DEV → the LOCALHOST equivalent: http://localhost:5173/a2a/<slug> (the pinned vite dev-server port)', () => {
    expect(agentAddressUrl('ada', 'DEV')).toBe('http://localhost:5173/a2a/ada');
    expect(agentAddressUrl('ada-lovelace', 'DEV')).toBe(
      'http://localhost:5173/a2a/ada-lovelace'
    );
    // the slug is path-encoded (the §22.5.2 signature composes encodeURIComponent)
    expect(agentAddressUrl('a b', 'DEV')).toBe('http://localhost:5173/a2a/a%20b');
  });

  it('STAGE → the production subdomain AT ITS ROOT: https://<slug>.notext.me/ (the explicit trailing `/`, §21.1.2)', () => {
    expect(agentAddressUrl('ada', 'STAGE')).toBe('https://ada.notext.me/');
    expect(agentAddressUrl('ada-lovelace', 'STAGE')).toBe(
      'https://ada-lovelace.notext.me/'
    );
  });

  it('PROD → byte-identical to STAGE — the production links are UNTOUCHED (§21.8, §22.5.2)', () => {
    expect(agentAddressUrl('ada', 'PROD')).toBe('https://ada.notext.me/');
    expect(agentAddressUrl('ada', 'PROD')).toBe(agentAddressUrl('ada', 'STAGE'));
    // the compose is built from the ONE A2A_BASE_DOMAIN literal (§18.5a)
    expect(agentAddressUrl('ada', 'PROD')).toBe(`https://ada.${A2A_BASE_DOMAIN}/`);
  });

  it('the signature composes from lib/config.ts only — the resolver lives next to A2A_BASE_DOMAIN (§22.5.2)', () => {
    const config = readFileSync(join(WEB_ROOT, 'src/lib/config.ts'), 'utf8');
    expect(config).toMatch(/export const A2A_BASE_DOMAIN = 'notext\.me'/);
    expect(config).toMatch(
      /export function agentAddressUrl\(slug: string, mode: 'DEV' \| 'STAGE' \| 'PROD'\): string/
    );
    expect(config).toMatch(/http:\/\/localhost:\$\{LOCAL_DEV_PORT\}\/a2a/);
  });
});

describe('§22.5.2 — the three compose sites consume the resolver (source pins)', () => {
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

  it('site 2 — SubdomainPanel composes display+copy through the resolver; the scheme-free display form is local to the panel', () => {
    const panelSrc = noComments(
      readFileSync(
        join(WEB_ROOT, 'src/lib/components/notext/settings/SubdomainPanel.svelte'),
        'utf8'
      )
    );
    expect(panelSrc).toMatch(/import \{ agentAddressUrl \} from '#lib\/config'/);
    expect(panelSrc).toMatch(/agentAddressUrl\(slug, MODE\)/);
    expect(panelSrc).not.toMatch(/\$\{slug\}\.\$\{A2A_BASE_DOMAIN\}/);
    expect(panelSrc).not.toMatch(DOMAIN_LITERAL_SOURCE);
  });

  it('site 3 — IdentityCard composes the LINK through the resolver; the task-214 in-component https compose is REMOVED', () => {
    const cardSrc = noComments(
      readFileSync(
        join(WEB_ROOT, 'src/lib/components/notext/agents/IdentityCard.svelte'),
        'utf8'
      )
    );
    expect(cardSrc).toMatch(/import \{ A2A_BASE_DOMAIN, agentAddressUrl \} from '#lib\/config'/);
    expect(cardSrc).toMatch(/agentAddressUrl\(agent\.slug, MODE\)/);
    expect(cardSrc).not.toMatch(/https:\/\/\$\{agent\.slug\}/);
    // the task-214 coordination note is gone (the unification happened)
    expect(cardSrc).not.toMatch(/COORDINATION \(task 216\)/);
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
});

/** A domain-literal occurrence in CODE (the §18.5a sweep rule): `notext.me`
 * as a string/URL fragment — NOT the `notext.me(…)` client method call. */
const DOMAIN_LITERAL_SOURCE = /['"`]notext\.me|\.notext\.me/;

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
    // NOWHERE in the front-end source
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
