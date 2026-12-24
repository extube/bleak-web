<script lang="ts">
  /**
   * /profile/data (owner directive 2026-12-21, the 2026-12-24 amendment):
   * Data & Sessions — the saved dialogues of the ACTIVE agent (the
   * client-owned registry, the 2026-12-20 TWO-OWNER SPLIT). The session
   * LIST is REMOVED (owner directive 2026-12-24): the page leads with a
   * BIG size title — the total byte size of the saved transcripts,
   * formatted B/KB/MB/GB — followed by the portability pair — Export
   * sessions (JSON / Markdown) + Import sessions (the validated
   * notext-sessions JSON; re-seeds the registry with the imported
   * transcripts) — and the tombstone Delete-all (the ConfirmDialog).
   */
  import { resolve } from '$app/paths';
  import { locale, translate, type MessageKey } from '#lib/i18n/locale';
  import { get } from 'svelte/store';
  import { session } from '#lib/notext/session';
  import { activeAgent } from '#lib/notext/activeAgent';
  import {
    sessions as sessionsStore,
    sessionsStatus,
    deleteDialog,
    refreshSessions
  } from '#lib/notext/chatState';
  import {
    listDialogs,
    getTranscript,
    noteDialog,
    seedTranscript,
    type TranscriptEntry
  } from '#lib/notext/dialogStore';
  import ConfirmDialog from '#lib/components/notext/kit/ConfirmDialog.svelte';
  import BackButton from '#lib/components/notext/profile/BackButton.svelte';
  import BlockCard from '#lib/components/notext/profile/BlockCard.svelte';
  import MenuRow from '#lib/components/notext/profile/MenuRow.svelte';

  const profileHref = resolve('/profile');

  const title = $derived(translate($locale, 'nt.profile.data.title' as MessageKey));
  const back = $derived(translate($locale, 'nt.profile.back' as MessageKey));
  const desc = $derived(translate($locale, 'nt.profile.data.desc' as MessageKey));
  const emptyLabel = $derived(translate($locale, 'nt.profile.data.empty' as MessageKey));
  const sizeLabel = $derived(translate($locale, 'nt.profile.data.size' as MessageKey));
  const exportLabel = $derived(translate($locale, 'nt.profile.data.export' as MessageKey));
  const exportMdLabel = $derived(translate($locale, 'nt.profile.data.export_md' as MessageKey));
  const importLabel = $derived(translate($locale, 'nt.profile.data.import' as MessageKey));
  const importBad = $derived(translate($locale, 'nt.profile.data.import.bad' as MessageKey));
  const deleteAllLabel = $derived(translate($locale, 'nt.profile.data.delete_all' as MessageKey));
  const deleteAllTitle = $derived(
    translate($locale, 'nt.profile.data.delete_all.title' as MessageKey)
  );
  const deleteAllBody = $derived(
    translate($locale, 'nt.profile.data.delete_all.body' as MessageKey)
  );
  const deleteAllConfirm = $derived(
    translate($locale, 'nt.profile.data.delete_all.confirm' as MessageKey)
  );
  const cancelLabel = $derived(translate($locale, 'nt.common.cancel' as MessageKey));

  const isDemo = $derived($session?.demo === true);

  // --- the active agent (the same resolution the shell runs) -------------------
  const agent = $derived.by(() => {
    const agents = $session?.agents ?? [];
    if (agents.length === 0) return null;
    return agents.find((owned) => owned.id === $activeAgent) ?? agents[0] ?? null;
  });

  // --- the list (the registry IS the store; the harness layout drives the load) ---
  const list = $derived($sessionsStore);
  const status = $derived($sessionsStatus);

  function agentRef(): { id: string; slug: string } | null {
    return agent !== null ? { id: agent.id, slug: agent.slug } : null;
  }

  // --- the BIG size title (owner directive 2026-12-24) ---------------------------
  /** The total byte size of the agent's saved transcripts (the JSON
   * serialization of each transcript, UTF-8 encoded). */
  const totalBytes = $derived.by(() => {
    const ref = agentRef();
    if (ref === null) return 0;
    const encoder = new TextEncoder();
    let bytes = 0;
    for (const row of list) {
      const transcript = getTranscript(ref, row.id);
      bytes += encoder.encode(JSON.stringify(transcript)).length;
    }
    return bytes;
  });

  /** B → KB → MB → GB, one decimal above the byte tier. */
  function formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    const mb = kb / 1024;
    if (mb < 1024) return `${mb.toFixed(1)} MB`;
    return `${(mb / 1024).toFixed(1)} GB`;
  }

  const sizeTitle = $derived(formatSize(totalBytes));

  // --- export -------------------------------------------------------------------
  type ExportEntry = { role: 'user' | 'agent'; text: string; at: number };
  type ExportSession = {
    id: string;
    title: string;
    createdAt: number;
    lastActivity: number;
    transcript: ExportEntry[];
  };
  type ExportDoc = {
    kind: 'notext-sessions';
    version: 1;
    exportedAt: string;
    agent: { id: string; slug: string } | null;
    sessions: ExportSession[];
  };

  function buildExport(): ExportDoc {
    const ref = agentRef();
    const rows = ref !== null ? listDialogs(ref) : [];
    return {
      kind: 'notext-sessions',
      version: 1,
      exportedAt: new Date().toISOString(),
      agent: ref,
      sessions: rows.map((row) => {
        // the registry's summary stamps (ISO) → ms for the export doc
        const stamp = row.updated_at !== undefined ? Date.parse(row.updated_at) : NaN;
        const at = Number.isNaN(stamp) ? 0 : stamp;
        return {
          id: row.id,
          title: row.title ?? '',
          createdAt: at,
          lastActivity: at,
          transcript: (ref !== null ? getTranscript(ref, row.id) : []) as ExportEntry[]
        };
      })
    };
  }

  function download(name: string, content: string, mime: string): void {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportJson(): void {
    if (isDemo) return;
    const doc = buildExport();
    const slug = agent?.slug ?? 'agent';
    download(`${slug}-sessions.json`, JSON.stringify(doc, null, 2), 'application/json');
  }

  function exportMarkdown(): void {
    if (isDemo) return;
    const doc = buildExport();
    const slug = agent?.slug ?? 'agent';
    const lines: string[] = [`# notext sessions — ${slug}`, ''];
    for (const s of doc.sessions) {
      lines.push(`## ${s.title}`, '');
      for (const entry of s.transcript) {
        const who = entry.role === 'user' ? 'user' : 'agent';
        lines.push(`**${who}** (${new Date(entry.at).toISOString()})`, '', entry.text, '');
      }
      lines.push('---', '');
    }
    download(`${slug}-sessions.md`, lines.join('\n'), 'text/markdown');
  }

  // --- import --------------------------------------------------------------------
  let importInput: HTMLInputElement | null = $state(null);
  let importFeedback: { ok: boolean; text: string } | null = $state(null);

  function pickImport(): void {
    if (isDemo) return;
    importFeedback = null;
    importInput?.click();
  }

  async function onImportFile(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    const ref = agentRef();
    if (file === undefined || ref === null) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      importFeedback = { ok: false, text: importBad };
      return;
    }
    const n = importSessions(parsed, ref);
    importFeedback =
      n === null
        ? { ok: false, text: importBad }
        : { ok: true, text: translate(get(locale), 'nt.profile.data.import.ok' as MessageKey, { n: String(n) }) };
    if (n !== null) refreshSessions(ref);
  }

  /** Re-seed the registry from a validated export doc. Returns the
   * imported count, or null when the payload is not a valid export. */
  function importSessions(payload: unknown, ref: { id: string; slug: string }): number | null {
    if (typeof payload !== 'object' || payload === null) return null;
    const doc = payload as Record<string, unknown>;
    if (doc['kind'] !== 'notext-sessions' || !Array.isArray(doc['sessions'])) return null;
    // the plain array keeps the svelte/prefer-svelte-reactivity rule out —
    // the set is function-local and never reactive
    const existing: string[] = get(sessionsStore).map((row) => row.id);
    let count = 0;
    for (const raw of doc['sessions'] as unknown[]) {
      if (typeof raw !== 'object' || raw === null) continue;
      const s = raw as Record<string, unknown>;
      const id = typeof s['id'] === 'string' ? s['id'] : '';
      const transcript = s['transcript'];
      if (id === '' || !Array.isArray(transcript)) continue;
      const entries: TranscriptEntry[] = transcript
        .filter(
          (entry): entry is Record<string, unknown> =>
            typeof entry === 'object' && entry !== null
        )
        .filter((entry) => entry['role'] === 'user' || entry['role'] === 'agent')
        .filter((entry) => typeof entry['text'] === 'string')
        .map((entry) => ({
          role: entry['role'] === 'agent' ? ('agent' as const) : ('user' as const),
          text: String(entry['text']),
          at: typeof entry['at'] === 'number' ? (entry['at'] as number) : 0
        }));
      if (existing.includes(id)) continue; // the id exists — do not overwrite
      noteDialog(ref, id, {
        createdAt: typeof s['createdAt'] === 'number' ? (s['createdAt'] as number) : Date.now(),
        lastActivity:
          typeof s['lastActivity'] === 'number' ? (s['lastActivity'] as number) : Date.now()
      });
      seedTranscript(ref, id, entries);
      existing.push(id);
      count += 1;
    }
    return count;
  }

  // --- delete all ------------------------------------------------------------------
  let confirmAll = $state(false);

  function requestDeleteAll(): void {
    if (isDemo || list.length === 0) return;
    confirmAll = true;
  }

  function deleteAll(): void {
    const ref = agentRef();
    confirmAll = false;
    if (ref === null) return;
    for (const row of listDialogs(ref)) {
      deleteDialog(ref, row.id); // the tombstone delete per dialog
    }
    // the registry is empty now — refresh the store (refreshSessions is a
    // no-op when chatState's current agent pointer differs, e.g. a deep
    // entry straight onto /profile/data)
    sessionsStore.set([]);
    sessionsStatus.set('ready');
  }
