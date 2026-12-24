/**
 * highlight.ts — a ~60-line syntax highlighter for the docs portal.
 *
 * Scope is deliberately tiny: shell commands, JSON, YAML, TOML and JSONC
 * config snippets. Tokens: comments, strings, keywords, numbers — four
 * colors, no grammar files, no dependencies.
 *
 * Escape-by-construction: every emitted fragment (plain or tokenized) is
 * HTML-escaped first, so the output is safe to render with {@html} in
 * CodeTabs.svelte. Nothing here ever sees untrusted input — the code
 * strings are static content from docsData.ts.
 */

/** Token color classes (styled in CodeTabs.svelte). */
export type TokenClass = 'cmt' | 'str' | 'kw' | 'num';

/** Escape a fragment for HTML (first and last step of every emission). */
function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Keyword sets per language (matched with word boundaries). */
const KEYWORDS: Record<string, string[]> = {
  bash: [
    'brew', 'npx', 'npm', 'pi', 'curl', 'claude', 'hermes', 'openclaw',
    'a2a', 'install', 'add', 'restart', 'discover', 'send', 'get', 'reload'
  ],
  json: ['true', 'false', 'null'],
  jsonc: ['true', 'false', 'null'],
  yaml: ['true', 'false', 'null'],
  toml: ['true', 'false'],
  text: []
};

/**
 * Build the per-language scanner: comments differ (json has none, jsonc
 * uses //, the rest use #), strings are single/double quoted, keywords
 * and numbers are word-bounded. Returns the regex plus a map from
 * capture-group index to token class (group 0 = plain text).
 */
function scannerFor(lang: string): { re: RegExp; classes: (TokenClass | undefined)[] } {
  const cmt =
    lang === 'json' ? undefined : lang === 'jsonc' ? '\\/\\/[^\\n]*' : '#[^\\n]*';
  const parts: string[] = [];
  const classes: (TokenClass | undefined)[] = [undefined];
  if (cmt) {
    parts.push(`(${cmt})`);
    classes.push('cmt');
  }
  parts.push(`("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*')`);
  classes.push('str');
  const kw = KEYWORDS[lang] ?? KEYWORDS.text ?? [];
  if (kw.length) {
    parts.push(`\\b(${kw.join('|')})\\b`);
    classes.push('kw');
  }
  parts.push(`\\b(\\d+(?:\\.\\d+)?)\\b`);
  classes.push('num');
  return { re: new RegExp(parts.join('|'), 'g'), classes };
}

const SCANNERS = new Map<string, { re: RegExp; classes: (TokenClass | undefined)[] }>();

/** Memoized scanner per language (the docs use five, over and over). */
function scanner(lang: string) {
  let s = SCANNERS.get(lang);
  if (!s) {
    s = scannerFor(lang);
    SCANNERS.set(lang, s);
  }
  return s;
}

/**
 * Highlight one code string. Returns HTML with each line wrapped in a
 * `<span class="line">` (newline-separated) so CSS can number the lines.
 */
export function highlight(code: string, lang: string): string {
  const { re, classes } = scanner(lang);
  let out = '';
  let last = 0;
  for (let m = re.exec(code); m !== null; m = re.exec(code)) {
    out += esc(code.slice(last, m.index));
    // The first defined capture group tells which token class matched.
    let cls = 0;
    for (let i = 1; i < classes.length; i++) {
      if (m[i] !== undefined) {
        cls = i;
        break;
      }
    }
    out += `<span class="tok-${classes[cls]}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  out += esc(code.slice(last));
  // Per-line wrapper: empty lines keep a &nbsp; so the row has height.
  return out
    .split('\n')
    .map((l) => `<span class="line">${l || '&nbsp;'}</span>`)
    .join('\n');
}
