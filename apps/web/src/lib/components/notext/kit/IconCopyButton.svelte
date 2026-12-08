<script lang="ts">
  /**
   * IconCopyButton (DESIGN §13.0): the 28px ghost icon button that copies
   * `value` and swaps to a green checkmark (~1.5 s) — the CopyButton
   * feedback pattern in icon form (one role="status" announce per copy,
   * blocked clipboard fails silently). Tooltip = the kit's native-title
   * pattern (title + aria-label, no JS tooltip library). A real <button>
   * (Enter/Space activate) with the §7 focus ring. No fetch, no storage
   * (TZ §I3). Labels default to the nt.common.copy / nt.settings.copied
   * keys; the caller can pass explicit strings.
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  // The clipboard fallback (lib/clipboard.ts): the Clipboard API exists
  // ONLY in secure contexts — over plain HTTP (the LAN device smoke,
  // http://192.168.1.x) `navigator.clipboard` is UNDEFINED and a bare
  // writeText could only fail: the 2026-12-08 iPad/iPhone bug (the copy
  // did nothing). There the iOS-hardened execCommand fallback runs
  // synchronously inside the gesture. A REJECTING API (denied
  // permission) stays silent-fail.
  import { execCommandCopy, hasClipboardApi } from '#lib/clipboard';

  interface Props {
    value: string;
    /** The tooltip / accessible name (default nt.common.copy). */
    label?: string;
    /** The announced "Copied" text (default nt.settings.copied). */
    copiedLabel?: string;
  }

  let { value, label, copiedLabel }: Props = $props();

  const labelText = $derived(label ?? translate($locale, 'nt.common.copy' as MessageKey));
  const copiedText = $derived(copiedLabel ?? translate($locale, 'nt.settings.copied' as MessageKey));

  let copied = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function copy(): Promise<void> {
    if (hasClipboardApi()) {
      try {
        await navigator.clipboard.writeText(value);
      } catch {
        /* clipboard blocked — no feedback (the CopyButton rule) */
        return;
      }
    } else if (!execCommandCopy(value)) {
      return; // the fallback failed too — no feedback (the CopyButton rule)
    }
    copied = true;
    clearTimeout(timer);
    timer = setTimeout(() => {
      copied = false;
    }, 1500);
  }
</script>

<button
  type="button"
  class="icon-copy"
  class:copied={copied}
  title={labelText}
  aria-label={labelText}
  onclick={copy}
>
  {#if copied}
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path
        d="M3 8.5l3.5 3.5L13 4.5"
        fill="none"
        stroke="currentColor"
        stroke-width="1.3"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  {:else}
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.3" />
      <path
        d="M10.5 3.5H4A1.5 1.5 0 0 0 2.5 5v6"
        fill="none"
        stroke="currentColor"
        stroke-width="1.3"
        stroke-linecap="round"
      />
    </svg>
  {/if}
</button>
<!-- the live announcement: fires once per copy, then empties (§7) -->
<span class="announce" role="status">{copied ? copiedText : ''}</span>

<style>
  .icon-copy {
    width: 28px;
    height: 28px;
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    background: transparent;
    border: none;
    border-radius: var(--nt-radius-input);
    color: var(--text-secondary);
    cursor: pointer;
  }
  .icon-copy:hover {
    background: var(--bg-overlay);
    color: var(--text-primary);
  }
  .icon-copy:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
    box-shadow: var(--nt-focus-ring);
  }
  /* the green check (Concept §6 feedback): the success token colors it */
  .icon-copy.copied {
    color: var(--success-text);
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
