/**
 * Legal documents (compliance P0, task 246 — owner directives
 * 2026-12-17): three documents (privacy / terms / cookies), each at its
 * OWN dedicated route `docs/<name>/<locale>`. Content is typed data —
 * NOT i18n dictionary keys (long-form legal text would blow up the
 * MessageKey parity table); the route layer renders the blocks
 * generically.
 *
 * LANGUAGE RULE (owner directive 2026-12-17): locale `ru` gets the RU
 * verbatim (owner-approved wording); EVERY other locale renders the EN
 * variant until real translations are ordered — no machine translation
 * shipped.
 */

/** One content block of a legal document. */
export type LegalBlock =
  | { kind: 'h2'; text: string }
  | { kind: 'p'; text: string }
  | { kind: 'list'; items: string[] };

/** A full legal document variant. */
export type LegalDoc = {
  title: string;
  /** The «действует с» / effective date, shown under the title. */
  effective: string;
  blocks: readonly LegalBlock[];
};
