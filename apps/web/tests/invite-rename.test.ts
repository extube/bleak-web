/**
 * §4.40.A A4 audit (tz16-01): the income → invite route rename left NO
 * traces. No file under `src/` or `tests/` contains the old route path
 * (`/income`) or the old param name (`income_code`) OUTSIDE the §2.9
 * income-rule identifiers (DESIGN rev. 3 §2.9, swagger "handshake
 * income"): the `hs.income_limit` i18n keys, the 403 state literals
 * (`'income'` / `'error-income'` / `incomeErrorText`), the verbatim
 * server text (`income must exceed outcome`) and the income-rule
 * comments around them. A line-based allowlist audit pins that down.
 *
 * This file itself is excluded from the scan: its own needle literals
 * (the forbidden strings under audit) would self-report. The
 * notifications surface (the §4.40.G parallel round) is excluded too —
 * its `incomeLimit`/`incomeText` props carry the §2.9 income-rule state
 * and belong to that task's own scope, not this rename sweep.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');
const SELF_SEGMENT = join('tests', 'invite-rename.test.ts');

/** Parallel-round surfaces NOT owned by tz16-01 (§4.40.G notifications —
 * their income mentions are §2.9 income-rule identifiers of that task). */
const PARALLEL_ROUND_PREFIXES = [
  join('src', 'routes', 'notifications') + sep,
  join('src', 'lib', 'components', 'notifications') + sep,
  join('src', 'lib', 'stores', 'notifications.ts'),
  join('tests', 'notifications-page.test.ts'),
  join('tests', 'notifications-store.test.ts'),
  join('tests', 'room-bell.test.ts')
];

/** Every file under the given root, as WEB_ROOT-relative paths. */
function walk(root: string): string[] {
  const out: string[] = [];
  const base = join(WEB_ROOT, root);
  const visit = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) visit(full);
      else out.push(relative(WEB_ROOT, full));
    }
  };
  visit(base);
  return out;
}

const FILES = [...walk('src'), ...walk('tests')]
  .filter((f) => !f.endsWith(SELF_SEGMENT))
  .filter((f) => !PARALLEL_ROUND_PREFIXES.some((p) => f.startsWith(p) || f === p));

/** A line whose "income" mentions are all §2.9 income-rule identifiers. */
const INCOME_RULE_LINE =
  /hs\.income_limit|income[- ]rule|error-income|income must exceed outcome|income>outcome|'income'|incomeErrorText|incomeLimit|incomeText|§2\.9 income/;

describe('§4.40.A A4 — the income → invite rename sweep left no traces', () => {
  it.each([
    ['/income', 'the renamed route path'],
    ['income_code', 'the renamed route param']
  ])('no file under src/ or tests/ contains %s (%s) outside the §2.9 income-rule identifiers', (needle) => {
    const hits: string[] = [];
    for (const file of FILES) {
      const lines = readFileSync(join(WEB_ROOT, file), 'utf8').split('\n');
      lines.forEach((line, i) => {
        if (line.includes(needle) && !INCOME_RULE_LINE.test(line)) {
          hits.push(`${file}:${i + 1}`);
        }
      });
    }
    expect(hits, hits.join('\n')).toEqual([]);
  });

  it('every remaining "income" mention under src/ or tests/ is a §2.9 income-rule identifier', () => {
    const hits: string[] = [];
    for (const file of FILES) {
      const lines = readFileSync(join(WEB_ROOT, file), 'utf8').split('\n');
      lines.forEach((line, i) => {
        if (line.includes('income') && !INCOME_RULE_LINE.test(line)) {
          hits.push(`${file}:${i + 1}: ${line.trim()}`);
        }
      });
    }
    expect(hits, hits.join('\n')).toEqual([]);
  });
});
