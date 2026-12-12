<script lang="ts">
  /**
   * `/` — the landing page, REWRITTEN from scratch (owner directive
   * 2026-12-12; the retired v1 landing is kept verbatim at
   * `/landing-old`). The whole page:
   *
   * 1. a BLACK screen — a fixed, full-viewport PURE-BLACK layer
   *    (--color-black, §2 tokens), page-scoped;
   * 2. centered on it — the looping background video
   *    (background-video-loop.mp4), `position: fixed` (it never
   *    scrolls), NOT scaled up — capped at 720px max width, native
   *    proportions kept: the clip is 1344×768 (7:4), so both size
   *    dimensions stay auto and the max-width/max-height caps scale it
   *    down proportionally (720px wide → ≈412px tall); on phones the
   *    cap is the viewport width minus a gutter on EACH side
   *    (100% − 2 × --space-4), so the clip never touches the screen
   *    edges — one expression covers every width, no media query.
   *
   * No header, no copy, no i18n, no reveals — a pure ambient page.
   *
   * Playback wiring follows the §4.27.1 owner amendment: the clip is
   * pre-stitched ping-pong (forward + reverse in the FILE), so NATIVE
   * `loop` plays it lag-free; playback starts from a ONE-SHOT mount
   * effect, GATED on prefers-reduced-motion (no call under reduce →
   * the video stays paused at its first frame — the static black
   * state); muted + playsinline keep the programmatic start
   * policy-compliant; a rejected .play() is swallowed (the black
   * screen shows — ambient scenery, no control to reveal).
   *
   * Failure degradation: on the video `error` event the element hides —
   * the page IS the black screen, so the degraded state is the plain
   * black page; no broken-media glyph, no layout shift (a fixed layer
   * cannot shift layout). No poster, no retry UI (a reload remounts).
   */
  import videoUrl from '#lib/assets/landing/background-video-loop.mp4';

  let videoEl = $state<HTMLVideoElement | null>(null);
  let failed = $state(false);

  $effect(() => {
    const video = videoEl;
    if (!video) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    try {
      Promise.resolve(video.play()).catch(() => {
        /* autoplay blocked — the plain black screen shows */
      });
    } catch {
      /* defensive: never break the mount over playback */
    }
  });
</script>

<!-- 1 — the black screen; the video is its centered, fixed child
     (aria-hidden ambient clip, no captions track by design). -->
<div class="landing-video-page">
  <video
    bind:this={videoEl}
    class="video"
    class:video-failed={failed}
    src={videoUrl}
    loop
    muted
    playsinline
    preload="metadata"
    disablepictureinpicture
    aria-hidden="true"
    onerror={() => {
      failed = true;
    }}
  ></video>
</div>

<style>
  /* 1 — the black screen: fixed, full-viewport, page-scoped PURE black
   * (--color-black): the sampled border color of the clip itself (the
   * outer 8px band of decoded frames across the loop is #000000 at
   * every edge), so the video's edges dissolve into the screen — no
   * visible seam, no rectangle. (The §4.22.F --color-landing-bg token
   * reads lighter — its violet cast showed against the clip's own
   * black; that token stays with /landing-old.) */
  .landing-video-page {
    position: fixed;
    inset: 0;
    background: var(--color-black);
    /* centering: the video is a replaced element sized by its intrinsic
     * ratio under the max caps below — flex centering places it dead
     * center without distorting it. */
    display: flex;
    align-items: center;
    justify-content: center;
  }

  /* 2 — the video: NOT enlarged, capped at 720px width, proportions
   * kept. Both dimensions auto + max caps → the replaced-element
   * sizing algorithm scales the 1344×768 clip down PROPORTIONALLY to
   * fit (the ratio is never broken). The phone gutter: the effective
   * cap is 100% minus a --space-4 (16px) gutter on EACH side — on a
   * 390px viewport the clip renders 358px wide, centered, clear of
   * both screen edges; at ≥752px viewports the 720px cap binds
   * instead. One min() expression, no media query. */
  .video {
    width: auto;
    height: auto;
    max-width: min(calc(100% - 2 * var(--space-4)), 720px);
    max-height: 100%;
  }

  /* failure degradation: hide the element — the black screen carries
   * the page; no glyph, no shift. */
  .video-failed {
    display: none;
  }
</style>
