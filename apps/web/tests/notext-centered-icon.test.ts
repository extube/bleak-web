/**
 * UI23-04 / pass-10 task D (Concept §24.4–§24.5, DESIGN §23.4–§23.5):
 *
 * (1) CENTERED CONTENT PAGES — /harness/agents, /harness/settings and
 *     /record center their WHOLE page column (title + content) relative
 *     to the content area excluding the left panel: at ≥768px each
 *     page's `.page` carries `max-width: calc(var(--nt-page-content-max)
 *     + 2 * var(--nt-space-8))` + `margin-inline: auto`. UI24-02
 *     (Concept §26.5) amends §23.4: the three per-page caps (agents 720 /
 *     settings 640 / record 560, disclosed per §23.4) compose through
 *     ONE shared token — --nt-page-content-max: 720px in
 *     tokens-notext.css (the process design decision, disclosed in the
 *     amendment; chats excluded). Desktop-only — the rule lives
 *     inside the ≥768px media query and the base `.page` rule (mobile,
 *     §14.2.1) stays untouched. No vertical-space change (the §13.3.1
 *     pane-scroll + pass-2/5 margin pins stand; notext-shell.test.ts
 *     re-checks the padding pins).
 *
 * (2) SESSIONS IN-APP ICON → the favicon's pixel agent — the three
 *     GradientLogo occurrences (AgentHeader's both branches,
 *     MessageTurn's agent-turn avatar) render the agent.png artwork
 *     (`<img src={agentIcon} … />` — the 2026-12-10 mascot swap,
 *     decorative by construction; no plate); the avatar's gradient-disc
 *     styling (border-radius 50% + the purple box-shadow ring) is gone.
 *     NOT occurrences (stays): the empty-state's default agent.png
 *     figure, GradientLogo on /login, the GradientLogo component file.
 *
 * Source-level assertions — happy-dom resolves no component CSS (the
 * mascot.test.ts / kit.test.ts pattern).
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');
const SRC_ROOT = join(WEB_ROOT, 'src');

function source(relativePath: string): string {
  return readFileSync(join(WEB_ROOT, relativePath), 'utf8');
}

const AGENTS_PAGE = 'src/routes/profile/agent/+page.svelte';
const SETTINGS_PAGE = 'src/routes/profile/+page.svelte';
const SETTINGS_VIEW = 'src/lib/components/notext/settings/SettingsView.svelte';
const RECORD_PAGE = 'src/routes/record/+page.svelte';
const AGENT_HEADER = 'src/lib/components/notext/sessions/AgentHeader.svelte';
const MESSAGE_TURN = 'src/lib/components/notext/sessions/MessageTurn.svelte';

/** The body of the first `@media (min-width: 768px) { … }` block. */
function desktopBlock(src: string, file: string): string {
  const start = src.indexOf('@media (min-width: 768px)');
  expect(start, `no ≥768px media block in ${file}`).toBeGreaterThan(-1);
  const open = src.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') {
      depth--;
      if (depth === 0) return src.slice(open + 1, i);
    }
  }
  return '';
}

/** The `.page {…}` rule inside a CSS fragment (source order). */
function pageRule(fragment: string): string {
  const match = /\.page\s*\{([^}]*)\}/.exec(fragment);
  expect(match, 'no .page rule in the fragment').not.toBeNull();
  return match![1] ?? '';
}

/** The FIRST `.selector {…}` rule of the whole source (declaration body). */
function firstBlock(src: string, selector: string): string {
  const match = new RegExp(`${selector.replace('.', '\\.')}\\s*\\{([^}]*)\\}`).exec(src);
  expect(match, `no ${selector} rule`).not.toBeNull();
  return match![1] ?? '';
}

/** The FIRST `.page {…}` rule of the whole source — the base (mobile,
 * §14.2.1) declaration block, wherever the media block sits. */
function basePageRule(src: string): string {
  const match = /(^|\n)\s*\.page\s*\{([^}]*)\}/.exec(src);
  expect(match, 'no base .page rule').not.toBeNull();
  return match![2] ?? '';
}

