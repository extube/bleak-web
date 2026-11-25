/**
 * Contact parsing (DESIGN §4.39.F, TZ15-03) — THE single detector source
 * for the transcript: phones, emails and @nicknames (with optional
 * `tg:` / `inst:` / `signal:` prefixes) detected in contact-bubble card
 * content AND ordinary agent messages, with the action mapping of the
 * owner rulings 1 + 3 (§4.39.F-4) and the strongest-kind priority chain
 * behind the side action icon (§4.39.F-3).
 *
 * Frontend-only regex/heuristics — no dependencies, no DOM. Every parse
 * path is try/catch-guarded: a malformed candidate (an unbalanced `@`,
 * an over-long token, unexpected input) renders PLAIN — an empty match
 * list, never a thrown error, never a console noise — so a broken
 * candidate can never crash a bubble (§4.39.J criterion 7). No text
 * rewriting: `parseSegments` returns the original text split into
 * segments; matches are wrapped by the caller, the text nodes stay
 * verbatim (§4.39.F-1).
 *
 * The exported API is also TZ15-04's chat-list classifier surface
 * (§10.4.4): `parseContacts` + `strongestKind` classify a record's
 * content as phone / email / nickname-only.
 */

/** A detected contact kind (§4.39.F-1). */
export type ContactKind =
  | 'phone'
  | 'email'
  /** `tg:`-prefixed nickname */
  | 'nick-tg'
  /** `inst:`-prefixed nickname */
  | 'nick-inst'
  /** `signal:`-prefixed nickname */
  | 'nick-signal'
  /** bare `@`-token — a generic nickname (owner ruling 3: web search) */
  | 'nick';

/** One detected contact match — a half-open span `[start, end)` of the
 * source text plus its kind and mapped action (§4.39.F-4). */
export interface ContactMatch {
  start: number;
  end: number;
  /** The verbatim matched text (never rewritten). */
  text: string;
  kind: ContactKind;
  /** The mapped action: a `tel:` / `mailto:` scheme navigation or a web
   *  URL (which opens in a new context — `external`). */
  href: string;
  /** true → a web URL: open with target="_blank" rel="noopener noreferrer". */
  external: boolean;
}

/** One rendered piece of a parsed text: verbatim text, or the text of a
 * wrapped match. The concatenation of all segments equals the input. */
export interface ContactSegment {
  text: string;
  match: ContactMatch | null;
}

/** Strongest-kind priority (§4.39.F-3): phone > email > prefixed nick
 * (tg > inst > signal) > bare nick — lower is stronger. */
const KIND_PRIORITY: Readonly<Record<ContactKind, number>> = {
  phone: 0,
  email: 1,
  'nick-tg': 2,
  'nick-inst': 3,
  'nick-signal': 4,
  nick: 5
};

/**
 * Email (§4.39.F-1): `[^@\s]+@[^@\s]+\.[A-Za-z]{2,}` — verbatim.
 */
const EMAIL_RE = /[^@\s]+@[^@\s]+\.[A-Za-z]{2,}/g;

/**
 * Nickname (§4.39.F-1): an optional `tg:` / `inst:` / `signal:` prefix
 * (optionally space-separated from the token) followed by an `@`-token
 * `[A-Za-z0-9_]{3,32}`; bare `@`-tokens match too (kind = generic nick).
 * The lookbehind keeps the token from starting inside a word or another
 * address (no mid-email matches), and the {3,32} bound makes over-long
 * and too-short tokens fail to plain text.
 */
const NICK_RE = /(?<![A-Za-z0-9_])(?:(?:tg|inst|signal):\s*)?@[A-Za-z0-9_]{3,32}(?![A-Za-z0-9_])/g;

/**
 * Phone candidate (§4.39.F-1): a `+`/digit-leading run of digits with
 * optional spaces, dashes and parentheses (one leading `+` allowed).
 * The candidate is validated afterwards: the digit count must be 8..15
 * and the trailing separators are trimmed — anything else stays plain.
 */
const PHONE_CANDIDATE_RE = /\+?\d[\d\s\-()]*/g;

