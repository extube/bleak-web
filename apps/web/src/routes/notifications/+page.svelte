<script lang="ts">
  /**
   * /notifications — the notifications page (DESIGN §4.40.G, TZ16-03;
   * header re-amended by §4.41.C, TZ17-01): ONE chronological feed of room
   * events, newest first, CLIENT-DERIVED from the already-polled snapshots
   * — no backend endpoint exists for it.
   *
   * One Poller (route file only, §2.2): listRoomUsers (roster name
   * resolution) + listHandshakesOfUser + listContactsSharedWith +
   * listChatsOfUser at 4 s, refresh() on mount and visibility regain,
   * stop() on teardown (G9). Every tick feeds the notifications store's
   * evaluate helpers (lib/stores/notifications.ts) — the detection rides
   * the EXISTING ticks, no new poller kind, no new endpoint (G8).
   *
   * §4.41.C (TZ17-01): the landed back-control + h1 top bar is REPLACED by
   * the SHARED RoomHeaderBar (§4.41.C-4 — byte-identical anatomy with
   * /chats: room name via ONE getRoom per mount, QR icon-button, Around
   * icon-button, blinking live-dot fed by the §4.41.I-4 `feedHealthy`
   * derived); the h1 «Уведомления»/"Notifications" moves to an in-page
   * TITLE ROW below the header (the /chats title-row pattern); the BACK
   * CONTROL IS REMOVED — the footer Notifications tab is the return path
   * (§4.41.B). Guard/chrome: identity required (§1.3 guard family); the
   * TabBar renders with NO active tab (aria-current absent). Visiting
   * marks ALL seen (markNotificationsSeen — the footer tab's dot clears
   * immediately, G7); no per-item read flags exist.
   *
   * Items (§4.40.G): incoming not-yet-mutual handshakes → action rows
   * (accent Handshake! → POST /api/handshake { from_address: me,
   * to_address: sender, status: 1 } — the persona Bearer is auto-injected —
   * morphing the item to the «Общаемся» link state on success; outline
   * Decline collapses the action row LOCALLY ONLY — nothing is sent; a 403
   * income-rule rejection renders the §2.9 state inline, aria-live polite,
   * the action row stays); contacts → all rows; chats → ONE morphing item
   * each (new dialog → dialog finished when done flips — never two).
   * Merged by created_at descending, capped at the newest 50.
   */
  import { get } from 'svelte/store';
  import { ApiError, NetworkError, type Chat, type Contact, type Handshake, type User } from '@bleak/api-client';
  import { identity, initIdentity } from '#lib/stores/identity';
  import { requireIdentityOrRedirect } from '#lib/nav/guard';
  import { api } from '#lib/api/client';
  import { Poller } from '#lib/polling/poller';
  import {
    deriveFeedItems,
    evaluateChatEvents,
    evaluateContactEvents,
    evaluateHandshakeEvents,
    feedHealthy,
    markNotificationsSeen,
    setFeedHealth,
    type FeedItem
  } from '#lib/stores/notifications';
  import { relativeTime } from '#lib/people/view';
  import { locale, translate } from '#lib/i18n/locale';
  import RoomHeaderBar from '#lib/components/chats/RoomHeaderBar.svelte';
  import NotificationItem, { type NotificationLink } from '#lib/components/notifications/NotificationItem.svelte';
  import SkeletonBlock from '#lib/components/SkeletonBlock.svelte';
  import ErrorBanner from '#lib/components/ErrorBanner.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';

  // Hard reload on a guarded route: hydrate identity defensively (idempotent).
  initIdentity();

  // --- polled live data (last-known snapshots survive failures) ----------
  let handshakes = $state<readonly Handshake[]>([]);
  let contacts = $state<readonly Contact[]>([]);
  let chats = $state<readonly Chat[]>([]);
  let users = $state<readonly User[]>([]);
  let loading = $state(true);
  let pollError = $state<null | { kind: 'network' | 'api'; message: string | null }>(null);

  // --- error mapping (§2.1: banner copy, recovery per poll tick) ---------
  function serverText(err: unknown): string | null {
    if (!(err instanceof ApiError)) return err instanceof Error ? err.message : null;
    const marker = ': ';
    const idx = err.message.indexOf(marker);
    return idx >= 0 ? err.message.slice(idx + marker.length) : err.message;
  }

  function errorFrom(cause: unknown): { kind: 'network' | 'api'; message: string | null } {
    if (cause instanceof NetworkError) return { kind: 'network', message: null };
    return { kind: 'api', message: serverText(cause) };
  }

  async function pollTick(): Promise<void> {
    const id = get(identity);
    if (!id) throw new Error('identity missing');
    const [nextUsers, nextHandshakes, nextContacts, nextChats] = await Promise.all([
      api.listRoomUsers(id.roomAddress),
      api.listHandshakesOfUser(id.userAddress),
      api.listContactsSharedWith(id.userAddress),
      api.listChatsOfUser(id.userAddress)
    ]);
    users = nextUsers;
    handshakes = nextHandshakes;
    contacts = nextContacts;
    chats = nextChats;
    // Detection rides the EXISTING ticks (§4.40.G-2, G8): each snapshot
    // feeds its evaluate helper (handshakes / contacts / chats — the chat
    // leg writes the per-persona bleak.chatDone map).
    evaluateHandshakeEvents(id.roomAddress, id.userAddress, handshakes);
    evaluateContactEvents(id.roomAddress, id.userAddress, contacts);
    evaluateChatEvents(id.roomAddress, id.userAddress, chats);
    loading = false;
    pollError = null;
    // §4.41.I-4: a successful tick IS a healthy feed — the store-published
    // health signal recovers here (the dot pulses again).
    setFeedHealth(true);
  }

  const poller = new Poller({
    intervalMs: 4000,
    backoffMs: 12_000,
    tick: pollTick,
    // §4.41.I-4: onStall publishes the error state — the shared header's
    // live-dot turns solid muted while the feed is in error/backoff.
    onStall: (cause) => {
      pollError = errorFrom(cause);
      setFeedHealth(false);
    }
  });

  // --- header room name (§4.41.C: ONE getRoom per mount, as /chats) -------
  // Public read, no token, NO poller. The address stands in until getRoom
  // resolves; a poll failure never touches the name.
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

  // Identity guard (§1.3) + poller lifecycle (route file only, §2.2 — G9:
  // stop() on teardown). Visiting /notifications marks ALL seen for the
  // active persona (G7 — the dot clears immediately).
  $effect(() => {
    if (!requireIdentityOrRedirect()) return;
    const id = get(identity);
    if (id) markNotificationsSeen(id.roomAddress, id.userAddress);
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

  // --- derived feed ---------------------------------------------------------
  const userByAddress = $derived(new Map(users.map((user) => [user.address, user])));

  function nameOf(address: string | null): string {
    if (!address) return '';
    return userByAddress.get(address)?.name ?? address;
  }

  /** Contact description: the content truncated to 60 chars (§4.40.G). */
  function truncate(text: string): string {
    return text.length > 60 ? `${text.slice(0, 60)}…` : text;
  }

  function ago(item: FeedItem): string {
    return relativeTime(item.createdAt, Date.now(), $locale);
  }

  /** The chat with one user, when one exists (dialog/contact link targets). */
  function chatWith(address: string): Chat | null {
    const id = me;
    if (!id) return null;
    const matches = chats.filter((chat) => {
      const list = chat.participants.map((p) => p.user);
      return list.includes(id.userAddress) && list.includes(address);
    });
    if (matches.length === 0) return null;
    return matches.reduce((newest, chat) => (chat.created_at > newest.created_at ? chat : newest));
  }

  // --- handshake item UI state (local only) --------------------------------
  // acceptState: 'chatting' — the POST succeeded, the item morphs to the
  // «Общаемся» link state (G2) until the next tick replaces it with the
  // chat's own dialog item; 'error' — the inline state under the action row
  // (kind 'income' = the §2.9 income-rule 403 copy, others the §2.1 inline
  // recovery copy), the action row STAYS (G3).
  interface AcceptState {
    state: 'chatting' | 'error';
    kind: 'income' | 'api' | 'network';
    text: string | null;
  }
  let acceptState = $state<Record<string, AcceptState>>({});
  let declined = $state<Record<string, true>>({});
  let sending = $state<Record<string, boolean>>({});

  async function accept(sender: string): Promise<void> {
    const id = me;
    if (!id || sending[sender]) return;
    sending = { ...sending, [sender]: true };
    try {
      await api.createHandshake({
        from_address: id.userAddress,
        to_address: sender,
        status: 1
      });
      acceptState = {
        ...acceptState,
        [sender]: { state: 'chatting', kind: 'income', text: null }
      };
      // The mutual pair creates the chat server-side — one refresh lands it
      // in the snapshot (the handshake item then yields to the dialog item).
      void poller.refresh();
    } catch (cause) {
      // A 403 is the §2.9 income-rule state: inline, action row stays, no
      // other request is sent (G3). Other causes recover inline too.
      acceptState = {
        ...acceptState,
        [sender]: {
          state: 'error',
          kind:
            cause instanceof ApiError
              ? cause.status === 403
                ? 'income'
                : 'api'
              : 'network',
          text: serverText(cause)
        }
      };
    } finally {
      sending = { ...sending, [sender]: false };
    }
  }

  /** Decline collapses the action row LOCALLY ONLY — nothing is sent (G4). */
  function decline(sender: string): void {
    declined = { ...declined, [sender]: true };
  }

  interface Row {
    key: string;
    /** Handshake rows only: the sender the actions act on. */
    sender: string | null;
    glyph: 'contact-share' | 'contact-card' | 'dialog-lines' | 'status-finished';
    title: string;
    description: string;
    time: string;
    link: NotificationLink | null;
    mode: 'plain' | 'actions' | 'chatting' | 'declined' | 'income';
    acceptLabel: string;
    declineLabel: string;
    chattingLabel: string;
    incomeLimit: string;
    incomeText: string | null;
    chattingLink: NotificationLink | null;
    sending: boolean;
  }

  const rows = $derived.by(() => {
    const id = me;
    if (!id) return [];
    const loc = $locale;
    return deriveFeedItems({ me: id.userAddress, handshakes, contacts, chats }).map((item): Row => {
      const base = {
        time: ago(item),
        acceptLabel: translate(loc, 'notif.handshake.accept'),
        declineLabel: translate(loc, 'notif.handshake.decline'),
        chattingLabel: translate(loc, 'hs.chatting'),
        incomeLimit: '',
        incomeText: null as string | null,
        link: null as NotificationLink | null,
        chattingLink: null as NotificationLink | null,
        mode: 'plain' as Row['mode'],
        sending: false
      };
      if (item.kind === 'contact') {
        const chat = item.from ? chatWith(item.from) : null;
        return {
          ...base,
          key: `ct:${item.from}:${item.createdAt}`,
          sender: null,
          glyph: 'contact-card',
          title: translate(loc, 'notif.contact.title', { name: nameOf(item.from) }),
          description: truncate(item.content),
          link: chat ? { kind: 'dialog', address: chat.address } : { kind: 'chats' }
        };
      }
      if (item.kind === 'dialog') {
        const link: NotificationLink = { kind: 'dialog', address: item.chatAddress };
        return item.done
          ? {
              ...base,
              key: `dl:${item.chatAddress}`,
              sender: null,
              glyph: 'status-finished',
              title: translate(loc, 'notif.dialog.finished'),
              description: nameOf(item.counterpart),
              link
            }
          : {
              ...base,
              key: `dl:${item.chatAddress}`,
              sender: null,
              glyph: 'dialog-lines',
              title: translate(loc, 'notif.dialog.new'),
              description: nameOf(item.counterpart),
              link
            };
      }
      // Incoming handshake — the actionable row (G2–G4).
      const state = acceptState[item.sender];
      const chat = chatWith(item.sender);
      const mode: Row['mode'] =
        declined[item.sender] === true
          ? 'declined'
          : state?.state === 'chatting'
            ? 'chatting'
            : state?.state === 'error'
              ? 'income'
              : 'actions';
      return {
        ...base,
        key: `hs:${item.sender}:${item.createdAt}`,
        sender: item.sender,
        glyph: 'contact-share',
        title: nameOf(item.sender),
        description: translate(loc, 'hs.added_you'),
        mode,
        sending: sending[item.sender] === true,
        incomeLimit: state
          ? state.kind === 'income'
            ? translate(loc, 'hs.income_limit')
            : state.kind === 'api'
              ? translate(loc, 'common.error.api')
              : translate(loc, 'common.error.network')
          : '',
        incomeText: state?.text ?? null,
        chattingLink: chat ? { kind: 'dialog', address: chat.address } : { kind: 'chats' }
      };
    });
  });

  // §4.41.C-3: the back control is REMOVED — the footer Notifications tab
  // (§4.41.B) is the return path; no back handler survives.
</script>

<svelte:head>
  <title>{translate($locale, 'notif.title')}</title>
</svelte:head>

<!-- §4.41.C-3: the SHARED header (RoomHeaderBar — byte-identical anatomy
     with /chats): room name · QR · Around · blinking live-dot fed by the
     §4.41.I-4 feedHealthy derived. -->
<RoomHeaderBar roomName={me ? (roomName ?? me.roomAddress) : null} healthy={$feedHealthy} />

<main class="notifications-page">
  <!-- §4.41.C-3: the «Уведомления»/"Notifications" title row below the
       header (the /chats title-row pattern) — the h1 moved here from the
       landed top bar. -->
  <header class="title-row">
    <h1>{translate($locale, 'notif.title')}</h1>
  </header>

  {#if pollError}
    <ErrorBanner
      kind={pollError.kind}
      message={pollError.message}
      onretry={() => void poller.refresh()}
    />
  {/if}

  {#if loading && rows.length === 0}
    <!-- Loading: 2 skeleton cards (§4.40.G). -->
    <ul class="feed" aria-hidden="true">
      {#each [0, 1] as skeleton (skeleton)}
        <li class="skeleton-card pixel-corners">
          <div class="skeleton-bars">
            <SkeletonBlock width="45%" height="16px" />
            <SkeletonBlock width="70%" height="14px" />
          </div>
        </li>
      {/each}
    </ul>
  {:else if me && !loading && rows.length === 0}
    <EmptyState
      message={translate($locale, 'notif.empty')}
      hint={translate($locale, 'notif.empty.hint')}
      icon="bell"
    />
  {:else}
    <ul class="feed" class:dimmed={pollError !== null}>
      {#each rows as row (row.key)}
        <NotificationItem
          glyph={row.glyph}
          title={row.title}
          description={row.description}
          time={row.time}
          link={row.link}
          mode={row.mode}
          acceptLabel={row.acceptLabel}
          declineLabel={row.declineLabel}
          chattingLabel={row.chattingLabel}
          chattingLink={row.chattingLink}
          incomeLimit={row.incomeLimit}
          incomeText={row.incomeText}
          sending={row.sending}
          onaccept={() => row.sender && void accept(row.sender)}
          ondecline={() => row.sender && decline(row.sender)}
        />
      {/each}
    </ul>
  {/if}
</main>

<style>
  .notifications-page {
    flex: 1;
    width: 100%;
    max-width: 720px;
    margin: 0 auto;
    /* the SHARED fixed 56px header overlays the viewport top — the content
     * column clears it (the /chats recipe; the TabBar clearance stays) */
    padding: calc(56px + var(--space-5)) var(--space-4)
      calc(var(--bottom-tabbar-height) + var(--space-5));
    display: flex;
    flex-direction: column;
  }
  /* §4.41.C-3: the title row below the shared header (the /chats
   * title-row pattern; the h1 moved here from the landed top bar). */
  .title-row h1 {
    margin: 0;
    font-size: 32px;
  }
  .feed {
    list-style: none;
    margin: var(--space-4) 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    transition: opacity 200ms ease-out;
  }
  .feed.dimmed {
    opacity: 0.5;
  }
  .skeleton-card {
    background: var(--color-surface);
    padding: var(--space-4);
  }
  .skeleton-bars {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
</style>
