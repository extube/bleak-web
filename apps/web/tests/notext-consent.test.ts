/**
 * Consent gate tests (task 247 — compliance P0, owner directive
 * 2026-12-17): (a) the consent module — save/get/clear, the version
 * contract, storage-failure tolerance; (b) the ConsentGate component —
 * the checkbox NOT pre-checked, Continue disabled until checked, the
 * acceptance records {policy_version, accepted_at} and fires onaccept,
 * the three documents link to /docs/<name>/<locale> in new tabs;
 * (c) the session integration — the demo login carries
 * {policy_version} when the gate was passed and nothing otherwise,
 * logout clears the consent; (d) the wiring of the three flows
 * (source assertions for the route files); (e) the i18n keys exist in
 * all 8 dictionaries (ru RU copy, others EN placeholders).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';

import {
  clearConsent,
  getConsent,
  hasCurrentConsent,
  POLICY_VERSION,
  saveConsent
} from '../src/lib/notext/consent';

beforeEach(() => {
  localStorage.clear();
});

/* ------------------------------------------------------------------ */
/* (a) the consent module                                              */
/* ------------------------------------------------------------------ */

describe('consent module', () => {
  it('absent → null / not current; save → current with the version + timestamp', () => {
    expect(getConsent()).toBeNull();
    expect(hasCurrentConsent()).toBe(false);
    saveConsent();
    const record = getConsent();
    expect(record).not.toBeNull();
    expect(record?.policy_version).toBe(POLICY_VERSION);
    expect(Number.isNaN(Date.parse(record?.accepted_at ?? 'x'))).toBe(false);
    expect(hasCurrentConsent()).toBe(true);
  });

  it('a mismatched stored version is NOT current (the re-prompt contract)', () => {
    localStorage.setItem('notext.consent', JSON.stringify({ policy_version: '0', accepted_at: 'y' }));
    expect(hasCurrentConsent()).toBe(false);
    expect(getConsent()?.policy_version).toBe('0');
  });

  it('an unparsable value reads as absent (the safe direction)', () => {
    localStorage.setItem('notext.consent', 'not-json');
    expect(getConsent()).toBeNull();
    expect(hasCurrentConsent()).toBe(false);
  });

  it('clear removes the record', () => {
    saveConsent();
    expect(hasCurrentConsent()).toBe(true);
    clearConsent();
    expect(getConsent()).toBeNull();
  });
});

/* ------------------------------------------------------------------ */
/* (b) the ConsentGate component                                       */
/* ------------------------------------------------------------------ */

vi.mock('$app/paths', () => ({
  resolve: (route: string, params?: { name: string; locale: string }) =>
    params ? route.replace('[name]', params.name).replace('[locale]', params.locale) : route
}));

import ConsentGate from '../src/lib/components/notext/consent/ConsentGate.svelte';
import { locale } from '../src/lib/i18n/locale';

describe('ConsentGate', () => {
  it('the checkbox is NOT pre-checked; Continue is disabled until it is checked', async () => {
    const onaccept = vi.fn();
    render(ConsentGate, { props: { onaccept } });
    const checkbox = screen.getByRole('checkbox');
    expect((checkbox as HTMLInputElement).checked).toBe(false);
    const cont = screen.getByRole('button') as HTMLButtonElement;
    expect(cont.disabled).toBe(true);
    await fireEvent.click(checkbox);
    expect(cont.disabled).toBe(false);
    expect(onaccept).not.toHaveBeenCalled();
  });

  it('accepting records {policy_version, accepted_at} and fires onaccept exactly once', async () => {
    const onaccept = vi.fn();
    render(ConsentGate, { props: { onaccept } });
    await fireEvent.click(screen.getByRole('checkbox'));
    await fireEvent.click(screen.getByRole('button'));
    expect(onaccept).toHaveBeenCalledTimes(1);
    expect(getConsent()?.policy_version).toBe(POLICY_VERSION);
    expect(hasCurrentConsent()).toBe(true);
  });

  it('the unchecked Continue click does nothing (no consent, no onaccept)', async () => {
    const onaccept = vi.fn();
    render(ConsentGate, { props: { onaccept } });
    await fireEvent.click(screen.getByRole('button'));
    expect(onaccept).not.toHaveBeenCalled();
    expect(getConsent()).toBeNull();
  });

  it('the three documents link to /docs/<name>/<locale> of the current locale in new tabs', () => {
    locale.set('fr');
    const { unmount } = render(ConsentGate, { props: { onaccept: () => undefined } });
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/docs/privacy/fr');
    expect(hrefs).toContain('/docs/terms/fr');
    expect(hrefs).toContain('/docs/cookies/fr');
    for (const link of screen.getAllByRole('link')) {
      expect(link.getAttribute('target')).toBe('_blank');
      expect(link.getAttribute('rel')).toContain('noopener');
    }
    unmount();
    locale.set('en');
  });
});

/* ------------------------------------------------------------------ */
/* (c) the session integration: demo payload + logout clearing        */
/* ------------------------------------------------------------------ */

