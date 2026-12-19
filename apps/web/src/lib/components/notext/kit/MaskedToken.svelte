<script lang="ts">
  /**
   * MaskedToken (DESIGN §10, §7): the token-adjacent masked display —
   * monospace, never the raw secret (custody: masked by default, TZ §I4).
   * Carries the "Agent token (masked)" aria-label; the value itself is
   * never announced.
   */
  interface Props {
    /** The already-masked text (e.g. "a2h_akd9…" — built by the caller). */
    masked: string;
    ariaLabel?: string;
  }

  let { masked, ariaLabel = 'Agent token (masked)' }: Props = $props();
</script>

<code class="masked" aria-label={ariaLabel}>{masked}</code>

<style>
  .masked {
    font-family: var(--nt-font-mono);
    font-size: 12.5px; /* long token strings (DESIGN §2 type scale) */
    color: var(--text-secondary);
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-input);
    padding: var(--nt-space-2) var(--nt-space-3);
    display: inline-block;
    word-break: break-all;
  }
</style>
