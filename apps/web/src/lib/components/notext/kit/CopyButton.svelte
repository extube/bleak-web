<script lang="ts">
  /**
   * CopyButton (DESIGN §10, §7): copies the given value and announces the
   * flash via a role="status" region (once per copy — no chattiness).
   * No fetch, no storage (TZ §I3). Labels are i18n copy from the caller
   * (nt.common.copy / nt.settings.copied / nt.reveal.copied).
   */
  interface Props {
    value: string;
    label?: string;
    copiedLabel?: string;
  }

  let { value, label = 'Copy', copiedLabel = 'Copied' }: Props = $props();

  let copied = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      /* clipboard unavailable — no flash, the Settings paste flow covers it */
      return;
    }
    copied = true;
    clearTimeout(timer);
    timer = setTimeout(() => {
      copied = false;
    }, 2000);
  }
</script>

<button type="button" class="copy" onclick={copy}>{copied ? copiedLabel : label}</button>
<!-- the live announcement: fires once per copy, then empties (§7) -->
<span class="announce" role="status">{copied ? copiedLabel : ''}</span>

<style>
  .copy {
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
  .copy:hover {
    background: color-mix(in srgb, var(--text-primary) 6%, var(--bg-overlay));
  }
  .copy:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  .announce {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
