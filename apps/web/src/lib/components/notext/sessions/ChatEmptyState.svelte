<script lang="ts">
  /**
   * ChatEmptyState (DESIGN §21.1 z-order carried over; the caption is
   * reworked by §22.4, pass 8; Concept §21.4): the empty-state BACKDROP
   * in the state-C transcript region — the figure (96px, decorative;
   * the agent.png artwork since the 2026-12-10 mascot swap) + the caption whose QUESTION
   * ROTATES every 10 s with a hand-rolled CSS 3D cube flip.
   *
   * §22.4.1 THE ROTATION (owner §21.4.1):
   * - ONLY the question animates: the intro head, the lead and the outro
   *   are static siblings (they never re-render — no layout shift); the
   *   rotating solid holds ONLY the question text, and the click
   *   affordance stays on the question <button>, now INSIDE the rotating
   *   face.
   * - Structure (pinned): `.rotator` (inline-block perspective wrapper,
   *   sits INLINE in the flowing caption) > `.faces` (the invisible
   *   solid: `display: grid`, `transform-style: preserve-3d`, a 600ms
   *   transform transition) > two `.face` buttons sharing ONE grid cell
   *   (`grid-area: 1/1`) with `backface-visibility: hidden` — the
   *   container's height is the MAX of the two questions' natural
   *   heights, so a swap never shifts layout (the height changes only
   *   when a new question PAIR takes the faces, never mid-flip).
   * - The flip (DOWNWARD = the outgoing question exits below, the
   *   incoming arrives from above): the incoming face is pre-folded
   *   ABOVE the top edge (`rotateX(90deg) translateZ(var(--face-d))`,
   *   the canonical cube top-face recipe) and on each change `.faces`
   *   transitions to `rotateX(-90deg)`; after the transition the faces
   *   swap roles and `.faces` resets to `rotateX(0deg)` with the
   *   transition suppressed for one frame. `--face-d` is half the
   *   measured face height (`offsetHeight`, plain DOM — set on the
   *   rotator after every pair change, before paint).
   *   SIGN PAIR NOTE (§22.4.1 sanctions mirroring both signs on the
   *   behavioral read): the design's literal reference pair
   *   (`rotateX(-90deg)` child / `rotateX(+90deg)` parent) resolves —
   *   per the CSS rotateX matrix and the canonical cube recipe
   *   (`top = rotateX(90deg) translateZ(d)`) — to the UPWARD read
   *   (outgoing exits above, incoming from below). The pinned
   *   acceptance is BEHAVIORAL ("the outgoing exits downward, the
   *   incoming enters from above"), so the MIRRORED pair
   *   (`rotateX(+90deg)` child / `rotateX(-90deg)` parent) is what this
   *   component ships; the §22.9 AC 21 manual smoke re-verifies the
   *   direction on device.
   * - Interval — 10 s via the repo Poller primitive, visibility-aware
   *   with NO queue buildup: the tick is a NO-OP while
   *   `document.visibilityState !== 'visible'` (hidden tabs accumulate
   *   NOTHING — on return the next change happens at the first tick
   *   ≤10 s later; no visibilitychange refresh is wired, per §22.4.1).
   *   Only TWO questions ever exist at once (the two face slots) — a
   *   skipped tick can never stack a queue. Started on mount, stopped
   *   in the $effect teardown.
   * - The pick mechanism keeps its shape (§20.3/§21.3): ONE random pick
   *   per MOUNT (`randomQuestion($locale)`); the rotation advances
   *   through FRESH picks; the page's `#key` remount re-roll and the
   *   locale-change re-pick stay. The optional `question` prop is the
   *   existing TEST override of the first pick; `questions` is a TEST
   *   array seeding both faces and the rotation sequence. Production
   *   callers omit both.
   * - prefers-reduced-motion (standing rule): the 600ms transition
   *   collapses to an instant swap — the explicit
   *   `@media (prefers-reduced-motion: reduce) { .faces { transition:
   *   none } }` companion below (base.css covers keyframes, not
   *   transitions).
   * - Clicks survive the 3D transform: hit-testing resolves against the
   *   transformed geometry in real browsers (the front face faces the
   *   viewer at rest); the native `button.click()` live-wiring test is
   *   transform-agnostic; the §21.1 stacking pins (overlay z-index 2 >
   *   transcript 1, `isolation: isolate`, pointer-events pattern) are
   *   untouched.
   *
   * §22.4.2 THE STRUCTURAL GLUE (amended by the owner's 2026-12-07
   * line-break directive): the caption renders
   * `{head}<span class="glue">{lead}<rotator/>…` — the `.glue` span
   * wraps the LEAD (`For example: ` / `Например: `) + the rotator, and
   * the ROTATOR IS A BLOCK: the lead sits at the END of the intro line
   * (the line ABOVE — «Например:» never dangles mid-flow) and the
   * question starts its OWN line below it. The question resets to
   * `white-space: normal` INSIDE (`.rotator` + `.face`), so long
   * questions still wrap at ~320px; the head stays OUTSIDE the span
   * (free wrapping). NO U+2060 anywhere. The question renders BARE — no
   * quotes in either locale (owner directive 2026-12-07).
   *
   * §27.2 THE CONTENT VARIANTS (pass 13, 2026-12-09): `variant`
   * (default 'questions') selects what the faces carry —
   * - 'questions': the §22.4.1 shape above (the /harness new-chat
   *   instance — the ONLY consumer of the 48-question list).
   * - 'agents' (/record): the faces are REAL agent addresses — `<a>`
   *   anchors with `href={agentAddressUrl(slug, MODE)}` (the §23.2
   *   three-mode matrix; the §18.5a external-link pattern), `target=
   *   "_blank"` + `rel="noopener noreferrer external"`, and the
   *   canonical DISPLAY text `{slug}.notext.me` in EVERY mode (the
   *   IdentityCard §23.2/§28.2 convention — only the href is
   *   mode-resolved, the one-literal rule §18.5a). The slugs come from
   *   the `agents` prop (the page fetches the public directory ONCE —
   *   TZ §I3, the component never fetches); the pick is a random slug
   *   per tick, DIFFERENT from the displayed one when the list has >1
   *   entry, a single-entry list keeps showing it; empty list / failed
   *   fetch → NO faces (no fallback, no retry — owner directive). The
   *   mechanics (10 s Poller, two-face grid, 3D cube flip, hidden-tab
   *   skip, reduced-motion instant swap, max-of-two-heights cell) are
   *   REUSED UNCHANGED — NO second rotator implementation. In this
   *   variant `displayOnly` keeps ONLY its layout semantics: the faces
   *   are navigation links, NOT disabled controls (Q3's inertness was
   *   about the SEND affordance — /record still sends nothing; `onask`
   *   stays a no-op the page passes). The anchor class (`.empty-address`)
   *   is SEPARATE from `.empty-question` so the display-only
   *   pointer-events override keeps scoping ONLY the questions.
   */
  // the DEFAULT figure (no image prop): the agent.png artwork — the
  // pixel-agent mascot retired 2026-12-10 (owner: 'use agent.png')
  import defaultAgent from '#lib/assets/agent.png';
  import { randomQuestion } from '#lib/notext/questions';
  import { locale } from '#lib/i18n/locale';
  import { Poller } from '#lib/polling/poller';
  import { A2A_BASE_DOMAIN, agentAddressUrl } from '#lib/config';
  import { MODE } from '#lib/notext/flags';
  import { tick } from 'svelte';

  interface Props {
    /** The §22.4.4 intro head — everything BEFORE the lead (wraps
     * freely, outside the glue span) from emptyStateCaptionParts. */
    head: string;
    /** The §22.4.2 lead — `For example: ` / `Например: ` — the glue
     * span's text: the colon lives here, glued to the rotator inside the
     * nowrap span (the question renders bare after it — no quotes,
     * owner directive 2026-12-07). */
    lead: string;
    /** The caption's tail after the rotator (EMPTY since the no-quotes
     * owner directive) — the questions carry their own trailing ?
     * (§21.3), no `?` belongs to any part. */
    outro: string;
    /** Clicking the question (and ONLY it) sends it as the first
     * message through the page's normal send flow (§20.3). In the
     * agents variant it stays a NO-OP the page passes — the faces are
     * navigation links, nothing is ever sent from /record (§27.2.4). */
    onask: (question: string) => void;
    /**
     * UI24-02 (Concept §26.1/§26.5): the /record DISPLAY-ONLY instance —
     * the same block (image + caption + rotating faces) rendered as
     * static page furniture between the /record header and the form, in
     * BOTH auth states (Q2). Two consequences, both pinned by
     * tests/notext-record-block.test.ts:
     * - the questions variant's faces are INERT (Q3): the faces render
     *   as DISABLED controls — no click reaches `onask`, nothing is
     *   submitted, the accent-click send affordance is gone and the
     *   controls cannot take focus (no focus steal);
     * - the root is NOT the §21.1 absolute overlay: it is an in-flow
     *   block (position static) whose surrounding spacing is CONSTANT
     *   and owned by the page — the rotation itself never shifts layout
     *   (the faces grid keeps the max-of-two-heights shared cell).
     * §27.2.4 (pass 13): in the AGENTS variant `displayOnly` keeps ONLY
     * these layout semantics — it does NOT disable the faces and does
     * NOT strip their pointer events (the faces are navigation links;
     * the override rule targets `.empty-question` ONLY, §27.2.3).
     * Default false — the /harness backdrop is untouched behaviorally. */
    displayOnly?: boolean;
    /** §27.2.1 (pass 13): the face CONTENT source — 'questions' (the
     * default: the /harness new-chat instance, the ONLY consumer of the
     * 48-question list) or 'agents' (/record: real agent addresses
     * rotating, the §23.2 mode-composed hrefs). */
    variant?: 'questions' | 'agents';
    /** §27.2.2: the AGENTS-variant slug list the faces rotate over —
     * the PAGE fetches the public directory ONCE on mount and passes
     * the slugs (TZ §I3: the component never fetches; the page-wired
     * transport, the same seam as checkAvailability). Doubles as the
     * TEST seeding override (the `questions` prop's analog). Empty list
     * / failed fetch → NO faces (no fallback, no retry — owner
     * directive). */
    agents?: readonly string[];
    /** TEST override of the FIRST random pick; production callers omit it. */
    question?: string;
    /** TEST sequence seeding both faces + the rotation; production
     * callers omit it (§22.4.1: the component accepts an optional
     * questions test array). */
    questions?: readonly string[];
    /** 2026-12-10 owner request (/record): an optional IMAGE replacing
     * the 96px figure (the agent.png default) — the page passes the imported asset
     * URL; the img renders decorative (alt="") at the `imageSize` height
     * (aspect-correct, opacity 0.5). 2026-12-10 round 2: the /harness
     * new-chat intro uses it too (answer-agent.png). Unset ⇒ the mascot. */
    image?: string;
    /** The image's render HEIGHT in px (width auto — the aspect ratio
     * holds; the assets are cropped to a SQUARE centered on the content —
     * the original 1:1 proportion). Default 96 (the mascot slot); the
     * /record instance passes 192 (the owner's "smaller" round). */
    imageSize?: number;
  }

  let {
    head,
    lead,
    outro,
    onask,
    displayOnly = false,
    variant = 'questions',
    agents,
    question: questionOverride,
    questions: questionsOverride,
    image,
    imageSize = 96
  }: Props = $props();

  /** The pinned flip duration (§22.4.1: `transition: transform 600ms`). */
  const FLIP_MS = 600;
  /** The pinned rotation interval (§22.4.1: every 10 seconds). */
  const ROTATE_MS = 10_000;

  /** §27.2.1: the agents variant renders the real-address faces. */
  const isAgents = $derived(variant === 'agents');

  /** §27.2.5: the agents-variant pick — a random slug from `agents`; a
   * DIFFERENT one from `exclude` (the currently displayed face) when the
   * list has >1 entry; a single-entry list keeps showing it; an empty
   * list yields '' (NO faces render — no fallback, no retry, the owner
   * directive). */
  function pickAgent(exclude?: string): string {
    const list = agents ?? [];
    const n = list.length;
    if (n === 0) return '';
    if (n === 1) return list[0] ?? '';
    const i = Math.floor(Math.random() * n);
    if (exclude === undefined || exclude === '') return list[i] ?? '';
    // a DIFFERENT VALUE from `exclude` (the directory slugs are unique;
    // the bounded shift guarantees progress even on a degenerate list)
    let j = i;
    let guard = n;
    while (list[j] === exclude && guard > 0) {
      j = (j + 1) % n;
      guard -= 1;
    }
    return list[j] ?? '';
  }

  /** §27.2.3: the canonical DISPLAY text — `{slug}.notext.me` in EVERY
   * mode (no scheme, no trailing slash — only the href is
   * mode-resolved; the IdentityCard §23.2/§28.2 convention, the
   * one-literal rule §18.5a). */
  function addressDisplay(slug: string): string {
    return `${slug}.${A2A_BASE_DOMAIN}`;
  }

  // ONE random pick per MOUNT (the §20.3 pinned mechanism; §22.4.1 keeps
  // the shape — the rotation advances through FRESH picks). The agents
  // variant picks slugs from the `agents` list instead (§27.2).
  let overrideIndex = 0;
  function pick(exclude?: string): string {
    if (variant === 'agents') return pickAgent(exclude);
    if (questionsOverride !== undefined && questionsOverride.length > 0) {
      const picked =
        questionsOverride[overrideIndex % questionsOverride.length] ?? randomQuestion($locale);
      overrideIndex += 1;
      return picked;
    }
    return randomQuestion($locale);
  }

  // svelte-ignore state_referenced_locally
  // (the §20.3/§22.4.1 pinned per-mount capture: the override is
  // deliberately read at INIT only)
  let faceA = $state(questionOverride ?? pick());
  // svelte-ignore state_referenced_locally
  // (the same per-mount capture: faceB picks DIFFERENT from faceA in the
  // agents variant — read at INIT only, §27.2.5)
  let faceB = $state(pick(faceA));
  /** The REST-role faces: the `.front` face carries rotateX(0deg), the
   * other sits pre-folded above the top edge (rotateX(90deg)). */
  let frontIsA = $state(true);
  /** Mid-flip: `.faces` is rotated to the mirrored downward target. */
  let flipping = $state(false);
  /** Transition suppressed for the reset frame (class toggle). */
  let noAnim = $state(false);

  let pickedLocale = $locale;
  let rotating = false;
  let swapTimer: ReturnType<typeof setTimeout> | null = null;
  let rafId: number | null = null;
  let facesEl: HTMLElement | null = null;
  let rotatorEl: HTMLElement | null = null;

  // re-pick ONLY when the locale changes while mounted (never on
  // unrelated reactive updates; the overrides skip randomization — the
  // test arrays are locale-specific data; the agents variant is
  // locale-INDEPENDENT — slugs are slugs in every locale, §27.2)
  $effect(() => {
    const current = $locale;
    if (
      variant === 'agents' ||
      questionOverride !== undefined ||
      questionsOverride !== undefined ||
      current === pickedLocale
    ) {
      return;
    }
    pickedLocale = current;
    faceA = pick();
    faceB = pick();
  });

  // §27.2.5: the ONE disclosed settle — when the directory resolves, the
  // still-empty faces seed with the first random picks (the no-shift pin
  // governs the ROTATION, not the initial data arrival). Empty list /
  // failed fetch → the faces stay '' and nothing renders (no fallback,
  // no retry — owner directive).
  $effect(() => {
    if (variant !== 'agents') return;
    if ((agents?.length ?? 0) === 0) return;
    if (faceA !== '' || faceB !== '') return; // seeded at init (or already)
    faceA = pickAgent();
    faceB = pickAgent(faceA);
  });

  // §22.4.1: --face-d = half the measured face height (plain DOM, no
  // library) — re-measured whenever the pair takes the faces (mount, a
  // rotation pick, a locale re-pick), after the DOM update and BEFORE
  // paint, so the fold geometry is correct for the flip that starts in
  // the same flush. (Transforms never affect offsetHeight, so measuring
  // mid-rest is exact; both faces share the grid cell, whose height is
  // the MAX of the two questions.)
  $effect(() => {
    // the tracked reads (faceA/faceB) re-run this measurement whenever
    // the pair takes the faces (mount, a rotation pick, a locale
    // re-pick)
    const pair = [faceA, faceB];
    const grid = facesEl;
    const wrapper = rotatorEl;
    if (grid === null || wrapper === null || pair.length !== 2) return;
    const half = Math.round(grid.offsetHeight / 2);
    wrapper.style.setProperty('--face-d', `${half}px`);
  });

  /** One rotation step (§22.4.1): write the FRESH pick into the folded
   * face, then flip the solid downward. In the agents variant the pick
   * is a slug DIFFERENT from the currently displayed address when the
   * list has >1 entry (§27.2.5) — a single-entry list keeps showing it
   * (no flip), and an empty directory rotates nothing (no fallback). */
  function change(): void {
    if (rotating) return; // 10 s ≫ 600 ms; belt and braces
    const front = frontIsA ? faceA : faceB;
    const next = variant === 'agents' ? pickAgent(front) : pick();
    if (variant === 'agents' && (next === '' || next === front)) return;
    if (frontIsA) faceB = next;
    else faceA = next;
    rotating = true;
    flipping = true; // .faces transitions to rotateX(-90deg) (600ms)
    swapTimer = setTimeout(completeFlip, FLIP_MS);
  }

  /** After the transition: the faces swap roles and `.faces` resets to
   * rotateX(0deg) with the transition suppressed for one frame (class
   * toggle + requestAnimationFrame re-enable, §22.4.1). */
  function completeFlip(): void {
    swapTimer = null;
    noAnim = true;
    flipping = false; // .faces resets to rotateX(0deg)
    frontIsA = !frontIsA; // the incoming face takes the front role
    rotating = false;
    void reEnableTransition();
  }

  async function reEnableTransition(): Promise<void> {
    await tick(); // the reset frame is flushed to the DOM
    const grid = facesEl;
    if (grid !== null) void grid.offsetHeight; // force the style flush
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      rafId = null;
      noAnim = false; // transition re-enabled one frame later
    });
  }

  // §22.4.1: the 10 s rotation — the repo Poller, started on mount,
  // stopped in the $effect teardown. The tick is a NO-OP while the tab
  // is hidden (visibility-skip: hidden tabs accumulate NOTHING, no
  // queue — on return the next change happens at the first tick ≤10 s
  // later; NO visibilitychange refresh is wired).
  const poller = new Poller({
    intervalMs: ROTATE_MS,
    tick: async () => {
      if (
        typeof document !== 'undefined' &&
        document.visibilityState !== 'visible'
      ) {
        return;
      }
      change();
    }
  });

  $effect(() => {
    poller.start();
    return () => {
      poller.stop();
      if (swapTimer !== null) clearTimeout(swapTimer);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  });
</script>

<div class="empty-overlay" class:display-only={displayOnly}>
  <div class="empty-inner">
    {#if image}
      <img
        class="empty-image"
        src={image}
        alt=""
        style:height="{imageSize}px"
      />
    {:else}
      <img class="empty-image" src={defaultAgent} alt="" style:height="96px" />
    {/if}
    <!-- §22.4.2: the glue span wraps the lead + the rotator (nowrap);
     * the head stays outside (free wrapping). The click sends the
     * face's question VERBATIM — it already ends with ? (§21.3: the
     * questions carry their own trailing ?; the template must NOT
     * double it, §21.2a). UI24-02: in the display-only questions
     * instance the faces render DISABLED — a disabled control neither
     * clicks nor takes focus (the Q3 inertness: no send, no
     * accent-click, no focus steal) — and the guarded onclick never
     * reaches `onask`. §27.2 (pass 13): in the AGENTS variant the faces
     * are REAL anchors — the mode-composed href, the canonical
     * {slug}.notext.me display in EVERY mode, the §18.5a external-link
     * pattern; NOT disabled by displayOnly (§27.2.4 — navigation
     * links, not the send affordance) and `onask` is never called. -->
    <!-- 2026-12-10 owner request (/record): the intro TEXT is 1.5× the
         agent image's width — the display-only block caps the caption at
         imageSize × 1.5 (the /harness intro is unaffected) -->
    <p
      class="empty-caption"
      style:max-width={displayOnly && image ? `${imageSize * 1.5}px` : undefined}
    >{head}<span class="glue">{lead}<span
          class="rotator"
          bind:this={rotatorEl}
        ><span
          class="faces"
          class:flipping={flipping}
          class:no-anim={noAnim}
          bind:this={facesEl}
        >{#if isAgents}
          {#if faceA !== ''}<a
              class="empty-address face"
              class:front={frontIsA}
              href={agentAddressUrl(faceA, MODE)}
              target="_blank"
              rel="noopener noreferrer external">{addressDisplay(faceA)}</a>{/if}{#if faceB !== ''}<a
              class="empty-address face"
              class:front={!frontIsA}
              href={agentAddressUrl(faceB, MODE)}
              target="_blank"
              rel="noopener noreferrer external">{addressDisplay(faceB)}</a>{/if}
        {:else}
          <button
            type="button"
            class="empty-question face"
            class:front={frontIsA}
            disabled={displayOnly}
            onclick={() => {
              if (!displayOnly) onask(faceA);
            }}>{faceA}</button><button
            type="button"
            class="empty-question face"
            class:front={!frontIsA}
            disabled={displayOnly}
            onclick={() => {
              if (!displayOnly) onask(faceB);
            }}>{faceB}</button>
        {/if}
        </span></span></span>{outro}</p>
  </div>
</div>

<style>
  /* §21.1: the centered backdrop — absolutely positioned inside the
   * transcript's relative wrapper, pointer-events none, z-index 2 (ABOVE
   * the transcript's relative z-index 1); the overlay mounts ONLY while
   * the thread is known-empty, has no background and is
   * pointer-events-none everywhere but the buttons; the page's
   * .transcript-area carries `isolation: isolate` so the raised z-index
   * can never escape the transcript region.
   *
   * §FULL-SCREEN BACKDROP — REVERTED (owner directive 2026-12-09): the
   * full-screen `position: fixed; height: 100dvh` variant BROKE the
   * keyboard flow on iOS (owner report: opening the composer keyboard
   * jumped all content behind the screen — a viewport-fixed element
   * touching both edges changes Safari 26's keyboard/pan handling). The
   * §21.1 absolute centering is RESTORED verbatim: the backdrop is
   * centered within the transcript region again. The icon-over-composer
   * overflow it used to mask is accepted until a keyboard-safe fix. */
  .empty-overlay {
    position: absolute;
    inset: 0;
    z-index: 2;
    display: grid;
    place-items: center;
    pointer-events: none;
  }
  /* §17.4: the caption is one flowing paragraph — the gap to the bigger
   * mascot keeps --nt-space-4 (16px), max-width 480px unchanged. */
  .empty-inner {
    display: grid;
    justify-items: center;
    gap: var(--nt-space-4);
    padding: var(--nt-space-6);
    max-width: 480px;
  }
  /* the /record image variant (2026-12-10 owner request): the same 96px
   * figure slot, at opacity 0.5 (the owner's value) */
  /* the image variant (2026-12-10 owner request): the figure slot
   * replaces the mascot — the assets are trimmed to their content
   * (transparency kept); the height comes from the `imageSize` prop
   * (aspect-correct, width auto), opacity 0.5 (the owner's value) */
  .empty-image {
    width: auto;
    opacity: 0.5;
  }
  /* §17.4 typography (carried over): body-small 14px / weight 400 /
   * line-height 1.6 / --text-secondary, centered; pre-line kept but
   * inert — the §22.4.4 constants carry no \n. */
  .empty-caption {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 400;
    line-height: 1.6;
    color: var(--text-secondary);
    text-align: center;
    white-space: pre-line;
  }
  /* §22.4.2 THE STRUCTURAL GLUE (amended 2026-12-07): the DOM-level
   * unit — the lead (`For example: ` / `Например: `) + the rotator are
   * ONE span, and the rotator is display: block: the lead sits at the
   * END of the intro line (the line ABOVE the question — the owner's
   * «Например:» directive), and the question starts its OWN line below,
   * wrapping normally inside the block. A break can occur only BEFORE
   * the lead (the flowing intro wraps freely; the exact break position
   * is the engine's — allowed and correct). The U+2060 joiner is
   * retired; the .glue nowrap is kept as belt-and-braces for the lead
   * itself (it can never force the question onto the same line — the
   * block break wins). */
  .glue {
    white-space: nowrap;
  }
  /* §22.4.1 + the 2026-12-07 line-break directive: the perspective
   * wrapper is a BLOCK inside the flowing caption — the question is
   * rendered on its OWN line below the lead («Например:» / "For
   * example:" ends the line above). The white-space reset INSIDE keeps
   * the long questions wrapping normally at ~320px (§20.2's premise
   * survives). */
  .rotator {
    display: block;
    perspective: 600px;
    white-space: normal;
  }
  /* §22.4.1: the invisible solid — a grid with BOTH faces sharing ONE
   * cell (grid-area: 1/1), so the container's height is the MAX of the
   * two questions' natural heights (multi-line wrap included): ZERO
   * layout shift at any point of the flip and across swaps. The 600ms
   * transform transition is the flip. */
  .faces {
    display: grid;
    transform-style: preserve-3d;
    transform: rotateX(0deg);
    transition: transform 600ms cubic-bezier(0.4, 0, 0.2, 1);
  }
  /* Mid-flip: the solid rotates DOWNWARD (the mirrored sign pair — see
   * the script comment; the literal reference pair read upward). */
  .faces.flipping {
    transform: rotateX(-90deg);
  }
  /* The reset frame: the transition is suppressed for one frame while
   * .faces snaps back to rotateX(0deg) with the roles swapped. */
  .faces.no-anim {
    transition: none;
  }
  /* §22.4.1: the two faces — backface-visibility: hidden removes the
   * non-facing face from BOTH the render and the hit test (at rest
   * exactly ONE face is front-most); the white-space reset INSIDE the
   * solid keeps the questions wrapping normally at ~320px. The fold:
   * the front face carries rotateX(0deg) translateZ(var(--face-d)), the
   * folded face rotateX(90deg) translateZ(var(--face-d)) — pre-folded
   * ABOVE the top edge (the canonical cube top-face recipe; --face-d is
   * half the measured face height, set by the component). */
  .face {
    grid-area: 1 / 1;
    backface-visibility: hidden;
    white-space: normal;
    transform: rotateX(0deg) translateZ(var(--face-d, 0px));
  }
  .face:not(.front) {
    transform: rotateX(90deg) translateZ(var(--face-d, 0px));
  }
  /* §20.3: the question button — the ONLY interactive element in the
   * decorative overlay (pointer-events re-enabled on the control ONLY,
   * never on its container, the §20.4 pattern): a real <button> INSIDE
   * the rotating face, inheriting the caption metrics (font: inherit),
   * ACCENT TOKEN ONLY (var(--accent-blue)), NEVER underlined in any
   * state (text-decoration: none), cursor pointer, and the §7 focus
   * ring on :focus-visible. */
  .empty-question {
    pointer-events: auto;
    display: inline;
    background: none;
    border: none;
    padding: 0;
    margin: 0;
    font: inherit;
    /* the link ink is scope-injectable: the harness's obsidian skin sets
     * --nt-link = white ("instead blue links -> white links"); the
     * /record instance outside the scope keeps the §6 accent blue. */
    color: var(--nt-link, var(--accent-blue));
    text-decoration: none;
    cursor: pointer;
  }
  .empty-question:focus-visible {
    outline: 2px solid var(--accent-blue);
    box-shadow: var(--nt-focus-ring);
  }
  /* §27.2.3 (pass 13): the agents-variant face — a REAL anchor, the
   * navigation link (NOT a disabled control): the §20.3 accent styling
   * (accent token, NEVER underlined in any state, cursor pointer) + the
   * §7 focus ring; font inherited from the caption. The class is
   * SEPARATE from .empty-question so the display-only pointer-events
   * override keeps scoping ONLY the questions (§27.2.4 — the links stay
   * live on /record; they are navigation, not the send affordance). */
  .empty-address {
    pointer-events: auto;
    display: inline;
    font: inherit;
    color: var(--nt-link, var(--accent-blue)); /* the scope-injectable link ink */
    text-decoration: none;
    cursor: pointer;
  }
  .empty-address:focus-visible {
    outline: 2px solid var(--accent-blue);
    box-shadow: var(--nt-focus-ring);
  }
  /* UI24-02 (Concept §26.1/§26.5): the /record display-only instance —
   * the SAME block as plain page furniture: the root is an in-FLOW
   * block between the page header and the content (the §21.1 absolute
   * overlay positioning is inert here), with CONSTANT surrounding
   * spacing owned by the page. The rotation itself can never shift
   * layout: the faces grid keeps the max-of-two-heights shared cell
   * (the §22.4.1 mechanics, unchanged). */
  .empty-overlay.display-only {
    position: static;
    inset: auto;
    z-index: auto;
  }
  /* Q3 (display-only): the question affordance is INERT — no send, no
   * accent-click, no focus steal: the faces render disabled (a disabled
   * control neither clicks nor takes focus) and pointer-events are off
   * on top of it. Declared AFTER the base .empty-question rule — the
   * §20.3/§22.4.1 interactive pins read THAT rule. */
  .empty-overlay.display-only .empty-question {
    pointer-events: none;
    cursor: default;
  }
  /* §22.4.1: prefers-reduced-motion (standing rule) — the 600ms
   * transition collapses to an instant swap (the swap mechanics run
   * unchanged; the visual is a hard cut). base.css's catch-all covers
   * keyframes; a TRANSITION needs this explicit companion. */
  @media (prefers-reduced-motion: reduce) {
    .faces {
      transition: none;
    }
  }
</style>
