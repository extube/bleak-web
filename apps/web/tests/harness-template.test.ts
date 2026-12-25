/**
 * /harness — the ask-dialogue template WITH THE REAL A2A INTERACTIONS
 * (2026-12-19: the /api chat surface is gone — the A2A private `ask`
 * skill): the template design (the keyboard-proven fixed surface) + the
 * ask machinery (stream-first, the ONE sync fallback, the context deep
 * link). Source pins only (happy-dom computes no layout); the owner's
 * device is the behavioral oracle.
 */
import { readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const WEB_ROOT = process.cwd().endsWith(`${sep}apps${sep}web`)
  ? process.cwd()
  : join(process.cwd(), 'apps/web');

const PAGE = 'src/routes/harness/+page.svelte';

const source = (p: string): string => readFileSync(join(WEB_ROOT, p), 'utf8');
const css = (src: string): string => src.replace(/\/\*[\s\S]*?\*\//g, '');

describe('/harness — the template with the real API interactions', () => {
  it('the keyboard-proof surface: the driver in the no-transform mode, the document height pinned, the autoscroll on resize', () => {
    const src = source(PAGE);
    expect(src).toMatch(/startAppHeight\(\{ panCompensation: false \}\)/);
    expect(src).toMatch(/html\.style\.height = 'var\(--app-height, 100dvh\)'/);
    expect(src).toMatch(/msg\.scrollTop = msg\.scrollHeight/);
    // the resize path lands two frames late (iOS's anchoring + the focus
    // adjustments settle after the layout change)
    expect(src).toMatch(/requestAnimationFrame\(\(\) => \{/);
    expect(src).toMatch(/overflow-anchor:\s*none/);
    const rule = css(src).match(/\.red\s*\{([^}]*)\}/)?.[1] ?? '';
    // NOT position:fixed — a fixed full-bleed element at the viewport's
    // top edge engages iOS 26 Safari's top-bar tint extension on SPA
    // re-entry (the chrome turns darker than the chat); absolute paints
    // identically (the page is unscrollable) without qualifying
    // (§SAFARI CHROME TINT, 2026-12-10)
    expect(rule).toMatch(/position:\s*absolute/);
    expect(rule).not.toMatch(/position:\s*fixed/);
    expect(rule).toMatch(/top:\s*var\(--app-top,\s*0px\)/);
    // §ABSOLUTE BOX (bug-record-5.mp4, 2026-12-11): the box is the
    // §CHAT VIEW MIRROR pair — top + height (--app-height, the exact
    // visible px) — NOT top + bottom: the absolute containing block
    // (the initial containing block) does NOT track the keyboard-shrunk
    // visible viewport on iOS, so the old bottom: --app-kb left the
    // surface short and collapsed .messages to a sliver
    expect(rule).toMatch(/height:\s*var\(--app-height,\s*100dvh\)/);
    expect(rule).not.toMatch(/bottom:/);
    expect(rule).toMatch(/background:\s*var\(--bg-canvas\)/);
    expect(rule).toMatch(/touch-action:\s*pan-y/);
  });

  it('the boot: init + the 2026-12-15 AUTO-DEMO (task 247: the consent gate precedes the demo POST) + the health probe split + initActiveAgent + the agent → loadSessions wiring — and NO 15s sessions Poller (owner directive 2026-12-20: the dialog list lives in the client-owned registry, the registry IS the store)', () => {
    const src = source(PAGE);
    expect(src).toMatch(/await initSession\(\)/);
    expect(src).toMatch(/hasCurrentConsent\(\)/);
    expect(src).toMatch(/demoLogin\(\)/);
    expect(src).toMatch(/'consent'/);
    expect(src).toMatch(/NotextNetworkError/);
    expect(src).toMatch(/initActiveAgent\(\)/);
    expect(src).not.toMatch(/new Poller/);
    expect(src).not.toMatch(/visibilitychange/);
    expect(src).toMatch(/setActiveAgent\(current\.id\)/);
    expect(src).toMatch(/void loadSessions\(\{ id: current\.id, slug: current\.slug \}\)/);
  });

  it('the states: boot / boot-error / sign-in (the /login?next=%2Fharness card) / A (the register card) / list-error / C', () => {
    const src = source(PAGE);
    expect(src).toMatch(/'boot-error'/);
    expect(src).toMatch(/'sign-in'/);
    expect(src).toMatch(/loginHref/);
    expect(src).toMatch(/encodeURIComponent\('\/harness'\)/);
    expect(src).toMatch(/registerRoute/);
    expect(src).toMatch(/'list-error'/);
  });

  it('the send: STREAM-FIRST with the ONE sync fallback — dialogStream (POST /a2a/{slug} message/stream, NO skill, the WHOLE prior transcript as metadata.history) + dialogSync, the module-scoped stream store, the client-generated fresh-dialog id, retry', () => {
    const src = source(PAGE);
    expect(src).toMatch(
      /notext\.dialogStream\(agentSlug, agentToken, message, history, contextId,/
    );
    expect(src).toMatch(/notext\.dialogSync\(agentSlug, agentToken, message, history, contextId\)/);
    expect(src).toMatch(/streamBegin\(\)/);
    expect(src).toMatch(/streamStart\(contextId\)/);
    expect(src).toMatch(/streamFinished\.set\(/);
    // the fresh dialog id is created CLIENT-SIDE (createDialog) and rides
    // the request as the contextId — the response's contextId confirms it
    expect(src).toMatch(/const dialogId = createDialog\(ref\)/);
    expect(src).toMatch(/deliver\(currentAgent\.slug, token, message, \[\], dialogId\)/);
    expect(src).toMatch(/page\.url\.pathname === '\/harness'/);
    // the LOCAL append happens FIRST, the reply is appended from the
    // response history; a failed send rolls the optimistic append back
    expect(src).toMatch(/appendMessage\(ref, contextId, \{ role: 'user', text: message, at: Date\.now\(\) \}\)/);
    expect(src).toMatch(/role: 'agent',\s*\n\s*text: outcome\.reply,/);
    expect(src).toMatch(/removeLastMessage\(ref, contextId, 'user'\)/);
  });

  it('the transcript: the LOCAL transcript store is the ONLY content source — getTranscript → AskMessage rows via buildTranscript, the user/agent turns via MessageTurn, the tool rows via ToolCallRow, the pending streaming bubble — NO tasks/list content fetch', () => {
    const src = source(PAGE);
    expect(src).toMatch(/import \{\s*\n\s*appendMessage,\s*\n\s*createDialog,\s*\n\s*getTranscript,\s*\n\s*removeLastMessage\s*\n\s*\} from '#lib\/notext\/dialogStore';/);
    expect(src).toMatch(/getTranscript\(ref, contextId\)/);
    expect(src).toMatch(/buildTranscript\(merged\)/);
    expect(src).not.toMatch(/notext\.listAskTasks/);
    expect(src).not.toMatch(/notext\.getAskTask/);
    expect(src).not.toMatch(/notext\.askStream|notext\.askSync/);
    expect(src).toMatch(/<MessageTurn kind="user" content=\{turn\.content\} \/>/);
    expect(src).toMatch(/<MessageTurn kind="agent" content=\{turn\.content\} \/>/);
    expect(src).toMatch(/<ToolCallRow\s+summary=\{call\.summary\}/);
    expect(src).toMatch(/fallbackRaw=\{turn\.raw\}/);
    expect(src).toMatch(/<MessageTurn kind="agent" content=\{pendingAgent\.text\} streaming \/>/);
    expect(src).toMatch(/<ThinkingIndicator label=\{pendingAgent\.label \?\? ''\} \/>/);
    expect(src).toMatch(/role="log"/);
  });

  it('the header is LIVE: the real agent name, the mode-composed link, the connection chip, the quota bar — NO sessions-history chips (owner directive 2026-12-10)', () => {
    const src = source(PAGE);
    expect(src).toMatch(/<AgentHeader\s+name=\{agentName\}/);
    expect(src).toMatch(/url=\{headerUrl\}/);
    expect(src).toMatch(/status=\{connection\}/);
    expect(src).toMatch(/\{quotaPercent\}/);
    expect(src).toMatch(/agentAddressUrl\(currentAgent\.slug, MODE\)/);
    // the chip row + its delete machinery are REMOVED (the delete
    // confirmation lives on in the 2026-12-10 left panel — not the header)
    expect(src).not.toMatch(/SessionChipRow|requestChipDelete/);
  });

  it('the LEFT PANEL (2026-12-10 owner request): the harness-shell-owned HarnessSidebar — desktop column, mobile drawer, the persisted pref, select/delete/logout wiring', () => {
    const src = source(PAGE);
    // the OLD harness panel: the page renders the shell's own
    // HarnessSidebar (nav + user chip + the shared SessionList rows)
    expect(src).toMatch(/import HarnessSidebar from '#lib\/components\/notext\/shell\/HarnessSidebar\.svelte';/);
    expect(src).toMatch(/<HarnessSidebar/);
    expect(src).toMatch(/user=\{\$session\?\.user \?\? null\}/);
    // NAV REFACTOR (owner directive 2026-12-21): the bottom-zone button is
    // the settings gear → /profile (the Log out button lives in the hub)
    expect(src).toMatch(/onsettings=\{goProfile\}/);
    expect(src).toMatch(/import ConfirmDialog from '#lib\/components\/notext\/kit\/ConfirmDialog\.svelte';/);
    // the agents/settings SHAPE (2026-12-10 round): .red is a flex ROW —
    // the panel is FULL HEIGHT at the LEFT of the header; the header row
    // (.chat-head) lives inside the chat column
    const redRule = css(src).match(/\.red\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(redRule).toMatch(/display:\s*flex/);
    expect(redRule).not.toMatch(/flex-direction:\s*column/);
    // the header row + messages live inside .chat (the pane column)
    expect(src).toMatch(/<HarnessSidebar[\s\S]*?class="chat">[\s\S]*?<div class="chat-head"/);
    const chatRule = css(src).match(/\.chat\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(chatRule).toMatch(/flex:\s*1/);
    expect(chatRule).toMatch(/flex-direction:\s*column/);
    // the scrim is INSIDE .red (round 2 fix): the drawer's z-index lives
    // in .red's stacking context — a sibling scrim would stack above the
    // drawer and swallow every tap
    expect(src).toMatch(/<div class="red nt-obsidian" bind:this=\{redEl\}>[\s\S]*class="scrim"[\s\S]*<\/div>\s*<ConfirmDialog/);
    // the drawer state + the SAME persisted preference as the harness shell
    expect(src).toMatch(/readSidebarPref\(\) !== 'closed'/);
    expect(src).toMatch(/writeSidebarPref\('(open|closed)'\)/);
    // desktop-only writes (mobile never writes the pref)
    expect(src).toMatch(/if \(isDesktop\(\)\) writeSidebarPref/);
    // the actions: select → ?chat=, new chat → the no-param view,
    // delete → ConfirmDialog (the harness confirm copy)
    expect(src).toMatch(/resolve\('\/harness'\)\}\??chat=/);
    expect(src).toMatch(/function requestDelete\(id: string\)/);
    expect(src).toMatch(/async function confirmDelete\(\)/);
    // the delete is the TOMBSTONE delete (registry + transcript —
    // permanent on this device; owner directive 2026-12-20)
    expect(src).toMatch(/deleteDialog\(\{ id: currentAgent\.id, slug: currentAgent\.slug \}, pending\.id\)/);
    expect(src).toMatch(/nt\.chat\.delete\.confirm\.title/);
    // the drawer a11y: Esc + the focus trap + the mobile scrim
    expect(src).toMatch(/function onPageKeydown\(event: KeyboardEvent\)/);
    expect(src).toMatch(/function trapTab\(event: KeyboardEvent\)/);
    expect(src).toMatch(/<svelte:window onkeydown=\{onPageKeydown\} \/>/);
    const scrim = css(src).match(/\.scrim\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(scrim).toMatch(/z-index:\s*30/);
    expect(scrim).toMatch(/display:\s*none/);
  });

  it('the NEW-CHAT INTRO (2026-12-10 owner request): the empty-state caption block — mascot + caption with the rotating example questions, UNDER the composer (z-order)', () => {
    const src = source(PAGE);
    // the shared component + the caption parts
    expect(src).toMatch(
      /import ChatEmptyState from '#lib\/components\/notext\/sessions\/ChatEmptyState\.svelte';/
    );
    expect(src).toMatch(/import \{ emptyStateCaptionParts \} from '#lib\/notext\/emptyStateCopy';/);
    // the gate: ONLY the New chat view (no ?chat=), no turns pending
    expect(src).toMatch(
      /introVisible = \$derived\(\s*stage === 'C' && agent !== null && !transcriptError && pendingUser === null && activeChatId === null/
    );
    // the wiring: the clicked question is sent verbatim (the createFirst flight)
    expect(src).toMatch(/<ChatEmptyState/);
    expect(src).toMatch(/onask=\{\(q\) => void send\(q\)\}/);
    // the z-order: the overlay lives inside the ISOLATED .messages (z-2),
    // the composer paints ABOVE it (z-3)
    const messagesRule = css(src).match(/\.messages\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(messagesRule).toMatch(/position:\s*relative/);
    expect(messagesRule).toMatch(/isolation:\s*isolate/);
    const composerRule = css(src).match(/\.composer-area\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(composerRule).toMatch(/z-index:\s*3/);
  });

  it('the quota + the error surfaces: the usage refresh after every completion, the attention line, the token banner (the deep link into the profile tokens surface)', () => {
    const src = source(PAGE);
    expect(src).toMatch(/void refreshQuotaUsage\(\)/);
    expect(src).toMatch(/nt\.chat\.error\.quota\.head/);
    expect(src).toMatch(/quotaMsLeft/);
    // the token banner deep-links the profile tokens surface now
    expect(src).toMatch(/const tokensHref = resolve\('\/profile\/account\/tokens'\)/);
    expect(src).toMatch(/function retry\(\)/);
  });

  it('the composer is WIRED (no longer a no-op): onsend → send, busy from the stream store, the value bound', () => {
    const src = source(PAGE);
    expect(src).toMatch(
      /<Composer\s+agentName=\{agentName\}\s+\{busy\}\s+bind:value=\{composerValue\}\s+onsend=\{\(message\) => void send\(message\)\}\s*\/>/
    );
    expect(src).toMatch(/let composerValue = \$state\(''\)/);
  });
});
