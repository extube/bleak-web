/**
 * Minimal typed i18n for the 8 site locales (owner directive 2026-12-17):
 * en, ru, fr, de, es, pt, zh, ja — auto-detected from the BROWSER's
 * language settings. Hand-rolled on purpose: eight dictionaries, no
 * runtime deps — heavyweight i18n frameworks would dominate the bundle
 * budget. Dictionaries are complete (parity is CI-enforced per locale,
 * tests/i18n.test.ts); translate() still falls back to en, then the key.
 */
import type { MessageKey } from './en';
import { en } from './en';
import { ru } from './ru';
import { fr } from './fr';
import { de } from './de';
import { es } from './es';
import { pt } from './pt';
import { zh } from './zh';
import { ja } from './ja';

export type Locale = 'en' | 'ru' | 'fr' | 'de' | 'es' | 'pt' | 'zh' | 'ja';
export const LOCALES: Locale[] = ['en', 'ru', 'fr', 'de', 'es', 'pt', 'zh', 'ja'];
/** The fallback when the browser's languages match none of LOCALES. */
export const DEFAULT_LOCALE: Locale = 'en';

const dictionaries: Record<Locale, Record<MessageKey, string>> = {
  en,
  ru,
  fr,
  de,
  es,
  pt,
  zh,
  ja
};

const STORAGE_KEY = 'bleak.locale';
const HTML_LANG = 'lang';

const LOCALE_SET: ReadonlySet<string> = new Set(LOCALES);

export function messages(locale: Locale): Record<MessageKey, string> {
  return dictionaries[locale];
}

/** Translate with optional {placeholders}. Unknown keys fall back to the key. */
export function translate(locale: Locale, key: MessageKey, params?: Record<string, string>): string {
  const template = messages(locale)[key] ?? en[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => params[name] ?? match);
}

function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && LOCALE_SET.has(value);
}

/**
 * The locale detected from the BROWSER's language settings (owner
 * directive 2026-12-17): navigator.languages in order of preference,
 * base-tag matching — 'pt-BR' → 'pt', 'zh-TW' → 'zh', 'fr-CA' → 'fr'.
 * No match → DEFAULT_LOCALE.
 */
export function detectLocale(): Locale {
  let tags: readonly string[] = [];
  if (typeof navigator !== 'undefined') {
    if (Array.isArray(navigator.languages) && navigator.languages.length > 0) {
      tags = navigator.languages;
    } else if (navigator.language) {
      tags = [navigator.language];
    }
  }
  for (const tag of tags) {
    const base = tag.toLowerCase().split('-')[0];
    if (base !== undefined && LOCALE_SET.has(base)) return base as Locale;
  }
  return DEFAULT_LOCALE;
}

/**
 * Preferred locale: the persisted MANUAL choice first (a pre-2026-12-17
 * visitor's EN/RU switch, or the legacy /landing-old control), else the
 * browser-detected locale.
 */
export function storedLocale(): Locale {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (isLocale(value)) return value;
  } catch {
    /* storage unavailable (private mode) — detect */
  }
  return detectLocale();
}

export function persistLocale(locale: Locale): void {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    /* ignore */
  }
}

export function applyDocumentLang(locale: Locale): void {
  document.documentElement.setAttribute(HTML_LANG, locale);
}

export { en, ru, fr, de, es, pt, zh, ja };
export type { MessageKey };
