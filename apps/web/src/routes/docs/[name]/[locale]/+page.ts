import { error } from '@sveltejs/kit';
import { LOCALES } from '#lib/i18n/index';
import { getLegalDoc, isLegalDocName } from '#lib/legal/index';

/**
 * /docs/[name]/[locale] (task 246 — owner directive 2026-12-17: every
 * legal document lives at its OWN dedicated path). Validation: the name
 * must be one of the three documents, the locale one of the 8 site
 * locales — anything else is a 404 (no redirects that could mask a
 * mistyped document name).
 *
 * LANGUAGE RULE (owner directive 2026-12-17): the RU verbatim renders
 * for locale `ru`; every other locale renders the EN variant until
 * translations are ordered.
 */
export function load({ params }: { params: Record<string, string> }) {
  const name = params.name ?? '';
  const locale = params.locale ?? '';
  if (!isLegalDocName(name)) error(404, 'Unknown document');
  if (!LOCALES.some((l) => l === locale)) error(404, 'Unknown locale');
  return {
    name,
    locale,
    doc: getLegalDoc(name, locale)
  };
}