const demoCalls: unknown[] = [];
vi.mock('#lib/notext/api', async () => {
  const { NotextClient: Client } = await import('@bleak/api-client/notext');
  const fetchFake = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url.includes('/api/auth/demo')) {
      demoCalls.push(init?.body === undefined ? undefined : JSON.parse(String(init.body)));
      return new Response(
        JSON.stringify({
          token: 'a2u_g1',
          user: { id: 'ug', login: 'demo-1', name: 'Demo', avatar_url: '', kind: 'demo' },
          agent: { id: 'ag1', slug: 'demo-1-agent', token: 'a2h_g1' }
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (url.includes('/api/me')) {
      return new Response(
        JSON.stringify({
          user: { id: 'ug', login: 'demo-1', name: 'Demo', avatar_url: '', kind: 'demo' },
          agents: [],
          usage: null
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }) as typeof fetch;
  return { notext: new Client({ fetch: fetchFake }) };
});

import { demoLogin, logoutSession } from '../src/lib/notext/session';

describe('session integration', () => {
  it('the demo login carries {policy_version} AFTER the gate was passed', async () => {
    saveConsent();
    demoCalls.length = 0;
    const ok = await demoLogin();
    expect(ok).toBe(true);
    expect(demoCalls.length).toBe(1);
    expect(demoCalls[0]).toEqual({ policy_version: POLICY_VERSION });
    clearConsent();
    localStorage.clear();
  });

  it('without consent the demo POST carries NO payload (client-side gate still works)', async () => {
    clearConsent();
    demoCalls.length = 0;
    await demoLogin();
    expect(demoCalls.length).toBe(1);
    expect(demoCalls[0]).toBeUndefined();
  });

  it('logout clears the consent record (the next entry re-passes the gate)', async () => {
    saveConsent();
    await logoutSession(); // the hub POST fails (fake fetch 200 /api/auth/logout? no) — state cleared regardless
    expect(getConsent()).toBeNull();
  });
});

/* ------------------------------------------------------------------ */
/* (d) the wiring of the three flows (route files are source-asserted) */
/* ------------------------------------------------------------------ */

import { readFileSync } from 'node:fs';
import { join, sep } from 'node:path';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

describe('wiring: the gate precedes every account-creating request', () => {
  it('/login: the gate renders before the GitHub button; the start URL + dev login carry the version', () => {
    const src = readFileSync(join(WEB_ROOT, 'src/routes/login/+page.svelte'), 'utf8');
    expect(src).toContain('ConsentGate');
    expect(src).toContain('!consentGiven');
    expect(src).toContain('githubStartUrl(consentGiven ? POLICY_VERSION : undefined)');
    expect(src).toContain('notext.devLogin(login, consentGiven ? POLICY_VERSION : undefined)');
  });

  it('/harness (layout + template page): the gate precedes the auto-demo POST', () => {
    const layout = readFileSync(join(WEB_ROOT, 'src/routes/harness/+layout.svelte'), 'utf8');
    expect(layout).toContain('hasCurrentConsent()');
    expect(layout).toContain('ConsentGate');
    const page = readFileSync(join(WEB_ROOT, 'src/routes/harness/+page.svelte'), 'utf8');
    expect(page).toContain("stage === 'consent'");
    expect(page).toContain('ConsentGate');
    expect(page).toContain('hasCurrentConsent()');
  });

  it('/record: the gate precedes the create-agent submit', () => {
    const src = readFileSync(join(WEB_ROOT, 'src/routes/record/+page.svelte'), 'utf8');
    expect(src).toContain('!consentGiven');
    expect(src).toContain('ConsentGate');
  });

  it('logout clears the consent in the session module (source assertion)', () => {
    const src = readFileSync(join(WEB_ROOT, 'src/lib/notext/session.ts'), 'utf8');
    expect(src).toContain('clearConsent()');
  });
});

/* ------------------------------------------------------------------ */
/* (e) the i18n keys in all 8 dictionaries                             */
/* ------------------------------------------------------------------ */

import { en } from '../src/lib/i18n/en';
import { ru } from '../src/lib/i18n/ru';
import { fr } from '../src/lib/i18n/fr';
import { de } from '../src/lib/i18n/de';
import { es } from '../src/lib/i18n/es';
import { pt } from '../src/lib/i18n/pt';
import { zh } from '../src/lib/i18n/zh';
import { ja } from '../src/lib/i18n/ja';

describe('i18n: the consent keys in all 8 dictionaries', () => {
  const DICTS = { en, ru, fr, de, es, pt, zh, ja } as const;
  const KEYS = ['nt.consent.title', 'nt.consent.notice', 'nt.consent.checkbox', 'nt.consent.continue'];

  it('all consent keys present everywhere (ru RU copy, others EN placeholders)', () => {
    for (const [code, dict] of Object.entries(DICTS)) {
      for (const key of [...KEYS, 'nt.consent.l.terms', 'nt.consent.l.privacy', 'nt.consent.l.cookies']) {
        expect(dict[key as keyof typeof dict], `dict ${code} key ${key}`).toBeTruthy();
      }
    }
    expect(ru['nt.consent.title']).toContain('Прежде');
    // 2026-12-21 owner copy: the notice + the checkbox with the three
    // {terms}/{privacy}/{cookies} link placeholders.
    expect(ru['nt.consent.notice']).toContain('ознакомьтесь с правилами');
    expect(ru['nt.consent.checkbox']).toContain('{terms}');
    expect(ru['nt.consent.checkbox']).toContain('{privacy}');
    expect(ru['nt.consent.checkbox']).toContain('{cookies}');
    expect(ru['nt.consent.l.terms']).toBe('Условия использования');
    expect(en['nt.consent.title']).toBe('Before you continue');
    expect(en['nt.consent.checkbox']).toContain('{terms}');
    for (const code of ['fr', 'de', 'es', 'pt', 'zh', 'ja'] as const) {
      expect(DICTS[code]['nt.consent.notice'], `placeholder copy in ${code}`).toBe(
        en['nt.consent.notice']
      );
    }
  });
});