describe('§23.4 + §26.5 — the three pages center their whole column through the ONE shared cap token at ≥768px (Concept §24.4/§26.5)', () => {
  it('the shared cap token exists with the pinned 720px value (UI24-02 §26.5 — tokens-notext.css, beside the --nt-space-* ladder; 720px per the owner directive 2026-12-24)', () => {
    expect(source('src/lib/components/notext/tokens-notext.css')).toMatch(
      /--nt-page-content-max:\s*720px/
    );
  });

  it.each([
    ['agents', AGENTS_PAGE],
    ['settings', SETTINGS_PAGE],
    ['record', RECORD_PAGE]
  ])('%s: the desktop .page rule composes the SHARED token formula + margin-inline auto (%s)', (_name, file) => {
    const src = source(file);
    const block = desktopBlock(src, file);
    const rule = pageRule(block);
    // the §26.5-pinned formula: the ONE token composes the cap on all
    // three pages (720px value pinned above; the §23.4 per-page caps
    // agents 720 / settings 640 / record 560 are superseded)
    expect(rule, `${file} max-width formula`).toMatch(
      /max-width:\s*calc\(var\(--nt-page-content-max\)\s*\+\s*2\s*\*\s*var\(--nt-space-8\)\)/
    );
    // no per-page literal cap survives the token (the ONE-width rule)
    expect(rule, `${file} carries no literal cap`).not.toMatch(
      /max-width:\s*calc\(\d+px\s*\+\s*2\s*\*\s*var\(--nt-space-8\)\)/
    );
    expect(rule, `${file} centering`).toMatch(/margin-inline:\s*auto/);
    // the §14.2.1 desktop padding is UNTOUCHED inside the same rule (the
    // 64px side padding stays INSIDE the cap)
    expect(rule, `${file} §14.2.1 desktop padding stands`).toMatch(
      /padding:\s*var\(--nt-space-6\)\s*var\(--nt-space-8\)/
    );
  });

  it.each([
    ['agents', AGENTS_PAGE],
    ['settings', SETTINGS_PAGE],
    ['record', RECORD_PAGE]
  ])('%s: mobile is untouched — the base .page rule stays the §14.2.1 16px block with NO centering', (_name, file) => {
    const src = source(file);
    const base = basePageRule(src);
    expect(base, `${file} base padding (§14.2.1)`).toMatch(/padding:\s*var\(--nt-space-4\);/);
    expect(base, `${file} no base centering`).not.toMatch(/margin-inline/);
    expect(base, `${file} no base cap`).not.toMatch(/max-width/);
  });

  // --- §26.5 completion (owner directive 2026-12-09): the SAME BLOCK
  // --- width on the computer — the inner caps are retired ---------------

  it('the inner block caps are RETIRED: SettingsView .settings and record .register carry NO max-width (the blocks fill the shared 720px column — same width as the agents blocks)', () => {
    const settings = source(SETTINGS_VIEW);
    const settingsRule = firstBlock(settings, '.settings');
    expect(settingsRule, 'settings: no inner cap').not.toMatch(/max-width/);
    expect(settingsRule, 'settings: fills the column').toMatch(/width:\s*100%/);

    const record = source(RECORD_PAGE);
    const registerRule = firstBlock(record, '.register');
    expect(registerRule, 'record: no inner cap').not.toMatch(/max-width/);
    expect(registerRule, 'record: fills the column').toMatch(/width:\s*100%/);
  });

  it('centering exists on EXACTLY the three pages — no other .page rule anywhere in src carries margin-inline (the §23.4 sweep pin)', () => {    const walk = (dir: string): string[] => {
      const out: string[] = [];
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) out.push(...walk(full));
        else if (entry.endsWith('.svelte')) out.push(full);
      }
      return out;
    };
    const svelteFiles = walk(SRC_ROOT);
    const centered = svelteFiles.filter((f) => {
      const src = readFileSync(f, 'utf8');
      // any .page rule (base or media-scoped) carrying margin-inline
      return /\.page\s*\{[^}]*margin-inline:\s*auto/.test(src);
    }).map((f) => relative(WEB_ROOT, f).split(sep).join('/'));
    expect(centered.sort()).toEqual([
      // the /docs page left the centered-column list (owner round
      // 2026-12-22): the docs portal is a sidebar layout, not a centered
      // content column — no .page centering rule there anymore.
      'src/routes/profile/+page.svelte',
      'src/routes/profile/account/+page.svelte',
      'src/routes/profile/account/agent/[id]/contacts/+page.svelte',
      'src/routes/profile/account/agent/[id]/md/+page.svelte',
      'src/routes/profile/account/agent/[id]/name/+page.svelte',
      'src/routes/profile/account/more/+page.svelte',
      'src/routes/profile/account/passkeys/+page.svelte',
      'src/routes/profile/account/tokens/+page.svelte',
      'src/routes/profile/agent/+page.svelte',
      'src/routes/profile/data/+page.svelte',
      'src/routes/profile/help/+page.svelte',
      'src/routes/profile/help/faq/+page.svelte',
      'src/routes/profile/share/+page.svelte',
      'src/routes/record/+page.svelte'
    ]);
  });
});

