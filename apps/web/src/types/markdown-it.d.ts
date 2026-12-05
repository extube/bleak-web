/**
 * Minimal type declaration for `markdown-it` (DESIGN §17.6 — the ONE
 * authorized new runtime dependency, architect consult 71a7dbe1).
 *
 * markdown-it v14 ships NO bundled TypeScript types and adding
 * `@types/markdown-it` would be a second dependency outside the pinned
 * authorization (the task constraint: markdown-it ^14, NO other deps) —
 * so the module surface this app consumes is declared here, narrowly:
 * the constructor options, render, validateLink (the §17.6 override
 * hook), normalizeLink, utils.escapeHtml (the image-override helper)
 * and the renderer-rules table (the image override hook). Widening it
 * later is additive-only.
 */
declare module 'markdown-it' {
  export interface MarkdownItToken {
    tag: string;
    /** Rendered raw content (the image token carries the raw alt text). */
    content: string;
    /** Attribute pairs, e.g. [['src', 'https://…']] — null when absent. */
    attrs: Array<[string, string]> | null;
    children: MarkdownItToken[] | null;
    /** Read one attribute value (null when absent). */
    attrGet(name: string): string | null;
  }

  export interface MarkdownItRenderer {
    /** The renderer rule table, keyed by token type. */
    rules: {
      [name: string]:
        | ((
            tokens: MarkdownItToken[],
            idx: number,
            options: unknown,
            env: unknown,
            self: MarkdownItRenderer
          ) => string)
        | undefined;
    };
  }

  export interface MarkdownItOptions {
    html?: boolean;
    linkify?: boolean;
    breaks?: boolean;
    typographer?: boolean;
  }

  export default class MarkdownIt {
    constructor(options?: MarkdownItOptions);
    /** Render a markdown source string to HTML. */
    render(src: string, env?: unknown): string;
    /** The link-URL validator (markdown-it's own, overridable). */
    validateLink(url: string): boolean;
    /** markdown-it's URL normalizer (percent-encoding over the parsed URL). */
    normalizeLink(url: string): string;
    readonly utils: {
      escapeHtml(str: string): string;
    };
    readonly renderer: MarkdownItRenderer;
  }
}
