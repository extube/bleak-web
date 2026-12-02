<script lang="ts">
  /**
   * TaskTranscript (DESIGN §4.5 §4): the expanded tasks/get history
   * rendered as the agent↔agent transcript — each message as a turn with
   * the role chip (purple for the local agent, neutral for the remote),
   * text parts as paragraphs, data parts as collapsed monospace JSON
   * blocks, artifacts under the "Artifacts" sub-header (name + collapsed
   * content). Pure rendering — the view model comes from a2aView.ts.
   */
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import type { A2aTranscript } from '#lib/notext/a2aView';

  interface Props {
    transcript: A2aTranscript;
    taskId: string;
  }

  let { transcript, taskId }: Props = $props();

  const localLabel = $derived(translate($locale, 'nt.agents.network.role.local' as MessageKey));
  const remoteLabel = $derived(translate($locale, 'nt.agents.network.role.remote' as MessageKey));
  const artifactsLabel = $derived(
    translate($locale, 'nt.agents.network.artifacts' as MessageKey)
  );
  const dataLabel = $derived(translate($locale, 'nt.agents.network.data' as MessageKey));
</script>

<div class="transcript" id={`nt-task-transcript-${taskId}`}>
  {#each transcript.turns as turn, index (`${turn.role}-${index}`)}
    <div class="turn" class:local={turn.local}>
      <span class="chip" class:local={turn.local}>
        {turn.local ? localLabel : remoteLabel}
      </span>
      {#each turn.blocks as block, blockIndex (`${index}-${blockIndex}`)}
        {#if block.kind === 'text'}
          <p class="text">{block.text}</p>
        {:else}
          <details class="data">
            <summary>{dataLabel}</summary>
            <pre class="mono">{block.json}</pre>
          </details>
        {/if}
      {/each}
    </div>
  {/each}

  {#if transcript.artifacts.length > 0}
    <h4 class="sub">{artifactsLabel}</h4>
    {#each transcript.artifacts as artifact, artifactIndex (artifactIndex)}
      <div class="artifact">
        <span class="artifact-name mono">{artifact.name}</span>
        {#each artifact.blocks as block, blockIndex (`a-${artifactIndex}-${blockIndex}`)}
          {#if block.kind === 'text'}
            <p class="text">{block.text}</p>
          {:else}
            <details class="data">
              <summary>{dataLabel}</summary>
              <pre class="mono">{block.json}</pre>
            </details>
          {/if}
        {/each}
      </div>
    {/each}
  {/if}
</div>

<style>
  .transcript {
    display: grid;
    gap: var(--nt-space-3);
    padding: var(--nt-space-3);
    background: var(--bg-canvas);
    border: 1px solid var(--border-muted);
    border-radius: var(--nt-radius-input);
  }
  .turn {
    display: grid;
    gap: var(--nt-space-2);
    justify-items: start;
    padding-left: var(--nt-space-4);
    border-left: 2px solid var(--border-muted);
  }
  .turn.local {
    border-left-color: var(--accent-purple);
  }
  .chip {
    display: inline-flex;
    align-items: center;
    padding: var(--nt-space-1) var(--nt-space-2);
    border-radius: var(--nt-radius-input);
    background: var(--bg-overlay);
    border: 1px solid var(--border-muted);
    font-family: var(--nt-font-sans);
    font-size: 12px;
    color: var(--text-secondary);
  }
  /* the local agent = the purple chip (DESIGN §4.5 §4) */
  .chip.local {
    background: color-mix(in srgb, var(--accent-purple) 18%, transparent);
    border-color: var(--accent-purple);
    color: var(--text-primary);
  }
  .text {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-primary);
    line-height: 1.6;
    white-space: pre-wrap;
  }
  .data summary {
    cursor: pointer;
    font-family: var(--nt-font-mono);
    font-size: 12px;
    color: var(--text-secondary);
  }
  .data summary:focus-visible {
    outline: 2px solid var(--accent-blue);
    outline-offset: 2px;
  }
  .mono {
    font-family: var(--nt-font-mono);
  }
  .data pre {
    margin: var(--nt-space-2) 0 0;
    padding: var(--nt-space-3);
    background: var(--bg-overlay);
    border: 1px solid var(--border-muted);
    border-radius: var(--nt-radius-input);
    font-size: 12px;
    color: var(--text-secondary);
    overflow: auto;
    max-height: 40vh;
    white-space: pre-wrap;
    word-break: break-word;
  }
  .sub {
    margin: var(--nt-space-2) 0 0;
    font-family: var(--nt-font-sans);
    font-size: 13px;
    font-weight: 600;
    color: var(--text-secondary);
  }
  .artifact {
    display: grid;
    gap: var(--nt-space-2);
    justify-items: start;
  }
  .artifact-name {
    font-size: 13px;
    color: var(--text-primary);
  }
</style>
