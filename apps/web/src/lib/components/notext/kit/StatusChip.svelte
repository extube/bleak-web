<script lang="ts">
  /**
   * StatusChip (DESIGN §10, §7): status = dot + TEXT — never color alone.
   * The active dot pulses (§2.2 --nt-dot-pulse) and goes static under
   * prefers-reduced-motion (§1.2). Label copy comes from the caller's
   * nt.* keys (nt.chat.status.* / nt.agents.status.*).
   */
  interface Props {
    status: 'active' | 'suspended' | 'invalid' | 'none';
    label: string;
  }

  let { status, label }: Props = $props();

  const dotColor = $derived(
    status === 'active'
      ? 'var(--success-text)'
      : status === 'suspended'
        ? 'var(--warning)'
        : status === 'invalid'
          ? 'var(--danger)'
          : 'var(--text-tertiary)'
  );
</script>

<span class="chip">
  <span
    class="dot"
    class:pulse={status === 'active'}
    style="background: {dotColor}"
    aria-hidden="true"
  ></span>
  <span class="text">{label}</span>
</span>

<style>
  .chip {
    display: inline-flex;
    align-items: center;
    gap: var(--nt-space-2);
    font-family: var(--nt-font-sans);
    font-size: 13px;
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex: none;
  }
  .text {
    color: var(--text-secondary);
  }
  @keyframes nt-pulse {
    50% {
      opacity: 0.45;
    }
  }
  .pulse {
    animation: nt-pulse var(--nt-dot-pulse);
  }
  @media (prefers-reduced-motion: reduce) {
    .pulse {
      animation: none;
    }
  }
</style>