const PHONE_MIN_DIGITS = 8;
const PHONE_MAX_DIGITS = 15;

/** Digit count of a phone candidate (separators stripped). */
function digitCount(raw: string): number {
  return raw.replace(/\D/g, '').length;
}

/** `tel:` action (§4.39.F-4): separators stripped, the leading `+` kept. */
function phoneHref(raw: string): string {
  const plus = raw.startsWith('+');
  return `tel:${plus ? '+' : ''}${raw.replace(/\D/g, '')}`;
}

/** The nickname itself: the prefix + `@` stripped off the matched text. */
function nickOf(raw: string): string {
  return raw.replace(/^(?:tg|inst|signal):\s*/, '').slice(1);
}

/** The mapped action per kind (§4.39.F-4, owner rulings 1 + 3). */
function actionFor(kind: ContactKind, raw: string): { href: string; external: boolean } {
  switch (kind) {
    case 'phone':
      return { href: phoneHref(raw), external: false };
    case 'email':
      return { href: `mailto:${raw}`, external: false };
    case 'nick-tg':
      return { href: `https://t.me/${nickOf(raw)}`, external: true };
    case 'nick-inst':
      return { href: `https://instagram.com/${nickOf(raw)}`, external: true };
    case 'nick-signal':
      return { href: `https://signal.me/#p/${nickOf(raw)}`, external: true };
    case 'nick':
    default:
      // bare nick → a DuckDuckGo web search for the nick (owner ruling 3)
      return {
        href: `https://duckduckgo.com/?q=${encodeURIComponent(nickOf(raw))}`,
        external: true
      };
  }
}

function toMatch(kind: ContactKind, raw: string, start: number): ContactMatch {
  const action = actionFor(kind, raw);
  return {
    start,
    end: start + raw.length,
    text: raw,
    kind,
    href: action.href,
    external: action.external
  };
}

function detectEmails(text: string): ContactMatch[] {
  const matches: ContactMatch[] = [];
  EMAIL_RE.lastIndex = 0;
  let found: RegExpExecArray | null;
  while ((found = EMAIL_RE.exec(text)) !== null) {
    if (found[0].length === 0) {
      EMAIL_RE.lastIndex += 1; // zero-width safety — never loop
      continue;
    }
    matches.push(toMatch('email', found[0], found.index));
  }
  return matches;
}

function detectNicks(text: string): ContactMatch[] {
  const matches: ContactMatch[] = [];
  NICK_RE.lastIndex = 0;
  let found: RegExpExecArray | null;
  while ((found = NICK_RE.exec(text)) !== null) {
    if (found[0].length === 0) {
      NICK_RE.lastIndex += 1; // zero-width safety — never loop
      continue;
    }
    const raw = found[0];
    const prefixed = /^(?:tg|inst|signal):/.test(raw);
    const kind: ContactKind = prefixed
      ? raw.startsWith('tg:')
        ? 'nick-tg'
        : raw.startsWith('inst:')
          ? 'nick-inst'
          : 'nick-signal'
      : 'nick';
    matches.push(toMatch(kind, raw, found.index));
  }
  return matches;
}

function detectPhones(text: string): ContactMatch[] {
  const matches: ContactMatch[] = [];
  PHONE_CANDIDATE_RE.lastIndex = 0;
  let found: RegExpExecArray | null;
  while ((found = PHONE_CANDIDATE_RE.exec(text)) !== null) {
    if (found[0].length === 0) {
      PHONE_CANDIDATE_RE.lastIndex += 1; // zero-width safety — never loop
      continue;
    }
    // Trim the trailing separators (the run may have swallowed a closing
    // paren or a space); the leading side never carries one.
    const raw = found[0].replace(/[\s\-()]+$/, '');
    const digits = digitCount(raw);
    if (digits < PHONE_MIN_DIGITS || digits > PHONE_MAX_DIGITS) continue;
    matches.push(toMatch('phone', raw, found.index));
  }
  return matches;
}

