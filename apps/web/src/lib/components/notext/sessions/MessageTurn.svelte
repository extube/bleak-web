<script lang="ts">
  /**
   * MessageTurn (DESIGN §10, §4.3): user turns render as right-aligned
   * bubbles (bg overlay, border, radius 12px, max-width 70% — 85% on
   * mobile); agent turns render as full-width left-anchored blocks with a
   * 20px gradient-logo avatar (purple ring) at the left of the first line.
   * A `timestamp` (full date-time) rides on the `title` attribute only.
   */
  import GradientLogo from '#lib/components/notext/kit/GradientLogo.svelte';

  interface Props {
    kind: 'user' | 'agent';
    content: string;
    timestamp?: string;
  }

  let { kind, content, timestamp = '' }: Props = $props();
</script>

{#if kind === 'user'}
  <div class="user" title={timestamp || undefined}>
    <p class="text">{content}</p>
  </div>
{:else}
  <div class="agent" title={timestamp || undefined}>
    <span class="avatar">
      <GradientLogo size={20} />
    </span>
    <p class="text">{content}</p>
  </div>
{/if}

<style>
  .user {
    display: flex;
    justify-content: flex-end;
    min-width: 0;
  }
  .user .text {
    margin: 0;
    max-width: 70%;
    background: var(--bg-overlay);
    border: 1px solid var(--border-default);
    border-radius: var(--nt-radius-panel);
    padding: var(--nt-space-2) var(--nt-space-3);
    font-family: var(--nt-font-sans);
    font-size: 15px;
    line-height: 1.5;
    color: var(--text-primary);
    white-space: pre-wrap;
    word-break: break-word;
  }
  .agent {
    display: flex;
    align-items: flex-start;
    gap: var(--nt-space-2);
    min-width: 0;
  }
  .agent .avatar {
    flex: none;
    margin-top: 2px;
    display: inline-flex;
    border-radius: 50%;
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent-purple) 55%, transparent);
  }
  .agent .text {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 15px;
    line-height: 1.5;
    color: var(--text-primary);
    white-space: pre-wrap;
    word-break: break-word;
    min-width: 0;
  }
  @media (max-width: 767px) {
    .user .text {
      max-width: 85%;
    }
  }
</style>