</script>

<svelte:head>
  <title>{title} · notext</title>
</svelte:head>

<section class="page">
  <div class="page-title">
    <BackButton label={back} href={profileHref} />
    <h1 class="title">{title}</h1>
  </div>
  <p class="page-desc">{desc}</p>
  <div class="blocks">
    {#if isDemo}
      <p class="note">{translate($locale, 'nt.harness.empty.desc' as MessageKey)}</p>
    {:else if agent === null}
      <p class="note">{emptyLabel}</p>
    {:else}
      <BlockCard>
        <div class="stat">
          <!-- the BIG size title (owner directive 2026-12-24): the total
               byte size of the saved sessions, B/KB/MB/GB -->
          {#if status === 'loading'}
            <span class="stat-value muted" aria-hidden="true">—</span>
          {:else}
            <span class="stat-value">{sizeTitle}</span>
          {/if}
          <span class="stat-label">{sizeLabel}</span>
        </div>
        {#if status !== 'loading' && list.length === 0}
          <p class="note">{emptyLabel}</p>
        {/if}
      </BlockCard>
      <BlockCard>
        <MenuRow icon="data" label={exportLabel} onclick={exportJson} />
        <MenuRow icon="docs" label={exportMdLabel} onclick={exportMarkdown} />
        <MenuRow icon="more" label={importLabel} desc={importFeedback?.text} onclick={pickImport} />
        <MenuRow icon="logout" label={deleteAllLabel} danger onclick={requestDeleteAll} />
      </BlockCard>
    {/if}
  </div>
  <input
    bind:this={importInput}
    class="import-input"
    type="file"
    accept="application/json"
    onchange={(event) => void onImportFile(event)}
  />
  <ConfirmDialog
    open={confirmAll}
    title={deleteAllTitle}
    body={deleteAllBody}
    confirmLabel={deleteAllConfirm}
    {cancelLabel}
    danger
    onconfirm={deleteAll}
    oncancel={() => (confirmAll = false)}
  />
</section>

<style>
  .page {
    padding: var(--nt-space-4);
  }
  .page-title {
    display: flex;
    align-items: center;
    gap: var(--nt-space-3);
    margin: 0 0 var(--nt-space-2);
  }
  .title {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 20px;
    color: var(--text-primary);
  }
  .page-desc {
    margin: 0 0 var(--nt-space-6);
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.6;
  }
  .blocks {
    display: grid;
    gap: var(--nt-space-4);
    width: 100%;
    max-width: var(--nt-page-content-max);
  }
  /* the BIG size title (owner directive 2026-12-24) */
  .stat {
    display: grid;
    gap: var(--nt-space-1);
    justify-items: start;
    padding: var(--nt-space-2) var(--nt-space-4);
  }
  .stat-value {
    font-family: var(--nt-font-sans);
    font-size: 40px;
    font-weight: 700;
    line-height: 1.1;
    color: var(--text-primary);
    font-variant-numeric: tabular-nums;
  }
  .stat-value.muted {
    color: var(--text-tertiary);
  }
  .stat-label {
    font-family: var(--nt-font-sans);
    font-size: 13px;
    color: var(--text-secondary);
  }
  .note {
    margin: 0;
    font-family: var(--nt-font-sans);
    font-size: 14px;
    color: var(--text-secondary);
    line-height: 1.6;
  }
  .import-input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
    pointer-events: none;
  }
  @media (min-width: 768px) {
    .page {
      padding: var(--nt-space-6) var(--nt-space-8);
      max-width: calc(var(--nt-page-content-max) + 2 * var(--nt-space-8));
      margin-inline: auto;
    }
  }
</style>
