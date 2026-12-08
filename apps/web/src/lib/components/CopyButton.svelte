<script lang="ts">
  /**
   * CopyButton (DESIGN §4.2): clipboard write with the transient
   * «Скопировано» feedback (§3.7 share kit, §3.1 code card).
   */
  import { locale, translate } from '#lib/i18n/locale';
  // The clipboard fallback (lib/clipboard.ts): the Clipboard API exists
  // ONLY in secure contexts — over plain HTTP (the LAN device smoke)
  // `navigator.clipboard` is UNDEFINED: the 2026-12-08 iPad/iPhone bug.
  // There the iOS-hardened execCommand fallback runs synchronously
  // inside the gesture; the API path keeps the original await shape.
  import { execCommandCopy, hasClipboardApi } from '#lib/clipboard';

  interface Props {
    /** Value written to the clipboard. */
    value: string;
    /** Visible label when idle (defaults to the i18n "copy"). */
    label?: string;
  }

  let { value, label = '' }: Props = $props();

  let copied = $state(false);
  let timer: ReturnType<typeof setTimeout> | null = null;

  const idleLabel = $derived(label || translate($locale, 'common.copy'));
  const copiedLabel = $derived(translate($locale, 'common.copied'));

  async function copy(): Promise<void> {
    if (hasClipboardApi()) {
      try {
        await navigator.clipboard.writeText(value);
      } catch {
        /* clipboard blocked — nothing else we can do in-place */
      }
    } else {
      execCommandCopy(value);
    }
    copied = true;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => (copied = false), 2000);
  }
</script>

<button type="button" class="copy-button" aria-label={copied ? copiedLabel : idleLabel} onclick={copy}>
  {copied ? copiedLabel : idleLabel}
</button>

<style>
  .copy-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 40px;
    padding: 0 var(--space-4);
    border: 1px solid var(--color-text-disabled-strong);
    background: transparent;
    color: var(--color-text);
    border-radius: var(--radius-pill);
    font-size: 14px;
    font-weight: 600;
    transition:
      border-color 120ms ease-out,
      color 120ms ease-out;
  }
</style>
