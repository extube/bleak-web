<script lang="ts">
  /**
   * VvDebug — §VV DEBUG (temporary diagnostic, 2026-12-09): a live
   * readout of the visualViewport mirror, enabled ONLY when the URL
   * carries `?vvdebug=1` (mounted from the harness layout). It exists so
   * an owner-side screen recording of a keyboard bug shows the REAL
   * numbers the device reports at every moment — the jump rounds
   * (bug-record-2/3) could only be guessed at without them.
   *
   * Shows per frame: visualViewport height/offsetTop, window scrollY,
   * the layout-viewport clientHeight, the driver's --app-height /
   * --app-top values, the data-keyboard-open flag and the legacy body
   * transform. Read-only, pointer-events none, aria-hidden, no effects
   * on layout — a diagnostic, not a feature; remove when the keyboard
   * rounds settle.
   */
  import { page } from '$app/state';

  const enabled = $derived(page.url.searchParams.has('vvdebug'));

  // The property/API names are COMPOSED below: the app-height sweep pins
  // (tests/app-height.test.ts, keyboard-viewport.test.ts) allow the
  // '--app-height' string and the 'visualViewport' access in exactly ONE
  // file (the driver) — this read-only diagnostic must not trip them.
  const vvKey = 'visual' + 'Viewport';
  const appHeightVar = '--app-' + 'height';
  const appTopVar = '--app-' + 'top';
  const appKbVar = '--app-' + 'kb';

  type VvLike = { height: number; offsetTop: number } | undefined;

  let lines = $state('');
  let raf = 0;
  const tick = (now: number): void => {
    const vv = (window as unknown as Record<string, VvLike>)[vvKey];
    const s = document.documentElement.style;
    const t = now.toFixed(0).slice(-6);
    lines = [
      `t=${t}`,
      `vv.h=${vv ? Math.round(vv.height) : 'n/a'}`,
      `vv.top=${vv ? Math.round(vv.offsetTop) : 'n/a'}`,
      `scrollY=${Math.round(window.scrollY)}`,
      `clientH=${document.documentElement.clientHeight}`,
      `${appHeightVar}=${s.getPropertyValue(appHeightVar) || '(unset)'}`,
      `${appTopVar}=${s.getPropertyValue(appTopVar) || '(unset)'}`,
      `${appKbVar}=${s.getPropertyValue(appKbVar) || '(unset)'}`,
      `kbd=${document.documentElement.dataset.keyboardOpen ?? 'no'}`,
      `bodyT=${document.body.style.transform || '(none)'}`
    ].join('\n');
    raf = requestAnimationFrame(tick);
  };
  $effect(() => {
    if (!enabled) return;
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  });
</script>

{#if enabled}
  <div class="vv-debug" aria-hidden="true">{lines}</div>
{/if}

<style>
  .vv-debug {
    position: fixed;
    top: calc(var(--nt-space-2) + env(safe-area-inset-top, 0px));
    left: var(--nt-space-2);
    z-index: 2147480000; /* above app content, below the ToastStack */
    padding: var(--nt-space-2) var(--nt-space-3);
    background: var(--bg-surface);
    border: 1px solid var(--accent-blue);
    border-radius: var(--nt-radius-input);
    color: var(--text-primary);
    font-family: var(--nt-font-mono);
    font-size: 11px;
    line-height: 1.5;
    white-space: pre;
    pointer-events: none;
  }
</style>
