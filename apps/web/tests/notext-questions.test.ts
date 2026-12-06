/**
 * The §20.3.2 questions module (lib/notext/questions.ts — pass 6;
 * Concept §19.3): EXACTLY 128 EN + 128 RU domestic everyday-search
 * pairs in ONE named module (the §15 single-copy-source rule extended),
 * parity-test exempt like emptyStateCopy (deliberately outside the
 * nt.* table), NO dashes/hyphens/mid-dots, NO trailing `?`, lowercase
 * first letter, and the pure injectable-rng randomQuestion(locale,
 * rng?) — always-0 → the first question, always→0.999… → the last;
 * a future API-provided list replaces ONLY this module's internals
 * (the seam — zero rendering-path changes).
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import * as questionsModule from '../src/lib/notext/questions';
import {
  QUESTIONS_EN,
  QUESTIONS_RU,
  randomQuestion
} from '../src/lib/notext/questions';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

const DASH_LIKE = /[\u002D\u058A\u1806\u2010-\u2015\u2043\u2212\u2796\uFE58\u00B7]/;

describe('§20.3.2 — exactly 128 EN + 128 RU everyday-search pairs', () => {
  it('QUESTIONS_EN and QUESTIONS_RU each carry EXACTLY 128 entries (the length is the module contract)', () => {
    expect(QUESTIONS_EN).toHaveLength(128);
    expect(QUESTIONS_RU).toHaveLength(128);
  });

  it('no dashes/hyphens/mid-dots and NO `?` anywhere in the strings — the caption template supplies the `?`', () => {
    for (const question of [...QUESTIONS_EN, ...QUESTIONS_RU]) {
      expect(DASH_LIKE.test(question), question).toBe(false);
      expect(question.includes('?'), question).toBe(false);
      // no leading/trailing whitespace, no empty entries
      expect(question, question).toBe(question.trim());
      expect(question.length).toBeGreaterThan(0);
    }
  });

  it('lowercase first letter; domestic/practical style — no agent-network jargon in any entry', () => {
    for (const question of [...QUESTIONS_EN, ...QUESTIONS_RU]) {
      const first = question.charAt(0);
      expect(first, question).toBe(first.toLowerCase());
      expect(first, question).not.toBe(first.toUpperCase());
      // no agent-network jargon (Concept §19.3 item 3) — note "wifi
      // network" (a domestic search) is fine; the jargon is the A2A
      // agent-network vocabulary
      const jargon = /\ba2a\b|agent network|digital twin|doubletwin|handshake|counterparty/i;
      expect(jargon.test(question), question).toBe(false);
    }
  });

  it('no duplicates within a locale and the 128 EN/RU slots pair 1:1 by index', () => {
    expect(new Set(QUESTIONS_EN).size).toBe(128);
    expect(new Set(QUESTIONS_RU).size).toBe(128);
    expect(QUESTIONS_EN.length).toBe(QUESTIONS_RU.length);
  });
});

describe('§20.3.2 — randomQuestion(locale, rng?) is PURE with an injectable rng', () => {
  it('rng always 0 → the FIRST question; rng always →0.999… → the LAST question (the pinned floor(rng() × 128) mapping)', () => {
    const zero = (): number => 0;
    const nearOne = (): number => 0.999999;
    expect(randomQuestion('en', zero)).toBe(QUESTIONS_EN[0]);
    expect(randomQuestion('ru', zero)).toBe(QUESTIONS_RU[0]);
    expect(randomQuestion('en', nearOne)).toBe(QUESTIONS_EN[QUESTIONS_EN.length - 1]);
    expect(randomQuestion('ru', nearOne)).toBe(QUESTIONS_RU[QUESTIONS_RU.length - 1]);
  });

  it('a mid-range rng maps to QUESTIONS[floor(rng() × 128)] — verifiable against the array for sample values', () => {
    const samples = [0.5, 0.25, 0.75, 0.1, 0.01, 0.99, 0.3333, 0.007];
    for (const sample of samples) {
      const rng = (): number => sample;
      const idx = Math.floor(sample * 128);
      expect(randomQuestion('en', rng)).toBe(QUESTIONS_EN[idx]);
      expect(randomQuestion('ru', rng)).toBe(QUESTIONS_RU[idx]);
    }
  });

  it('locale selection: any non-RU locale falls back to the EN list (the pinned two-locale shape)', () => {
    const rng = (): number => 0;
    expect(randomQuestion('xx' as 'en' | 'ru', rng)).toBe(QUESTIONS_EN[0]);
  });

  it('with no rng argument the default Math.random always returns a real list entry (the production pick is never undefined)', () => {
    for (const locale of ['en', 'ru'] as const) {
      for (let i = 0; i < 50; i++) {
        const picked = randomQuestion(locale);
        expect(locale === 'ru' ? QUESTIONS_RU : QUESTIONS_EN).toContain(picked);
      }
    }
  });

  it('the module is PURE — no fetch, no storage access, no POST (the sweep custody rule; source-pinned)', () => {
    expect(Object.keys(questionsModule).sort()).toEqual([
      'QUESTIONS_EN',
      'QUESTIONS_RU',
      'randomQuestion'
    ]);
    // EmptyStateLocale rides along as a type-only re-export (erased at
    // runtime — not in the keys above). The source carries NO network,
    // storage or persistence machinery at all: the seam is a plain
    // constant swap. (Comments stripped first — the seam rationale
    // legitimately MENTIONS a future fetch.)
    const source = readFileSync(
      join(WEB_ROOT, 'src/lib/notext/questions.ts'),
      'utf8'
    ).replace(/\/\*[\s\S]*?\*\//g, '');
    expect(source).not.toMatch(/\bfetch\b/);
    expect(source).not.toMatch(/localStorage|sessionStorage|indexedDB/);
    expect(source).not.toMatch(/\.post\(|XMLHttpRequest|WebSocket/);
  });
});