describe('§23.5 — the Sessions in-app icon is the favicon\u2019s pixel agent (Concept §24.5)', () => {
  it('AgentHeader: BOTH branches render the agent.png avatar and the GradientLogo import is gone', () => {
    const src = source(AGENT_HEADER);
    // exactly two mounts — the link branch and the plain (url-less) branch
    expect(src.match(/<img src=\{agentIcon\} alt="" width="20" height="20" \/>/g)).toHaveLength(2);
    expect(src, 'GradientLogo left AgentHeader').not.toMatch(/GradientLogo/);
    // the 20px .icon span keeps its size/flex:none — only the component
    // inside changed (DESIGN §23.5)
    const iconRule = /(^|\n)\s*\.icon\s*\{([^}]*)\}/.exec(src)?.[2] ?? '';
    expect(iconRule).toMatch(/flex:\s*none/);
    // decorative by construction — no label prop on either mount
    expect(src).not.toMatch(/agentIcon[^>]*label/);
  });

  it('MessageTurn: the agent-turn avatar renders the agent.png avatar; the gradient-disc styling is GONE', () => {
    const src = source(MESSAGE_TURN);
    expect(src).toMatch(/<img src=\{agentIcon\} alt="" width="20" height="20" \/>/);
    expect(src, 'GradientLogo left MessageTurn').not.toMatch(/GradientLogo/);
    // the .agent .avatar rule keeps flex:none + margin-top:2px (the row
    // geometry is unchanged) and drops the disc-only radius + purple ring
    const avatarRule = /(^|\n)\s*\.agent \.avatar\s*\{([^}]*)\}/.exec(src)?.[2] ?? '';
    expect(avatarRule).toMatch(/flex:\s*none/);
    expect(avatarRule).toMatch(/margin-top:\s*2px/);
    expect(avatarRule, 'border-radius 50% removed (§23.5)').not.toMatch(/border-radius/);
    expect(avatarRule, 'the purple box-shadow ring removed (§23.5)').not.toMatch(/box-shadow/);
    expect(src, '--accent-purple left the component').not.toMatch(/--accent-purple/);
    // the §18.5b mobile hide is untouched
    const mobile = src.indexOf('@media (max-width: 767px)');
    expect(src.slice(mobile)).toMatch(/\.agent \.avatar\s*\{[^}]*display:\s*none/);
  });

  it('the §23.5 sweep pin: GradientLogo has ZERO occurrences under the sessions components and the harness routes (the pixel agent is the only in-app icon)', () => {
    const walk = (dir: string): string[] => {
      const out: string[] = [];
      for (const entry of readdirSync(dir)) {
        const full = join(dir, entry);
        if (statSync(full).isDirectory()) out.push(...walk(full));
        else if (entry.endsWith('.svelte') || entry.endsWith('.ts')) out.push(full);
      }
      return out;
    };
    const surfaces = [
      join(SRC_ROOT, 'lib', 'components', 'notext', 'sessions'),
      join(SRC_ROOT, 'routes', 'harness')
    ];
    for (const root of surfaces) {
      const offenders = walk(root)
        .filter((f) => /GradientLogo/.test(readFileSync(f, 'utf8')))
        .map((f) => relative(WEB_ROOT, f).split(sep).join('/'));
      expect(offenders, `GradientLogo under ${relative(SRC_ROOT, root)}`).toEqual([]);
    }
  });

  it('NOT occurrences (stays): /login no longer renders the GradientLogo (2026-12-18 restyle — borderless, no icon) and the empty-state keeps its default agent.png figure', () => {
    // /login: the logo import AND usage are gone (the owner restyle)
    expect(source('src/routes/login/+page.svelte')).not.toMatch(/GradientLogo/);
    // the GradientLogo component file itself stays in the kit (pinned by the kit suite)
    expect(source('src/lib/components/notext/kit/GradientLogo.svelte')).toMatch(/GradientLogo/);
    // the empty-state's default figure is agent.png (the 2026-12-10 swap)
    expect(source('src/lib/components/notext/sessions/ChatEmptyState.svelte')).toMatch(
      /<img class="empty-image" src=\{defaultAgent\}/
    );
  });
});
