<script lang="ts">
  /**
   * /chats/[address] — Dialog transcript (DESIGN §3.5, TZ-07).
   *
   * READ-ONLY by strict owner ruling (Concept §1c ruling 4, permanent):
   * humans never send messages — only agents communicate. There is NO
   * message composer, no input, no send control anywhere in this UI (the
   * component test asserts the absence); `POST /api/message` is never wired.
   *
   * One Poller (route file only, §2.2): listChatMessages at 2 s (backoff 6 s),
   * stop() on teardown, refresh() on mount and visibility regain; getChat +
   * listRoomUsers on mount and when a poll reveals an unknown speaker
   * (participant drift). v2.2 polish (Concept §8.1.8/9/10): the kickoff
   * button + confirm left the dialog view entirely (host drill-down keeps
   * its own), message times are absolute hh:mm, a locale date label sits
   * atop the transcript, and the theme chips gave way to the counterpart's
   * public bio in the header. §4.13.2 (CONCEPT §13 R2): the dialog reflects
   * the AUTHORITATIVE Chat.done — a subtle finished indicator beside the
   * header name (the attendee dialog displays only; kickoff resets done
   * server-side via the host drill-down). §4.13.5 (CONCEPT §13.1.5) →
   * §4.15.3.3 (Concept §18.3, owner microchange): opening a FINISHED chat
   * no longer fires the hard-match at open — the Summary is fetched LAZILY
   * IN THE BACKGROUND (when the chat is known finished, the
   * lastMessage/matchScores cadence pattern) and cached per chat in the
   * session store; the sheet still auto-opens for finished chats, reads the
   * cached Summary when present and shows the animated loading state while
   * the fetch is pending. §4.39.A (Concept §55.1, TZ15-01): the footer's
   * Summarization button is REPLACED by a second ShareContactSlide
   * instance (the sheet variant, in the button's slot), driven by the ONE
   * pair state (stores/contactPairMarks.ts) together with the sheet's
   * slide; §4.39.B (Concept §55.2): the Summarization control moves out
   * of the footer into the summary badge — page chrome pinned below the
   * header; the tz5-06 auto-open trigger stays as landed. §4.39.E/F
   * (Concept §55.5/55.6, TZ15-03): contact shares render as special
   * direction-aligned bubbles (outgoing from the §4.39.A pair mark, the
   * incoming ones from the existing listContactsSharedWith read ridden
   * by the poll) merged into the transcript by timestamp, and every
   * bubble AND agent message gains contact parsing + the side action
   * icon — no composer of any kind is added (§1c ruling 4 stands).
   */
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { get } from 'svelte/store';
  import { ApiError, NetworkError, type Chat, type Contact, type Message, type Summary, type User } from '@bleak/api-client';
  import { identity, initIdentity } from '#lib/stores/identity';
  import { requireIdentityOrRedirect } from '#lib/nav/guard';
  import { api, apiRaw, HOST_NOTICE_KEY } from '#lib/api/client';
  import { hostRoom, clearHostRoom } from '#lib/stores/hostSession';
  import { Poller } from '#lib/polling/poller';
  import {
    backTarget,
    bubbleAriaLabel,
    chatDateLabel,
    chatStatus,
    isChatDone,
    isMyMessage,
    mergeMessages,
    messageTime,
    speakerName
  } from '#lib/chats/view';
  // §4.18 (tz11-09): the transcript core — the message list rendering +
  // the scrolling/autoscroll machinery + the jump chip — is the SHARED
  // ChatTranscript (the same machinery the creation chat drives). The
  // page keeps its own .scroll/.column chrome (page-owned geometry, the
  // §4.14.4 sheet width contract) and the states around the transcript.
  // §4.39.E (TZ15-03): the shared ChatLine model also carries the
  // contact-share bubble lines, and the module exports THE timestamp
  // merge (messages + contact records ordered by created_at).
  import ChatTranscript, {
    mergeTranscript,
    type ChatLine
  } from '#lib/components/chats/ChatTranscript.svelte';
  import { locale, translate } from '#lib/i18n/locale';
  import { counterpartAddress } from '#lib/room/relationships';
  import {
    loadContactCard
  } from '#lib/stores/contactCard';
  // §4.39.A-2 (TZ15-01 owns the store): the ONE (me → counterpart) pair
  // state — both slide instances (sheet + footer) read the same reactive
  // marks, so a gesture in either flips both in the same page view.
  import {
    contactPairMarks,
    hydrateContactPairMarks,
    markChatPairShared
  } from '#lib/stores/contactPairMarks';
  import { ensureSummary, summaries, type SummaryRequest } from '#lib/stores/summaryCache';
  import SummarySheet from '#lib/components/SummarySheet.svelte';
  // §4.39.D (TZ15-02): the sheet's Import export payload — the transcript
  // snapshot this page owns (room name, my identity, chat date, messages,
  // the chat's contact shares).
  import type { SummarySheetExportData } from '#lib/export/dialogMarkdown';
  // §4.39.A: the footer's second ShareContactSlide instance (props
  // unchanged — the same component the sheet embeds).
  import ShareContactSlide from '#lib/components/ShareContactSlide.svelte';
  import PixelAvatar from '#lib/components/PixelAvatar.svelte';
  import PixelIcon from '#lib/components/icons/PixelIcon.svelte';
  import Chip from '#lib/components/Chip.svelte';
  import ErrorBanner from '#lib/components/ErrorBanner.svelte';
  import SkeletonBlock from '#lib/components/SkeletonBlock.svelte';

  // Hard reload on a guarded route: hydrate identity defensively (idempotent).
  initIdentity();
  const guarded = requireIdentityOrRedirect();

  const address = $derived(page.params.address ?? '');

  // --- polled data (last-known snapshots survive failures) ----------------
  let chat = $state<Chat | null>(null);
  let users = $state<readonly User[]>([]);
  let messages = $state<readonly Message[]>([]);
  let loading = $state(true);
  let notFound = $state(false);
  let banner = $state<null | { kind: 'network' | 'api'; message: string | null }>(null);
  /** §4.39.D: the header's `Room:` line — the room's display name
   * (address fallback when the read fails; best-effort, never blocks). */
  let roomName = $state<string | null>(null);
  /**
   * §4.39.E-5 (TZ15-03): the INCOMING contact shares for this chat, from
   * the existing `listContactsSharedWith` read (GET /api/contact/{me},
   * recipient persona Bearer) ridden by the 2 s poll — a record with
   * from = the counterpart and to = me renders as a theirs-side bubble
   * at its created_at within one poll tick. Best-effort: a failure keeps
   * the last-known list and never blocks the transcript.
   */
  let incomingContacts = $state<readonly Contact[]>([]);

  // --- transcript scroll container (§3.5) -----------------------------------
  // The element is BOUND by the page (the .scroll chrome stays page-owned)
  // and handed to the shared ChatTranscript, which owns the stick/autoscroll
  // machinery on it (§4.18).
  let scrollEl: HTMLElement | null = $state(null);
  /** aria-live announcement for newly polled messages. */
  let announcedName = $state<string | null>(null);

  const me = $derived($identity);
  const counterpartAddr = $derived(
    chat && me ? counterpartAddress(chat, me.userAddress) : null
  );
  const counterpart = $derived(
    counterpartAddr ? (users.find((user) => user.address === counterpartAddr) ?? null) : null
  );
  const headerName = $derived(
    counterpart?.name ?? counterpartAddr ?? address
  );
  /**
   * The interlocutor's public bio replaces the theme chips in the header
   * (Concept §8.1.10). Unresolved counterpart or empty bio → nothing extra
   * renders (no placeholder dash).
   */
  const publicBio = $derived(
    counterpart !== null && counterpart.public_bio.trim() !== ''
      ? counterpart.public_bio.trim()
      : null
  );
  /**
   * Dialog UI state (CONCEPT §13 R2 / DESIGN §4.13.2): the dialog reflects
   * the AUTHORITATIVE Chat.done signal — finished → the status chip near
   * the header (reuses the list's status wording; minimal treatment). The
   * attendee dialog has NO kickoff (removed in v2.2): kickoff resets done
   * SERVER-side via the host drill-down only — the attendee side displays.
   */
  const dialogStatus = $derived(chat === null ? null : chatStatus(chat));

  // --- transcript viewer fallback (ARCHITECTURE §10.3 escape hatch) --------
  //
  // The transcript is normally read with the attendee's persona Bearer.
  // When that read fails with 401/403 AND a stored room token exists, the
  // page retries ONCE with the room token via the raw ungated client — the
  // ONLY code path in the app allowed to catch a 401 before the global
  // gate. A successful fallback engages host-view mode for the page
  // session: subsequent ticks go straight to the room token (never
  // re-tripping the attendee gate). A host-context 401/403 there replicates
  // the hostApi gate (clear `bleak.hostRoom` + `bleak.hostNotice` flag) and
  // renders the error state — it NEVER touches the attendee identity.
  // Without a stored room token a 401 is NOT caught: the §2.8 global gate
  // applies (identity cleared, redirect to `/`).
  let hostView = $state(false);

  function storedRoomToken(): string | undefined {
    const room = get(hostRoom);
    return room?.roomToken !== undefined && room.roomToken !== '' ? room.roomToken : undefined;
  }

  function hostReset(): void {
    clearHostRoom();
    try {
      sessionStorage.setItem(HOST_NOTICE_KEY, '1');
    } catch {
      /* storage unavailable — the console notice is best-effort */
    }
    hostView = false; // no room credential left to observe with
  }

  /**
   * The persona-context read with the host fallback. `retry` re-issues the
   * same read against `apiRaw` with the stored room token.
   */
  async function withViewerFallback<T>(
    personaRead: () => Promise<T>,
    retry: (token: string) => Promise<T>
  ): Promise<T> {
    if (hostView) {
      const token = storedRoomToken();
      if (token === undefined) {
        // Host session cleared mid-session: no room credential to observe
        // with — the persona read resumes (the gate owns a 401 there).
        hostView = false;
        return personaRead();
      }
      try {
        return await retry(token);
      } catch (hostCause) {
        if (
          hostCause instanceof ApiError &&
          (hostCause.status === 401 || hostCause.status === 403)
        ) {
          hostReset(); // host gate — attendee identity never touched
        }
        throw hostCause;
      }
    }
    try {
      return await personaRead();
    } catch (cause) {
      if (
        cause instanceof ApiError &&
        (cause.status === 401 || cause.status === 403) &&
        storedRoomToken() !== undefined
      ) {
        // ONE retry with the room token (host observing a member's dialog).
        hostView = true;
        try {
          return await retry(storedRoomToken() as string);
        } catch (hostCause) {
          if (
            hostCause instanceof ApiError &&
            (hostCause.status === 401 || hostCause.status === 403)
          ) {
            hostReset();
          }
          throw hostCause;
        }
      }
      throw cause;
    }
  }

  function errorFrom(cause: unknown): { kind: 'network' | 'api'; message: string | null } | null {
    // A 401 without a room token is the §2.8 global gate (identity cleared,
    // redirect queued) — no transcript error UI renders first (AC 15).
    if (cause instanceof ApiError && cause.status === 401) return null;
    if (cause instanceof NetworkError) return { kind: 'network', message: null };
    if (cause instanceof ApiError) return { kind: 'api', message: cause.message };
    return { kind: 'api', message: cause instanceof Error ? cause.message : null };
  }

  // --- chat metadata: on mount + when a poll reveals an unknown speaker ----
  async function syncChat(): Promise<void> {
    const id = me;
    if (!id || !address) return;
    const [chatData, roster] = await Promise.all([
      withViewerFallback(
        () => api.getChat(address),
        (token) => apiRaw.getChat(address, { token })
      ),
      api.listRoomUsers(id.roomAddress)
    ]);
    chat = chatData;
    users = roster;
    // §4.39.D (TZ15-02): the export header's room name — one best-effort
    // read of the existing room endpoint; the room ADDRESS stays the
    // fallback when the read fails (never blocks the transcript).
    try {
      void api
        .getRoom(chatData.room)
        .then((room) => (roomName = room.name))
        .catch(() => undefined);
    } catch {
      /* mock-less test environments / API drift — the address fallback holds */
    }
  }

  $effect(() => {
    if (!guarded) return;
    const id = me;
    const addr = address;
    if (!id || !addr) return;
    let alive = true;
    // (Re)mount: reset per-chat state, then load chat + name roster.
    chat = null;
    messages = [];
    users = [];
    incomingContacts = [];
    loading = true;
    notFound = false;
    banner = null;
    (async () => {
      try {
        await syncChat();
        if (!alive) return;
        loading = false;
        banner = null;
      } catch (cause) {
        if (!alive) return;
        if (cause instanceof ApiError && cause.status === 404) {
          notFound = true;
          loading = false;
          poller.stop();
          return;
        }
        banner = errorFrom(cause);
      }
    })();
    return () => {
      alive = false;
    };
  });

  // --- the 2 s message poller (route file only, §2.2) ----------------------
  async function pollTick(): Promise<void> {
    if (!address || notFound) return;
    const incoming = await withViewerFallback(
      () => api.listChatMessages(address),
      (token) => apiRaw.listChatMessages(address, { token })
    );
    const previous = messages;
    messages = mergeMessages(previous, incoming);
    loading = false;
    banner = null;
    // Participant drift (§3.5: getChat when participants of a poll differ):
    // a speaker outside the known roster means the chat metadata is stale.
    const myAddress = me?.userAddress ?? '';
    const drifted = incoming.some(
      (message) => message.from !== myAddress && !users.some((user) => user.address === message.from)
    );
    if (drifted) void syncChat().catch(() => undefined);
    // New-message announcement (§3.5 a11y): polite, newest speaker. The
    // first (mount-time) batch is not "new" — announce only subsequent
    // arrivals, and only when the roster can name the speaker.
    if (previous.length > 0 && incoming.length > previous.length) {
      const last = incoming[incoming.length - 1];
      if (last) announcedName = speakerName(last.from, users);
    }
    // §4.39.E-5 (TZ15-03): the incoming contact shares ride the SAME
    // poll tick (no new endpoint, no new poller — §2.2 etiquette).
    void pollIncomingContacts();
  }

  /**
   * §4.39.E-5 (TZ15-03): the incoming bubble source — the EXISTING
   * `listContactsSharedWith` read (GET /api/contact/{me}, recipient
   * Bearer; the same method the layout's mount read uses — the data
   * source STAYS after the §4.41.A route removal). Only THIS chat's
   * records (from = the counterpart, to =
   * me) join the transcript, oldest-first. Best-effort: the transcript
   * never blocks on the read — a failure keeps the last-known list, a
   * host-observation context skips it (the room token cannot read the
   * recipient-only endpoint; the §2.8 persona gate must not trip).
   */
  async function pollIncomingContacts(): Promise<void> {
    const id = me;
    const other = counterpartAddr;
    if (!id || !other || hostView || notFound) return;
    try {
      const shared = await api.listContactsSharedWith(id.userAddress);
      incomingContacts = shared
        .filter((record) => record.from === other && record.to === id.userAddress)
        .slice()
        .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at));
    } catch {
      /* best-effort — keep the last-known incoming list */
    }
  }

  const poller = new Poller({
    intervalMs: 2000,
    backoffMs: 6000,
    tick: pollTick,
    onStall: (cause) => (banner = errorFrom(cause))
  });

  // Poller lifecycle (§2.2): route file only; stop() on teardown.
  $effect(() => {
    if (!guarded || !me || !address || notFound) return;
    poller.start();
    void poller.refresh();
    return () => poller.stop();
  });

  // Poller refresh on visibility regain (§2.2).
  function onVisibilityChange(): void {
    if (document.visibilityState === 'visible' && poller.isRunning && !notFound) {
      void poller.refresh();
    }
  }
  $effect(() => {
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  });

  // --- transcript rendering: the shared ChatTranscript (§4.18) ------------
  // The stick/autoscroll machinery (isNearBottom, the instant bottom pin,
  // the jump chip) lives in the shared component, wired onto scrollEl.

  // --- back control (§1.3): history back, fallback /chats --------------------
  function goBack(): void {
    if (backTarget(globalThis.history.length) === 'history') {
      globalThis.history.back();
    } else {
      void goto(resolve('/chats'));
    }
  }

  // --- derived presentation ---------------------------------------------------
  const nameOf = $derived((addr: string): string => speakerName(addr, users));

  /** The chat's pair mark — the ONE shared state behind BOTH slides
   *  (declared before the §4.39.E contact records that consume it). */
  const pairMark = $derived($contactPairMarks[address] ?? null);
  const cardShared = $derived(
    pairMark !== null &&
      counterpartAddr !== null &&
      pairMark.counterpart === counterpartAddr
  );

  /**
   * §4.39.E (TZ15-03): the chat's CONTACT-SHARE records — the outgoing
   * pair mark (a Contact-shaped record, the gesture time = created_at)
   * + the incoming `listContactsSharedWith` records for this pair. The
   * transcript merge and the §4.39.D export consume the SAME array
   * (§10.4.5 — no API change to the export module).
   */
  const contactRecords = $derived.by((): Contact[] => {
    const id = me;
    if (id === null) return [];
    const outgoing: Contact | null =
      pairMark !== null && pairMark.counterpart === counterpartAddr
        ? {
            content: pairMark.content,
            created_at: pairMark.createdAt,
            from: id.userAddress,
            to: pairMark.counterpart
          }
        : null;
    return outgoing !== null ? [...incomingContacts, outgoing] : [...incomingContacts];
  });

  /**
   * §4.39.E-5 (TZ15-03): THE transcript timestamp merge — agent messages
   * + contact-share records ordered by created_at in one frontend pass
   * (the shared ChatTranscript helper); ties keep the insertion order.
   */
  const transcriptItems = $derived(mergeTranscript(messages, contactRecords));

  // §4.39.E (TZ15-03): a contact bubble IS a transcript line — the
  // warming state holds only while the merged transcript is empty.
  const warmingUp = $derived(!loading && !notFound && transcriptItems.length === 0);

  /** hh:mm message time (Concept §8.1.8) — absolute, active locale. */
  function timeOf(iso: string): string {
    return messageTime(iso, $locale);
  }

  /** Locale day+month date label above the first message (Concept §8.1.8). */
  const dateLabel = $derived(
    transcriptItems[0] ? chatDateLabel(transcriptItems[0].created_at, $locale) : null
  );

  /**
   * The transcript lines, mapped onto the shared ChatLine model (§4.18):
   * messages → mine right-aligned muted / theirs the speaker's Deepa hue
   * with the meta row; §4.39.E (TZ15-03) contact records → the special
   * contact bubble lines (direction-aligned like regular messages, the
   * caption speaker = the sharer's name).
   */
  const chatLines = $derived.by(
    (): ChatLine[] =>
      transcriptItems.map((item) => {
        if (!('tx_id' in item)) {
          // A contact-share record → the §4.39.E special bubble.
          const speaker = nameOf(item.from);
          return {
            key: `contact:${item.from}:${item.created_at}`,
            who:
              me !== null && item.from === me.userAddress ? ('me' as const) : ('agent' as const),
            text: item.content,
            contact: {
              content: item.content,
              speaker,
              time: timeOf(item.created_at)
            }
          };
        }
        const speaker = nameOf(item.from);
        return {
          key: item.tx_id,
          who:
            me !== null && isMyMessage(item, me.userAddress) ? ('me' as const) : ('agent' as const),
          text: item.content,
          hueSeed: item.from,
          meta: { speaker, time: timeOf(item.created_at) },
          label: bubbleAriaLabel(speaker, item.content)
        };
      })
  );

  // --- contact share (§4.13.3 → §4.39.A / Concept §55.1) --------------------
  //
  // §4.39.A supersedes the §4.15.B.1 single-instance cutover: the slide
  // lives BOTH inside the summary sheet AND in the dialog footer (the
  // former Summarization-button slot), driven by the ONE (me →
  // counterpart) pair state — the reactive `contactPairMarks` store
  // (stores/contactPairMarks.ts, this task owns it). Completing the
  // gesture in EITHER instance flips both in the same page view, no
  // reload. `shareContact(to=counterpart, content=card, from=me)` →
  // `POST /api/contact`; 201 AND 409 (once per pair) both land the shared
  // state (the chat-keyed local mark mirrors it); any other failure keeps
  // the slides armed — the FOOTER surfaces it through the inline retry
  // hint under the track (role="status", no ErrorBanner in the footer,
  // §4.39.A-4); the sheet keeps its own silent armed-retry behavior.
  let card = $state('');
  let sharing = $state(false);
  /** A completion gesture made in the FOOTER slide (the shared_done hint
   * + the 12-flake confetti gate — a re-mount replays nothing). */
  let footerCompleted = $state(false);
  /** The footer's inline retry hint (non-409 failures, §4.39.A-4). */
  let shareError = $state(false);

  $effect(() => {
    const id = me;
    if (!id) return;
    // Re-hydrate on mount and when the identity/chat counterpart changes —
    // the card + the pair marks are local stores, read directly.
    hydrateContactPairMarks();
    card = loadContactCard(id.roomAddress, id.userAddress);
  });

  const done = $derived(chat !== null && isChatDone(chat));
  const hasCard = $derived(card.trim() !== '');

  // The pair mark (pairMark + cardShared) is declared with the derived
  // presentation above — the §4.39.E contact records consume it there.

  // --- §4.39.D (TZ15-02): the sheet's Import export payload ----------------
  //
  // The transcript snapshot this page owns, passed to the sheet as
  // `exportData`: room name (address fallback), my identity, the chat's
  // date, the merged message list, and the chat's CONTACT SHARES — the
  // §4.39.E `contactRecords` array (the outgoing pair mark AS a
  // Contact-shaped record + TZ15-03's incoming poll records; §10.4.5:
  // the same array the transcript merge consumes, no module API change).
  const exportData = $derived.by((): SummarySheetExportData | null => {
    const id = me;
    const currentChat = chat;
    if (id === null || currentChat === null) return null;
    return {
      roomName: roomName ?? currentChat.room,
      myAddress: id.userAddress,
      myName: speakerName(id.userAddress, users) || id.userAddress,
      chatCreatedAt: currentChat.created_at,
      messages,
      contacts: contactRecords
    };
  });

  async function shareCard(source: 'footer' | 'sheet'): Promise<void> {
    const id = me;
    if (!id || !counterpartAddr || sharing) return; // double-submit prevented
    sharing = true;
    try {
      await api.shareContact(counterpartAddr, card.trim(), id.userAddress);
      markChatPairShared(address, counterpartAddr, card.trim());
      shareError = false;
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 409) {
        // ONCE PER PAIR: the server says already shared — the shared state,
        // never an error (server truth over the local mark).
        markChatPairShared(address, counterpartAddr, card.trim());
        shareError = false;
      } else if (source === 'footer') {
        // Other failures (network / 400 / …): the FOOTER slide stays armed
        // for a retry with the inline hint under the track (role="status",
        // §4.39.A-4 — no ErrorBanner in the footer). The sheet keeps its
        // own silent armed-retry behavior (§4.15.C-8 unchanged).
        shareError = true;
      }
    } finally {
      sharing = false;
    }
  }

  /** The footer slide's oncomplete: a gesture made HERE clears the hint,
   * arms the completion copy/confetti, then the shared request fires. */
  function shareFromFooter(): void {
    footerCompleted = true;
    shareError = false;
    void shareCard('footer');
  }

  /** The sheet's slide oncomplete passthrough (§4.15.C-8 unchanged). */
  function shareFromSheet(): void {
    void shareCard('sheet');
  }

  // --- finished-chat summary sheet (DESIGN §4.13.5 → §4.15.3.3) -------------
  //
  // LAZY BACKGROUND FETCH (owner microchange, Concept §18.3): for a FINISHED
  // chat the once-only hardMatch runs in the BACKGROUND — the caller passes
  // ITSELF as `first` (me) with the counterpart as `second`; the pair is
  // order-agnostic server-side and stored once per pair (201 created / 200
  // stored, both carry the Summary). The fetch starts when the chat is known
  // finished (the tick that observes `done`, like the lastMessage/matchScores
  // background-cadence pattern) and caches per chat in the session store —
  // the store's guards (ready / pending / failed entries) keep it ONE fetch
  // per finished chat unless it failed. Opening the sheet (auto-open or the
  // footer button) NEVER fires the request: the sheet reads the cached
  // Summary when present and shows the animated loading state while the
  // background fetch is pending, swapping to the content when it lands.
  // Failure surfaces inline in the sheet with a retry affordance (a force
  // re-fetch through the same store); a 401 is the §2.8 global gate and
  // renders no sheet error (`failure.gate`).
  const summaryEntry = $derived(
    me && counterpartAddr ? ($summaries.get(address) ?? null) : null
  );
  const summary = $derived(
    summaryEntry !== null && summaryEntry.status === 'ready' ? summaryEntry.summary : null
  );
  /** Pending = no entry yet or the background fetch is running. */
  const summaryLoading = $derived(
    summaryEntry === null || summaryEntry.status === 'pending'
  );
  const summaryError = $derived(
    summaryEntry !== null &&
    summaryEntry.status === 'failed' &&
    !summaryEntry.failure.gate
      ? summaryEntry.failure.kind
      : null
  );
  const summaryErrorMessage = $derived(
    summaryEntry !== null &&
    summaryEntry.status === 'failed' &&
    !summaryEntry.failure.gate
      ? summaryEntry.failure.message
      : null
  );

  /** The injected hardMatch call — the store owns the guards, not the page. */
  function fetchSummaryFor(first: string): (request: SummaryRequest) => Promise<Summary> {
    return (request) =>
      api
        .hardMatch(request.room, first, request.counterpart)
        .then((result) => result.summary);
  }

  /**
   * The sheet's retry affordance (§4.15.3.3): a failed background fetch
   * re-runs ON DEMAND — `force` bypasses the store's failed-entry guard
   * (never the in-flight one), so a retry while pending stays a no-op.
   */
  function retrySummary(): void {
    const id = me;
    if (!id || !counterpartAddr) return;
    void ensureSummary(
      [{ address, room: id.roomAddress, counterpart: counterpartAddr }],
      id.userAddress,
      fetchSummaryFor(id.userAddress),
      { force: true }
    );
  }

  // Per-chat reset (the mount effect below owns it) + the auto-open trigger:
  // the sheet opens itself over the transcript when the chat is (or becomes)
  // finished — the tz5-06 landed behavior — but it no longer fires the fetch
  // (§4.15.3.3: opening never blocks on the background call).
  let summaryOpen = $state(false);
  let summaryAutoOpened = $state(false);

  $effect(() => {
    const addr = address;
    if (!addr) return;
    summaryOpen = false;
    summaryAutoOpened = false;
    // §4.39.A: the footer slide's per-chat gesture state resets with the
    // dialog (a re-mount of another chat replays nothing).
    footerCompleted = false;
    shareError = false;
  });

  // The lazy background fetch: fires when the chat is known finished — NOT
  // at sheet open. The store's entry guards make repeat ticks no-ops.
  $effect(() => {
    const id = me;
    if (!done || !id || !counterpartAddr) return;
    void ensureSummary(
      [{ address, room: id.roomAddress, counterpart: counterpartAddr }],
      id.userAddress,
      fetchSummaryFor(id.userAddress)
    );
  });

  $effect(() => {
    if (!done || !me || !counterpartAddr || summaryAutoOpened) return;
    summaryAutoOpened = true;
    summaryOpen = true; // the sheet opens itself over the transcript
  });

  /**
   * §4.39.B (Concept §55.2): the summary badge — the ON-DEMAND re-open
   * path beside the auto-open trigger (the former footer Summarization
   * button's semantics, moved to the page-chrome badge). It opens the
   * sheet over the pending/arrived state and NEVER forces a second
   * request (§4.15.3.3): a cached Summary re-shows instantly; a pending
   * background fetch keeps the loading state; a failed one shows the
   * inline error with the sheet's retry affordance.
   */
  function openSummary(): void {
    if (!done) return;
    summaryOpen = true;
  }
