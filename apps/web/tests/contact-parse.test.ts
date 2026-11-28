/** contactParse tests (DESIGN §4.39.F, TZ15-03): the SINGLE detector
 * source for the transcript — `it.each` tables per TZ §8.8 rule 6 over
 * {phone shapes (leading +, separators, the 8/15 digit bounds), email,
 * nick prefixes tg/inst/signal/bare, malformed → plain-render with no
 * console error, the strongest-kind priority chain} and the action map
 * (owner rulings 1 + 3), plus the no-text-rewriting segment contract
 * and the overlap resolution. Pure module — no DOM. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  bubbleGlyph,
  kindGlyph,
  parseContacts,
  parseSegments,
  strongestKind,
  type ContactKind,
  type ContactMatch
} from '../src/lib/transcript/contactParse';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('phone detector (§4.39.F-1: 8–15 digits, separators, one leading +)', () => {
  it.each([
    ['+79991234567', '+79991234567', 'tel:+79991234567'],
    ['+7 (999) 123-45-67', '+7 (999) 123-45-67', 'tel:+79991234567'],
    ['8-999-123-4567', '8-999-123-4567', 'tel:89991234567'],
    // the 8-digit lower bound
    ['звоните 12345678', '12345678', 'tel:12345678'],
    // the 15-digit upper bound
    ['123456789012345', '123456789012345', 'tel:123456789012345']
  ])('%s → phone match %s with the mapped tel: action', (text, matched, href) => {
    const matches = parseContacts(text);
    expect(matches).toHaveLength(1);
    expect(matches[0]?.kind).toBe('phone');
    expect(matches[0]?.href).toBe(href);
    expect(matches[0]?.external).toBe(false);
    expect(matches[0]?.text).toBe(matched);
  });

  it.each([
    // 7 digits — below the bound
    ['код 1234567'],
    // 16 digits — over-long
    ['1234567890123456'],
    // no digits at all
    ['+++ --- (((']
  ])('%s renders plain (no phone match)', (text) => {
    expect(parseContacts(text)).toEqual([]);
  });
});

describe('email detector (§4.39.F-1: [^@\\s]+@[^@\\s]+\\.[A-Za-z]{2,})', () => {
  it.each([
    ['me@example.com'],
    ['A.B_1@sub.domain.io'],
    ['почта: ivan+tag@host.ru']
  ])('%s → email match', (text) => {
    const matches = parseContacts(text);
    expect(matches).toHaveLength(1);
    expect(matches[0]?.kind).toBe('email');
    expect(matches[0]?.href).toBe(`mailto:${matches[0]?.text}`);
    expect(matches[0]?.external).toBe(false);
  });

  it('a bare domain-less word and a one-letter TLD stay plain', () => {
    expect(parseContacts('write me at me@host')).toEqual([]);
    expect(parseContacts('write me at me@host.c')).toEqual([]);
  });
});

describe('nickname detector (§4.39.F-1: optional tg:/inst:/signal: prefix + @token {3,32})', () => {
  it.each([
    ['tg: @ivan', 'nick-tg'],
    ['tg:@ivan', 'nick-tg'],
    ['inst: @petya', 'nick-inst'],
    ['signal: @lena', 'nick-signal'],
    ['напишите @nick_name', 'nick'],
    ['@abc', 'nick'],
    [`@${'x'.repeat(32)}`, 'nick']
  ])('%s → %s', (text, kind) => {
    const matches = parseContacts(text);
    expect(matches).toHaveLength(1);
    expect(matches[0]?.kind).toBe(kind as ContactKind);
    expect(matches[0]?.external).toBe(true);
  });

  it.each([
    // too short / too long tokens render plain
    ['@ab'],
    [`@${'x'.repeat(33)}`],
    // an unbalanced @ with no token renders plain
    ['hello @ world'],
    ['письмо кому-то @'],
    // the prefix must be the exact tg:/inst:/signal: form
    ['telegram: @me']
  ])('%s renders plain (no nickname match)', (text) => {
    expect(parseContacts(text)).toEqual([]);
  });
});

describe('malformed candidates render plain with no console error (§4.39.J criterion 7)', () => {
  it.each([
    ['unbalanced @ and stuff'],
    ['!!!@@@###'],
    ['@'],
    [' @  @  @ '],
    ['']
  ])('%s → no matches, no console.error, segments stay verbatim', (text) => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(parseContacts(text)).toEqual([]);
    const segments = parseSegments(text);
    expect(segments).toHaveLength(text.length === 0 ? 0 : 1);
    expect(segments[0]?.match ?? null).toBeNull();
    expect(segments.map((segment) => segment.text).join('')).toBe(text);
    expect(errorSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
  });
});

describe('strongest-kind priority chain (§4.39.F-3: phone > email > tg > inst > signal > nick)', () => {
  it.each([
    ['звони +79991234567, пиши me@example.com, лови tg: @a_name', 'phone'],
    ['me@example.com и @b_name', 'email'],
    ['tg: @a_name и @b_name', 'nick-tg'],
    ['inst: @a_name и signal: @b_name', 'nick-inst'],
    ['signal: @a_name и @b_name', 'nick-signal'],
    ['@a_name и @b_name', 'nick']
  ])('%s → strongest %s', (text, expected) => {
    expect(strongestKind(parseContacts(text))).toBe(expected as ContactKind);
  });

  it('strongestKind is null with no matches', () => {
    expect(strongestKind(parseContacts('просто текст'))).toBeNull();
  });
});

describe('action map (§4.39.F-4, owner rulings 1 + 3)', () => {
  it.each([
    ['phone', '+7 (999) 123-45-67', 'tel:+79991234567', false],
    ['email', 'me@example.com', 'mailto:me@example.com', false],
    ['nick-tg', 'tg: @ivan', 'https://t.me/ivan', true],
    ['nick-inst', 'inst: @petya', 'https://instagram.com/petya', true],
    ['nick-signal', 'signal: @lena', 'https://signal.me/#p/lena', true],
    ['nick', '@handle', 'https://duckduckgo.com/?q=handle', true]
  ])('%s %s → %s (external: %s)', (kind, text, href, external) => {
    const matches: ContactMatch[] = parseContacts(text);
    expect(matches).toHaveLength(1);
    expect(matches[0]?.kind).toBe(kind as ContactKind);
    expect(matches[0]?.href).toBe(href);
    expect(matches[0]?.external).toBe(external);
  });
});

describe('segments: no text rewriting (§4.39.F-1), matches wrapped independently', () => {
  it('the segment concatenation equals the input exactly', () => {
    const text = 'лови @ivan или me@example.com';
    const segments = parseSegments(text);
    expect(segments.map((segment) => segment.text).join('')).toBe(text);
    const wrapped = segments.filter((segment) => segment.match !== null);
    expect(wrapped.map((segment) => segment.match?.kind)).toEqual(['nick', 'email']);
  });

  it('several matches per message are each wrapped independently', () => {
    const segments = parseSegments('@ivan +7 (999) 123-45-67 @petya');
    const matches = segments.filter((segment) => segment.match !== null);
    expect(matches).toHaveLength(3);
    expect(matches[0]?.match?.kind).toBe('nick');
    expect(matches[1]?.match?.kind).toBe('phone');
    expect(matches[2]?.match?.kind).toBe('nick');
  });
});

describe('overlap resolution: the outer span wins over its inner candidates', () => {
  it('an email keeps its inner @token and digit runs from mis-firing', () => {
    const matches = parseContacts('me@example12345678.com');
    expect(matches).toHaveLength(1);
    expect(matches[0]?.kind).toBe('email');
    expect(matches[0]?.text).toBe('me@example12345678.com');
  });

  it('non-overlapping matches of different kinds coexist', () => {
    const matches = parseContacts('me@work.co @ivan');
    expect(matches.map((match) => match.kind)).toEqual(['email', 'nick']);
  });
});

describe('glyph mapping (§4.39.F-5 + §4.39.E-2)', () => {
  it.each([
    ['phone', 'phone', 'phone'],
    ['email', 'email', 'email'],
    ['nick-tg', 'at', 'bubble'],
    ['nick', 'at', 'bubble']
  ])('%s → side icon %s / bubble header %s', (kind, side, header) => {
    expect(kindGlyph(kind as ContactKind)).toBe(side);
    expect(bubbleGlyph(kind as ContactKind)).toBe(header);
  });
});
