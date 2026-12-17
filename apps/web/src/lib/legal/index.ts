/**
 * Legal documents registry (task 246): the three documents, their
 * names, and the locale → variant resolution.
 *
 * LANGUAGE RULE (owner directive 2026-12-17): locale `ru` → the RU
 * verbatim; EVERY other locale → the EN variant until translations are
 * ordered (no machine translation shipped).
 */
import { privacyRu, privacyEn } from './privacy';
import { termsRu, termsEn } from './terms';
import { cookiesRu, cookiesEn } from './cookies';
import type { LegalDoc } from './types';

export type { LegalDoc } from './types';

export const LEGAL_DOC_NAMES = ['privacy', 'terms', 'cookies'] as const;
export type LegalDocName = (typeof LEGAL_DOC_NAMES)[number];

export function isLegalDocName(value: string): value is LegalDocName {
  return (LEGAL_DOC_NAMES as readonly string[]).includes(value);
}

/** The content for a document name + route locale (ru → RU, else EN). */
export function getLegalDoc(name: LegalDocName, locale: string): LegalDoc {
  if (name === 'privacy') return locale === 'ru' ? privacyRu : privacyEn;
  if (name === 'terms') return locale === 'ru' ? termsRu : termsEn;
  return locale === 'ru' ? cookiesRu : cookiesEn;
}