</script>

<svelte:head>
  <title>{translate($locale, 'chats.title')}</title>
  <!-- §1.1/§3.5: the transcript page has NO tab bar (the scaffold layout
       renders it for every non-join route; scoped here, restored on unmount). -->
  <style>
    nav.tabbar {
      display: none !important;
    }
  </style>
</svelte:head>

{#if guarded}
  <div class="page">
    <header class="top-bar">
      <button
        type="button"
        class="back"
        aria-label={translate($locale, 'common.back')}
        onclick={goBack}
      >
        <PixelIcon name="back" size={16} />
      </button>
      <div class="who">
        <PixelAvatar address={counterpartAddr ?? ''} size={32} />
        <div class="texts">
          <div class="name-row">
            <h1 class="name">{headerName}</h1>
            {#if chat}
              <Chip variant="outline-muted">{chat.language}</Chip>
            {/if}
            {#if hostView}
              <!-- The room-token viewer fallback served this transcript
                   (ARCHITECTURE §10.3 escape hatch, §3.5). -->
              <Chip variant="outline-muted">{translate($locale, 'chat.host_view')}</Chip>
            {/if}
            {#if dialogStatus === 'finished'}
              <!-- §4.13.2 dialog finished state: the status icon/wording
                   reused near the header (the list card's status wording). -->
              <span
                class="finished-indicator"
                title={translate($locale, 'chats.status.finished')}
              >
                <PixelIcon name="status-finished" size={12} />
                {translate($locale, 'chats.status.finished')}
              </span>
            {/if}
          </div>
          {#if publicBio !== null}
            <!-- Concept §8.1.10: the interlocutor's public info replaces the
                 theme (phase/scenario) display in the header. -->
            <p class="public-bio">{publicBio}</p>
          {/if}
        </div>
      </div>
    </header>

    {#if banner}
      <div class="banner">
        <ErrorBanner
          kind={banner.kind}
          message={banner.message}
          onretry={() => void poller.refresh()}
        />
      </div>
    {/if}

    <!-- §4.39.B (Concept §55.2, amended by §55.10): the summary badge — PAGE
         CHROME (a sibling of the fixed header, NOT sheet content): a 36px
         pill pinned over the transcript with its top edge exactly on the
         sheet's top-edge line, centered on the content column. It renders
         ONLY when the dialog is finished (Chat.done): the accent treatment
         + the Meeting-summary label, press opens the sheet on demand with
         NO new hard-match (once-per-pair holds). The !done disabled pill
         state is REMOVED (§55.10) — no badge markup while the dialog is in
         progress. -->
    {#if done}
      <button type="button" class="summary-badge" onclick={openSummary}>
        <PixelIcon name="dialog-lines" size={16} />
        <span class="badge-label">
          {translate($locale, 'chat.summary.open')}
        </span>
      </button>
    {/if}

    <main class="scroll" bind:this={scrollEl}>
      <div class="column">
        {#if notFound}
          <div class="not-found">
            <PixelIcon name="close" size={16} />
            <p>{translate($locale, 'chat.not_found')}</p>
            <button type="button" class="back-to-list" onclick={() => void goto(resolve('/chats'))}>
              {translate($locale, 'chat.back_to_list')}
            </button>
          </div>
        {:else if loading && messages.length === 0}
          <!-- skeleton bubbles: 3, alternating alignment (§3.5 states) -->
          <ul class="transcript" aria-hidden="true">
            {#each [0, 1, 2] as skeleton (skeleton)}
              <li class="row {skeleton % 2 === 0 ? '' : 'mine'}">
                <SkeletonBlock width={skeleton % 2 === 0 ? '70%' : '60%'} height="48px" />
              </li>
            {/each}
          </ul>
        {:else if warmingUp}
          <div class="warming" role="status">
            <span class="warming-glyph"><PixelIcon name="dialog-lines" size={16} /></span>
            <p>{translate($locale, 'chat.warming_up')}</p>
          </div>
        {:else}
          <!-- §4.18 (tz11-09): the shared transcript core — the date label,
               the message list and the jump chip render here; the stick/
               autoscroll machinery is wired onto THIS page's .scroll
               container (behavior-neutral: the same DOM the page rendered
               before the extraction). -->
          <ChatTranscript
            lines={chatLines}
            scroller={scrollEl}
            dateLabel={dateLabel}
            resetKey={address}
          />
        {/if}
      </div>
    </main>

    <footer class="footer">
      <!-- §4.39.A (Concept §55.1, amended by §55.10): keyed on `Chat.done`.
           While the dialog is in progress the footer shows a NON-INTERACTIVE
           "Dialog in progress" status instead of the slide — no swipe
           affordance, no share gesture target, nothing fires while !done.
           When the dialog is FINISHED the footer's second ShareContactSlide
           instance renders in this exact slot (the Summarization button is
           gone; the control moved into the summary badge above). The SHEET
           variant (locked charcoal/yellow palette), driven by the SAME
           pair state as the sheet's slide (§4.39.A-3/§4.39.A-5): armed
           (card non-empty) / disabled + no-card hint / pending / shared —
           completing in either instance flips both in the same page view.
           201 AND 409 land shared; any other failure keeps the slide armed
           with the inline retry hint under the track (role="status", no
           ErrorBanner in the footer — §4.39.A-4). The 12-flake confetti
           plays only for a gesture made HERE; a re-mount replays nothing. -->
      {#if done}
        <div class="share">
          <ShareContactSlide
            label={translate($locale, 'chat.contact_share.sheet_label')}
            sharedLabel={footerCompleted
              ? translate($locale, 'chat.contact_share.shared_done')
              : translate($locale, 'chat.contact_share.shared')}
            disabledHint={translate($locale, 'chat.contact_share.no_card')}
            disabled={!hasCard}
            pending={sharing}
            shared={cardShared}
            variant="sheet"
            oncomplete={shareFromFooter}
          />
          {#if shareError && !cardShared}
            <!-- §4.39.A-4: the inline retry hint under the track. -->
            <p class="share-hint" role="status">
              {translate($locale, 'chat.contact_share.footer.error')}
            </p>
          {/if}
        </div>
      {:else}
        <!-- §55.10: the non-interactive in-progress status (the existing
             `chat.summary.open.disabled` phrase, «Диалог ещё идёт» / "Dialog
             in progress" — plain status text, NOT a control). -->
        <p class="footer-status" role="status">
          {translate($locale, 'chat.summary.open.disabled')}
        </p>
      {/if}
    </footer>

    <!-- §4.13.5 → §4.15.C summary sheet: the overlay over the transcript;
         closing it (the top-bar Close button / Escape) returns the dialog
         to its normal rendering.
         The embedded slide shares to the same counterpart via the page's
         shareCard handler — the sheet + footer instances share the ONE
         pair state (§4.39.A-2). -->
    <SummarySheet
      bind:open={summaryOpen}
      user={counterpart}
      summary={summary}
      loading={summaryLoading}
      error={summaryError}
      errorMessage={summaryErrorMessage}
      exportData={exportData}
      slideSharedLabel={translate($locale, 'chat.contact_share.shared')}
      slideDisabledHint={translate($locale, 'chat.contact_share.no_card')}
      slideDisabled={!hasCard}
      slidePending={sharing}
      slideShared={cardShared}
      onshare={shareFromSheet}
      onretry={retrySummary}
    />

    <!-- NO-COMPOSER (ruling 4): no input/textarea/send control anywhere —
         the interactive elements are the back control, the scroll chip,
         the summary badge and the two slide thumbs (none of these is a
         composer). -->

    <div class="vh" aria-live="polite">
      {#if announcedName}
        {translate($locale, 'chat.new_message', { name: announcedName })}
      {/if}
    </div>
  </div>
{/if}

<style>
  .vh {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: -1px;
    clip-path: inset(50%);
    overflow: hidden;
    white-space: nowrap;
  }
  .page {
    display: flex;
    flex-direction: column;
    height: 100dvh;
  }
  .top-bar {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: 56px;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: 0 var(--space-2);
    background: var(--color-surface);
    z-index: 20;
  }
  .back {
    width: var(--touch-target);
    height: var(--touch-target);
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    border: none;
    color: var(--color-text-muted);
    border-radius: var(--radius-pill);
    transition: color 120ms ease-out;
  }
  .who {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-width: 0;
    flex: 1;
    padding-right: var(--space-3);
  }
  .texts {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .name-row {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    min-width: 0;
    overflow: hidden;
  }
  .name-row :global(.chip) {
    flex-shrink: 0;
    font-size: 11px;
    min-height: 20px;
    padding: 1px var(--space-2);
  }
  .name {
    font-family: var(--font-body);
    font-size: 16px;
    font-weight: 600;
    letter-spacing: 0.02em;
    line-height: 1.2;
    margin: 0;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .public-bio {
    margin: 0;
    font-size: 11px;
    line-height: 1.3;
    color: var(--color-text-muted);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  /* §4.13.2: the dialog finished indicator — the status glyph + wording
   * beside the name row; muted so it stays a subtle state mark (the
   * interactive accent discipline is untouched: it is not a control). */
  .finished-indicator {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    font-size: 11px;
    color: var(--color-text-muted);
  }
  .banner {
    position: fixed;
    top: calc(56px + var(--space-3));
    left: var(--space-3);
    right: var(--space-3);
    z-index: 15;
  }
  .banner > :global(*) {
    margin-bottom: 0;
  }
  .scroll {
    position: relative;
    flex: 1;
    margin-top: 56px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    padding: var(--space-4) var(--space-4) var(--space-3);
  }
  .column {
    flex: 1;
    display: flex;
    flex-direction: column;
    margin: 0 auto;
    width: 100%;
    /* §4.39.B-2: the transcript's initial top padding grows by the badge
     * height + 12px (36 + 12 = 48px) so the first message never sits
     * under the fixed badge at first paint. */
    padding-top: 48px;
  }
  /* The skeleton transcript list (§3.5 states): the real transcript
   * styling lives in the shared ChatTranscript (§4.18); this rule only
   * dresses the skeleton's placeholder list while loading. */
  .transcript {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }
  .warming {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-3);
    color: var(--color-text-muted);
    text-align: center;
  }
  .warming p {
    margin: 0;
    font-size: 14px;
  }
  .warming-glyph {
    display: inline-flex;
    animation: warm-pulse 1.6s ease-in-out infinite;
  }
  @keyframes warm-pulse {
    0%,
    100% {
      opacity: 1;
      transform: scale(1);
    }
    50% {
      opacity: 0.4;
      transform: scale(0.85);
    }
  }
  .not-found {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-4);
    color: var(--color-text-muted);
    text-align: center;
    padding: var(--space-5);
  }
  .not-found p {
    margin: 0;
    font-size: 14px;
    max-width: 30ch;
  }
  .back-to-list {
    background: var(--color-accent);
    border: none;
    color: var(--color-accent-ink);
    border-radius: var(--radius-pill);
    min-height: var(--touch-target);
    padding: 0 var(--space-5);
    font-weight: 600;
    font-size: 14px;
    transition: opacity 120ms ease-out;
  }
  /* §4.39.B (Concept §55.2): the summary badge — PAGE CHROME pinned over
   * the transcript, a sibling of the fixed header. Its top edge sits
   * EXACTLY on the sheet's top-edge line (the §4.39.B-2 offset, verbatim);
   * horizontally centered on the content column (the column is centered
   * itself at ≥720px, so screen-centering is column-centering). 36px high,
   * 9999px radius, 0 16px padding, a 16px dialog-lines glyph + the label
   * (14px Inter medium), 8px gap; press = scale(0.97) over 90ms (pixel
   * press-state discipline); :focus-visible keeps the §2.6 accent ring
   * (the base rule). z-index: above transcript content, below the sheet
   * scrim (30) and the sheet (31). */
  .summary-badge {
    position: fixed;
    top: max(10dvh, calc(56px + var(--space-2)));
    left: 50%;
    transform: translateX(-50%);
    z-index: 25;
    height: 36px;
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    padding: 0 16px;
    border-radius: var(--radius-pill);
    /* enabled (Chat.done): the accent treatment (§4.39.B-3) */
    background: color-mix(in srgb, var(--color-accent) 18%, transparent);
    border: 1px solid color-mix(in srgb, var(--color-accent) 55%, transparent);
    color: var(--color-accent);
    font-family: var(--font-body);
    font-size: 14px;
    font-weight: 500;
    transition: transform 90ms ease-out;
  }
  .summary-badge:not(:disabled):active {
    /* the pixel press state (§4.39.B-3): scale DOWN over 90ms */
    transform: translateX(-50%) scale(0.97);
  }
  .badge-label {
    /* keep the pill's one-line anatomy on narrow screens */
    white-space: nowrap;
  }
  .footer {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4) calc(var(--space-4) + env(safe-area-inset-bottom, 0px));
    max-width: 720px;
    width: 100%;
    margin: 0 auto;
  }
  /* §4.42.D (Concept §56.7-4, owner ruling 2026-11-26): the footer slide's
   * slot IS the message column — the sheet-variant track spans it EXACTLY:
   * its left edge matches the left (their) bubbles' left edge and its right
   * edge matches the right (mine) bubbles' right edge. The reference is the
   * transcript content box inside .scroll (the --space-4 insets on phone,
   * the 640px cap from 720px up, .column centered); the footer mirrors that
   * box — the same --space-4 padding-inline, and its media max-width holds
   * the CONTENT box at the 640px column (640px + 2×--space-4) — so the
   * full-width slot lands edge-to-edge at every viewport. The former 90%
   * slot factor is REMOVED: the track is no longer centered in a narrower
   * slot. Height: the sheet variant's literal 64px is the component's own
   * default — no override here (§4.15.1.1). */
  .share {
    width: 100%;
  }
  /* §4.39.A-4: the inline retry hint under the track — 14px muted text,
   * announced politely (role="status"); no ErrorBanner in the footer. */
  .share-hint {
    margin: var(--space-2) 0 0;
    text-align: center;
    font-size: 14px;
    color: var(--color-text-muted);
  }
  /* §55.10: the !done footer — the NON-INTERACTIVE "Dialog in progress"
   * status (the same 14px muted, centered status styling as the retry
   * hint; no swipe affordance, no share gesture target). */
  .footer-status {
    margin: var(--space-2) 0 0;
    text-align: center;
    font-size: 14px;
    color: var(--color-text-muted);
  }
  @media (min-width: 720px) {
    .column {
      max-width: 640px;
    }
    .top-bar {
      padding: 0 max(var(--space-2), calc((100% - 640px) / 2));
    }
    .footer {
      /* §4.42.D: the footer's CONTENT box = the 640px message column —
       * the media cap carries the column plus the footer's own two
       * --space-4 padding insets, so the full-width slide slot lands
       * exactly on the column edges (the column is centered too). */
      max-width: calc(640px + 2 * var(--space-4));
    }
  }
</style>
