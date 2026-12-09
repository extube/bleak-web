<script lang="ts">
  /**
   * BrowserChromeTint (§SAFARI-26 CHROME TINT, owner directive 2026-12-09):
   * iOS 26 Safari DROPPED the `<meta name="theme-color">` support — the
   * browser chrome (the top area behind the notch/URL bar and the bottom
   * bar) is now tinted by SAMPLING the page: Safari looks for an element
   * touching the top or bottom viewport edge (a viewport-constrained
   * fixed element close to the edge, ≥~11px tall, ≥~89% wide) and paints
   * the chrome with that element's background color; with nothing
   * qualifying it falls back to its own heuristic — which is how the
   * chrome ended up a different shade from the site's background.
   *
   * The fix is the community-verified sampler workaround (klmkyo/
   * ios-safari-restore-meta-theme-color, andesco/safari-color-tinting —
   * manually verified on iOS 26.2/26.4.2): two FIXED strips at the very
   * edges, painted the CHAT CANVAS color (--bg-canvas — the whole-site
   * background), pointer-events none, aria-hidden, and INVISIBLE to the
   * user via the full-transparent mask-image trick while still being
   * readable by Safari's sampler. The theme-color meta stays for the
   * Safari ≤ 18 / Chrome path (and the manifest for installed apps).
   *
   * The strips are app-wide (mounted from the root layout): every page's
   * chrome samples the same canvas color the site paints. Geometry meets
   * the sampler's thresholds (width 100% ≥ 89%, height 16px ≥ 11px,
   * offset 0 ≤ 4px) — Apple may change the heuristics; if the chrome
   * ever drifts again, tune THIS component only.
   */
</script>

<div class="chrome-tint top" aria-hidden="true"></div>
<div class="chrome-tint bottom" aria-hidden="true"></div>

<style>
  .chrome-tint {
    pointer-events: none;
    position: fixed;
    left: 0;
    right: 0;
    /* topmost: the sampler reads the topmost element near the edge */
    z-index: 2147483647;
    background: var(--bg-canvas);
    /* invisible to the USER, still visible to the SAMPLER — the
     * full-transparent mask trick (WebKit computes the element for the
     * heuristic but paints nothing). */
    mask-image: linear-gradient(to right, transparent, transparent);
    -webkit-mask-image: linear-gradient(to right, transparent, transparent);
  }
  .chrome-tint.top {
    top: 0;
    height: 16px;
  }
  .chrome-tint.bottom {
    bottom: 0;
    height: 16px;
  }
</style>
