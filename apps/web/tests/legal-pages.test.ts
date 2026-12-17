/**
 * Legal pages (task 246, compliance P0 — owner directives 2026-12-17):
 * (a) the registry — locale `ru` gets the RU verbatim, EVERY other
 * locale (en fr de es pt zh ja) gets the EN variant until translations
 * are ordered; (b) required policy structure (operator, rights, AI
 * notice, RF localization + RKN notified, breach procedure) asserted on
 * the RU + EN privacy texts; (c) the load() validation — unknown
 * name/locale 404; (d) the landing footer + /login legal links point at
 * the dedicated /docs/<name>/<locale> paths; (e) the i18n keys exist in
 * all 8 dictionaries (parity — non-ru carry EN copy placeholders).
 */
import { describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, sep } from 'node:path';

vi.mock('$app/paths', () => ({
  resolve: (route: string, params?: { name: string; locale: string }) =>
    params ? route.replace('[name]', params.name).replace('[locale]', params.locale) : route
}));

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

import { LEGAL_DOC_NAMES, getLegalDoc, isLegalDocName, type LegalDocName } from '../src/lib/legal/index';
import { LOCALES } from '../src/lib/i18n/index';
import { en } from '../src/lib/i18n/en';
import { ru } from '../src/lib/i18n/ru';
import { fr } from '../src/lib/i18n/fr';
import { de } from '../src/lib/i18n/de';
import { es } from '../src/lib/i18n/es';
import { pt } from '../src/lib/i18n/pt';
import { zh } from '../src/lib/i18n/zh';
import { ja } from '../src/lib/i18n/ja';
import { load } from '../src/routes/docs/[name]/[locale]/+page.ts';

const DICTS = { en, ru, fr, de, es, pt, zh, ja } as const;

const ALL_LOCALES_EXCEPT_RU = LOCALES.filter((l) => l !== 'ru');

function text(docName: LegalDocName, locale: string): string {
  return getLegalDoc(docName, locale)
    .blocks.map((b) => ('items' in b ? b.items.join(' ') : b.text))
    .join('\n');
}

describe('legal registry: the language rule (owner directive 2026-12-17)', () => {
  it('three documents at dedicated paths', () => {
    expect([...LEGAL_DOC_NAMES]).toEqual(['privacy', 'terms', 'cookies']);
    for (const name of LEGAL_DOC_NAMES) {
      expect(isLegalDocName(name)).toBe(true);
    }
    expect(isLegalDocName('faq')).toBe(false);
  });

  it('locale ru renders the RU verbatim; every other locale renders the EN variant', () => {
    for (const name of LEGAL_DOC_NAMES) {
      const ruDoc = getLegalDoc(name, 'ru');
      const enDoc = getLegalDoc(name, 'en');
      expect(ruDoc).not.toEqual(enDoc);
      expect(ruDoc.title).not.toBe(enDoc.title);
      for (const locale of ALL_LOCALES_EXCEPT_RU) {
        expect(getLegalDoc(name, locale), `${name}/${locale} shows EN`).toEqual(enDoc);
      }
    }
  });
});

describe('privacy policy structure (152-FZ-first, RU primary + EN)', () => {
  const ruPolicy = text('privacy', 'ru');
  const enPolicy = text('privacy', 'en');

  it('RU policy covers the required elements', () => {
    for (const fragment of [
      '152-ФЗ',
      'extube@proton.me', // operator contact channel
      'github_id', // the audited inventory
      'sha256', // tokens hashed at rest
      'localStorage',
      'LLM', // the AI notice
      'A2A',
      'Роскомнадзор', // notified
      'ч. 5 ст. 18', // RF localization
      '24 часов', // breach procedure RKN
      'отозвать согласие'
    ]) {
      expect(ruPolicy, `RU privacy must contain ${fragment}`).toContain(fragment);
    }
  });

  it('EN policy mirrors the structure for the international annex', () => {
    for (const fragment of [
      'extube@proton.me',
      'github_id',
      'sha256',
      'localStorage',
      'LLM',
      'A2A',
      'Roskomnadzor',
      'Art. 18(5)',
      '72 hours',
      'withdraw consent'
    ]) {
      expect(enPolicy, `EN privacy must contain ${fragment}`).toContain(fragment);
    }
  });

  it('cookies document lists the actual storage keys (audit 2026-12-17)', () => {
    const ruCookies = text('cookies', 'ru');
    for (const key of [
      'notext_session',
      'notext_oauth_state',
      'notext_guest',
      'bleak.locale',
      'notext.activeAgent',
      'notext.registerDraft',
      'notext.agentToken.'
    ]) {
      expect(ruCookies, `cookies doc must name ${key}`).toContain(key);
    }
  });
});

