<script lang="ts">
  /**
   * SessionList (DESIGN §10, §3.1): the saved-sessions list of the active
   * agent — newest first (chatState's newestFirst), each row a
   * SessionListItem. Presentational: the layout owns the data + navigation.
   */
  import type { AskSessionSummary } from '@bleak/api-client/notext';
  import SessionListItem from './SessionListItem.svelte';

  interface Props {
    sessions: AskSessionSummary[];
    activeChatId: string | null;
    onselect: (id: string) => void;
    ondelete: (id: string) => void;
  }

  let { sessions, activeChatId, onselect, ondelete }: Props = $props();
</script>

<ul class="list">
  {#each sessions as session (session.id)}
    <SessionListItem
      session={session}
      active={session.id === activeChatId}
      onselect={onselect}
      ondelete={ondelete}
    />
  {/each}
</ul>

<style>
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 2px;
  }
</style>