/**
 * Overlap resolution: a span fully contained in a longer one loses to
 * the outer span (an email keeps its inner `@token` and digit runs from
 * being mis-detected); remaining partial overlaps resolve by the
 * strongest-kind priority, then the longer span, then the earlier one.
 */
function resolveOverlaps(candidates: ContactMatch[]): ContactMatch[] {
  const notContained = candidates.filter(
    (candidate) =>
      !candidates.some(
        (other) =>
          other !== candidate &&
          other.start <= candidate.start &&
          other.end >= candidate.end &&
          other.end - other.start > candidate.end - candidate.start
      )
  );
  const sorted = [...notContained].sort(
    (a, b) =>
      KIND_PRIORITY[a.kind] - KIND_PRIORITY[b.kind] ||
      b.end - b.start - (a.end - a.start) ||
      a.start - b.start
  );
  const kept: ContactMatch[] = [];
  for (const candidate of sorted) {
    if (kept.some((keptMatch) => candidate.start < keptMatch.end && keptMatch.start < candidate.end)) {
      continue;
    }
    kept.push(candidate);
  }
  return kept.sort((a, b) => a.start - b.start);
}

/**
 * THE detector entry (§4.39.F-1): every kind, several matches per text
 * allowed, each independent. Guarded: any failure (malformed input,
 * regex engine edge) renders plain — an empty list, no console error.
 */
export function parseContacts(text: string): ContactMatch[] {
  try {
    if (typeof text !== 'string' || text.length === 0) return [];
    return resolveOverlaps([...detectPhones(text), ...detectEmails(text), ...detectNicks(text)]);
  } catch {
    return []; // malformed → plain text, never a crash (§4.39.J criterion 7)
  }
}

/**
 * The text split into render segments: verbatim text pieces with the
 * matches wrapped in between. The concatenation of all segment texts
 * equals the input exactly (no text rewriting — §4.39.F-1). Guarded.
 */
export function parseSegments(text: string): ContactSegment[] {
  try {
    if (typeof text !== 'string' || text.length === 0) return [];
    const segments: ContactSegment[] = [];
    let cursor = 0;
    for (const match of parseContacts(text)) {
      if (match.start > cursor) {
        segments.push({ text: text.slice(cursor, match.start), match: null });
      }
      segments.push({ text: match.text, match });
      cursor = match.end;
    }
    if (cursor < text.length) segments.push({ text: text.slice(cursor), match: null });
    return segments;
  } catch {
    return [{ text: String(text), match: null }];
  }
}

/** The strongest kind across matches (§4.39.F-3), or null with none. */
export function strongestKind(matches: readonly ContactMatch[]): ContactKind | null {
  let best: ContactKind | null = null;
  for (const match of matches) {
    if (best === null || KIND_PRIORITY[match.kind] < KIND_PRIORITY[best]) best = match.kind;
  }
  return best;
}

/** The match carrying the strongest kind (the side action's target). */
export function strongestMatch(matches: readonly ContactMatch[]): ContactMatch | null {
  let best: ContactMatch | null = null;
  for (const match of matches) {
    if (best === null || KIND_PRIORITY[match.kind] < KIND_PRIORITY[best.kind]) best = match;
  }
  return best;
}

/** The side action icon's glyph per kind (§4.39.F-3 + §4.39.F-5):
 * `phone` reuses the §4.15.A glyph, `email` is the new envelope, a
 * nickname (prefixed or bare) is the new `at` glyph. */
export function kindGlyph(kind: ContactKind): 'phone' | 'email' | 'at' {
  switch (kind) {
    case 'phone':
      return 'phone';
    case 'email':
      return 'email';
    default:
      return 'at';
  }
}

/** The contact-bubble header glyph per kind (§4.39.E-2): `phone` /
 * `email` / `bubble` — a nickname takes the reused `bubble` glyph. */
export function bubbleGlyph(kind: ContactKind): 'phone' | 'email' | 'bubble' {
  switch (kind) {
    case 'phone':
      return 'phone';
    case 'email':
      return 'email';
    default:
      return 'bubble';
  }
}
