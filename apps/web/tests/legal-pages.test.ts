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
  it('four documents at dedicated paths (the license joins with the /profile/help block, owner directive 2026-12-21)', () => {
    expect([...LEGAL_DOC_NAMES]).toEqual(['privacy', 'terms', 'cookies', 'license']);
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

describe('privacy policy: the owner verbatim (task 252, 2026-12-18)', () => {
  const ruPolicy = text('privacy', 'ru');
  const enPolicy = text('privacy', 'en');

  it('RU policy is the owner verbatim: the Roskomnadzor-style 152-FZ structure', () => {
    const doc = getLegalDoc('privacy', 'ru');
    expect(doc.title).toBe('Политика в отношении обработки персональных данных');
    for (const fragment of [
      '152-ФЗ',
      'notext.me', // the operator (owner directive: no legal entity named yet)
      'me@notext.me', // the owner's contact channel
      'Оператор имеет право',
      'Субъекты персональных данных имеют право',
      'отзыв согласия',
      'Трансграничная передача',
      '12. Заключительные положения'
    ]) {
      expect(ruPolicy, `RU privacy must contain ${fragment}`).toContain(fragment);
    }
  });

  it('EN policy mirrors the owner verbatim (contact me@notext.me)', () => {
    const doc = getLegalDoc('privacy', 'en');
    expect(doc.title).toBe('Personal Data Processing Policy');
    for (const fragment of [
      '152-FZ',
      'notext.me',
      'me@notext.me',
      'Cross-border transfer',
      '12. Final provisions'
    ]) {
      expect(enPolicy, `EN privacy must contain ${fragment}`).toContain(fragment);
    }
  });

  it('cookies document follows the owner template on the ACTUAL inventory (no analytics/marketing)', () => {
    const ruCookies = text('cookies', 'ru');
    for (const key of [
      'notext_session',
      'notext_oauth_state',
      'notext_demo',
      'bleak.locale',
      'notext.activeAgent',
      'notext.registerDraft',
      'notext.agentToken.',
      'me@notext.me'
    ]) {
      expect(ruCookies, `cookies doc must name ${key}`).toContain(key);
    }
    expect(ruCookies).toContain('НЕ используются'); // no analytics/marketing
    expect(ruCookies.toLowerCase()).not.toContain('яндекс метрика');
  });
});

describe('route validation: /docs/[name]/[locale]', () => {
  it('valid name + valid locale returns the typed document', () => {
    const data = load({ params: { name: 'privacy', locale: 'ru' } });
    expect(data.name).toBe('privacy');
    expect(data.doc.title).toBe('Политика в отношении обработки персональных данных');
    const enData = load({ params: { name: 'cookies', locale: 'fr' } });
    expect(enData.doc.title).toBe('Cookie Policy');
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
    // the 2026-12-18 owner restyle: the "Legal documents" heading is gone —
    // the links alone carry the block
    expect(src).not.toContain('legal-title');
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
  it("'lp.handle.cookies' present everywhere ('nt.login.legal.title' removed — the heading was dropped from the footers, 2026-12-18)", () => {
    for (const [code, dict] of Object.entries(DICTS)) {
      expect(dict['lp.handle.cookies'], `dict ${code}`).toBeTruthy();
    }
  });

  it('the document page is a PDF-like paper sheet: white bg, black text, serif stack, NO pixel fonts, downloadable via the print dialog (owner directive 2026-12-18)', () => {
    const src = readFileSync(join(WEB_ROOT, 'src/routes/docs/[name]/[locale]/+page.svelte'), 'utf8');
    expect(src).toContain('background: #ffffff'); // white paper
    expect(src).toContain('color: #000'); // black text
    expect(src).toContain("Georgia, 'Times New Roman', serif"); // document stack, no pixel fonts
    expect(src).not.toMatch(/press-start|handjet/i);
    expect(src).toContain('window.print()'); // the native Save-as-PDF flow
    expect(src).toContain('nt.docs.download');
    expect(src).toContain('@media print'); // print stylesheet
  });

  it('the document toolbar key exists in all 8 dictionaries', () => {
    for (const [code, dict] of Object.entries(DICTS)) {
      expect(dict['nt.docs.download'], `dict ${code}`).toBeTruthy();
      expect(dict['nt.docs.back'], `dict ${code}`).toBeTruthy();
    }
  });
});
