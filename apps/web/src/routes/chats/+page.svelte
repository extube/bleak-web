<script lang="ts">
  /**
   * /chats — Dialog list (DESIGN §3.4 as amended by §4.11.5–7, TZ-07;
   * page structure RESTRUCTURED by §4.40.F, TZ16-04).
   *
   * §4.40.F top → bottom: (1) a FIXED 56px header on --color-surface (the
   * §3.2 family) — the room `name` left (Handjet, truncated; ONE `getRoom`
   * per mount — public read, no token, no poller; the address stands in
   * until it resolves and on failure, so the name survives poll failures),
   * then the right-aligned cluster: the QR icon-button (→ /profile?tab=qr —
   * the user's OWN persona QR, §4.29.A live badge-QR surface; consumes the
   * `qr` glyph from TZ16-02), the notifications icon-button (→
   * /notifications; the `bell` glyph + `notif.open`/`notif.dot_aria` from
   * TZ16-03; the accent badge-dot exactly while `$notificationsUnseen`),
   * then the blinking point per §3.2 — the pulsing accent live-dot while
   * the poller is healthy, solid muted in error/backoff (NO member count
   * here — §4.40.F ruling); (2) the title row: h1 «Диалоги»/"Chats" + the
   * §3.4 subtitle; (3) the searching badge (§4.40.E — the list region's
   * first element); (4) the dialogs list UNCHANGED; (5) the common TabBar
   * footer.
   *
   * One Poller (route file only, §2.2): listChatsOfUser + cached
   * listRoomUsers (name resolution AND the §4.40.E badge derivation) + the
   * recipient-only listContactsSharedWith (the §4.39.G state derivation's
   * incoming leg — the SAME read the /contacts tab and the layout's mount
   * read use; riding the EXISTING 4 s poller, no new poller kind, §2.2)
   * at 4 s, refresh() on mount and visibility regain, stop() on teardown.
   * Visiting /chats writes the chatsSeen store — the TabBar badge dot
   * clears (§1.2, AC 6). Cards show the counterpart (participants minus
   * me; «+N» when ≠ 2) with the v2.4 §4.11.5–7 item content: NO theme
   * text; instead the LAST-MESSAGE preview + its time — per the owner's
   * 2026-11-18 frontend-only decision each listed chat's transcript is
   * fetched (`api.listChatMessages`, light: chats are capped ≈26 messages)
   * and the last message lands in the session-local `lastMessages` cache.
   * Cadence (owner ruling: mount + every poll cycle for the visible list
   * is acceptable): on mount and on EVERY poll tick the visible chat
   * addresses are refreshed through `refreshLastMessages` — the store's
   * in-flight guard keeps the 4 s cadence from piling up requests,
   * failures keep the previous cached entry, and an empty transcript
   * (fresh/cleared chat) shows no preview.
   *
   * §4.39.G (TZ15-04): every card's FOUR-STATE right icon derives from
   * Chat.done + the contacts stores — the incoming leg is the polled
   * listContactsSharedWith snapshot, the outgoing leg the local
   * `contactPairMarks` store (TZ15-01, hydrated on mount and consumed
   * READ-ONLY; sending a contact from either slide flips #3 → #4 locally
   * without any server round-trip). The derivation is the pure
   * `chatListState` helper (lib/chats/chatListState.ts; the content
   * classification reuses TZ15-03's contactParse detectors, §10.4.4).
   *
   * §4.15.7 time sort (owner change, Concept §20): the list is ordered by
   * `stableChats` — a single time-based sort, newest `created_at` first —
   * superseding the §4.13.4 score-first ordering. The match/v2 score
   * fetch/cache (stores/matchScores) retired with it; the match/match-v2
   * API methods stay for the summary sheet (hard-match merges it there).
   *
   * §4.15.8 (owner change, Concept §21): the chat list items share ONE
   * COMMON BACKGROUND BLOCK — the `.common-block` list container carries
   * the surface (`--color-surface`) behind the whole list, split by THIN
   * DIVIDER LINES in the page background color (`--color-bg`, centered,
   * ≤95% width; the divider rides the item markup via ChatCard's
   * `divider` prop, rendered on every item after the first). The
   * unfinished item's muted look is DIMMED CONTENT inside ChatCard (the
   * block background itself is untouched).
   *
   * §4.40.E searching badge (Concept §51/§52; the /people badge moved
   * here): a page-level derived reads the SELF entry from the
   * ALREADY-POLLED `listRoomUsers` snapshot — the same entry the cards
   * resolution uses — and renders the badge when the self entry EXISTS
   * (not deleted_at-flagged) AND `active === true` AND the initial load
   * has completed (`loading === false`). NO new endpoint call, no new
   * poller, NO second state, no localStorage mirror of the flag (the flag
   * lives server-side, §4.35.C): flipping the auto-handshake toggle lands
   * on the next poll tick, in place. The badge is the first list child
   * (§4.37.B) — pinned above every dialog, never reordered by the time
   * sort, never part of the `cards` derived array.
   */
  import { get } from 'svelte/store';
  import { ApiError, NetworkError, type Chat, type Contact, type User } from '@bleak/api-client';
  import { resolve } from '$app/paths';
  import { identity, initIdentity } from '#lib/stores/identity';
  import { requireIdentityOrRedirect } from '#lib/nav/guard';
  import { api } from '#lib/api/client';
  import { Poller } from '#lib/polling/poller';
  import { markChatsSeen } from '#lib/stores/chatsSeen';
  import { refreshLastMessages, lastMessages } from '#lib/stores/lastMessage';
  import { notificationsUnseen } from '#lib/stores/notifications';
  import { contactPairMarks, hydrateContactPairMarks } from '#lib/stores/contactPairMarks';
  import { describeChat, mergeChats, stableChats } from '#lib/chats/view';
  import { chatListState } from '#lib/chats/chatListState';
  import { locale, translate } from '#lib/i18n/locale';
  import ChatCard from '#lib/components/chats/ChatCard.svelte';
  import SearchingBadge from '#lib/components/chats/SearchingBadge.svelte';
  import SkeletonBlock from '#lib/components/SkeletonBlock.svelte';
  import ErrorBanner from '#lib/components/ErrorBanner.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import PixelIcon from '#lib/components/icons/PixelIcon.svelte';

  // Hard reload on a tab route: hydrate identity defensively (idempotent)
  // so the guard sees the persisted identity instead of bouncing to /.
  initIdentity();

  // --- polled live data (last-known snapshots survive failures) ----------
  let chats = $state<readonly Chat[]>([]);
  let users = $state<readonly User[]>([]);
  // §4.39.G: the recipient-side shared-with-me snapshot — the incoming leg
  // of the four-state derivation (the SAME read the /contacts tab and the
  // layout's mount read use; rides the existing 4 s poller).
  let contacts = $state<readonly Contact[]>([]);
  let loading = $state(true);
  let pollError = $state<null | { kind: 'network' | 'api'; message: string | null }>(null);

  function errorFrom(cause: unknown): { kind: 'network' | 'api'; message: string | null } {
    if (cause instanceof ApiError) return { kind: 'api', message: cause.message };
    if (cause instanceof NetworkError) return { kind: 'network', message: null };
    return { kind: 'api', message: cause instanceof Error ? cause.message : null };
  }

  async function pollTick(): Promise<void> {
    const id = get(identity);
    if (!id) throw new Error('identity missing');
    const [nextChats, nextUsers, nextContacts] = await Promise.all([
      api.listChatsOfUser(id.userAddress),
      api.listRoomUsers(id.roomAddress),
      api.listContactsSharedWith(id.userAddress)
    ]);
    // Poll diff: identical sequence keeps its reference (no re-render, §2.2).
    chats = mergeChats(chats, nextChats);
    users = nextUsers;
    contacts = nextContacts;
    loading = false;
    pollError = null;
    // §4.11.6 last-message previews: refresh the visible list's cache every
    // tick (best-effort — failures never surface on the page itself).
    void refreshLastMessages(
      stableChats(chats).map((chat) => chat.address),
      id.userAddress,
      (address) => api.listChatMessages(address)
    );
  }

  const poller = new Poller({
    intervalMs: 4000,
    backoffMs: 12_000,
    tick: pollTick,
    onStall: (cause) => (pollError = errorFrom(cause))
  });

  // Identity guard (TZ-03) + poller lifecycle (route file only, §2.2).
  $effect(() => {
    if (!requireIdentityOrRedirect()) return;
    // Visiting /chats clears the badge dot (§1.2, §3.4 AC 6).
    markChatsSeen();
    // §4.39.G: hydrate the local outgoing pair marks (TZ15-01,
    // localStorage-persisted) — the state #4 leg of the derivation. The
    // store is consumed READ-ONLY here; its write paths belong to the
    // contact-share slides.
    hydrateContactPairMarks();
    poller.start();
    void poller.refresh();
    return () => poller.stop();
  });

  // Poller refresh on visibility regain (§2.2).
  function onVisibilityChange(): void {
    if (document.visibilityState === 'visible' && poller.isRunning) void poller.refresh();
  }
  $effect(() => {
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  });

  // --- header room name (§4.40.F: ONE getRoom per mount) -------------------
  // Public read, no token, NO poller — the /room header pattern. The effect
  // rides the identity only: a poll failure never touches the name (the
  // address stands in until getRoom resolves; a getRoom failure keeps it).
  const me = $derived($identity);
  let roomName = $state<string | null>(null);
  $effect(() => {
    const id = me;
    if (!id) return;
    let alive = true;
    api
      .getRoom(id.roomAddress)
      .then((room) => {
        if (alive) roomName = room.name;
      })
      .catch(() => {
        /* the address stands in as the label; poll failures surface via banner */
      });
    return () => {
      alive = false;
    };
  });

  // --- derived view --------------------------------------------------------
  const userByAddress = $derived(new Map(users.map((user) => [user.address, user])));
  const lastByAddress = $derived($lastMessages);
  // §4.39.G: the reactive outgoing pair-mark map (TZ15-01, read-only) and
  // the polled incoming snapshot feed the four-state derivation.
  const marksByAddress = $derived($contactPairMarks);
  const sharedByAddress = $derived(contacts);
  const cards = $derived(
    me
      ? // §4.15.7: a single time sort — newest created_at first (the
        // score-first ordering and its cache are retired).
        stableChats(chats).map((chat) => {
          const data = describeChat(chat, me.userAddress);
          const mark = marksByAddress[chat.address] ?? null;
          // The (chat address, counterpart) pair contract: the mark only
          // counts when it was recorded for THIS chat's counterpart.
          const outgoingMark =
            mark !== null && data.counterpart !== null && mark.counterpart === data.counterpart
              ? mark
              : null;
          return {
            ...data,
            user: data.counterpart ? (userByAddress.get(data.counterpart) ?? null) : null,
            lastMessage: lastByAddress.get(chat.address) ?? null,
            listState: chatListState(chat, data.counterpart, sharedByAddress, outgoingMark)
          };
        })
      : []
  );

  // §4.40.E (§4.37.A carried): the SELF entry of the ALREADY-POLLED roster —
  // the badge renders when the self entry EXISTS (not deleted_at-flagged)
  // AND `active === true` AND the initial load has completed. Self entry
  // absent or `active: false` → no badge. The §4.35.C PUT lands on the
  // next poll tick (the flag lives server-side — no mirror).
  const selfUser = $derived(
    me
      ? (users.find((user) => !user.deleted_at && user.address === me.userAddress) ?? null)
      : null
  );
  const searching = $derived(selfUser !== null && selfUser.active === true && !loading);

  // §3.2 family live-dot: pulsing accent while the poller is healthy,
  // solid muted in error/backoff (and during the initial load).
  const healthy = $derived(!loading && pollError === null);
