<script lang="ts">
  /**
   * ErrorCard (DESIGN §10, TZ §I3/§I5): the inline error card — human
   * message, the code in tertiary (decorative), an optional Retry button.
   * role="alert" announces it once (§7). Copy comes from the nt.common.* /
   * nt.errors.* keys via the caller; no fetch (TZ §I3).
   */
  interface Props {
    message: string;
    /** The server code shown in tertiary (e.g. "not_found"). */
    code?: string;
    retryLabel?: string;
    onretry?: () => void;
  }

  let { message, code = '', retryLabel = '', onretry }: Props = $props();
</script>

<div class="card" role="alert">
  <p class="message">{message}</p>
  {#if code}
    <p class="code">{code}</p>
  {/if}
  {#if retryLabel && onretry}
    <button type="button" class="retry" onclick={onretry}>{retryLabel}</button>
  {/if}
</div>

<style>
  .card {
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-left: 3px solid var(--danger);
    border-radius: var(--nt-radius-card);
    padding: var(--nt-space-4);
    display: grid;
    gap: var(--nt-space-2);
    justify-items: start;
  }
  .message {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-primary);
    line-height: 1.5;
  }
  .code {
    margin: 0;
    font-family: var(--nt-font-mono);
    font-size: 13px;
    /* tertiary = decorative-only (the message carries the meaning, §7) */
    color: var(--text-tertiary);
  }
  .retry {
    min-height: var(--nt-control-h);
    padding: 0 var(--nt-space-4);
    border-radius: var(--nt-radius-input);
    font-family: var(--nt-font-sans);
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    color: var(--text-primary);
  }
  .retry:hover {
    background: color-mix(in srgb, var(--text-primary) 6%, var(--bg-overlay));
  }
  .retry:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
</style>