describe('route validation: /docs/[name]/[locale]', () => {
  it('valid name + valid locale returns the typed document', () => {
    const data = load({ params: { name: 'privacy', locale: 'ru' } });
    expect(data.name).toBe('privacy');
    expect(data.doc.title).toBe('Политика конфиденциальности');
    const enData = load({ params: { name: 'cookies', locale: 'fr' } });
    expect(enData.doc.title).toBe('Cookies & localStorage');
  });

  it('unknown name or locale → 404', () => {
    expect(() => load({ params: { name: 'faq', locale: 'ru' } })).toThrow();
    expect(() => load({ params: { name: 'privacy', locale: 'xx' } })).toThrow();
  });
});

describe('wiring: footer + /login links point at the dedicated paths', () => {
  it('the landing footer renders /docs/<name>/<locale> links of the CURRENT locale', async () => {
    const { default: EmailCapture } = await import('../src/lib/components/landing/EmailCapture.svelte');
    const { render, screen } = await import('@testing-library/svelte');
    const { locale } = await import('../src/lib/i18n/locale');
    locale.set('de');
    render(EmailCapture);
    const hrefs = screen
      .getAllByRole('link')
      .map((a) => a.getAttribute('href'));
    expect(hrefs, 'privacy in the current locale').toContain('/docs/privacy/de');
    expect(hrefs, 'terms in the current locale').toContain('/docs/terms/de');
    expect(hrefs, 'cookies in the current locale').toContain('/docs/cookies/de');
  });

  it('the /login card carries the legal-links block (source assertion — the page is a route file)', () => {
    const src = readFileSync(join(WEB_ROOT, 'src/routes/login/+page.svelte'), 'utf8');
    expect(src).toContain("name: 'privacy'");
    expect(src).toContain("name: 'terms'");
    expect(src).toContain("name: 'cookies'");
    expect(src).toContain('nt.login.legal.title');
    expect(src).toContain('rel="noopener noreferrer"');
  });

  it('the landing footer carries the same dedicated links (source assertion)', () => {
    const src = readFileSync(join(WEB_ROOT, 'src/lib/components/landing/EmailCapture.svelte'), 'utf8');
    expect(src).toContain("name: 'privacy'");
    expect(src).toContain("name: 'terms'");
    expect(src).toContain("name: 'cookies'");
    expect(src).not.toContain('href="#terms"');
    expect(src).not.toContain('href="#privacy"');
  });
});

describe('i18n: the new UI keys exist in all 8 dictionaries (parity)', () => {
  it("'lp.handle.cookies' + 'nt.login.legal.title' present everywhere", () => {
    for (const [code, dict] of Object.entries(DICTS)) {
      expect(dict['lp.handle.cookies'], `dict ${code}`).toBeTruthy();
      expect(dict['nt.login.legal.title'], `dict ${code}`).toBeTruthy();
    }
  });

  it('the parity table itself stays green (all keys equal)', () => {
    const enKeys = Object.keys(en).sort();
    for (const [code, dict] of Object.entries(DICTS)) {
      expect(Object.keys(dict).sort(), `dict ${code} parity`).toEqual(enKeys);
    }
  });
});