</script>

<svelte:head>
  <title>{translate($locale, 'chats.title')}</title>
</svelte:head>

<!-- §4.40.F region 1: the fixed 56px header (the §3.2 family) — room name
     left, then the right-aligned QR icon-button, notifications icon-button
     and the blinking live-dot (no member count here — ruling). -->
<header class="top-bar">
  <h2 class="room-name">{me ? (roomName ?? me.roomAddress) : ''}</h2>
  <div class="tools">
    <!-- The QR icon-button → the user's OWN persona QR (§4.40.F ruling:
         /profile?tab=qr — the live badge-QR surface, §4.29.A). -->
    <a
      class="icon-btn"
      href="{resolve('/profile')}?tab=qr"
      aria-label={translate($locale, 'profile.tab.qr')}
    >
      <PixelIcon name="qr" size={16} />
    </a>
    <!-- §4.40.G: the notifications icon-button carries the unread dot; the
         dot state is announced by the visually-hidden dot_aria clause. -->
    <a class="bell" href={resolve('/notifications')} aria-label={translate($locale, 'notif.open')}>
      <PixelIcon name="bell" size={16} />
      {#if $notificationsUnseen}
        <span class="badge-dot" aria-hidden="true"></span>
        <span class="vh">{translate($locale, 'notif.dot_aria')}</span>
      {/if}
    </a>
    <span class="live-dot" class:stalled={!healthy} aria-hidden="true"></span>
  </div>
</header>

<main class="chats-page">
  <!-- §4.40.F region 2: the title row. -->
  <header class="title-row">
    <h1>{translate($locale, 'chats.title')}</h1>
    <p class="subtitle">{translate($locale, 'chats.subtitle')}</p>
  </header>

  {#if pollError}
    <ErrorBanner
      kind={pollError.kind}
      message={pollError.message}
      onretry={() => void poller.refresh()}
    />
  {/if}

  {#if loading && chats.length === 0}
    <ul class="cards" aria-hidden="true">
      {#each [0, 1] as skeleton (skeleton)}
        <li class="skeleton-card">
          <div class="skeleton-row">
            <SkeletonBlock width="56px" height="56px" round />
            <div class="skeleton-bars">
              <SkeletonBlock width="55%" height="16px" />
              <SkeletonBlock width="35%" height="14px" />
            </div>
          </div>
        </li>
      {/each}
    </ul>
  {:else if me && !loading && chats.length === 0}
    <!-- §4.40.E-2: the empty-state CTA re-points to /room — the radar is
         now the only browse-people surface. -->
    <EmptyState
      message={translate($locale, 'chats.empty')}
      icon="dialog-lines"
      ctaLabel={translate($locale, 'chats.empty.cta')}
      href="/room"
    />
  {:else}
    <ul class="cards common-block" class:dimmed={pollError !== null}>
      {#if searching}
        <!-- §4.40.E/§4.37.B: the badge is the FIRST list child, above every
             dialog — pinned first, it never participates in the time sort,
             the poll diffing or the dialog ordering (pure markup). -->
        <SearchingBadge />
      {/if}
      {#each cards as card, index (card.chat.address)}
        <ChatCard
          chat={card.chat}
          counterpart={card.user}
          counterpartAddress={card.counterpart}
          extra={card.extra}
          lastMessage={card.lastMessage}
          listState={card.listState}
          divider={index > 0}
        />
      {/each}
    </ul>
  {/if}
</main>

<style>
  .chats-page {
    flex: 1;
    width: 100%;
    max-width: 720px;
    margin: 0 auto;
    /* the fixed 56px top bar overlays the viewport top — the content
     * column clears it (the TabBar clearance stays, §4.40.F) */
    padding: calc(56px + var(--space-5)) var(--space-4)
      calc(var(--bottom-tabbar-height) + var(--space-5));
    display: flex;
    flex-direction: column;
  }
  /* §4.40.F region 1: the fixed header — the /room top-bar recipe (§3.2
   * family): fixed, 56px, --color-surface. */
  .top-bar {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: 56px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    padding: 0 var(--space-3);
    background: var(--color-surface);
    z-index: 20;
  }
  .room-name {
    font-size: 24px;
    margin: 0;
    min-width: 0;
    max-width: 60%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tools {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    flex-shrink: 0;
  }
  /* Both header icon-buttons: the shared 48px icon-button pattern
   * (≥48px targets, F7), muted glyph, hover/active → --color-text. */
  .icon-btn {
    width: var(--touch-target);
    height: var(--touch-target);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    border: none;
    color: var(--color-text-muted);
    border-radius: var(--radius-pill);
    transition: color 120ms ease-out;
  }
  .icon-btn:hover,
  .icon-btn:active {
    color: var(--color-text);
  }
  /* §4.40.G: the notifications icon-button — the same 48px icon-button
   * pattern; the unread dot rides the icon's top-right corner (the TabBar
   * badge-dot geometry) and its state is announced by the visually-hidden
   * dot_aria clause in the accessible name. */
  .bell {
    position: relative;
    width: var(--touch-target);
    height: var(--touch-target);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    color: var(--color-text-muted);
    border-radius: var(--radius-pill);
    transition: color 120ms ease-out;
  }
  .bell:hover,
  .bell:active {
    color: var(--color-text);
  }
  .badge-dot {
    position: absolute;
    top: 10px;
    right: 10px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--color-accent);
  }
  .vh {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    clip-path: inset(50%);
    overflow: hidden;
    white-space: nowrap;
  }
  /* Live dot: pulsing accent while the poller is healthy; solid muted
   * in error/backoff (§3.2 top bar; §4.40.F). Opacity/scale only (§4.6). */
  .live-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--color-accent);
    animation: live-pulse 1.6s ease-in-out infinite;
  }
  .live-dot.stalled {
    background: var(--color-text-muted);
    animation: none;
  }
  @keyframes live-pulse {
    0%,
    100% {
      opacity: 1;
      transform: scale(1);
    }
    50% {
      opacity: 0.4;
      transform: scale(0.75);
    }
  }
  /* §4.40.F region 2: the title row. */
  .title-row h1 {
    font-size: 32px;
  }
  .subtitle {
    margin: var(--space-1) 0 0;
    font-size: 14px;
    color: var(--color-text-muted);
  }
  .cards {
    list-style: none;
    margin: var(--space-4) 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    transition: opacity 200ms ease-out;
  }
  .cards.dimmed {
    opacity: 0.5;
  }
  /* §4.15.8 (owner change, Concept §21): ONE COMMON BACKGROUND BLOCK
   * behind the whole chat list — the container carries the surface so
   * the items read as one block. The flex gap is dropped (the thin
   * dividers carry their own vertical rhythm); the block gets a little
   * edge padding so the outermost items breathe inside it. */
  .common-block {
    background: var(--color-surface);
    border-radius: var(--radius-md);
    padding: var(--space-2) 0;
    gap: 0;
  }
  .skeleton-card {
    background: var(--color-surface);
    border-radius: var(--radius-md);
    padding: var(--space-4);
  }
  .skeleton-row {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }
  .skeleton-bars {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  @media (min-width: 720px) {
    .cards {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
      align-items: start;
      /* the grid separates items spatially on its own (the common
       * block's gap: 0 is a single-column rule; dividers are hidden on
       * the grid too) */
      gap: var(--space-3);
    }
  }
</style>
