/**
 * lib/notext/markdown.ts (DESIGN §17.6, Concept §16.4.4): the chat
 * Markdown renderer — agent replies AND displayed user messages render
 * Markdown; the chat input stays plain text (Composer untouched) and
 * copy actions take the raw source, never the rendered HTML.
 *
 * The renderer is the ONE authorized new runtime dependency: markdown-it
 * ^14 (the process authorized it under the press-start-2p precedent,
 * architect consult 71a7dbe1 — recorded in DESIGN §17.6). Nothing else is
 * authorized — no additional package: `html: false` gives
 * escape-by-construction, plus the two pinned overrides below
 * (validateLink + the image renderer).
 *
 * Safety posture (DESIGN §17.6, a HARD acceptance criterion):
 * - `html: false` — raw HTML in the source renders ESCAPED (visible
 *   text), never executes; script/img/iframe/svg/style payloads become
 *   text.
 * - `validateLink` override — ONLY `http:`, `https:`, `mailto:` and
 *   relative URLs are allowed; `javascript:` / `vbscript:` / `file:` /
 *   `data:` are blocked. markdown-it normalizes the link destination
 *   (entities decoded, control characters break the destination parse)
 *   BEFORE this check runs, so obfuscated schemes arrive normalized and
 *   are covered here.
 * - image renderer override — image markdown renders as its ALT TEXT
 *   (plain text; a link when the URL is meaningful) — NO <img> element,
 *   no remote fetch, ever.
 * - no `target="_blank"` anywhere (markdown-it's default link rendering
 *   is same-tab; no rel machinery is added).
 *
 * Rendering notes (§17.6): `breaks: true` REPLACES the removed
 * white-space: pre-wrap on the .md container — a single \n renders as a
 * line break, a blank line starts a new paragraph (the deliberate style
 * delta is documented in MessageTurn.svelte).
 *
 * A module-level singleton configured once; imported ONLY by
 * MessageTurn (stays inside the /harness chunk, §17.6).
 */
import MarkdownIt from 'markdown-it';

const md = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: true,
  typographer: false
});

/* §17.6 validateLink override — http/https/mailto + relative ONLY. */
md.validateLink = (url: string): boolean => {
  // The destination markdown-it hands over is already normalized
  // (entities decoded; control characters end the destination parse), so
  // the check runs on the real scheme, case-insensitively.
  const str = url.trim().toLowerCase();
  const colon = str.indexOf(':');
  if (colon === -1) return true; // relative URL — no scheme at all
  // A colon after a path/query/fragment boundary or inside the host part
  // (`/x:y`, `?a=b:c`, `user@host:22`) is not a scheme separator.
  if (/[/@?#[\]]/.test(str.slice(0, colon))) return true;
  return /^(https?|mailto):$/.test(str.slice(0, colon + 1));
};

/* §17.6 image renderer override — alt text as plain text (a link when
 * the URL is meaningful); NO <img>, no remote fetch, ever. */
md.renderer.rules.image = (tokens, idx) => {
  const token = tokens[idx];
  const alt = token?.content ?? '';
  const esc = md.utils.escapeHtml;
  const src = token?.attrGet('src') ?? '';
  if (src !== '' && md.validateLink(src)) {
    // a meaningful, allowed URL → the alt text becomes a link to it
    return `<a href="${esc(src)}">${esc(alt)}</a>`;
  }
  return esc(alt);
};

/** Render a chat turn's raw markdown source to safe HTML. */
export function renderMarkdown(src: string): string {
  return md.render(src);
}
