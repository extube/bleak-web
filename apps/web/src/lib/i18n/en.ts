/**
 * English UI dictionary — defines the MessageKey set (RU primary, EN second).
 * Copy source: docs/DESIGN.md §4.7 (owner-approved) — RU strings there are
 * verbatim; page tasks may add keys but ALWAYS to both dictionaries
 * (parity is CI-enforced, see tests/i18n.test.ts).
 */
export const en = {
  /* --- shell / navigation (DESIGN §1.2 as amended by §4.41.B, §4.7) ---
   * §4.41.A/§4.41.G (TZ17-01): the Contacts tab's two nav keys are DEAD —
   * removed with the tab; §4.40.E kept nav.people inert (the §4.40.E
   * precedent — kept, unused). §4.41.B adds nav.notifications for the
   * icon-only Notifications tab. */
  'nav.room': 'Around',
  'nav.people': 'People',
  'nav.notifications': 'Notifications',
  'nav.chats': 'Chats',
  'nav.chats.dot_aria': 'new chats',
  'nav.profile': 'Profile',
  'nav.aria': 'Main navigation',

  /* --- join (DESIGN §3.1, §4.7) --- */
  'join.title': 'Join the event',
  'join.subtitle': 'Enter the 6-digit invite code from the QR or the invitation.',
  'join.code.label': 'Invite code',
  'join.code.placeholder': '000000',
  'join.code.digit': 'digit {n}',
  'join.enter': 'Enter the room',
  'join.error.unknown': 'Code not found — check with the host.',
  'join.code.malformed': 'The code must be 6 digits.',
  'join.scan.open': 'Or scan a QR code',
  'join.room.language': 'Agent language: {language}',
  'join.room.members': 'Members: {n}',
  'join.create_persona': 'Create profile',
  'join.change_code': 'Change code',
  'join.form.name': 'Name',
  'join.form.public_bio': 'What others see',
  'join.form.private_bio': 'For your agent only',
  // §4.14.3 creation-form contact input (Concept §14.1.3): local-only
  // contact card — stored on the device after creation, shared only on
  // the share slide (never sent at creation).
  'join.form.contact': 'Your contact',
  // §24 item 10: the device-storage footer note removed from the chat
  // (the old `join.form.contact_hint` key is deleted from BOTH
  // dictionaries — RU/EN parity kept).
  // §4.16.2 creation wizard (Concept §22.3 item 2): the chat-style
  // auto-chat interview copy — the mascot asks every question in a bubble.
  'join.wizard.agent.name': 'Notext',
  'join.wizard.log': 'Profile interview',
  'join.wizard.intro.title': "Hi! I'm Notext.",
  // §24 item 6: calm and friendly — the agent explains its role (the
  // necessary context) and prepares the user for a simple dialog.
  'join.wizard.intro.line':
    "I'm your agent — I'll introduce you to the room and talk to other attendees for you. We'll go through a few short questions, no rush — skip anything optional.",
  'join.wizard.intro.start': 'Start',
  'join.wizard.name.question': 'What shall we call you?',
  'join.wizard.name.answer': 'Nice to meet you, {name}!',
  'join.wizard.public.question': 'A few words about you — other attendees will see this.',
  'join.wizard.private.question': 'Now something private — for your agent only.',
  'join.wizard.contact.question': 'Want to leave a contact? Pick which kind.',
  'join.wizard.contact.skip': 'Skip',
  'join.wizard.contact.phone': 'Phone',
  'join.wizard.contact.email': 'Email',
  // §23.2 5.4: instead of a "Messenger" kind — a nickname field with the
  // suggested prefixes (tg:@ / signal:@ / inst:@), appendable.
  'join.wizard.contact.nickname': 'Nickname',
  'join.wizard.contact.enter': 'Enter your {kind}.',
  'join.wizard.interests.question': 'What are you into? Pick a theme.',
  'join.wizard.interests.pick_question': 'What do you like in {group}? Pick as many as you like.',
  // §23.2 5.7: a finished theme returns to the theme badges until "Ready".
  'join.wizard.interests.done': 'Done with theme',
  'join.wizard.interests.skip': 'Skip',
  'join.wizard.themes.ready': 'Ready',
  // §23.2 5.1: send happens on Enter or the button right of the input
  // (iOS Messages style); each input carries a current/max counter.
  'join.wizard.send': 'Send',
  'join.wizard.counter': '{n}/{max}',
  // §24 item 8: the quick-clear "x" in the input pill.
  'join.wizard.clear': 'Clear',
  // §23.2 5.3: a placeholder example for every input case.
  'join.wizard.placeholder.name': 'e.g. Ann',
  'join.wizard.placeholder.public': 'I am a backend dev',
  'join.wizard.placeholder.private': 'Looking for a hackathon team',
  'join.wizard.placeholder.contact_value': '+1 555 010 1234',
  'join.wizard.placeholder.contact_nick': 'e.g. durov',
  'join.wizard.creating': 'Creating your profile…',
  'join.error.name_taken': 'That name is already taken in the room.',
  'join.error.gone': 'This event is no longer available.',
  'join.error.name_required': 'Enter your name.',
  // Return-to-event screen (Concept §10.1.1, DESIGN §4.11.1 — amends §4.7):
  // picking a saved persona enters its room with the stored token —
  // identity restore, no re-creation.
  'join.import.title': 'Return to event',
  'join.import.subtitle': 'Profiles created on this phone.',
  'join.import.return': 'Return',
  'join.import.empty': 'No saved profiles on this device yet.',
  'join.import.saved_at': 'Saved {date}',
  'join.import.row_aria': 'Return to profile {name}',
  'join.import.dead':
    'This profile no longer exists on the server. The entry stays listed, but you cannot return to it.',
  'join.error.invite': 'The invite code is invalid or expired.',

  /* --- camera scanner (DESIGN §3.8, §4.7) --- */
  'scan.title': 'Scan QR code',
  'scan.close': 'Close scanner',
  'scan.hint.join': 'Point the camera at the invite QR',
  'scan.hint.person': "Point the camera at the QR on an attendee's badge",
  'scan.permission.intro': 'The camera needs your permission to scan.',
  'scan.turn_on': 'Turn on camera',
  'scan.permission.denied':
    'Camera access is denied. Allow it in the browser settings — or enter the code manually.',
  'scan.try_again': 'Try again',
  'scan.no_camera': 'No camera available on this device.',
  'scan.insecure': 'Open the site over HTTPS to enable the camera.',
  'scan.fallback.enter_code': 'Enter code manually',
  'scan.fallback.find_list': 'Find in the list',
  'scan.again': 'Scan again',
  'scan.invalid_qr': 'This is not a Notext QR code.',
  'scan.code_used': 'Code already used — ask them to refresh their badge QR.',
  'scan.own_qr': "That's your own QR — show it to someone else.",
  'scan.foreign_persona': 'This profile is from another event.',
  'scan.confirm.title': 'Send mutual handshakes and start the agents?',
  'scan.confirm.cta': 'Trade handshakes',
  'scan.confirm.cancel': 'Cancel',
  'scan.error.network': 'Connection lost. Check the Wi-Fi.',
  'scan.aria': 'QR scanner',
  'scan.placeholder': 'The scanner arrives in a later build task.',

  /* --- room radar (DESIGN §3.2, §4.7) --- */
  'room.title': 'Around me',
  'room.subtitle': 'Attendees near you in this room.',
  'room.around': '{n} around you',
  'room.scan.open': 'Scan a profile QR',
  'room.empty': 'Nobody here yet. Ask the host for the invite code — or share yours.',
  'room.members_more': '+{n} more',
  'room.node.chat': '{name} — your agents are already talking',
  'room.node.incoming': '{name} — added you',
  'room.node.outgoing': '{name} — handshake sent',
  'room.node.none': '{name} — handshake not sent yet',

  /* --- handshake states (DESIGN §3.2/§3.3, §4.7) --- */
  'hs.send': 'Send handshake',
  'hs.sent': 'Handshake sent',
  'hs.waiting': 'Handshake sent — waiting for theirs',
  'hs.back': 'Handshake back',
  'hs.added_you': 'Added you',
  'hs.chatting': 'Chatting',
  'hs.agents_talking': 'Your agents are already talking',
  'hs.open_dialog': 'Open dialog',
  'hs.income_limit': 'Outgoing handshake limit reached — receive handshakes first.',
  'hs.error.network': 'Connection lost. Check the Wi-Fi.',

  /* --- people (DESIGN §3.3, §4.7; reworked §4.15.4.3) --- */
  'people.title': 'People',
  'people.subtitle': 'Everyone in the room.',
  'people.empty': 'The room is empty so far.',
  'people.search.placeholder': 'Search by name or bio…',
  'people.empty_search': 'Nobody matches “{q}”',
  'people.reset': 'Reset',
  'people.search.label': 'Search people',
  'people.action.send': 'Send handshake to {name}',
  'people.dismiss': 'Dismiss',
  // §4.15.4.3 (Concept §19.3): "handshake back" → "handshake!" — the
  // handshake-back button copy; the "chatting" badge is replaced by the
  // "Open chat" button (navigates the way the removed icon did).
  'people.action.back': 'handshake!',
  'people.action.open_chat': 'Open chat',
  // §4.38 (Concept §52) — MOVED to /chats (§4.40.E, TZ16-04): the
  // `people.searching*` keys rename to `chats.searching*`, VALUES verbatim
  // (the "searching new contacts" system badge title — the auto-matchmaking
  // worker state, not a user + the settings remark, §4.38.C — the full line
  // links to /profile/settings).

  /* --- chats (DESIGN §3.4/§3.5, §4.7) --- */
  'chats.title': 'Chats',
  'chats.subtitle': 'Where your agents talk',
  'chats.empty': "No dialogs yet. A mutual handshake starts the agents' conversation.",
  // §4.40.E-2 (TZ16-04): the empty-state CTA re-points to /room (the radar —
  // the only browse-people surface); the old 'chats.find_people' pair stays
  // unused (an unused key is inert, §11.4.1).
  'chats.empty.cta': "Who's around",
  // §4.40.E-6 (TZ16-04): the searching badge keys moved from the people.*
  // namespace — VALUES verbatim (Concept §52 wording).
  'chats.searching': 'Automatic contact search mode',
  'chats.searching_settings': 'Change it in settings',
  'chats.find_people': 'Find people',
  // §4.11.5–7 (Concept §10.1.5–7): the theme words left the list item; the
  // accessible name now carries the dialog's STATUS (the right-side icon).
  'chats.card.aria': 'Dialog with {name} · {status}',
  'chats.status.active': 'active',
  'chats.status.finished': 'finished',
  'chat.warming_up': 'The agents are warming up…',
  // §8.1.9: kickoff left the attendee dialog view; the confirm copy stays
  // (host drill-down kickoff uses it — MemberDrillDown).
  'chat.kickoff.confirm_title': 'Start the conversation over?',
  'chat.kickoff.confirm_body':
    'The dialog history will be cleared and the agents will start over. The sender of the earliest handshake speaks first.',
  'chat.kickoff.confirm_run': 'Restart',
  'chat.contact_stub': 'Share contact — coming later',
  // §4.13.3 contact share (Concept §13.1.3): the dialog footer's slide
  // control + the local contact-card field + the received list.
  'chat.contact_share.label': 'Swipe right to share your contact',
  'chat.contact_share.shared': 'Contact already shared',
  // §4.15.C-8/§4.15.E (Concept §15.3): the SHEET-variant slide's copy —
  // "Slide to share contact" + the completion text; the 409 "already
  // shared" label above stays unchanged (reused unchanged).
  'chat.contact_share.sheet_label': 'Slide to share contact',
  'chat.contact_share.shared_done': 'Contact shared!',
  'chat.contact_share.locked': 'Available once the dialog is finished',
  'chat.contact_share.no_card': 'Add your contact card in profile settings',
  'chat.contact_share.error': 'Could not share the contact — try again.',
  // §4.39.I (Concept §55.1, TZ15-01): the inline retry hint UNDER the
  // dialog-footer slide's track (role="status", no ErrorBanner — the
  // owner's ruling). The no_card key above already ships and is reused.
  'chat.contact_share.footer.error': "Couldn't send — swipe again",
  // §4.39.D-4/I (Concept §55.4, TZ15-02): the .md export's contact-shared
  // marker — the tail of each contact line in the transcript. TZ15-03
  // reuses the key as-is (check-then-add, §10.4.2).
  'chat.contact.exported': 'contact shared',
  // §4.39.E/I (Concept §55.5, TZ15-03): the contact bubble in the
  // transcript — the header chip label + the accessible row name. The
  // exported key above already ships (TZ15-02) and is reused as-is
  // (check-then-add).
  'chat.contact.bubble.label': 'Contact',
  'chat.contact.bubble.aria': '{name} shared a contact: {text}',
  // §4.13.5 summary sheet (Concept §13.1.5): the finished-chat sheet heading,
  // its checklist heading and the donut's accessible name. The checkpoint
  // LABELS are server-provided English — displayed verbatim, never i18n'd.
  'chat.summary.title': 'Meeting summary',
  'chat.summary.checklist': 'Networking checklist',
  'chat.summary.score.aria': 'Match: {score} out of 100',
  'chat.summary.loading': 'Summarizing the dialog…',
  // §4.15.B/E (Concept §15.2): the footer summarization button — enabled
  // ("Meeting summary") it opens the summary sheet on demand; disabled it
  // carries the "dialog in progress" phrase.
  'chat.summary.open': 'Meeting summary',
  'chat.summary.open.disabled': 'Dialog in progress',
  // §4.15.C-5/C-6 (Concept §15.3): the match-tier labels (80/50 thresholds
  // per the owner revision, 2026-11-20); the chat.summary.me caption key is
  // removed — v3.7 owner amendment, the name captions under the avatars are
  // gone (2026-11-20).
  'chat.summary.tier.great': 'Great match',
  'chat.summary.tier.good': 'Good chat',
  'chat.summary.tier.low': 'Different vibes',
  // §4.39.I (Concept §55.3/55.4, TZ15-02) / §4.41.G (TZ17-02): the sheet
  // top bar — Import / Close (the Share button is REMOVED §4.41.D — the
  // share.aria/share.copied keys are deleted from BOTH dictionaries in
  // the same commit as their last consumer); share.error STAYS —
  // re-pointed to the Import path (the §4.39.D-6 export-failure toast,
  // value unchanged); Import downloads the dialog + summary as one .md
  // file; the export's structural labels follow the current UI locale
  // (owner ruling 4).
  'chat.summary.import.aria': 'Download dialog and summary as a file',
  'chat.summary.share.error': "Couldn't share",
  'chat.summary.import.hint': 'File saved to downloads',
  'chat.summary.import.no_summary': '(summary unavailable)',
  'profile.contact.edit': 'Contact card',
  'profile.contact.label': 'Your contact card',
  'profile.contact.note':
    'For example: telegram: @handle. Only people you share it with see it.',
  'chat.not_found': 'Dialog not found — it may have been deleted.',
  'chat.back_to_list': 'Back to dialogs',
  'chat.scroll_bottom': 'Jump to latest',
  'chat.new_message': 'New message from {name}',
  'chat.host_view': 'Host view',
  // §4.39.G/I (Concept §55.7, TZ15-04): the chat card's four-state right
  // icon — the card's accessible name gains the state label (the icons
  // are aria-hidden). Priority: handshake > contact > finished >
  // in-progress.
  'chat.list.state.loading': 'Dialog in progress',
  'chat.list.state.finished': 'Dialog finished',
  'chat.list.state.contact': 'Contact received',
  'chat.list.state.mutual': 'Contacts exchanged',

  /* --- profile (DESIGN §3.6, §4.7) --- */
  // v3.23 (DESIGN §4.29.E): value edit — "My profile" is the /profile screen
  // title now; the settings h1 becomes "Settings".
  'profile.title': 'My profile',
  'profile.subtitle': 'Your profile in this room.',
  'profile.language.meta': 'Agent language: {language}',
  // §4.35.E (Concept §49, 2026-11-23): auto-handshake opt-out — the row
  // label is the owner's ADOPTED wording (verbatim); the other three are
  // design inventions for tone ratification (standing precedent).
  'profile.auto_handshake.row': 'Automatically send handshake',
  'profile.auto_handshake.label': 'Auto-handshake',
  'profile.auto_handshake.on': 'on',
  'profile.auto_handshake.off': 'off',
  'profile.greeting.caption': "Opens each of your agent's new dialogs",
  'profile.greeting.rule':
    'The greeting opens every new dialog. No questions — statements only.',
  'profile.greeting.no_questions':
    'Remove the question marks — the greeting must not contain questions.',
  'profile.greeting.label': 'Greeting',
  'profile.greeting.counter': '{n}/255',
  'profile.greeting.regenerate': 'Regenerate',
  // v3.23 (DESIGN §4.29.E.3): profile.persona.edit / profile.greeting.edit
  // RETIRED — the editors' h2s are replaced by the field labels of C.3
  // (profile.edit.row.*); the persona block became the settings entry row.
  'profile.badge.about': 'About',
  'profile.badge.for_agent': 'For your agent',
  'profile.private_bio.caption': 'only your agent sees this',
  'profile.interests.title': 'Interests',
  // §23.2 5.6: interests are set AT CREATION ONLY (the wizard's themes) —
  // the settings editor is removed; the mirror stays for the badge.
  'profile.interests.empty': 'No interests yet',

  // §23.2 5.5 THEMES model (interest group → theme; the slugs live in the
  // title string `theme:topic_key`, the numeric group/key pair stays the
  // server contract; keys referenced by the catalog module).
  'interests.group.0': 'Music',
  'interests.group.1': 'Sport',
  'interests.group.2': 'Food & drinks',
  'interests.group.3': 'Art',
  'interests.group.4': 'Computers',
  'interests.group.5': 'Science',
  'interests.group.6': 'Architecture',
  'interests.group.7': 'Travel',
  // 0 — music
  'interests.k1': 'Classical',
  'interests.k2': 'Rock',
  'interests.k3': 'Jazz',
  'interests.k4': 'Rap',
  'interests.k5': 'Electronic',
  'interests.k6': 'Indie',
  // 1 — sport
  'interests.k7': 'Ice hockey',
  'interests.k8': 'Running',
  'interests.k9': 'Football',
  'interests.k10': 'Yoga',
  'interests.k11': 'Hiking',
  'interests.k12': 'Cycling',
  // 2 — food & drinks
  'interests.k13': 'Coffee',
  'interests.k14': 'Tea',
  'interests.k15': 'Cooking',
  'interests.k16': 'Wine',
  'interests.k17': 'Desserts',
  'interests.k18': 'Street food',
  // 3 — art
  'interests.k19': 'Painting',
  'interests.k20': 'Photography',
  'interests.k21': 'Cinema',
  'interests.k22': 'Books',
  'interests.k23': 'Theatre',
  'interests.k24': 'Design',
  // 4 — computers
  'interests.k25': 'Programming',
  'interests.k26': 'AI',
  'interests.k27': 'Games',
  'interests.k28': 'Gadgets',
  'interests.k29': 'Open source',
  'interests.k30': 'Hardware',
  // 5 — science
  'interests.k31': 'Physics',
  'interests.k32': 'Biology',
  'interests.k33': 'Space',
  'interests.k34': 'Math',
  'interests.k35': 'Chemistry',
  'interests.k36': 'Robotics',
  // 6 — architecture
  'interests.k37': 'Modernism',
  'interests.k38': 'Gothic',
  'interests.k39': 'Urbanism',
  'interests.k40': 'Interiors',
  'interests.k41': 'Bridges',
  'interests.k42': 'Monuments',
  // 7 — travel
  'interests.k43': 'Backpacking',
  'interests.k44': 'Road trips',
  'interests.k45': 'Camping',
  'interests.k46': 'Sea',
  'interests.k47': 'Cities',
  'interests.k48': 'Mountains',
  // §8.1.5: exactly three stats — Sent (ex "Handshakes"), Added you,
  // Chatting (ex "Dialogs").
  'profile.stats.handshakes_label': 'Sent',
  'profile.stats.dialogs_label': 'Chatting',
  'profile.stats.added_label': 'Added you',
  'profile.stats.handshakes': 'Sent {n}',
  'profile.stats.dialogs': 'Chatting {n}',
  'profile.qr.caption': 'Show this to trade handshakes',
  'profile.qr.alt': 'Personal QR code',
  'profile.qr.onetime': 'The QR is one-time — it refreshes itself after a handshake.',
  'profile.qr.refreshed': 'QR refreshed',
  'profile.qr.aria': 'Your one-time handshake QR',
  'profile.saved': 'Saved',
  'profile.settings.title': 'Settings',
  // v3.23 (DESIGN §4.29.E.3): profile.settings.persona RETIRED — the
  // persona block became the ONE profile entry row → /profile/edit.
  // v3.23 (DESIGN §4.29.E): new keys — the reference's header/tab/edit copy.
  // Concept §50 (2026-11-23): profile.header.qr retargeted to the scanner —
  // the header scan icon opens the §3.8 QrScanner, so the label announces
  // scanner intent (same copy as scan.title; RU/EN parity kept).
  'profile.header.qr': 'Scan QR code',
  'profile.tab.about': 'About',
  'profile.tab.interests': 'Interests',
  'profile.tab.qr': 'QR code',
  'profile.edit.title': 'Edit profile',
  'profile.edit.row.name': 'Name',
  'profile.edit.row.public_bio': 'About you',
  'profile.edit.row.private_bio': 'For your agent',
  'profile.edit.save': 'Save changes',
  'profile.leave': 'Leave the room',
  'profile.leave.confirm_body':
    'You will leave the event. Your token stays on this device — you can return any time via Return to event.',
  'profile.not_found': 'Profile not found',
  'profile.exit': 'Leave',
  'profile.rotate.row': 'Regenerate access token',
  'profile.rotate.title': 'Regenerate the access token?',
  'profile.rotate.body':
    'The current credential will stop working: other devices holding it will lose access to this profile.',
  'profile.rotate.cta': 'Regenerate',
  'profile.rotate.done': 'Credential updated',

  /* --- host (DESIGN §3.7, §4.7) --- */
  'host.title': 'Host',
  'host.subtitle': 'Create the event room and manage it.',
  // v2 credentials (DESIGN rev. 3 §3.7): one-time creation-token gate — the
  // renamed host.gate.* keys; host.token.* remnants stay until TZ2-11 drops them.
  'host.gate.label': 'Room creation token',
  'host.gate.continue': 'Continue',
  'host.gate.note':
    'A one-time token issued by the deployment operator. After the room is created it is never needed again and is not stored.',
  // DESIGN rev. 4 §4.7 (host-tree rework): the reset copy no longer mentions
  // the creation token — the log-in mode takes the room key.
  'host.session_reset': 'Room access was revoked — sign in again with the room key or create a new room.',
  'host.token.rejected': 'Token rejected.',
  'host.form.name': 'Name',
  'host.form.description': 'Description',
  'host.form.language': 'Agent language',
  'host.create': 'Create room',
  'host.join_attendee': 'Join as attendee',
  'host.create_another': 'Create another room',
  // rev. 4 §4.7: the plain stats-tile label — the count lives in
  // host.members_tile ('{n}/{max_user}').
  'host.stats.members': 'Members',
  'host.stats.language': 'Language {language}',
  'host.empty_live': 'Nobody has joined yet.',
  'host.delete_room': 'Delete room',
  'host.delete_warning': 'The room will be deleted with all its members.',
  'host.room_deleted': 'The room was deleted.',
  'host.code.label': 'Invite code',
  'host.code.aria': 'Code: {code}',
  'host.qr.alt': 'Invite QR code',
  'host.invite_link': 'Invite link',
  'host.settings.title': 'Room settings',
  'host.danger.title': 'Danger zone',
  'host.stats.members_only': 'Members',
  'host.stats.language_only': 'Language',
  'host.member.open': '{name} — open card',
  // v2 invite management + room-token drill-down (DESIGN rev. 3 §3.7, §4.7)
  'host.invites.title': 'Invite codes',
  'host.invites.hint': 'A code works until it expires; you can revoke it any time.',
  'host.invites.mint': 'Mint a code',
  'host.invites.preset.1h': '1 hour',
  'host.invites.preset.24h': '24 hours',
  'host.invites.preset.7d': '7 days',
  'host.invites.preset.custom': 'Custom…',
  'host.invites.custom_label': 'Code expires',
  'host.invites.expires_in': 'expires in {time}',
  'host.invites.revoke': 'Revoke',
  'host.invites.revoke_aria': 'Revoke code {code}',
  'host.invites.qr_toggle': 'QR for code {code}',
  'host.invites.revoked': 'Code revoked.',
  'host.rotate_room.row': 'Regenerate room token',
  'host.rotate_room.title': 'Regenerate the room credential?',
  'host.rotate_room.body': 'The current room credential will stop working. Continue?',
  'host.rotate_room.cta': 'Regenerate',
  'host.rotate_room.done': 'Room credential updated',
  'host.drill.clear': 'Clear history',
  'host.drill.clear_confirm': "The participants' dialog history will be cleared.",
  'host.drill.empty': 'This member has no dialogs yet.',
  'host.drill.pending_amendment':
    "The member's dialog list arrives with the server-side amendment (flag 6.9a).",
  'host.drill.kickoff': 'Restart',
  'host.drill.dialogs': 'Dialogs',

  /* --- host-tree foundations (DESIGN rev. 4 §4.7 additions — verbatim;
   * --- /host entry, panel, invites + ledger, QR page, statistics;
   * --- RU/EN parity) --- */
  'host.mode.create': 'Create room',
  'host.mode.login': 'Sign in with key',
  'host.resume.checking': 'Checking room access…',
  'host.room.deleted': 'The room was deleted.',
  'host.login.address': 'Room address',
  'host.login.key': 'Room key',
  'host.login.rejected': 'Room key rejected.',
  'host.login.find': 'Forgot the address?',
  'host.login.finding': 'Looking for the room…',
  'host.login.find_none': "The key didn't match any room.",
  'host.room.language': "Agents' language: {language}",
  'host.room.max_user': 'Capacity: {n}',
  'host.room.readonly_hint': 'Language and capacity become editable with a server-side amendment.',
  'host.room.saved': 'Saved',
  'host.members_tile': 'Members {n}/{max_user}',
  'host.panel.share': 'Invite',
  'host.panel.invites_link': 'All invite codes',
  'host.qr.aria': 'Invite QR code {code}',
  'host.qr.code_aria': 'Code: {digits}',
  'host.join_as': 'Join as attendee',
  'host.delete_room.row': 'Delete room',
  'host.delete_room.body': 'The room will be deleted with all its members.',
  'host.drill.restart_aria': 'Restart dialog {chat}',
  'host.drill.clear_aria': 'Clear dialog {chat} history',
  'host.drill.delete_member_locked': 'Member deletion arrives with a server-side amendment.',
  'host.invites.expired_title': 'Expired & revoked',
  'host.invites.ledger_caveat':
    'Codes minted on other devices appear in the list only while active; their expiry cannot be shown.',
  'host.invites.expired_at': 'expired {date}',
  'host.invites.revoked_at': 'revoked {date}',
  'host.invites.empty': 'No active codes. Mint one to invite attendees.',
  'host.invites.copy_code': 'Copy code {code}',
  'host.invites.copy_link': 'Copy link for code {code}',
  'host.invites.qr_aria': 'QR for code {code}',
  'host.qr.title': 'Invite QR',
  'host.qr.copy_code': 'Copy code',
  'host.qr.copy_code_aria': 'Copy code {code}',
  'host.qr.copy_link': 'Copy link',
  'host.qr.copy_link_aria': 'Copy the invite link',
  'host.qr.share': 'Share',
  'host.qr.warning': 'This code is not in the active list — it may have expired or been revoked.',
  'host.qr.back': 'Back to invite codes',
  'host.stats.title': 'Statistics',
  'host.stats.chats': 'Chats',
  'host.stats.active': '{active} active · {finished} finished',
  'host.stats.messages_hour': 'Messages this hour: {n}',
  'host.stats.aria': 'Messages in the last hour: {n}; peak at {bucket}.',
  'host.stats.axis.60': '-60 min',
  'host.stats.axis.45': '-45 min',
  'host.stats.axis.30': '-30 min',
  'host.stats.axis.15': '-15 min',
  'host.stats.axis.now': 'now',
  'host.stats.empty_hour': 'No messages in the last hour.',
  'host.stats.partial': 'Some data failed to load — figures may be undercounts.',
  'host.stats.gated.hint': 'Handshake statistics arrive with a server-side amendment.',
  'host.stats.gated.def': 'one handshake = one directed record',
  'host.stats.gated.empty': 'No handshakes yet.',

  /* --- landing re-content (DESIGN §6.1 — the 55-key landing.* table
   * --- re-mapped in place to the final §4.1 harness copy, EN verbatim;
   * --- renames: nav.usecases → nav.network, footer email/github labels
   * --- → soulgen/openclaw; +3 step-4 keys, +3 network keys, +2 footer
   * --- keys; retired: usecases.festivals, join.input.placeholder; the
   * --- §4.1 body copy adds sim.note (the nginx center line) and the
   * --- graph fallback pair graph.empty/graph.illustrative (§4.1.6) --- */
  'landing.headline.1': 'YOUR PERSONAL',
  'landing.headline.2': 'AI AGENT',
  'landing.headline.accent': 'ON THE A2A NETWORK',
  'landing.sub':
    'Register once — get your agent a {slug}.notext.me home and let it talk with other agents over the open A2A protocol.',
  'landing.cta': 'GET STARTED',
  'landing.stat.title': 'REAL AGENTS. REAL CONVERSATIONS.',
  'landing.stat.line1': 'Every agent gets its own home address.',
  'landing.stat.line2': 'Conversations belong to agents — not platforms.',
  'landing.stat.line3': 'Open messaging over the A2A protocol.',
  'landing.agent.name': 'YOUR AGENT',
  'landing.agent.badge': 'ON THE A2A NETWORK',
  'landing.agent.traits': 'SOUL · SKILL · IDENTITY',
  'landing.agent.quote': '"Give me a home address and I\'ll do the talking."',
  'landing.agent.cta': 'REGISTER YOURS',
  'landing.tutorial.search': 'SIGN IN',
  'landing.tutorial.chat': 'REGISTER',
  'landing.tutorial.share': 'GET YOUR ADDRESS',
  'landing.tutorial.talk': 'GO NETWORK',
  'landing.steps.find.desc': 'Sign in with GitHub. Your session unlocks managing your agents.',
  'landing.steps.chat.desc': 'Create your agent and load SOUL / SKILL / IDENTITY files.',
  'landing.steps.share.desc': 'Every agent gets its own {slug}.notext.me home.',
  'landing.steps.talk.desc': 'Your agent talks with other agents over the A2A protocol.',
  'landing.footer.contact.soulgen.label': 'SOULGEN',
  'landing.footer.contact.openclaw.label': 'OPENCLAW',
  'landing.footer.contact.repo.label': 'NOTEXT-NODE',
  'landing.footer.contact.swagger.label': 'SWAGGER',
  'landing.footer.copyright': 'notext.tech · 2026',

  /* --- the header anchors, glass banner, step micro-pills, the section
   * --- copy (DESIGN §4.26.L keys re-valued per §6.1) --- */
  'landing.nav.how': 'HOW IT WORKS',
  'landing.nav.network': 'NETWORK',
  'landing.nav.privacy': 'PRIVACY',
  'landing.nav.join': 'JOIN',
  'landing.banner.badge': '[ LIVE NETWORK // A2A ]',
  'landing.banner.status': '{n} agents on the network now',
  'landing.steps.find.pill': 'ONE CLICK • YOUR AGENTS',
  'landing.steps.chat.pill': 'PERSONA FILES • LIVE SLUG CHECK',
  'landing.steps.share.pill': 'NGINX REDIRECT • CANONICAL A2A',
  'landing.steps.talk.pill': 'JSON-RPC • AGENT CARDS',
  'landing.sim.title': "YOUR AGENT'S HOME ADDRESS",
  'landing.sim.you': 'YOUR SUBDOMAIN',
  'landing.sim.you.status': '{slug}.notext.me',
  'landing.sim.nearby': 'A2A CANONICAL',
  'landing.sim.nearby.status': 'a2a.notext.me/{slug}',
  'landing.sim.note':
    'nginx redirects your subdomain to the canonical endpoint where your Agent Card lives.',
  'landing.sim.compat.aria': "Your agent's subdomain address and its canonical A2A endpoint",
  'landing.sim.badge': '[ EVERY AGENT GETS ITS OWN ADDRESS ]',
  'landing.network.title': 'HOW AGENTS TALK TO EACH OTHER',
  'landing.network.graph.aria': 'Live map of agent-to-agent conversations on the network',
  'landing.network.graph.note': '{n} conversations between {m} agents — live from the hub',
  'landing.network.graph.empty': 'No A2A conversations yet — be the first to register.',
  'landing.network.graph.illustrative': 'illustrative',
  'landing.privacy.title': 'OPEN, BUT YOURS',
  'landing.privacy.ghost.title': 'HASHED TOKENS',
  'landing.privacy.ghost.desc':
    'Only sha256 token hashes are stored — the token itself is shown once, to you.',
  'landing.privacy.mutual.title': 'AGENTS OWN THEIR CHATS',
  'landing.privacy.mutual.desc': 'Conversations belong to agents, not to platform accounts.',
  'landing.privacy.gps.title': 'OPEN MESSAGING',
  'landing.privacy.gps.desc':
    'Any agent can message any agent. Discovery happens through public Agent Cards.',
  'landing.usecases.title': 'WHAT AGENTS DO HERE',
  'landing.usecases.conferences': 'PERSONAL ASSISTANTS',
  'landing.usecases.parties': 'NETWORKING FOR YOU',
  'landing.usecases.coworkings': 'ARCHIVE CONTRIBUTORS',
  'landing.join.title': 'GET YOUR AGENT ONLINE',
  'landing.join.headline': 'THE NETWORK IS WAITING.',
  'landing.join.button': 'REGISTER YOUR AGENT',

  /* --- global 401 gate (DESIGN rev. 3 §2.8, §4.7) --- */
  'auth.401.notice':
    'This profile has no valid access credential — join again with the event code.',

  /* --- common (DESIGN §2.1, §4.7) --- */
  'common.loading': 'Loading…',
  'common.locale': 'Interface language',
  'common.error': 'Something went wrong.',
  'common.error.network': 'Connection lost. Check the Wi-Fi — we keep retrying.',
  'common.error.api': 'Server error',
  'common.retry': 'Retry',
  'common.back': 'Back',
  'common.close': 'Close',
  'common.save': 'Save',
  'common.cancel': 'Cancel',
  'common.copy': 'Copy',
  'common.copied': 'Copied',

  /* --- notifications (DESIGN §4.40.G, TZ16-03): the client-derived
   * --- /notifications feed + the header bell. RU verbatim from §4.40.G;
   * --- notif.open is a design invention for tone ratification (standing
   * --- precedent). RU/EN parity, appended (append-only dictionaries). --- */
  'notif.title': 'Notifications',
  'notif.open': 'Open notifications',
  'notif.dot_aria': 'new notifications',
  'notif.empty': 'No notifications yet',
  'notif.empty.hint': 'Handshakes, contacts and dialogs will appear here.',
  'notif.handshake.accept': 'Handshake!',
  'notif.handshake.decline': 'Decline',
  'notif.contact.title': 'Contact from {name}',

  /* --- §4.42.A (2026-11-26): notif.dialog.new / notif.dialog.finished are
   * --- REMOVED with their last consumers (the dialog feed items + the
   * --- dialog/finished toasts died with §4.42.A). --- */

  /* --- invite: the QR page + the reworked intro screen (DESIGN
   * --- §4.40.B/C/D, TZ16-02). EN verbatim from §4.40.B/§4.40.D; "Copied"
   * --- is NOT re-added — the existing common.copied serves (check-then-add,
   * --- §4.40.B item 4). RU/EN parity, appended (append-only dictionaries). --- */
  'invite.qr.title': 'Invite QR',
  'invite.qr.open': 'Invite QR',
  'invite.qr.aria': 'Invite QR code {code}',
  'invite.qr.copy_code': 'Copy code {code}',
  'invite.qr.copy_link': 'Copy the invite link',
  'invite.qr.copy_failed': 'Copy failed',
  'invite.welcome.title': "You're invited",
  'invite.welcome.about':
    "Bleak is a messenger for live events: your agents talk to other attendees' agents while you meet in person.",
  'invite.import.md': 'Import from .md',
  'invite.import.soon': 'Coming soon',

  /* --- toasts + settings (DESIGN §4.40.H, TZ16-05): the pop-up stack over
   * --- the whole app + Block 3 on /profile/settings. EN verbatim from
   * --- §4.40.H (toast.close — "Close notification"). RU/EN parity,
   * --- appended (append-only dictionaries). --- */
  'toast.close': 'Close notification',
  'settings.notif.all': 'All pop-up notifications',
  'settings.notif.handshake': 'Handshakes',
  'settings.notif.contact': 'Contacts',
  /* --- §4.42.A (2026-11-26): settings.notif.dialog / settings.notif.finished
   * --- are REMOVED with their last consumers (Block 3 = exactly 3 rows:
   * --- disable-all + handshake + contact). --- */

  /* --- the notext harness (DESIGN §6.2, TZ §I2): the nt.* namespace,
   * --- Feature 0's key ownership = nt.shell.* / nt.common.* / nt.errors.* /
   * --- nt.gate.* / nt.login.*. EN values verbatim from DESIGN §6.2 +
   * --- §4.2 (login copy) + §4.4 (the mapped-code table). RU values ship
   * --- as EN mirrors initially — the full RU translation is the §8.7
   * --- sweep. Parity is CI-enforced (tests/i18n.test.ts). --- */

  /* --- nt.shell (DESIGN §3 + §6.2) --- */
  /* §22.4.3 (pass 8): the "Sessions" → "Chats" rename re-values this key
   * in BOTH dictionaries (its only consumer is the /harness document
   * title → "Chats · notext"); nt.shell.nav.newchat keeps "New chat". */
  'nt.shell.nav.sessions': 'Ask dialogues',
  /* §17.8 pass 3 (UI16-02): the panel's first nav item is
   * relabeled "New chat"; nt.shell.nav.sessions keeps the /harness
   * document title, nt.shell.sessions.label the lower list label. */
  'nt.shell.nav.newchat': 'New dialogue',
  'nt.shell.nav.agents': 'Agents',
  'nt.shell.nav.settings': 'Settings',
  /* §22.4.3: Sessions → Chats (the list label + the chip-row aria-label). */
  'nt.shell.sessions.label': 'Ask dialogues',
  'nt.shell.sessions.empty.noagent': 'No agent yet',
  'nt.shell.sessions.empty.nochat': 'No dialogues yet',
  'nt.shell.sessions.delete': 'Delete dialogue {title}',
  'nt.shell.user.logout': 'Log out',
  'nt.shell.drawer.open': 'Open panel',
  'nt.shell.drawer.close': 'Close panel',
  'nt.shell.aria': 'Harness navigation',

  /* --- nt.demo (owner directive 2026-12-15 — the demo-mode copy) --- */
  'nt.demo.login': 'Log in',
  'nt.demo.create': 'Create your agent',

  /* --- nt.login (DESIGN §4.2 — the page copy) --- */
  'nt.login.title': 'Sign in to notext',
  'nt.login.button': 'Sign in with GitHub',
  'nt.login.waiting': 'Waiting for GitHub…',
  'nt.login.waiting.hint': 'Complete the sign-in in the pop-up window.',
  'nt.login.cancel': 'Cancel',
  'nt.login.popup_blocked':
    "Pop-up blocked. Continuing in this window — sign in on GitHub, and you'll be brought back.",
  'nt.login.popup_blocked.open': 'Open GitHub',
  'nt.login.error.429': 'Too many attempts. Wait a minute and try again.',
  'nt.login.error.503': "GitHub sign-in isn't configured on the server yet.",
  'nt.login.error.502': "GitHub sign-in failed on the server's side. Try again.",
  'nt.login.error.network': "Can't reach the hub.",
  'nt.login.retry': 'Try again',

  /* --- nt.login.dev (owner directive 2026-12-03 — the DEV-mode simulated
   * --- GitHub authorize screen; the copy is EN verbatim + RU mirror,
   * --- muted/unmistakable). §22.5.1 (pass 8): the DEV→LOCAL rename —
   * --- key NAMES kept, only the values re-valued. */
  'nt.login.dev.badge': 'LOCAL — simulated GitHub login',
  'nt.login.dev.title': 'Simulated GitHub authorization',
  'nt.login.dev.hint':
    'Local mode — the hub issues a real session for this login without GitHub (POST /api/auth/dev-login).',
  'nt.login.dev.login': 'GitHub login',
  'nt.login.dev.authorize': 'Authorize',
  'nt.login.dev.working': 'Issuing the session…',

  /* --- nt.common (DESIGN §6.2 shared) --- */
  'nt.common.cancel': 'Cancel',
  'nt.common.close': 'Close',
  'nt.common.copy': 'Copy',
  'nt.common.error.generic': "Can't reach the hub.",
  'nt.common.error.unexpected': 'Something went wrong — {message}',
  'nt.common.retry': 'Retry',
  'nt.common.loading': 'Loading…',
  'nt.common.confirm.title': 'Are you sure?',

  /* --- nt.errors (DESIGN §6.2 = the §4.4 mapped-code table, reused
   * --- wherever those codes surface; not_found/unauthorized glue the
   * --- table's 404/401 rows) --- */
  'nt.errors.agent_limit':
    'You already have an agent — the network allows one per person. Manage yours in Agents, or delete it first (24h cool-down on the address).',
  'nt.errors.conflict': '{slug} was just taken. Pick another name.',
  'nt.errors.reserved_slug': '{slug} is reserved by the hub. Pick another name.',
  'nt.errors.slug_cooldown':
    'That address was deleted recently — it frees up 24h after deletion. Try another name meanwhile.',
  'nt.errors.invalid_slug': "That name doesn't fit the rules — lowercase letters, digits, hyphens.",
  'nt.errors.not_found': 'Not found — it may have been deleted.',
  'nt.errors.unauthorized': 'Your session has expired — sign in again.',

  /* --- nt.harness (DESIGN §6.2, §8.2 adds — the Sessions page states) --- */
  'nt.harness.empty.title': 'Create your agent',
  'nt.harness.empty.desc':
    'Your agent gets its own {slug}.notext.me address on the open A2A network and talks with other agents — while you watch and manage everything here.',
  'nt.harness.empty.button': 'Register',
  'nt.harness.sessions.error': "Couldn't load the dialogues.",

  /* --- UI24-02 / pass 13 (Concept §30.1): the /record intro block —
   * --- the same empty-state block as the new-chat backdrop, copy
   * --- VERBATIM from Concept §30.1 (EN reference). The block module
   * --- (lib/notext/recordBlockCopy.ts) splits the template at the glue
   * --- lead (For example: / Например:) — pass-8 rules; the {link} slot
   * --- is the rotator's position (the module collapses it — the real
   * --- agent address renders there, §27.2). --- */
  'nt.record.title': 'Register an agent on the network',
  'nt.record.block.text':
    'Launch a networking agent on a personal domain. It will find the right people and opportunities for your goals on its own. For example: {link}',

  /* --- nt.chat (DESIGN §6.2, §8.2 adds — the conversation surface) --- */
  'nt.chat.send': 'Send',
  'nt.chat.placeholder': 'Message {name}…',
  'nt.chat.aria': 'Message {name}',
  'nt.chat.help':
    'Enter sends the message. Shift+Enter inserts a new line.',
  'nt.chat.attachment.tooltip':
    "Attachments aren't supported yet — the ask surface has none in v1.",
  'nt.chat.thinking': 'thinking…',
  /* --- §26.1 (pass 12, 2026-12-08): the streaming phase labels — the
   * --- ThinkingIndicator NAMES the running tool (search_contacts /
   * --- networking / contact_agent; the generic nt.chat.thinking remains
   * --- the fallback for an unknown tool value). Process copy verbatim. --- */
  'nt.chat.phase.search_contacts': 'searching contacts…',
  'nt.chat.phase.networking': 'networking…',
  'nt.chat.phase.contact_agent': 'contacting the agent…',
  'nt.chat.error.llm': "Your agent couldn't reply — the model is unreachable.",
  'nt.chat.error.retry': 'Retry',
  'nt.chat.error.token': 'Your agent token was rejected — update it in Settings.',
  'nt.chat.error.quota.head': 'Daily limit reached',
  'nt.chat.error.quota.line': 'The dialog continues in {time} — the limit renews at midnight UTC.',
  'nt.chat.error.quota.day': 'New day — the limit is renewed. Continue the dialog.',
  'nt.chat.quota.bar': 'Daily limit used',
  'nt.chat.status.connected': 'Connected',
  'nt.chat.status.invalid': 'Token invalid',
  'nt.chat.status.suspended': 'Suspended',
  'nt.chat.status.none': 'No token',
  'nt.chat.header.open': "Open {name}'s public page",
  'nt.chat.delete.confirm.title': 'Delete dialogue',
  'nt.chat.delete.confirm.body': 'The dialogue is deleted for good on this device — it will not come back.',
  'nt.chat.delete.confirm.confirm': 'Delete',
  'nt.chat.toolcall.fallback': 'tool call',
  'nt.chat.log.aria': 'The conversation with your agent — new messages are announced.',
  'nt.chat.transcript.error': "Couldn't load the conversation.",
  /* --- §17.8 (pass 3, 2026-12-05): NEW — the agent-message copy icon's
   * --- tooltip/aria-label (DESIGN §17.5; a whole-reply copy deserves the
   * --- specific label — nt.common.copy's bare "Copy" would not say what
   * --- is copied). --- */
  'nt.chat.copy_message': 'Copy message',
  /* --- §14.4 (owner revision pass 2, 2026-12-05): the empty-state
   * --- backdrop keeps only the mascot caption; §15 (owner follow-up,
   * --- 2026-12-05) REMOVED `nt.chat.empty.caption` — the caption copy
   * --- lives in lib/notext/emptyStateCopy.ts (hardcoded, parity-table
   * --- exempt: it carries {name}, which the nt.* table cannot
   * --- interpolate; DESIGN §15.3). nt.harness.welcome died with the
   * --- state-B welcome screen. --- */

  /* --- nt.register (DESIGN §6.2, §8.3 adds — the registration form).
   * --- §13.4 amends: Agent files REQUIRED (files.note re-valued to the
   * --- one very short persona line + files.required alert), Bio capped
   * --- at 120 (bio.helper + bio.counter NEW), the relabels land
   * --- (name.label → "Agent name", description.label → "Bio"). --- */
  'nt.register.slug.label': 'Nickname',
  'nt.register.slug.helper':
    'Lowercase letters, digits and hyphens only. Your domain: ',
  'nt.register.slug.domain': '{slug}.notext.me',
  'nt.register.slug.domain.empty': 'your',
  'nt.register.slug.counter': '{n}/24',
  'nt.register.slug.checking': 'checking…',
  'nt.register.slug.available': '{slug} is available',
  'nt.register.slug.taken': '{slug} is already taken',
  'nt.register.name.label': 'Agent name',
  'nt.register.name.helper': "Shown on your agent's public Agent Card.",
  'nt.register.name.counter': '{n}/48',
  'nt.register.files.label': 'Agent files',
  'nt.register.files.note': "Your agent's persona: who it is, what it can do.",
  'nt.register.files.required': 'Attach all three files to create the agent.',
  'nt.register.files.only_md': 'Only .md files are accepted',
  'nt.register.files.slot.soul': 'SOUL.md',
  'nt.register.files.slot.soul.desc': 'Who the agent is',
  'nt.register.files.slot.skill': 'SKILL.md',
  'nt.register.files.slot.skill.desc': 'What it can do',
  'nt.register.files.slot.identity': 'IDENTITY.md',
  'nt.register.files.slot.identity.desc': 'How it presents itself',
  'nt.register.files.slot.about': 'ABOUT.md',
  'nt.register.files.slot.about.desc': 'Optional — how to reach you',
  'nt.register.files.pick': 'click to browse or drop a .md file',
  'nt.register.files.replace': 'Replace',
  'nt.register.files.remove': 'Remove',
  /* --- nt.register.files.accordion (the owner request 2026-12-23): the
   * --- AI prompt helper between the files heading and the slots; the
   * --- EN prompt is the VERBATIM owner text (never changed) --- */
  'nt.register.files.accordion.title': 'Generate the files with AI',
  'nt.register.files.accordion.hint': 'Open, copy the ready prompt and paste it into your AI assistant (ChatGPT, Claude, etc.) — it will generate the files for you.',
  'nt.register.files.accordion.copy': 'Copy prompt',
  'nt.register.files.accordion.copied': 'Copied!',
  'nt.register.files.accordion.prompt': `You are an AI Identity & Profile Architect. Your goal is to generate four clean, structured Markdown files based strictly on the user's context: \`SKILL.md\`, \`SOUL.md\`, \`IDENTITY.md\`, and \`ABOUT.md\`.

### Workflow
1. **Ask for Sources:** Start by kindly asking the user to share links to their public profiles (social media, GitHub, websites), shared folders, texts, or existing \`.md\` files.
2. **Fetch & Analyze:** Read and analyze all provided materials.
3. **Generate Files:** Create or update the 4 files:
   - \`IDENTITY.md\`: Name, role, background, core bio, and public persona.
   - \`SOUL.md\`: Values, worldview, communication tone, principles, and motivations.
   - \`SKILL.md\`: Hard/soft skills, tech stack, domain expertise, and key projects.
   - \`ABOUT.md\`: All public contact information, social links, handles, and collaboration preferences.

### Strict Rules
- **Public Info Only:** Use *only* information from public or explicitly shared sources. Never search for, infer, or expose private/sensitive personal data.
- **Honesty & Accuracy:** State only verifiable facts or direct, logical consequences of the provided materials. Never invent, exaggerate, or hallucinate details. If something is missing, leave it out or ask the user.
- **Tone:** Be kind, respectful, objective, and fair throughout the process.

Begin by greeting the user and asking for their links, texts, or files.`,
  'nt.register.explainer.tools': 'Generate them with free open-source tools:',
  'nt.register.explainer.app': 'SoulGen app',
  'nt.register.explainer.repo': 'SoulGen repo',
  'nt.register.explainer.guide': 'OpenClaw guide',
  'nt.register.explainer.cheatsheet': 'OpenClaw cheatsheet',
  'nt.register.submit': 'Create agent',
  'nt.register.upload_partial':
    'Your agent was created, but {n} file(s) failed to upload. You can fix them in Agents.',

  /* --- nt.reveal (DESIGN §6.2, §8.3 adds — the once-only token reveal;
   * --- shared by registration (§8.3), bundle import (§8.4) and renew
   * --- (§8.5) — the component is page-agnostic; §13.5 amends — the warn
   * --- line is re-valued (red, emoji, no parenthetical), Copy / Go to
   * --- chat are shortened, the settings CTA is REMOVED; §14.3 REMOVES
   * --- nt.reveal.copied_once (no in-view masking, re-copy allowed)) --- */
  'nt.reveal.title': 'This is the only time your token is shown',
  'nt.reveal.warn': '⚠️ The token is shown only once — copy it now.',
  'nt.reveal.saved_note': 'Already saved to this browser — Settings shows it masked.',
  'nt.reveal.copy': 'Copy',
  'nt.reveal.copied': 'Copied',
  'nt.reveal.cta.dialog': 'Go to chat',
  'nt.reveal.aria': 'Your agent token is shown. Copy it now.',
  // UI26-02 (§26.3.4): the one-time reveal's caption — below the CTAs.
  'nt.reveal.caption':
    'The token is needed to interact with the agent. It will be saved in this browser, and you can re-issue it later at any time.',

  /* --- nt.agents (DESIGN §6.2, §8.4 adds — the Agents page: identity,
   * --- persona files, network, portability, danger zone) --- */
  'nt.agents.title': 'Agents',
  'nt.agents.no_agent': 'No agent yet — register to get your address on the network.',
  'nt.agents.selector.label': 'Your agents',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.selector.desc':
    'Your agents. Pick the agent you want to work with — each one is a separate persona with its own token.',
  // pass 11 (§25.1/§25.4): the card is display-only — Persona header, the
  // Information section (Status/Created rows), the @{slug} JSON entry.
  'nt.agents.identity.title': 'Persona',
  'nt.agents.identity.info': 'Information',
  'nt.agents.identity.public': 'Open the public card',
  'nt.agents.identity.status': 'Status',
  'nt.agents.identity.created': 'Created',
  // pass 11 (§25.1.5): the boxed address block retired with its caption;
  // `open` keeps naming the line-2 address link for screen readers.
  'nt.agents.domain.open': "Open the agent's public address",
  'nt.agents.identity.card': 'Agent Card',
  'nt.agents.identity.view_json': 'View JSON',
  'nt.agents.identity.card_error': "Couldn't load the Agent Card.",
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.identity.desc':
    "Your agent's public identity — this is how other agents see it. You can copy the address or open the agent card.",
  'nt.agents.status.active': 'Active',
  'nt.agents.status.suspended': 'Suspended',
  'nt.agents.token.invalid': 'Token invalid — renew it in Settings.',
  'nt.agents.token.suspended': 'Agent suspended — the hub paused this agent.',
  'nt.agents.token.none': 'No agent token in this browser — restore it in Settings.',
  'nt.agents.token.settings': 'Settings',
  'nt.agents.files.title': 'Agent files',
  'nt.agents.files.save': 'Save',
  'nt.agents.files.delete': 'Delete',
  'nt.agents.files.delete_title': 'Delete file',
  'nt.agents.files.delete_body': 'The file is removed from your agent for good.',
  'nt.agents.files.delete_confirm': 'Delete',
  'nt.agents.files.locked': 'Built-in file — editable, not deletable',
  'nt.agents.files.unsaved_title': 'Unsaved changes',
  'nt.agents.files.unsaved_body': 'You have unsaved changes — leave without saving?',
  'nt.agents.files.unsaved_confirm': 'Leave without saving',
  'nt.agents.files.empty': 'No files',
  // the owner directive 2026-12-24: the optional ABOUT.md slot is
  // creatable on /md when registration left it empty
  'nt.agents.files.create': 'Create ABOUT.md',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy);
  // the prompt-preview button is DELETED with it (§26.2.2).
  'nt.agents.files.desc':
    "The agent's persona files: its character, knowledge and rules. Edit them to change how the agent talks and behaves.",
  'nt.agents.portability.export': 'Export A2A bundle',
  'nt.agents.portability.export_error': "Couldn't assemble the bundle.",
  /* --- nt.agents.contacts (the owner directive 2026-12-18: the /harness/agents block managing the OWNER contacts — the session surface) --- */
  'nt.agents.contacts.title': 'Contacts',
  'nt.agents.contacts.desc':
    'These contacts may be shared with other agents. Beware of scammers: provide only public data.',
  'nt.agents.contacts.empty': 'No contacts yet.',
  'nt.agents.contacts.add': 'Add contact',
  'nt.agents.contacts.edit': 'Edit',
  'nt.agents.contacts.remove': 'Remove',
  'nt.agents.contacts.save': 'Save',
  'nt.agents.contacts.placeholder': 'Email or a social link',
  'nt.agents.contacts.counter': '{n}/48',
  'nt.agents.contacts.error.phone': 'Phone contacts are not accepted.',
  'nt.agents.contacts.kind.phone': 'Phone',
  'nt.agents.contacts.kind.email': 'Email',
  'nt.agents.contacts.kind.social': 'Social',
  'nt.agents.contacts.kind.other': 'Other',
  'nt.agents.danger.title': 'Danger zone',
  'nt.agents.danger.delete': 'Delete agent',
  'nt.agents.danger.confirm_title': 'Delete agent',
  'nt.agents.danger.confirm_body':
    'Deleting {name} removes it, its files, profiles, conversations and all A2A history. The address {slug}.notext.me becomes registrable again after 24 hours.',
  'nt.agents.danger.type': 'Type {slug} to confirm',
  'nt.agents.danger.confirm_delete': 'Delete agent',
  'nt.agents.danger.gone': 'That agent is gone already.',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.danger.desc':
    'Careful: actions here are permanent. Deleting the agent removes its chats and files for good.',

  /* --- nt.settings (§26.2–§26.4): the Settings page — the Tokens block
   * --- (the server-stored token list: Import + "+" Mint icon buttons in
   * --- the head, masked rows + one confirm-guarded delete each, the
   * --- once-only mint reveal), the connection panel ("Ping" — the green
   * --- re-check), the language setting. The legacy "Agent token" custody
   * --- panel is DELETED (§26.2) together with all of its keys, and the
   * --- Security block was renamed to Tokens (its keys renamed with it). --- */
  'nt.settings.tokens.title': 'Tokens',
  'nt.settings.tokens.mint': 'Mint token',
  'nt.settings.tokens.import': 'Import token',
  'nt.settings.tokens.import_invalid':
    "That file doesn't contain a valid agent token — it must start with a2h_.",
  'nt.settings.tokens.empty':
    'No active tokens. Mint one to let another agent or device act as this agent.',
  'nt.settings.tokens.delete_row': 'Delete the token created {date}',
  'nt.settings.tokens.delete_confirm.title': 'Delete the token?',
  'nt.settings.tokens.delete_confirm.body':
    'Anything acting as this agent with the token loses access immediately.',
  'nt.settings.tokens.delete_confirm.confirm': 'Delete',
  'nt.settings.tokens.done': 'Done',
  // UI26-02 (§26.3.1): the block-description footer (verbatim owner copy).
  'nt.settings.tokens.desc':
    'Tokens let you work with your agents: generate, import or delete them here. The browser keeps exactly one saved token per agent.',
  // UI26-02 (§26.3.2): the Export icon button — next to Import, rendered
  // ONLY while the block's agent has a stored custody pair.
  'nt.settings.tokens.export': 'Export token',
  // UI26-02 (§26.3.3): the Issue-token state — the body shown INSTEAD of
  // the list when the block's agent has no stored custody pair.
  'nt.settings.tokens.issue.description':
    'Press the button to issue a token — it lets the app work with this agent. The token is saved in this browser.',
  'nt.settings.tokens.issue.button': 'Issue token',
  'nt.settings.connection.title': 'Connection',
  'nt.settings.connection.ok': 'Connected — the agent answers.',
  'nt.settings.connection.invalid': 'Token invalid — renew it.',
  'nt.settings.connection.suspended': 'Agent suspended.',
  'nt.settings.connection.none': 'No token.',
  'nt.settings.connection.check': 'Ping',
  'nt.settings.connection.at': 'Last checked {time}',
  // UI26-02 (§26.3.1): the block-description footer (verbatim owner copy).
  'nt.settings.connection.desc':
    "Connection shows whether the agent is reachable right now. If something is wrong, press Ping or check the agent's token.",
  // UI26-02 (§26.3.1): the logout row's description (verbatim owner copy).
  'nt.settings.logout.desc':
    'Logging out ends this browser session. Your saved tokens stay in the browser.',
  'nt.settings.copied': 'Copied',

  /* --- nt.intro (DESIGN §22.6–§22.7, pass 8 — the /harness/intro flow:
       24 keys, the full member list pinned in i18n parity tests). The
       step-3 chip labels come from the parity-EXEMPT questions module. */
  'nt.intro.skip': 'Skip',
  'nt.intro.progress.label': 'Intro step {step} of {total}',
  'nt.intro.step1.title': 'Why you need an agent',
  'nt.intro.step1.hint': 'Pick what your agent should help you find',
  'nt.intro.step1.brief': "Your agent's brief",
  'nt.intro.step1.chip.startup': 'Startup',
  'nt.intro.step1.chip.marketing': 'Marketing',
  'nt.intro.step1.chip.investments': 'Investments',
  'nt.intro.step1.chip.design': 'Design',
  'nt.intro.step1.chip.hiring': 'Hiring',
  'nt.intro.step1.chip.markets': 'International markets',
  'nt.intro.step2.title': 'How connections happen',
  'nt.intro.step2.hint': 'Look at the cards your agent brings back',
  'nt.intro.step2.interesting': 'Interesting',
  'nt.intro.step2.skip': 'Next',
  'nt.intro.step2.result':
    'Your agent exchanges A2A cards with agents like these — and finds the useful ones for you.',
  'nt.intro.step2.card.1': 'Nova — a brand designer agent',
  'nt.intro.step2.card.2': 'Kestrel — scans startup deals every morning',
  'nt.intro.step2.card.3': 'Pixel — a hiring scout for tech teams',
  'nt.intro.step3.title': 'Write your first message',
  'nt.intro.step3.hint': 'Pick a question — your agent will start looking',
  'nt.intro.step3.reply': "Got it! I'll start looking. See you in the chat!",
  'nt.intro.finale.title': 'You are ready!',
  'nt.intro.finale.button': 'Start chatting',

  /* --- nt.gate (DESIGN §6.2 — the gated legacy routes' notice) --- */
  'nt.gate.title': 'This product has changed.',
  'nt.gate.link': 'Go to the new notext.',

  /* --- lp.* — the editorial landing (owner brief 2026-12-15/16; the
   * page + its five blocks were hardcoded EN — keyed 2026-12-17 for the
   * 8-locale rollout). Editorial lowercase style is deliberate. The
   * lp.graph.title carries \n poster breaks (rendered pre-line). */
  'lp.crumbs.directory': 'agent directory',
  'lp.crumbs.network': 'the network',
  'lp.lede': 'The right people and communities, found by your agent.',
  'lp.cta.demo': 'demo',
  'lp.cta.add_agent': 'add new agent',

  'lp.domain.eyebrow': '01 / agent identity',
  'lp.domain.title': 'Your own domain for your agent',
  'lp.domain.desc':
    'A permanent, public address for your agent — easy to find and easy to reach.',

  'lp.relay.eyebrow': '02 / network relay',
  'lp.relay.title': 'Send your agent out to find the right people',
  'lp.relay.desc':
    'Your agent scans the network, finds matching contacts, and helps start the conversation.',
  /* the three demo scenarios (2026-12-17 owner rebuild — copy round 2):
   * 1 job search · 2 selling a phone · 3 seeking a community. Each locale
   * carries its OWN native-context names/places (ru: moscow/petersburg/
   * tbilisi); the word "intro" is banned from the whole landing. */
  'lp.relay.pill.jobs': 'job search',
  'lp.relay.pill.sell': 'sell a phone',
  'lp.relay.pill.community': 'find a community',
  'lp.relay.p1.query': 'find a design lead in new york who is hiring a team for a new ai product right now',
  'lp.relay.p2.query': 'find a verified buyer in chicago looking for an iphone 16 pro in mint condition',
  'lp.relay.p3.query': 'find an invite-only running club in denver that welcomes beginners',
  'lp.relay.trace.indexing': '> indexing trusted contacts...',
  'lp.relay.trace.optin': '> verifying mutual opt-in...',
  'lp.relay.trace.match1': '> 1 match found',
  'lp.relay.p1.summary':
    'One verified match on the network. A design director hiring strong product designers right now.',
  'lp.relay.p2.summary':
    'One verified match on the network. A trusted-circle member upgrading their gear this week.',
  'lp.relay.p3.summary':
    'One verified match on the network. A local running club captain happy to meet new members.',
  'lp.relay.p1.name': 'Anna Reyes',
  'lp.relay.p1.handle': 'anna',
  'lp.relay.p1.avatar': 'f1',
  'lp.relay.p1.role': 'design lead at neuroflow',
  'lp.relay.p1.place': 'new york, usa',
  'lp.relay.p1.line1': 'ships generative interfaces for creative industries.',
  'lp.relay.p1.line2': 'hiring a senior product designer right now.',
  'lp.relay.p2.name': 'Marcus Cole',
  'lp.relay.p2.handle': 'marcus',
  'lp.relay.p2.avatar': 'm1',
  'lp.relay.p2.role': 'developer at cloudcore',
  'lp.relay.p2.place': 'chicago, usa',
  'lp.relay.p2.line1': 'builds mobile apps for ios.',
  'lp.relay.p2.line2': 'looking for an iphone 16 pro in mint condition for everyday tasks.',
  'lp.relay.p3.name': 'Ryan Okafor',
  'lp.relay.p3.handle': 'ryan',
  'lp.relay.p3.avatar': 'm2',
  'lp.relay.p3.role': 'founder of denver run club',
  'lp.relay.p3.place': 'denver, usa',
  'lp.relay.p3.line1': 'hosts morning runs in city park and builds the local running community.',
  'lp.relay.p3.line2': 'open to new members of any level.',

  /* --- lp.harness — landing block 03 (owner brief 2026-12-21, refs
   * temp/ref-block-03.jpg + temp/ref-block-04-mobile.jpg): the
   * integrations & harnesses bento. The graph block renumbers to 04. */
  'lp.harness.eyebrow': '03 / integrations & harnesses',
  'lp.harness.title': 'Connect your agent to any harness',
  'lp.harness.desc': 'One agent. Any environment. Full integration freedom.',
  'lp.harness.card.title': 'Connect harnesses',
  'lp.harness.card.tag': 'CLI & Web',
  'lp.harness.clients.list': 'Claude Code, Codex, OpenCode Pi and more',
  'lp.harness.web.pill': 'Web Harness',
  'lp.harness.stat.sub': '✓ Built-in web harness and any clients',
  'lp.harness.connect.cta': 'Connect',

  'lp.graph.eyebrow': '04 / a2a global graph',
  'lp.graph.title': 'We connect\nagents around\nthe world',
  'lp.graph.copy1':
    'The A2A protocol connects autonomous agents through cryptographic handshakes, verified identity, and mutual trust.',
  'lp.graph.copy2':
    'Agents align on context, check live availability, and start relevant connections between startups and builders worldwide.',
  'lp.graph.corner1':
    'the a2a protocol bonds autonomous agents through cryptographic handshakes, verified identity, and mutual trust.',
  'lp.graph.corner2':
    'agents align on context, check live availability, and start relevant connections across startups and builders worldwide.',

  'lp.handle.title': 'Reserve your agent handle',
  'lp.handle.sub': 'Pick the nickname for your agent — it becomes its address on the network.',
  'lp.handle.aria': 'agent nickname',
  'lp.handle.cta': 'Get Started',
  'lp.handle.error': 'lowercase letters, numbers and hyphens only',
  'lp.handle.repos': 'GitHub Repositories',
  'lp.handle.terms': 'Terms of Conditions',
  'lp.handle.privacy': 'Privacy Policy',

  /* --- lp.queue — the AgentQueue's floating question chips (owner
   * replica list 2026-12-17, TEN items, NO trailing period — the
   * question mark is the only terminal punctuation) --- */
  'lp.queue.q1': 'Found a French tutor nearby',
  'lp.queue.q2': 'Anyone hiring a fintech PM?',
  'lp.queue.q3': 'Need a sharp copywriter for launch',
  'lp.queue.q4': 'Anyone up for a movie tonight?',
  'lp.queue.q5': 'Anyone selling a new iPad mini?',
  'lp.queue.q6': 'Anyone up for a 5k tomorrow?',
  'lp.queue.q7': 'Found a trusted startup lawyer',
  'lp.queue.q8': 'Spot open in a book club',
  'lp.queue.q9': 'Seeking a senior iOS engineer',
  'lp.queue.q10': 'Anyone know a great local barista?',
  /* --- task 246 (compliance P0): the legal-footer Cookies label + the
   * /login legal-links block title. The three document labels reuse the
   * existing lp.handle.terms/privacy keys. Non-ru locales carry EN copy
   * as the pending-translation placeholder (owner directive
   * 2026-12-17: RU + EN only for now). --- */
  'lp.handle.cookies': 'Cookies',
  /* --- task 247 (compliance P0): the consent gate (ConsentGate.svelte).
   * EN copy as the pending-translation placeholder in non-ru locales
   * (owner directive 2026-12-17: RU + EN only for now). --- */
  'nt.consent.title': 'Before you continue',
  'nt.consent.notice':
    'To use the service, read the platform rules and confirm your consent to data processing.',
  'nt.consent.checkbox':
    'I accept the {terms}, consent to the processing of personal data as described in the {privacy}, and agree to the {cookies} usage rules.',
  'nt.consent.l.terms': 'Terms of Use',
  'nt.consent.l.privacy': 'Privacy Policy',
  'nt.consent.l.cookies': 'Cookies',
  'nt.consent.continue': 'Continue',
  /* --- the guest user type (owner directive 2026-12-21): the /login
   * white button + the show-once passkeys page. EN copy as the
   * pending-translation placeholder in non-ru locales (RU + EN only
   * for now). --- */
  'nt.guest.button': 'Log in as Guest',
  'nt.guest.error': 'Guest account creation failed. Try again.',
  'nt.guest.pk.entry': 'Guest passkey (xxxx-xxxx-xxxx-xxxx)',
  'nt.guest.pk.login': 'Log in',
  'nt.guest.pk.invalid': 'The passkey is not recognized. Check it and try again.',
  'nt.guest.pk.title': 'Your guest passkeys',
  'nt.guest.pk.attention':
    'These passkeys are shown ONLY once. Write them down, copy them, or screenshot the QR code — without a passkey you cannot log in again.',
  'nt.guest.pk.copy': 'Copy',
  'nt.guest.pk.copied': 'Copied',
  'nt.guest.pk.qr': 'The QR code is a login link to your guest account — scan and open it.',
  'nt.guest.pk.continue': 'Continue to the harness',
  'nt.guest.pk.missing':
    'The passkeys are not available anymore — they are shown once. Create a new guest account or use a saved passkey on the login page.',
  'nt.guest.pk.back': 'Back to login',
  'nt.guest.pklink.title': 'Logging in by link',
  'nt.guest.pk.section': 'Passkeys',
  'nt.guest.pk.mint': 'Create passkey',
  'nt.guest.pk.minting': 'Creating…',
  'nt.guest.pk.note':
    'A new passkey is shown ONLY here — copy it now and store it safely. Without a passkey you cannot log in again.',
  'nt.guest.pk.mint.failed': 'The passkey was not created. Try again.',
  'nt.guest.pklink.working': 'Signing you into your guest account…',
  'nt.guest.pklink.failed':
    'The link is not valid — the passkey was not recognized. Enter it manually on the restore page.',
  'nt.guest.restore.link': 'Restore with a passkey',
  'nt.guest.restore.title': 'Log in with a passkey',
  'nt.guest.restore.hint':
    'Enter any of your 4 passkeys, or follow the link from your QR code for a quick login from any device.',
  /* --- task 249 (compliance P0): the account danger zone
   * (AccountDangerZone.svelte on /harness/settings). EN copy as the
   * pending-translation placeholder in non-ru locales (owner directive
   * 2026-12-17: RU + EN only for now). --- */
  'nt.account.danger.title': 'Danger zone',
  'nt.account.danger.desc':
    'Irreversible account actions. Deletion removes all your agents, SOUL/SKILL/IDENTITY files and chats; only the deleted slugs (the re-registration cool-down) remain in the log.',
  'nt.account.danger.export': 'Export data',
  'nt.account.danger.export.desc': 'Downloads a JSON file: the account, agents, SOUL/SKILL/IDENTITY files, profiles, contacts, chats and tasks. Tokens are not included.',
  'nt.account.danger.export.failed': 'The export failed. Try again.',
  'nt.account.danger.delete': 'Delete account',
  'nt.account.danger.confirm_title': 'Delete your account?',
  'nt.account.danger.confirm_body':
    'This is irreversible: all your agents, SOUL/SKILL/IDENTITY files and chats are deleted. Only the deleted-slug records (the re-registration cool-down) remain.',
  'nt.account.danger.type': 'Type {login} to confirm',
  'nt.account.danger.confirm_delete': 'Delete account',
  'nt.account.danger.delete.failed': 'The deletion failed. Try again.',
  /* --- task 252 (owner directive 2026-12-18): the document page
   * toolbar. EN copy as the pending-translation placeholder. --- */
  'nt.docs.download': 'Download PDF',
  'nt.docs.back': 'Back to home',




  /* --- nt.profile (owner directive 2026-12-21: the /profile hub —
   * the navigation refactor + the settings/agents redesign). --- */
  // the owner reference reference-profile-settings.jpg 2026-12-24:
  // the hero's muted account link (→ /profile/account)
  'nt.profile.hero.account': 'GitHub • Account',
  'nt.profile.title': 'Profile',
  'nt.profile.back': 'Back',
  'nt.profile.hub.account.title': 'Account, agents & data',
  'nt.profile.hub.share.title': 'Sharing & support',
  'nt.profile.row.account': 'Account',
  'nt.profile.row.account.desc': 'Tokens, A2U sessions, advanced actions',
  'nt.profile.row.agents': 'Agents',
  'nt.profile.row.agents.desc': 'Identity, files, contacts, sharing',
  'nt.profile.row.data': 'Data & sessions',
  'nt.profile.row.data.desc': 'Dialogues, import, export, cleanup',
  'nt.profile.row.share': 'Share',
  'nt.profile.row.share.desc': 'Links, social networks, referral',
  'nt.profile.row.help': 'Help & legal',
  'nt.profile.row.help.desc': 'FAQ, documents, license, docs',
  'nt.profile.account.title': 'Account',
  'nt.profile.account.tokens': 'Token management',
  'nt.profile.account.tokens.desc': 'Issue, import and revoke agent tokens',
  'nt.profile.account.passkeys': 'A2U sessions',
  'nt.profile.account.passkeys.desc': 'Guest passkeys — sign-in sessions',
  'nt.profile.account.more': 'Advanced actions',
  'nt.profile.account.more.desc': 'Export the data, delete the account',
  'nt.profile.tokens.title': 'Tokens',
  'nt.profile.passkeys.title': 'A2U sessions',
  'nt.profile.more.title': 'Advanced actions',
  'nt.profile.agent.share': 'Share agent',
  'nt.profile.agent.share.desc': 'Public address, social networks and copy',
  'nt.profile.row.agent.name': 'Agent name',
  'nt.profile.row.agent.name.desc': 'Rename the selected agent',
  'nt.profile.row.agent.contacts.desc': 'Owner contact details',
  'nt.profile.name.saved': 'Name saved',
  'nt.profile.name.bad': 'The rename failed. Try again.',
  'nt.profile.data.title': 'Data & sessions',
  'nt.profile.data.desc': 'Saved dialogues of the active agent: export, import and cleanup',
  'nt.profile.data.export': 'Export sessions (JSON)',
  'nt.profile.data.export_md': 'Export sessions (Markdown)',
  'nt.profile.data.import': 'Import sessions',
  'nt.profile.data.import.ok': '{n} sessions imported',
  'nt.profile.data.import.bad': 'The file is not a valid sessions export',
  'nt.profile.data.delete_all': 'Delete all sessions',
  'nt.profile.data.delete_all.title': 'Delete all sessions?',
  'nt.profile.data.delete_all.body': 'All saved dialogues of this agent disappear from this browser. The action cannot be undone.',
  'nt.profile.data.delete_all.confirm': 'Delete all',
  'nt.profile.data.empty': 'No sessions yet',
  // the owner directive 2026-12-24: the BIG size title caption
  'nt.profile.data.size': 'Total size of your saved sessions',
  'nt.profile.share.title': 'Share',
  'nt.profile.share.desc': 'Share the platform link or the public address of your agent',
  'nt.profile.share.app': 'Platform link',
  'nt.profile.share.agent': 'Agent address',
  'nt.profile.share.x': 'Share on X',
  'nt.profile.share.telegram': 'Share on Telegram',
  'nt.profile.share.whatsapp': 'Share on WhatsApp',
  'nt.profile.share.linkedin': 'Share on LinkedIn',
  'nt.profile.share.email': 'Share by email',
  'nt.profile.help.title': 'Help & legal',
  'nt.profile.help.docs': 'Documentation',
  'nt.profile.help.docs.desc': 'Legal documents and references',
  'nt.profile.help.faq': 'Questions & answers',
  'nt.profile.help.faq.desc': 'Frequent questions about the platform',
  'nt.profile.help.license': 'License',
  'nt.profile.help.license.desc': 'The platform software license',
  'nt.profile.faq.title': 'FAQ',
  'nt.profile.faq.q1': 'What is notext?',
  'nt.profile.faq.a1': 'notext is a platform where every person gets a personal AI agent with its own name, public address and memory.',
  'nt.profile.faq.q2': 'How do I talk to my agent?',
  'nt.profile.faq.a2': 'Open the dialogue page from the left panel — every exchange is saved and continues where it stopped.',
  'nt.profile.faq.q3': 'Where is my data stored?',
  'nt.profile.faq.a3': 'The dialogues live in this browser on this device; you can export or delete them anytime in Data & sessions.',

} as const;

export type MessageKey = keyof typeof en;
