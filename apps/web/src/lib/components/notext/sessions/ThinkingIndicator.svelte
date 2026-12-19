<script lang="ts">
  /**
   * ThinkingIndicator (DESIGN §10, §4.3): the honest no-streaming wait —
   * three pulsing dots + "thinking…" (nt.chat.thinking), announced once
   * via the polite status region. Lives while the send is in flight.
   */
  import { locale, translate } from '#lib/i18n/locale';

  let { label = '' }: { label?: string } = $props();

  const text = $derived(label === '' ? translate($locale, 'nt.chat.thinking') : label);
</script>

<div class="thinking" role="status" aria-live="polite">
  <span class="dots" aria-hidden="true">
    <span class="dot"></span>
    <span class="dot"></span>
    <span class="dot"></span>
  </span>
  <span class="text">{text}</span>
</div>

<style>
  .thinking {
    display: flex;
    align-items: center;
    gap: var(--nt-space-2);
    padding: var(--nt-space-1) 0;
  }
  .dots {
    display: inline-flex;
    gap: 4px;
  }
  .dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--text-secondary);
    animation: nt-think-pulse var(--nt-dot-pulse);
  }
  .dot:nth-child(2) {
    animation-delay: 0.2s;
  }
  .dot:nth-child(3) {
    animation-delay: 0.4s;
  }
  @keyframes nt-think-pulse {
    50% {
      opacity: 0.35;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .dot {
      animation: none;
      opacity: 0.6;
    }
  }
  .text {
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
  }
</style>
