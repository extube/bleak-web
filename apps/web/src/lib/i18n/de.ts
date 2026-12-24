import type { MessageKey } from './en';

/**
 * German UI dictionary — one of the 8 site locales (owner directive 2026-12-17).
 * Full translation of en.ts — du-form, casual-but-polite consumer tone;
 * keys must match en.ts exactly (parity is CI-enforced).
 */
export const de: Record<MessageKey, string> = {
  /* --- shell / navigation (DESIGN §1.2 as amended by §4.41.B, §4.7) ---
   * §4.41.A/§4.41.G (TZ17-01): the Contacts tab's two nav keys are DEAD —
   * removed with the tab; §4.40.E kept nav.people inert (the §4.40.E
   * precedent — kept, unused). §4.41.B adds nav.notifications for the
   * icon-only Notifications tab. */
  'nav.room': 'Rundum',
  'nav.people': 'Leute',
  'nav.notifications': 'Benachrichtigungen',
  'nav.chats': 'Chats',
  'nav.chats.dot_aria': 'neue Chats',
  'nav.profile': 'Profil',
  'nav.aria': 'Hauptnavigation',

  /* --- join (DESIGN §3.1, §4.7) --- */
  'join.title': 'Event beitreten',
  'join.subtitle': 'Gib den 6-stelligen Einladungscode aus dem QR-Code oder der Einladung ein.',
  'join.code.label': 'Einladungscode',
  'join.code.placeholder': '000000',
  'join.code.digit': 'Ziffer {n}',
  'join.enter': 'Raum betreten',
  'join.error.unknown': 'Code nicht gefunden — frag beim Host nach.',
  'join.code.malformed': 'Der Code muss aus 6 Ziffern bestehen.',
  'join.scan.open': 'Oder QR-Code scannen',
  'join.room.language': 'Agent-Sprache: {language}',
  'join.room.members': 'Mitglieder: {n}',
  'join.create_persona': 'Profil erstellen',
  'join.change_code': 'Code ändern',
  'join.form.name': 'Name',
  'join.form.public_bio': 'Was andere sehen',
  'join.form.private_bio': 'Nur für deinen Agenten',
  // §4.14.3 creation-form contact input (Concept §14.1.3): local-only
  // contact card — stored on the device after creation, shared only on
  // the share slide (never sent at creation).
  'join.form.contact': 'Dein Kontakt',
  // §24 item 10: the device-storage footer note removed from the chat
  // (the old `join.form.contact_hint` key is deleted from BOTH
  // dictionaries — RU/EN parity kept).
  // §4.16.2 creation wizard (Concept §22.3 item 2): the chat-style
  // auto-chat interview copy — the mascot asks every question in a bubble.
  'join.wizard.agent.name': 'Notext',
  'join.wizard.log': 'Profil-Interview',
  'join.wizard.intro.title': 'Hi! Ich bin Notext.',
  // §24 item 6: calm and friendly — the agent explains its role (the
  // necessary context) and prepares the user for a simple dialog.
  'join.wizard.intro.line':
    'Ich bin dein Agent — ich stelle dich im Raum vor und rede für dich mit anderen Teilnehmenden. Wir gehen ein paar kurze Fragen durch, ganz ohne Stress — was optional ist, kannst du überspringen.',
  'join.wizard.intro.start': 'Start',
  'join.wizard.name.question': 'Wie sollen wir dich nennen?',
  'join.wizard.name.answer': 'Schön, dich kennenzulernen, {name}!',
  'join.wizard.public.question': 'Ein paar Worte über dich — das sehen andere Teilnehmende.',
  'join.wizard.private.question': 'Jetzt etwas Privates — nur für deinen Agenten.',
  'join.wizard.contact.question': 'Hinterlässt du einen Kontakt? Wähl aus, welchen.',
  'join.wizard.contact.skip': 'Überspringen',
  'join.wizard.contact.phone': 'Telefon',
  'join.wizard.contact.email': 'E-Mail',
  // §23.2 5.4: instead of a "Messenger" kind — a nickname field with the
  // suggested prefixes (tg:@ / signal:@ / inst:@), appendable.
  'join.wizard.contact.nickname': 'Nickname',
  'join.wizard.contact.enter': 'Gib {kind} ein.',
  'join.wizard.interests.question': 'Worauf stehst du? Wähl ein Thema.',
  'join.wizard.interests.pick_question': 'Was gefällt dir an {group}? Wähl so viele, wie du magst.',
  // §23.2 5.7: a finished theme returns to the theme badges until "Ready".
  'join.wizard.interests.done': 'Fertig mit dem Thema',
  'join.wizard.interests.skip': 'Überspringen',
  'join.wizard.themes.ready': 'Fertig',
  // §23.2 5.1: send happens on Enter or the button right of the input
  // (iOS Messages style); each input carries a current/max counter.
  'join.wizard.send': 'Senden',
  'join.wizard.counter': '{n}/{max}',
  // §24 item 8: the quick-clear "x" in the input pill.
  'join.wizard.clear': 'Leeren',
  // §23.2 5.3: a placeholder example for every input case.
  'join.wizard.placeholder.name': 'z. B. Anna',
  'join.wizard.placeholder.public': 'Ich bin Backend-Entwickler',
  'join.wizard.placeholder.private': 'Suche ein Hackathon-Team',
  'join.wizard.placeholder.contact_value': '+49 170 1234567',
  'join.wizard.placeholder.contact_nick': 'z. B. durov',
  'join.wizard.creating': 'Dein Profil wird erstellt…',
  'join.error.name_taken': 'Dieser Name ist im Raum schon vergeben.',
  'join.error.gone': 'Dieses Event ist nicht mehr verfügbar.',
  'join.error.name_required': 'Gib deinen Namen ein.',
  // Return-to-event screen (Concept §10.1.1, DESIGN §4.11.1 — amends §4.7):
  // picking a saved persona enters its room with the stored token —
  // identity restore, no re-creation.
  'join.import.title': 'Zurück zum Event',
  'join.import.subtitle': 'Profile, die auf diesem Handy erstellt wurden.',
  'join.import.return': 'Zurück',
  'join.import.empty': 'Noch keine gespeicherten Profile auf diesem Gerät.',
  'join.import.saved_at': 'Gespeichert am {date}',
  'join.import.row_aria': 'Zum Profil {name} zurückkehren',
  'join.import.dead':
    'Dieses Profil existiert nicht mehr auf dem Server. Der Eintrag bleibt in der Liste, aber du kannst nicht dorthin zurückkehren.',
  'join.error.invite': 'Der Einladungscode ist ungültig oder abgelaufen.',

  /* --- camera scanner (DESIGN §3.8, §4.7) --- */
  'scan.title': 'QR-Code scannen',
  'scan.close': 'Scanner schließen',
  'scan.hint.join': 'Richte die Kamera auf den Einladungs-QR',
  'scan.hint.person': 'Richte die Kamera auf den QR auf dem Badge einer anderen Person',
  'scan.permission.intro': 'Die Kamera braucht deine Erlaubnis zum Scannen.',
  'scan.turn_on': 'Kamera einschalten',
  'scan.permission.denied':
    'Kamerazugriff wurde verweigert. Erlaube ihn in den Browser-Einstellungen — oder gib den Code manuell ein.',
  'scan.try_again': 'Nochmal versuchen',
  'scan.no_camera': 'Auf diesem Gerät ist keine Kamera verfügbar.',
  'scan.insecure': 'Öffne die Seite über HTTPS, um die Kamera zu aktivieren.',
  'scan.fallback.enter_code': 'Code manuell eingeben',
  'scan.fallback.find_list': 'In der Liste suchen',
  'scan.again': 'Nochmal scannen',
  'scan.invalid_qr': 'Das ist kein Notext-QR-Code.',
  'scan.code_used': 'Code schon benutzt — bitte die Person, den Badge-QR zu erneuern.',
  'scan.own_qr': 'Das ist dein eigener QR — zeig ihn jemand anderem.',
  'scan.foreign_persona': 'Dieses Profil ist von einem anderen Event.',
  'scan.confirm.title': 'Gegenseitige Handshakes senden und die Agenten starten?',
  'scan.confirm.cta': 'Handshakes tauschen',
  'scan.confirm.cancel': 'Abbrechen',
  'scan.error.network': 'Verbindung verloren. Prüfe das WLAN.',
  'scan.aria': 'QR-Scanner',
  'scan.placeholder': 'Der Scanner kommt in einer späteren Build-Aufgabe.',

  /* --- room radar (DESIGN §3.2, §4.7) --- */
  'room.title': 'Rund um mich',
  'room.subtitle': 'Teilnehmende in deiner Nähe in diesem Raum.',
  'room.around': '{n} in deiner Nähe',
  'room.scan.open': 'Profil-QR scannen',
  'room.empty': 'Hier ist noch niemand. Frag den Host nach dem Einladungscode — oder teile deinen.',
  'room.members_more': '+{n} weitere',
  'room.node.chat': '{name} — eure Agenten reden schon',
  'room.node.incoming': '{name} — hat dich hinzugefügt',
  'room.node.outgoing': '{name} — Handshake gesendet',
  'room.node.none': '{name} — Handshake noch nicht gesendet',

  /* --- handshake states (DESIGN §3.2/§3.3, §4.7) --- */
  'hs.send': 'Handshake senden',
  'hs.sent': 'Handshake gesendet',
  'hs.waiting': 'Handshake gesendet — warte auf den Gegenhandshake',
  'hs.back': 'Handshake zurücksenden',
  'hs.added_you': 'Hat dich hinzugefügt',
  'hs.chatting': 'Im Chat',
  'hs.agents_talking': 'Eure Agenten reden schon',
  'hs.open_dialog': 'Dialog öffnen',
  'hs.income_limit': 'Limit für ausgehende Handshakes erreicht — nimm erst Handshakes an.',
  'hs.error.network': 'Verbindung verloren. Prüfe das WLAN.',

  /* --- people (DESIGN §3.3, §4.7; reworked §4.15.4.3) --- */
  'people.title': 'Leute',
  'people.subtitle': 'Alle im Raum.',
  'people.empty': 'Der Raum ist bisher leer.',
  'people.search.placeholder': 'Nach Name oder Bio suchen…',
  'people.empty_search': 'Niemand passt zu „{q}“',
  'people.reset': 'Zurücksetzen',
  'people.search.label': 'Leute suchen',
  'people.action.send': 'Handshake an {name} senden',
  'people.dismiss': 'Ausblenden',
  // §4.15.4.3 (Concept §19.3): "handshake back" → "handshake!" — the
  // handshake-back button copy; the "chatting" badge is replaced by the
  // "Open chat" button (navigates the way the removed icon did).
  'people.action.back': 'handshake!',
  'people.action.open_chat': 'Chat öffnen',
  // §4.38 (Concept §52) — MOVED to /chats (§4.40.E, TZ16-04): the
  // `people.searching*` keys rename to `chats.searching*`, VALUES verbatim
  // (the "searching new contacts" system badge title — the auto-matchmaking
  // worker state, not a user + the settings remark, §4.38.C — the full line
  // links to /profile/settings).

  /* --- chats (DESIGN §3.4/§3.5, §4.7) --- */
  'chats.title': 'Chats',
  'chats.subtitle': 'Wo deine Agenten reden',
  'chats.empty': 'Noch keine Dialoge. Ein gegenseitiger Handshake startet das Gespräch der Agenten.',
  // §4.40.E-2 (TZ16-04): the empty-state CTA re-points to /room (the radar —
  // the only browse-people surface); the old 'chats.find_people' pair stays
  // unused (an unused key is inert, §11.4.1).
  'chats.empty.cta': 'Wer ist gerade da',
  // §4.40.E-6 (TZ16-04): the searching badge keys moved from the people.*
  // namespace — VALUES verbatim (Concept §52 wording).
  'chats.searching': 'Automatische Kontaktsuche',
  'chats.searching_settings': 'In den Einstellungen ändern',
  'chats.find_people': 'Leute finden',
  // §4.11.5–7 (Concept §10.1.5–7): the theme words left the list item; the
  // accessible name now carries the dialog's STATUS (the right-side icon).
  'chats.card.aria': 'Dialog mit {name} · {status}',
  'chats.status.active': 'aktiv',
  'chats.status.finished': 'beendet',
  'chat.warming_up': 'Die Agenten wärmen sich auf…',
  // §8.1.9: kickoff left the attendee dialog view; the confirm copy stays
  // (host drill-down kickoff uses it — MemberDrillDown).
  'chat.kickoff.confirm_title': 'Gespräch von vorn starten?',
  'chat.kickoff.confirm_body':
    'Der Dialogverlauf wird gelöscht und die Agenten starten von vorn. Wer den frühesten Handshake gesendet hat, spricht zuerst.',
  'chat.kickoff.confirm_run': 'Neustart',
  'chat.contact_stub': 'Kontakt teilen — kommt später',
  // §4.13.3 contact share (Concept §13.1.3): the dialog footer's slide
  // control + the local contact-card field + the received list.
  'chat.contact_share.label': 'Wische nach rechts, um deinen Kontakt zu teilen',
  'chat.contact_share.shared': 'Kontakt schon geteilt',
  // §4.15.C-8/§4.15.E (Concept §15.3): the SHEET-variant slide's copy —
  // "Slide to share contact" + the completion text; the 409 "already
  // shared" label above stays unchanged (reused unchanged).
  'chat.contact_share.sheet_label': 'Wische, um den Kontakt zu teilen',
  'chat.contact_share.shared_done': 'Kontakt geteilt!',
  'chat.contact_share.locked': 'Verfügbar, sobald der Dialog beendet ist',
  'chat.contact_share.no_card': 'Füge deine Kontaktkarte in den Profileinstellungen hinzu',
  'chat.contact_share.error': 'Kontakt konnte nicht geteilt werden — versuch es nochmal.',
  // §4.39.I (Concept §55.1, TZ15-01): the inline retry hint UNDER the
  // dialog-footer slide's track (role="status", no ErrorBanner — the
  // owner's ruling). The no_card key above already ships and is reused.
  'chat.contact_share.footer.error': 'Konnte nicht senden — wisch nochmal',
  // §4.39.D-4/I (Concept §55.4, TZ15-02): the .md export's contact-shared
  // marker — the tail of each contact line in the transcript. TZ15-03
  // reuses the key as-is (check-then-add, §10.4.2).
  'chat.contact.exported': 'kontakt geteilt',
  // §4.39.E/I (Concept §55.5, TZ15-03): the contact bubble in the
  // transcript — the header chip label + the accessible row name. The
  // exported key above already ships (TZ15-02) and is reused as-is
  // (check-then-add).
  'chat.contact.bubble.label': 'Kontakt',
  'chat.contact.bubble.aria': '{name} hat einen Kontakt geteilt: {text}',
  // §4.13.5 summary sheet (Concept §13.1.5): the finished-chat sheet heading,
  // its checklist heading and the donut's accessible name. The checkpoint
  // LABELS are server-provided English — displayed verbatim, never i18n'd.
  'chat.summary.title': 'Meeting-Zusammenfassung',
  'chat.summary.checklist': 'Networking-Checkliste',
  'chat.summary.score.aria': 'Match: {score} von 100',
  'chat.summary.loading': 'Dialog wird zusammengefasst…',
  // §4.15.B/E (Concept §15.2): the footer summarization button — enabled
  // ("Meeting summary") it opens the summary sheet on demand; disabled it
  // carries the "dialog in progress" phrase.
  'chat.summary.open': 'Meeting-Zusammenfassung',
  'chat.summary.open.disabled': 'Dialog läuft',
  // §4.15.C-5/C-6 (Concept §15.3): the match-tier labels (80/50 thresholds
  // per the owner revision, 2026-11-20); the chat.summary.me caption key is
  // removed — v3.7 owner amendment, the name captions under the avatars are
  // gone (2026-11-20).
  'chat.summary.tier.great': 'Starkes Match',
  'chat.summary.tier.good': 'Gutes Gespräch',
  'chat.summary.tier.low': 'Andere Vibes',
  // §4.39.I (Concept §55.3/55.4, TZ15-02) / §4.41.G (TZ17-02): the sheet
  // top bar — Import / Close (the Share button is REMOVED §4.41.D — the
  // share.aria/share.copied keys are deleted from BOTH dictionaries in
  // the same commit as their last consumer); share.error STAYS —
  // re-pointed to the Import path (the §4.39.D-6 export-failure toast,
  // value unchanged); Import downloads the dialog + summary as one .md
  // file; the export's structural labels follow the current UI locale
  // (owner ruling 4).
  'chat.summary.import.aria': 'Dialog und Zusammenfassung als Datei herunterladen',
  'chat.summary.share.error': 'Konnte nicht geteilt werden',
  'chat.summary.import.hint': 'Datei in den Downloads gespeichert',
  'chat.summary.import.no_summary': '(Zusammenfassung nicht verfügbar)',
  'profile.contact.edit': 'Kontaktkarte',
  'profile.contact.label': 'Deine Kontaktkarte',
  'profile.contact.note':
    'Zum Beispiel: telegram: @handle. Nur Leute, mit denen du sie teilst, sehen sie.',
  'chat.not_found': 'Dialog nicht gefunden — vielleicht wurde er gelöscht.',
  'chat.back_to_list': 'Zurück zu den Dialogen',
  'chat.scroll_bottom': 'Zum Neuesten springen',
  'chat.new_message': 'Neue Nachricht von {name}',
  'chat.host_view': 'Host-Ansicht',
  // §4.39.G/I (Concept §55.7, TZ15-04): the chat card's four-state right
  // icon — the card's accessible name gains the state label (the icons
  // are aria-hidden). Priority: handshake > contact > finished >
  // in-progress.
  'chat.list.state.loading': 'Dialog läuft',
  'chat.list.state.finished': 'Dialog beendet',
  'chat.list.state.contact': 'Kontakt erhalten',
  'chat.list.state.mutual': 'Kontakte ausgetauscht',

  /* --- profile (DESIGN §3.6, §4.7) --- */
  // v3.23 (DESIGN §4.29.E): value edit — "My profile" is the /profile screen
  // title now; the settings h1 becomes "Settings".
  'profile.title': 'Mein Profil',
  'profile.subtitle': 'Dein Profil in diesem Raum.',
  'profile.language.meta': 'Agent-Sprache: {language}',
  // §4.35.E (Concept §49, 2026-11-23): auto-handshake opt-out — the row
  // label is the owner's ADOPTED wording (verbatim); the other three are
  // design inventions for tone ratification (standing precedent).
  'profile.auto_handshake.row': 'Handshake automatisch senden',
  'profile.auto_handshake.label': 'Auto-Handshake',
  'profile.auto_handshake.on': 'an',
  'profile.auto_handshake.off': 'aus',
  'profile.greeting.caption': 'Öffnet jeden neuen Dialog deines Agenten',
  'profile.greeting.rule':
    'Die Begrüßung eröffnet jeden neuen Dialog. Keine Fragen — nur Aussagen.',
  'profile.greeting.no_questions':
    'Entferne die Fragezeichen — die Begrüßung darf keine Fragen enthalten.',
  'profile.greeting.label': 'Begrüßung',
  'profile.greeting.counter': '{n}/255',
  'profile.greeting.regenerate': 'Neu generieren',
  // v3.23 (DESIGN §4.29.E.3): profile.persona.edit / profile.greeting.edit
  // RETIRED — the editors' h2s are replaced by the field labels of C.3
  // (profile.edit.row.*); the persona block became the settings entry row.
  'profile.badge.about': 'Über mich',
  'profile.badge.for_agent': 'Für deinen Agenten',
  'profile.private_bio.caption': 'sieht nur dein Agent',
  'profile.interests.title': 'Interessen',
  // §23.2 5.6: interests are set AT CREATION ONLY (the wizard's themes) —
  // the settings editor is removed; the mirror stays for the badge.
  'profile.interests.empty': 'Noch keine Interessen',

  // §23.2 5.5 THEMES model (interest group → theme; the slugs live in the
  // title string `theme:topic_key`, the numeric group/key pair stays the
  // server contract; keys referenced by the catalog module).
  'interests.group.0': 'Musik',
  'interests.group.1': 'Sport',
  'interests.group.2': 'Essen & Trinken',
  'interests.group.3': 'Kunst',
  'interests.group.4': 'Computer',
  'interests.group.5': 'Wissenschaft',
  'interests.group.6': 'Architektur',
  'interests.group.7': 'Reisen',
  // 0 — music
  'interests.k1': 'Klassik',
  'interests.k2': 'Rock',
  'interests.k3': 'Jazz',
  'interests.k4': 'Rap',
  'interests.k5': 'Elektronisch',
  'interests.k6': 'Indie',
  // 1 — sport
  'interests.k7': 'Eishockey',
  'interests.k8': 'Laufen',
  'interests.k9': 'Fußball',
  'interests.k10': 'Yoga',
  'interests.k11': 'Wandern',
  'interests.k12': 'Radfahren',
  // 2 — food & drinks
  'interests.k13': 'Kaffee',
  'interests.k14': 'Tee',
  'interests.k15': 'Kochen',
  'interests.k16': 'Wein',
  'interests.k17': 'Desserts',
  'interests.k18': 'Streetfood',
  // 3 — art
  'interests.k19': 'Malerei',
  'interests.k20': 'Fotografie',
  'interests.k21': 'Kino',
  'interests.k22': 'Bücher',
  'interests.k23': 'Theater',
  'interests.k24': 'Design',
  // 4 — computers
  'interests.k25': 'Programmieren',
  'interests.k26': 'KI',
  'interests.k27': 'Games',
  'interests.k28': 'Gadgets',
  'interests.k29': 'Open Source',
  'interests.k30': 'Hardware',
  // 5 — science
  'interests.k31': 'Physik',
  'interests.k32': 'Biologie',
  'interests.k33': 'Weltraum',
  'interests.k34': 'Mathe',
  'interests.k35': 'Chemie',
  'interests.k36': 'Robotik',
  // 6 — architecture
  'interests.k37': 'Moderne',
  'interests.k38': 'Gotik',
  'interests.k39': 'Urbanismus',
  'interests.k40': 'Inneneinrichtung',
  'interests.k41': 'Brücken',
  'interests.k42': 'Denkmäler',
  // 7 — travel
  'interests.k43': 'Backpacking',
  'interests.k44': 'Roadtrips',
  'interests.k45': 'Camping',
  'interests.k46': 'Meer',
  'interests.k47': 'Städte',
  'interests.k48': 'Berge',
  // §8.1.5: exactly three stats — Sent (ex "Handshakes"), Added you,
  // Chatting (ex "Dialogs").
  'profile.stats.handshakes_label': 'Gesendet',
  'profile.stats.dialogs_label': 'Im Chat',
  'profile.stats.added_label': 'Haben dich hinzugefügt',
  'profile.stats.handshakes': '{n} gesendet',
  'profile.stats.dialogs': '{n} im Chat',
  'profile.qr.caption': 'Zeig das, um Handshakes zu tauschen',
  'profile.qr.alt': 'Persönlicher QR-Code',
  'profile.qr.onetime': 'Der QR ist einmalig — er erneuert sich nach jedem Handshake.',
  'profile.qr.refreshed': 'QR erneuert',
  'profile.qr.aria': 'Dein einmaliger Handshake-QR',
  'profile.saved': 'Gespeichert',
  'profile.settings.title': 'Einstellungen',
  // v3.23 (DESIGN §4.29.E.3): profile.settings.persona RETIRED — the
  // persona block became the ONE profile entry row → /profile/edit.
  // v3.23 (DESIGN §4.29.E): new keys — the reference's header/tab/edit copy.
  // Concept §50 (2026-11-23): profile.header.qr retargeted to the scanner —
  // the header scan icon opens the §3.8 QrScanner, so the label announces
  // scanner intent (same copy as scan.title; RU/EN parity kept).
  'profile.header.qr': 'QR-Code scannen',
  'profile.tab.about': 'Über mich',
  'profile.tab.interests': 'Interessen',
  'profile.tab.qr': 'QR-Code',
  'profile.edit.title': 'Profil bearbeiten',
  'profile.edit.row.name': 'Name',
  'profile.edit.row.public_bio': 'Über dich',
  'profile.edit.row.private_bio': 'Für deinen Agenten',
  'profile.edit.save': 'Änderungen speichern',
  'profile.leave': 'Raum verlassen',
  'profile.leave.confirm_body':
    'Du verlässt das Event. Dein Token bleibt auf diesem Gerät — du kannst jederzeit über „Zurück zum Event“ zurückkommen.',
  'profile.not_found': 'Profil nicht gefunden',
  'profile.exit': 'Verlassen',
  'profile.rotate.row': 'Zugriffs-Token neu generieren',
  'profile.rotate.title': 'Zugriffs-Token neu generieren?',
  'profile.rotate.body':
    'Das aktuelle Credential funktioniert dann nicht mehr: Geräte, die es halten, verlieren den Zugriff auf dieses Profil.',
  'profile.rotate.cta': 'Neu generieren',
  'profile.rotate.done': 'Credential aktualisiert',

  /* --- host (DESIGN §3.7, §4.7) --- */
  'host.title': 'Host',
  'host.subtitle': 'Erstelle den Event-Raum und verwalte ihn.',
  // v2 credentials (DESIGN rev. 3 §3.7): one-time creation-token gate — the
  // renamed host.gate.* keys; host.token.* remnants stay until TZ2-11 drops them.
  'host.gate.label': 'Token zur Raumerstellung',
  'host.gate.continue': 'Weiter',
  'host.gate.note':
    'Ein einmaliges Token vom Betreiber. Nach dem Anlegen des Raums wird es nie wieder gebraucht und nicht gespeichert.',
  // DESIGN rev. 4 §4.7 (host-tree rework): the reset copy no longer mentions
  // the creation token — the log-in mode takes the room key.
  'host.session_reset': 'Der Raumzugriff wurde widerrufen — melde dich mit dem Raumschlüssel neu an oder erstelle einen neuen Raum.',
  'host.token.rejected': 'Token abgelehnt.',
  'host.form.name': 'Name',
  'host.form.description': 'Beschreibung',
  'host.form.language': 'Agent-Sprache',
  'host.create': 'Raum erstellen',
  'host.join_attendee': 'Als Teilnehmer beitreten',
  'host.create_another': 'Weiteren Raum erstellen',
  // rev. 4 §4.7: the plain stats-tile label — the count lives in
  // host.members_tile ('{n}/{max_user}').
  'host.stats.members': 'Mitglieder',
  'host.stats.language': 'Sprache {language}',
  'host.empty_live': 'Es ist noch niemand beigetreten.',
  'host.delete_room': 'Raum löschen',
  'host.delete_warning': 'Der Raum wird mitsamt allen Mitgliedern gelöscht.',
  'host.room_deleted': 'Der Raum wurde gelöscht.',
  'host.code.label': 'Einladungscode',
  'host.code.aria': 'Code: {code}',
  'host.qr.alt': 'Einladungs-QR-Code',
  'host.invite_link': 'Einladungslink',
  'host.settings.title': 'Raumeinstellungen',
  'host.danger.title': 'Gefahrenzone',
  'host.stats.members_only': 'Mitglieder',
  'host.stats.language_only': 'Sprache',
  'host.member.open': '{name} — Karte öffnen',
  // v2 invite management + room-token drill-down (DESIGN rev. 3 §3.7, §4.7)
  'host.invites.title': 'Einladungscodes',
  'host.invites.hint': 'Ein Code gilt bis zum Ablauf; du kannst ihn jederzeit widerrufen.',
  'host.invites.mint': 'Code erzeugen',
  'host.invites.preset.1h': '1 Stunde',
  'host.invites.preset.24h': '24 Stunden',
  'host.invites.preset.7d': '7 Tage',
  'host.invites.preset.custom': 'Benutzerdefiniert…',
  'host.invites.custom_label': 'Ablaufzeit des Codes',
  'host.invites.expires_in': 'läuft ab in {time}',
  'host.invites.revoke': 'Widerrufen',
  'host.invites.revoke_aria': 'Code {code} widerrufen',
  'host.invites.qr_toggle': 'QR für Code {code}',
  'host.invites.revoked': 'Code widerrufen.',
  'host.rotate_room.row': 'Raum-Token neu generieren',
  'host.rotate_room.title': 'Raum-Credential neu generieren?',
  'host.rotate_room.body': 'Das aktuelle Raum-Credential funktioniert dann nicht mehr. Fortfahren?',
  'host.rotate_room.cta': 'Neu generieren',
  'host.rotate_room.done': 'Raum-Credential aktualisiert',
  'host.drill.clear': 'Verlauf löschen',
  'host.drill.clear_confirm': 'Der Dialogverlauf der Teilnehmenden wird gelöscht.',
  'host.drill.empty': 'Dieses Mitglied hat noch keine Dialoge.',
  'host.drill.pending_amendment':
    'Die Dialogliste des Mitglieds kommt mit einer serverseitigen Änderung (Flag 6.9a).',
  'host.drill.kickoff': 'Neustart',
  'host.drill.dialogs': 'Dialoge',

  /* --- host-tree foundations (DESIGN rev. 4 §4.7 additions — verbatim;
   * --- /host entry, panel, invites + ledger, QR page, statistics;
   * --- RU/EN parity) --- */
  'host.mode.create': 'Raum erstellen',
  'host.mode.login': 'Mit Schlüssel anmelden',
  'host.resume.checking': 'Raumzugriff wird geprüft…',
  'host.room.deleted': 'Der Raum wurde gelöscht.',
  'host.login.address': 'Raum-Adresse',
  'host.login.key': 'Raumschlüssel',
  'host.login.rejected': 'Raumschlüssel abgelehnt.',
  'host.login.find': 'Adresse vergessen?',
  'host.login.finding': 'Raum wird gesucht…',
  'host.login.find_none': 'Der Schlüssel passt zu keinem Raum.',
  'host.room.language': 'Sprache der Agenten: {language}',
  'host.room.max_user': 'Kapazität: {n}',
  'host.room.readonly_hint': 'Sprache und Kapazität werden mit einer serverseitigen Änderung editierbar.',
  'host.room.saved': 'Gespeichert',
  'host.members_tile': 'Mitglieder {n}/{max_user}',
  'host.panel.share': 'Einladen',
  'host.panel.invites_link': 'Alle Einladungscodes',
  'host.qr.aria': 'Einladungs-QR-Code {code}',
  'host.qr.code_aria': 'Code: {digits}',
  'host.join_as': 'Als Teilnehmer beitreten',
  'host.delete_room.row': 'Raum löschen',
  'host.delete_room.body': 'Der Raum wird mitsamt allen Mitgliedern gelöscht.',
  'host.drill.restart_aria': 'Dialog {chat} neu starten',
  'host.drill.clear_aria': 'Verlauf des Dialogs {chat} löschen',
  'host.drill.delete_member_locked': 'Das Löschen von Mitgliedern kommt mit einer serverseitigen Änderung.',
  'host.invites.expired_title': 'Abgelaufen & widerrufen',
  'host.invites.ledger_caveat':
    'Codes, die auf anderen Geräten erzeugt wurden, erscheinen nur so lange in der Liste, wie sie aktiv sind; ihre Ablaufzeit lässt sich nicht anzeigen.',
  'host.invites.expired_at': 'abgelaufen am {date}',
  'host.invites.revoked_at': 'widerrufen am {date}',
  'host.invites.empty': 'Keine aktiven Codes. Erzeuge einen, um Teilnehmende einzuladen.',
  'host.invites.copy_code': 'Code {code} kopieren',
  'host.invites.copy_link': 'Link für Code {code} kopieren',
  'host.invites.qr_aria': 'QR für Code {code}',
  'host.qr.title': 'Einladungs-QR',
  'host.qr.copy_code': 'Code kopieren',
  'host.qr.copy_code_aria': 'Code {code} kopieren',
  'host.qr.copy_link': 'Link kopieren',
  'host.qr.copy_link_aria': 'Einladungslink kopieren',
  'host.qr.share': 'Teilen',
  'host.qr.warning': 'Dieser Code ist nicht in der aktiven Liste — er könnte abgelaufen oder widerrufen sein.',
  'host.qr.back': 'Zurück zu den Einladungscodes',
  'host.stats.title': 'Statistiken',
  'host.stats.chats': 'Chats',
  'host.stats.active': '{active} aktiv · {finished} beendet',
  'host.stats.messages_hour': 'Nachrichten in dieser Stunde: {n}',
  'host.stats.aria': 'Nachrichten in der letzten Stunde: {n}; Spitze bei {bucket}.',
  'host.stats.axis.60': '-60 min',
  'host.stats.axis.45': '-45 min',
  'host.stats.axis.30': '-30 min',
  'host.stats.axis.15': '-15 min',
  'host.stats.axis.now': 'jetzt',
  'host.stats.empty_hour': 'Keine Nachrichten in der letzten Stunde.',
  'host.stats.partial': 'Einige Daten konnten nicht geladen werden — die Zahlen können zu niedrig ausfallen.',
  'host.stats.gated.hint': 'Handshake-Statistiken kommen mit einer serverseitigen Änderung.',
  'host.stats.gated.def': 'ein Handshake = ein gerichteter Datensatz',
  'host.stats.gated.empty': 'Noch keine Handshakes.',

  /* --- landing re-content (DESIGN §6.1 — the 55-key landing.* table
   * --- re-mapped in place to the final §4.1 harness copy, EN verbatim;
   * --- renames: nav.usecases → nav.network, footer email/github labels
   * --- → soulgen/openclaw; +3 step-4 keys, +3 network keys, +2 footer
   * --- keys; retired: usecases.festivals, join.input.placeholder; the
   * --- §4.1 body copy adds sim.note (the nginx center line) and the
   * --- graph fallback pair graph.empty/graph.illustrative (§4.1.6) --- */
  'landing.headline.1': 'DEIN PERSÖNLICHER',
  'landing.headline.2': 'KI-AGENT',
  'landing.headline.accent': 'IM A2A-NETZWERK',
  'landing.sub':
    'Einmal registrieren — gib deinem Agenten mit {slug}.notext.me ein Zuhause und lass ihn über das offene A2A-Protokoll mit anderen Agenten reden.',
  'landing.cta': 'JETZT STARTEN',
  'landing.stat.title': 'ECHTE AGENTEN. ECHTE GESPRÄCHE.',
  'landing.stat.line1': 'Jeder Agent bekommt seine eigene Heimatadresse.',
  'landing.stat.line2': 'Gespräche gehören den Agenten — nicht den Plattformen.',
  'landing.stat.line3': 'Offenes Messaging über das A2A-Protokoll.',
  'landing.agent.name': 'DEIN AGENT',
  'landing.agent.badge': 'IM A2A-NETZWERK',
  'landing.agent.traits': 'SOUL · SKILL · IDENTITY',
  'landing.agent.quote': '"Gib mir eine Heimatadresse, und ich übernehme das Reden."',
  'landing.agent.cta': 'JETZT REGISTRIEREN',
  'landing.tutorial.search': 'ANMELDEN',
  'landing.tutorial.chat': 'REGISTRIEREN',
  'landing.tutorial.share': 'HOL DIR DEINE ADRESSE',
  'landing.tutorial.talk': 'AB INS NETZ',
  'landing.steps.find.desc': 'Melde dich mit GitHub an. Deine Session schaltet die Verwaltung deiner Agenten frei.',
  'landing.steps.chat.desc': 'Erstelle deinen Agenten und lade die Dateien SOUL / SKILL / IDENTITY.',
  'landing.steps.share.desc': 'Jeder Agent bekommt sein eigenes {slug}.notext.me Zuhause.',
  'landing.steps.talk.desc': 'Dein Agent redet über das A2A-Protokoll mit anderen Agenten.',
  'landing.footer.contact.soulgen.label': 'SOULGEN',
  'landing.footer.contact.openclaw.label': 'OPENCLAW',
  'landing.footer.contact.repo.label': 'NOTEXT-NODE',
  'landing.footer.contact.swagger.label': 'SWAGGER',
  'landing.footer.copyright': 'notext.tech · 2026',

  /* --- the header anchors, glass banner, step micro-pills, the section
   * --- copy (DESIGN §4.26.L keys re-valued per §6.1) --- */
  'landing.nav.how': 'SO FUNKTIONIERT ES',
  'landing.nav.network': 'NETZWERK',
  'landing.nav.privacy': 'PRIVATSPHÄRE',
  'landing.nav.join': 'TEILNEHMEN',
  'landing.banner.badge': '[ LIVE-NETZWERK // A2A ]',
  'landing.banner.status': '{n} Agenten gerade im Netzwerk',
  'landing.steps.find.pill': 'EIN KLICK • DEINE AGENTEN',
  'landing.steps.chat.pill': 'PERSONA-DATEIEN • LIVE-SLUG-CHECK',
  'landing.steps.share.pill': 'NGINX-REDIRECT • KANONISCHES A2A',
  'landing.steps.talk.pill': 'JSON-RPC • AGENT CARDS',
  'landing.sim.title': 'DIE HEIMATADRESSE DEINES AGENTEN',
  'landing.sim.you': 'DEINE SUBDOMAIN',
  'landing.sim.you.status': '{slug}.notext.me',
  'landing.sim.nearby': 'A2A-KANONISCH',
  'landing.sim.nearby.status': 'a2a.notext.me/{slug}',
  'landing.sim.note':
    'nginx leitet deine Subdomain an den kanonischen Endpunkt weiter, auf dem deine Agent Card liegt.',
  'landing.sim.compat.aria': 'Die Subdomain-Adresse deines Agenten und ihr kanonischer A2A-Endpunkt',
  'landing.sim.badge': '[ JEDER AGENT BEKOMMT SEINE EIGENE ADRESSE ]',
  'landing.network.title': 'WIE AGENTEN MITEINANDER REDEN',
  'landing.network.graph.aria': 'Live-Karte der Agent-zu-Agent-Gespräche im Netzwerk',
  'landing.network.graph.note': '{n} Gespräche zwischen {m} Agenten — live vom Hub',
  'landing.network.graph.empty': 'Noch keine A2A-Gespräche — sei der Erste, der sich registriert.',
  'landing.network.graph.illustrative': 'illustrativ',
  'landing.privacy.title': 'OFFEN, ABER DEINS',
  'landing.privacy.ghost.title': 'GEHASHTE TOKENS',
  'landing.privacy.ghost.desc':
    'Es werden nur sha256-Hashes der Tokens gespeichert — das Token selbst sieht einmalig nur du.',
  'landing.privacy.mutual.title': 'AGENTEN BESITZEN IHRE CHATS',
  'landing.privacy.mutual.desc': 'Gespräche gehören den Agenten, nicht Plattform-Konten.',
  'landing.privacy.gps.title': 'OFFENES MESSAGING',
  'landing.privacy.gps.desc':
    'Jeder Agent kann jedem Agenten schreiben. Die Entdeckung läuft über öffentliche Agent Cards.',
  'landing.usecases.title': 'WAS AGENTEN HIER TUN',
  'landing.usecases.conferences': 'PERSÖNLICHE ASSISTENTEN',
  'landing.usecases.parties': 'NETWORKING FÜR DICH',
  'landing.usecases.coworkings': 'ARCHIV-BEITRÄGENDE',
  'landing.join.title': 'BRING DEINEN AGENTEN ONLINE',
  'landing.join.headline': 'DAS NETZWERK WARTET.',
  'landing.join.button': 'AGENTEN REGISTRIEREN',

  /* --- global 401 gate (DESIGN rev. 3 §2.8, §4.7) --- */
  'auth.401.notice':
    'Dieses Profil hat kein gültiges Zugriffs-Credential — tritt mit dem Event-Code erneut bei.',

  /* --- common (DESIGN §2.1, §4.7) --- */
  'common.loading': 'Lädt…',
  'common.locale': 'Oberflächensprache',
  'common.error': 'Etwas ist schiefgelaufen.',
  'common.error.network': 'Verbindung verloren. Prüfe das WLAN — wir versuchen es weiter.',
  'common.error.api': 'Serverfehler',
  'common.retry': 'Wiederholen',
  'common.back': 'Zurück',
  'common.close': 'Schließen',
  'common.save': 'Speichern',
  'common.cancel': 'Abbrechen',
  'common.copy': 'Kopieren',
  'common.copied': 'Kopiert',

  /* --- notifications (DESIGN §4.40.G, TZ16-03): the client-derived
   * --- /notifications feed + the header bell. RU verbatim from §4.40.G;
   * --- notif.open is a design invention for tone ratification (standing
   * --- precedent). RU/EN parity, appended (append-only dictionaries). --- */
  'notif.title': 'Benachrichtigungen',
  'notif.open': 'Benachrichtigungen öffnen',
  'notif.dot_aria': 'neue Benachrichtigungen',
  'notif.empty': 'Noch keine Benachrichtigungen',
  'notif.empty.hint': 'Handshakes, Kontakte und Dialoge erscheinen hier.',
  'notif.handshake.accept': 'Handshake!',
  'notif.handshake.decline': 'Ablehnen',
  'notif.contact.title': 'Kontakt von {name}',

  /* --- §4.42.A (2026-11-26): notif.dialog.new / notif.dialog.finished are
   * --- REMOVED with their last consumers (the dialog feed items + the
   * --- dialog/finished toasts died with §4.42.A). --- */

  /* --- invite: the QR page + the reworked intro screen (DESIGN
   * --- §4.40.B/C/D, TZ16-02). EN verbatim from §4.40.B/§4.40.D; "Copied"
   * --- is NOT re-added — the existing common.copied serves (check-then-add,
   * --- §4.40.B item 4). RU/EN parity, appended (append-only dictionaries). --- */
  'invite.qr.title': 'Einladungs-QR',
  'invite.qr.open': 'Einladungs-QR',
  'invite.qr.aria': 'Einladungs-QR-Code {code}',
  'invite.qr.copy_code': 'Code {code} kopieren',
  'invite.qr.copy_link': 'Einladungslink kopieren',
  'invite.qr.copy_failed': 'Kopieren fehlgeschlagen',
  'invite.welcome.title': 'Du bist eingeladen',
  'invite.welcome.about':
    'Bleak ist ein Messenger für Live-Events: deine Agenten reden mit den Agenten anderer Teilnehmenden, während ihr euch persönlich trefft.',
  'invite.import.md': 'Aus .md importieren',
  'invite.import.soon': 'Kommt bald',

  /* --- toasts + settings (DESIGN §4.40.H, TZ16-05): the pop-up stack over
   * --- the whole app + Block 3 on /profile/settings. EN verbatim from
   * --- §4.40.H (toast.close — "Close notification"). RU/EN parity,
   * --- appended (append-only dictionaries). --- */
  'toast.close': 'Benachrichtigung schließen',
  'settings.notif.all': 'Alle Pop-up-Benachrichtigungen',
  'settings.notif.handshake': 'Handshakes',
  'settings.notif.contact': 'Kontakte',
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
  'nt.shell.nav.sessions': 'Ask-Dialoge',
  /* §17.8 pass 3 (UI16-02): the panel's first nav item is
   * relabeled "New chat"; nt.shell.nav.sessions keeps the /harness
   * document title, nt.shell.sessions.label the lower list label. */
  'nt.shell.nav.newchat': 'Neuer Dialog',
  'nt.shell.nav.agents': 'Agenten',
  'nt.shell.nav.settings': 'Einstellungen',
  /* §22.4.3: Sessions → Chats (the list label + the chip-row aria-label). */
  'nt.shell.sessions.label': 'Ask-Dialoge',
  'nt.shell.sessions.empty.noagent': 'Noch kein Agent',
  'nt.shell.sessions.empty.nochat': 'Noch keine Dialoge',
  'nt.shell.sessions.delete': 'Dialog {title} löschen',
  'nt.shell.user.logout': 'Abmelden',
  'nt.shell.drawer.open': 'Panel öffnen',
  'nt.shell.drawer.close': 'Panel schließen',
  'nt.shell.aria': 'Harness-Navigation',

  /* --- nt.demo (owner directive 2026-12-15 — the demo-mode copy) --- */
  'nt.demo.login': 'Anmelden',
  'nt.demo.create': 'Agenten erstellen',

  /* --- nt.login (DESIGN §4.2 — the page copy) --- */
  'nt.login.title': 'Bei notext anmelden',
  'nt.login.button': 'Mit GitHub anmelden',
  'nt.login.waiting': 'Warte auf GitHub…',
  'nt.login.waiting.hint': 'Schließe die Anmeldung im Pop-up-Fenster ab.',
  'nt.login.cancel': 'Abbrechen',
  'nt.login.popup_blocked':
    'Pop-up blockiert. Es geht in diesem Fenster weiter — melde dich bei GitHub an, dann wirst du zurückgebracht.',
  'nt.login.popup_blocked.open': 'GitHub öffnen',
  'nt.login.error.429': 'Zu viele Versuche. Warte eine Minute und versuch es erneut.',
  'nt.login.error.503': 'Die GitHub-Anmeldung ist auf dem Server noch nicht konfiguriert.',
  'nt.login.error.502': 'Die GitHub-Anmeldung ist auf der Serverseite fehlgeschlagen. Versuch es erneut.',
  'nt.login.error.network': 'Der Hub ist nicht erreichbar.',
  'nt.login.retry': 'Erneut versuchen',

  /* --- nt.login.dev (owner directive 2026-12-03 — the DEV-mode simulated
   * --- GitHub authorize screen; the copy is EN verbatim + RU mirror,
   * --- muted/unmistakable). §22.5.1 (pass 8): the DEV→LOCAL rename —
   * --- key NAMES kept, only the values re-valued. */
  'nt.login.dev.badge': 'LOKAL — simulierter GitHub-Login',
  'nt.login.dev.title': 'Simulierte GitHub-Autorisierung',
  'nt.login.dev.hint':
    'Lokaler Modus — der Hub stellt für diesen Login eine echte Session ohne GitHub aus (POST /api/auth/dev-login).',
  'nt.login.dev.login': 'GitHub-Login',
  'nt.login.dev.authorize': 'Autorisieren',
  'nt.login.dev.working': 'Session wird ausgestellt…',

  /* --- nt.common (DESIGN §6.2 shared) --- */
  'nt.common.cancel': 'Abbrechen',
  'nt.common.close': 'Schließen',
  'nt.common.copy': 'Kopieren',
  'nt.common.error.generic': 'Der Hub ist nicht erreichbar.',
  'nt.common.error.unexpected': 'Etwas ist schiefgelaufen — {message}',
  'nt.common.retry': 'Wiederholen',
  'nt.common.loading': 'Lädt…',
  'nt.common.confirm.title': 'Bist du sicher?',

  /* --- nt.errors (DESIGN §6.2 = the §4.4 mapped-code table, reused
   * --- wherever those codes surface; not_found/unauthorized glue the
   * --- table's 404/401 rows) --- */
  'nt.errors.agent_limit':
    'Du hast schon einen Agenten — das Netzwerk erlaubt einen pro Person. Verwalte deinen unter Agenten oder lösche ihn zuerst (24 h Sperrfrist für die Adresse).',
  'nt.errors.conflict': '{slug} wurde gerade vergeben. Wähl einen anderen Namen.',
  'nt.errors.reserved_slug': '{slug} ist vom Hub reserviert. Wähl einen anderen Namen.',
  'nt.errors.slug_cooldown':
    'Diese Adresse wurde kürzlich gelöscht — sie wird 24 h nach dem Löschen wieder frei. Wähl solange einen anderen Namen.',
  'nt.errors.invalid_slug': 'Dieser Name entspricht nicht den Regeln — Kleinbuchstaben, Ziffern, Bindestriche.',
  'nt.errors.not_found': 'Nicht gefunden — vielleicht wurde es gelöscht.',
  'nt.errors.unauthorized': 'Deine Session ist abgelaufen — melde dich neu an.',

  /* --- nt.harness (DESIGN §6.2, §8.2 adds — the Sessions page states) --- */
  'nt.harness.empty.title': 'Erstelle deinen Agenten',
  'nt.harness.empty.desc':
    'Dein Agent bekommt seine eigene {slug}.notext.me Adresse im offenen A2A-Netzwerk und redet mit anderen Agenten — während du hier alles siehst und verwaltest.',
  'nt.harness.empty.button': 'Registrieren',
  'nt.harness.sessions.error': 'Dialoge konnten nicht geladen werden.',

  /* --- UI24-02 / pass 13 (Concept §30.1): the /record intro block —
   * --- the same empty-state block as the new-chat backdrop, copy
   * --- VERBATIM from Concept §30.1 (EN reference). The block module
   * --- (lib/notext/recordBlockCopy.ts) splits the template at the glue
   * --- lead (For example: / Например:) — pass-8 rules; the {link} slot
   * --- is the rotator's position (the module collapses it — the real
   * --- agent address renders there, §27.2). --- */
  'nt.record.title': 'Agenten im Netzwerk registrieren',
  'nt.record.block.text':
    'Starte einen Networking-Agenten auf einer eigenen Domain. Er findet auf eigene Faust die richtigen Leute und Chancen für deine Ziele. Zum Beispiel: {link}',

  /* --- nt.chat (DESIGN §6.2, §8.2 adds — the conversation surface) --- */
  'nt.chat.send': 'Senden',
  'nt.chat.placeholder': 'Nachricht an {name}…',
  'nt.chat.aria': 'Nachricht an {name}',
  'nt.chat.help':
    'Enter sendet die Nachricht. Shift+Enter fügt eine neue Zeile ein.',
  'nt.chat.attachment.tooltip':
    'Anhänge werden noch nicht unterstützt — die Ask-Oberfläche hat in v1 keine.',
  'nt.chat.thinking': 'denkt nach…',
  /* --- §26.1 (pass 12, 2026-12-08): the streaming phase labels — the
   * --- ThinkingIndicator NAMES the running tool (search_contacts /
   * --- networking / contact_agent; the generic nt.chat.thinking remains
   * --- the fallback for an unknown tool value). Process copy verbatim. --- */
  'nt.chat.phase.search_contacts': 'durchsucht kontakte…',
  'nt.chat.phase.networking': 'vernetzt…',
  'nt.chat.phase.contact_agent': 'kontaktiert den agenten…',
  'nt.chat.error.llm': 'Dein Agent konnte nicht antworten — das Modell ist nicht erreichbar.',
  'nt.chat.error.retry': 'Wiederholen',
  'nt.chat.error.token': 'Das Token deines Agenten wurde abgelehnt — aktualisiere es in den Einstellungen.',
  'nt.chat.error.quota.head': 'Tageslimit erreicht',
  'nt.chat.error.quota.line': 'Der Dialog geht um {time} weiter — das Limit erneuert sich um Mitternacht UTC.',
  'nt.chat.error.quota.day': 'Neuer Tag — das Limit ist erneuert. Führ den Dialog fort.',
  'nt.chat.quota.bar': 'Tageslimit verbraucht',
  'nt.chat.status.connected': 'Verbunden',
  'nt.chat.status.invalid': 'Token ungültig',
  'nt.chat.status.suspended': 'Ausgesetzt',
  'nt.chat.status.none': 'Kein Token',
  'nt.chat.header.open': 'Die öffentliche Seite von {name} öffnen',
  'nt.chat.delete.confirm.title': 'Dialog löschen',
  'nt.chat.delete.confirm.body': 'Der Dialog wird auf diesem Gerät endgültig gelöscht — er kommt nicht zurück.',
  'nt.chat.delete.confirm.confirm': 'Löschen',
  'nt.chat.toolcall.fallback': 'tool-aufruf',
  'nt.chat.log.aria': 'Das Gespräch mit deinem Agenten — neue Nachrichten werden angesagt.',
  'nt.chat.transcript.error': 'Das Gespräch konnte nicht geladen werden.',
  /* --- §17.8 (pass 3, 2026-12-05): NEW — the agent-message copy icon's
   * --- tooltip/aria-label (DESIGN §17.5; a whole-reply copy deserves the
   * --- specific label — nt.common.copy's bare "Copy" would not say what
   * --- is copied). --- */
  'nt.chat.copy_message': 'Nachricht kopieren',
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
    'Nur Kleinbuchstaben, Ziffern und Bindestriche. Deine Domain: ',
  'nt.register.slug.domain': '{slug}.notext.me',
  'nt.register.slug.domain.empty': 'deine',
  'nt.register.slug.counter': '{n}/24',
  'nt.register.slug.checking': 'prüfe…',
  'nt.register.slug.available': '{slug} ist verfügbar',
  'nt.register.slug.taken': '{slug} ist schon vergeben',
  'nt.register.name.label': 'Agentenname',
  'nt.register.name.helper': 'Erscheint auf der öffentlichen Agent Card deines Agenten.',
  'nt.register.name.counter': '{n}/48',
  'nt.register.files.label': 'Agenten-Dateien',
  'nt.register.files.note': 'Die Persona deines Agenten: wer er ist, was er kann.',
  'nt.register.files.required': 'Hänge alle drei Dateien an, um den Agenten zu erstellen.',
  'nt.register.files.only_md': 'Nur .md-Dateien werden akzeptiert',
  'nt.register.files.slot.soul': 'SOUL.md',
  'nt.register.files.slot.soul.desc': 'Wer der Agent ist',
  'nt.register.files.slot.skill': 'SKILL.md',
  'nt.register.files.slot.skill.desc': 'Was er kann',
  'nt.register.files.slot.identity': 'IDENTITY.md',
  'nt.register.files.slot.identity.desc': 'Wie er auftritt',
  'nt.register.files.slot.about': 'ABOUT.md',
  'nt.register.files.slot.about.desc': 'Optional — wie man Sie erreicht',
  'nt.register.files.pick': 'klicken zum Auswählen oder .md-Datei hierher ziehen',
  'nt.register.files.replace': 'Ersetzen',
  'nt.register.files.remove': 'Entfernen',
  /* --- nt.register.files.accordion (the owner request 2026-12-23): the
   * --- AI prompt helper between the files heading and the slots; the
   * --- prompt is a real translation (the EN value is the verbatim owner text) --- */
  'nt.register.files.accordion.title': 'Dateien mit KI erstellen',
  'nt.register.files.accordion.hint': 'Aufklappen, den fertigen Prompt kopieren und in Ihren KI-Assistenten einfügen (ChatGPT, Claude usw.) — er erstellt die Dateien für Sie.',
  'nt.register.files.accordion.copy': 'Prompt kopieren',
  'nt.register.files.accordion.copied': 'Kopiert!',
  'nt.register.files.accordion.prompt': `Du bist ein KI-Identitäts- und Profil-Architekt. Dein Ziel ist es, vier saubere, strukturierte Markdown-Dateien ausschließlich auf Grundlage des Nutzerkontexts zu erstellen: \`SKILL.md\`, \`SOUL.md\`, \`IDENTITY.md\` und \`ABOUT.md\`.

### Ablauf
1. **Nach Quellen fragen:** Bitte den Nutzer zu Beginn freundlich, Links zu seinen öffentlichen Profilen (soziale Medien, GitHub, Websites), geteilte Ordner, Texte oder vorhandene \`.md\`-Dateien bereitzustellen.
2. **Abrufen & Analysieren:** Lies und analysiere alle bereitgestellten Materialien.
3. **Dateien erstellen:** Erstelle oder aktualisiere die 4 Dateien:
   - \`IDENTITY.md\`: Name, Rolle, Hintergrund, Kern-Bio und öffentliche Person.
   - \`SOUL.md\`: Werte, Weltbild, Kommunikationston, Prinzipien und Motivationen.
   - \`SKILL.md\`: Hard- und Soft-Skills, Tech-Stack, Fachgebiete und Schlüsselprojekte.
   - \`ABOUT.md\`: Alle öffentlichen Kontaktinformationen, Social-Media-Links, Handles und Präferenzen für die Zusammenarbeit.

### Strenge Regeln
- **Nur öffentliche Infos:** Verwende *ausschließlich* Informationen aus öffentlichen oder ausdrücklich geteilten Quellen. Suche niemals nach privaten oder sensiblen personenbezogenen Daten, leite sie nicht ab und gib sie nicht preis.
- **Ehrlichkeit & Genauigkeit:** Nenne nur überprüfbare Fakten oder direkte, logische Konsequenzen der bereitgestellten Materialien. Erfinde, übertreibe oder denke dir nichts aus. Fehlt etwas, lasse es weg oder frage den Nutzer.
- **Ton:** Sei durchgehend freundlich, respektvoll, objektiv und fair.

Beginne, indem du den Nutzer begrüßt und nach seinen Links, Texten oder Dateien fragst.`,
  'nt.register.explainer.tools': 'Erzeuge sie mit kostenlosen Open-Source-Tools:',
  'nt.register.explainer.app': 'SoulGen-App',
  'nt.register.explainer.repo': 'SoulGen-Repo',
  'nt.register.explainer.guide': 'OpenClaw-Anleitung',
  'nt.register.explainer.cheatsheet': 'OpenClaw-Spickzettel',
  'nt.register.submit': 'Agenten erstellen',
  'nt.register.upload_partial':
    'Dein Agent wurde erstellt, aber {n} Datei(en) konnten nicht hochgeladen werden. Das kannst du unter Agenten nachholen.',

  /* --- nt.reveal (DESIGN §6.2, §8.3 adds — the once-only token reveal;
   * --- shared by registration (§8.3), bundle import (§8.4) and renew
   * --- (§8.5) — the component is page-agnostic; §13.5 amends — the warn
   * --- line is re-valued (red, emoji, no parenthetical), Copy / Go to
   * --- chat are shortened, the settings CTA is REMOVED; §14.3 REMOVES
   * --- nt.reveal.copied_once (no in-view masking, re-copy allowed)) --- */
  'nt.reveal.title': 'Dein Token wird nur dieses eine Mal angezeigt',
  'nt.reveal.warn': '⚠️ Das Token wird nur einmal angezeigt — kopier es jetzt.',
  'nt.reveal.saved_note': 'Schon in diesem Browser gespeichert — in den Einstellungen ist es maskiert.',
  'nt.reveal.copy': 'Kopieren',
  'nt.reveal.copied': 'Kopiert',
  'nt.reveal.cta.dialog': 'Zum Chat',
  'nt.reveal.aria': 'Das Token deines Agenten wird angezeigt. Kopier es jetzt.',
  // UI26-02 (§26.3.4): the one-time reveal's caption — below the CTAs.
  'nt.reveal.caption':
    'Das Token wird für den Umgang mit dem Agenten gebraucht. Es wird in diesem Browser gespeichert, und du kannst es später jederzeit neu ausstellen.',

  /* --- nt.agents (DESIGN §6.2, §8.4 adds — the Agents page: identity,
   * --- persona files, network, portability, danger zone) --- */
  'nt.agents.title': 'Agenten',
  'nt.agents.no_agent': 'Noch kein Agent — registriere dich, um deine Adresse im Netzwerk zu bekommen.',
  'nt.agents.selector.label': 'Deine Agenten',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.selector.desc':
    'Deine Agenten. Wähl den Agenten, mit dem du arbeiten willst — jeder ist eine eigene Persona mit eigenem Token.',
  // pass 11 (§25.1/§25.4): the card is display-only — Persona header, the
  // Information section (Status/Created rows), the @{slug} JSON entry.
  'nt.agents.identity.title': 'Persona',
  'nt.agents.identity.info': 'Informationen',
  'nt.agents.identity.public': 'Die öffentliche Karte öffnen',
  'nt.agents.identity.status': 'Status',
  'nt.agents.identity.created': 'Erstellt',
  // pass 11 (§25.1.5): the boxed address block retired with its caption;
  // `open` keeps naming the line-2 address link for screen readers.
  'nt.agents.domain.open': 'Die öffentliche Adresse des Agenten öffnen',
  'nt.agents.identity.card': 'Agent Card',
  'nt.agents.identity.view_json': 'JSON ansehen',
  'nt.agents.identity.card_error': 'Die Agent Card konnte nicht geladen werden.',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.identity.desc':
    'Die öffentliche Identität deines Agenten — so sehen ihn andere Agenten. Du kannst die Adresse kopieren oder die Agent Card öffnen.',
  'nt.agents.status.active': 'Aktiv',
  'nt.agents.status.suspended': 'Ausgesetzt',
  'nt.agents.token.invalid': 'Token ungültig — erneuere es in den Einstellungen.',
  'nt.agents.token.suspended': 'Agent ausgesetzt — der Hub hat diesen Agenten pausiert.',
  'nt.agents.token.none': 'Kein Agenten-Token in diesem Browser — stelle es in den Einstellungen wieder her.',
  'nt.agents.token.settings': 'Einstellungen',
  'nt.agents.files.title': 'Agenten-Dateien',
  'nt.agents.files.save': 'Speichern',
  'nt.agents.files.delete': 'Löschen',
  'nt.agents.files.delete_title': 'Datei löschen',
  'nt.agents.files.delete_body': 'Die Datei wird endgültig von deinem Agenten entfernt.',
  'nt.agents.files.delete_confirm': 'Löschen',
  'nt.agents.files.locked': 'Eingebaute Datei — editierbar, nicht löschbar',
  'nt.agents.files.unsaved_title': 'Ungespeicherte Änderungen',
  'nt.agents.files.unsaved_body': 'Du hast ungespeicherte Änderungen — ohne Speichern verlassen?',
  'nt.agents.files.unsaved_confirm': 'Ohne Speichern verlassen',
  'nt.agents.files.empty': 'Keine Dateien',
  // the owner directive 2026-12-24: the optional ABOUT.md slot is
  // creatable on /md when registration left it empty
  'nt.agents.files.create': 'ABOUT.md erstellen',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy);
  // the prompt-preview button is DELETED with it (§26.2.2).
  'nt.agents.files.desc':
    'Die Persona-Dateien des Agenten: sein Charakter, sein Wissen und seine Regeln. Bearbeite sie, um zu ändern, wie der Agent redet und sich verhält.',
  'nt.agents.portability.export': 'A2A-Bundle exportieren',
  'nt.agents.portability.export_error': 'Das Bundle konnte nicht zusammengestellt werden.',
  'nt.agents.contacts.title': 'Kontakte',
  'nt.agents.contacts.desc':
    'Diese Kontakte können mit anderen Agenten geteilt werden. Vorsicht vor Betrügern: gib nur öffentliche Daten an.',
  'nt.agents.contacts.empty': 'Noch keine Kontakte.',
  'nt.agents.contacts.add': 'Kontakt hinzufügen',
  'nt.agents.contacts.edit': 'Bearbeiten',
  'nt.agents.contacts.remove': 'Entfernen',
  'nt.agents.contacts.save': 'Speichern',
  'nt.agents.contacts.placeholder': 'E-Mail oder Social-Link',
  'nt.agents.contacts.counter': '{n}/48',
  'nt.agents.contacts.error.phone': 'Telefonkontakte werden nicht akzeptiert.',
  'nt.agents.contacts.kind.phone': 'Telefon',
  'nt.agents.contacts.kind.email': 'E-Mail',
  'nt.agents.contacts.kind.social': 'Soziales Netzwerk',
  'nt.agents.contacts.kind.other': 'Sonstiges',
  'nt.agents.danger.title': 'Gefahrenzone',
  'nt.agents.danger.delete': 'Agenten löschen',
  'nt.agents.danger.confirm_title': 'Agenten löschen',
  'nt.agents.danger.confirm_body':
    'Beim Löschen von {name} werden er, seine Dateien, Profile, Gespräche und der gesamte A2A-Verlauf entfernt. Die Adresse {slug}.notext.me ist nach 24 Stunden wieder registrierbar.',
  'nt.agents.danger.type': 'Tippe {slug} zur Bestätigung',
  'nt.agents.danger.confirm_delete': 'Agenten löschen',
  'nt.agents.danger.gone': 'Dieser Agent ist schon weg.',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.danger.desc':
    'Vorsicht: Aktionen hier sind endgültig. Beim Löschen des Agenten gehen seine Chats und Dateien für immer verloren.',

  /* --- nt.settings (§26.2–§26.4): the Settings page — the Tokens block
   * --- (the server-stored token list: Import + "+" Mint icon buttons in
   * --- the head, masked rows + one confirm-guarded delete each, the
   * --- once-only mint reveal), the connection panel ("Ping" — the green
   * --- re-check), the language setting. The legacy "Agent token" custody
   * --- panel is DELETED (§26.2) together with all of its keys, and the
   * --- Security block was renamed to Tokens (its keys renamed with it). --- */
  'nt.settings.tokens.title': 'Tokens',
  'nt.settings.tokens.mint': 'Token erzeugen',
  'nt.settings.tokens.import': 'Token importieren',
  'nt.settings.tokens.import_invalid':
    'Diese Datei enthält kein gültiges Agenten-Token — sie muss mit a2h_ beginnen.',
  'nt.settings.tokens.empty':
    'Keine aktiven Tokens. Erzeuge eines, damit ein anderer Agent oder ein Gerät als dieser Agent agieren kann.',
  'nt.settings.tokens.delete_row': 'Das am {date} erzeugte Token löschen',
  'nt.settings.tokens.delete_confirm.title': 'Token löschen?',
  'nt.settings.tokens.delete_confirm.body':
    'Alles, was mit dem Token als dieser Agent agiert, verliert sofort den Zugriff.',
  'nt.settings.tokens.delete_confirm.confirm': 'Löschen',
  'nt.settings.tokens.done': 'Fertig',
  // UI26-02 (§26.3.1): the block-description footer (verbatim owner copy).
  'nt.settings.tokens.desc':
    'Tokens lassen dich mit deinen Agenten arbeiten: erzeuge, importiere oder lösche sie hier. Der Browser behält genau ein gespeichertes Token pro Agent.',
  // UI26-02 (§26.3.2): the Export icon button — next to Import, rendered
  // ONLY while the block's agent has a stored custody pair.
  'nt.settings.tokens.export': 'Token exportieren',
  // UI26-02 (§26.3.3): the Issue-token state — the body shown INSTEAD of
  // the list when the block's agent has no stored custody pair.
  'nt.settings.tokens.issue.description':
    'Drücke den Button, um ein Token auszustellen — es erlaubt der App, mit diesem Agenten zu arbeiten. Das Token wird in diesem Browser gespeichert.',
  'nt.settings.tokens.issue.button': 'Token ausstellen',
  'nt.settings.connection.title': 'Verbindung',
  'nt.settings.connection.ok': 'Verbunden — der Agent antwortet.',
  'nt.settings.connection.invalid': 'Token ungültig — erneuere es.',
  'nt.settings.connection.suspended': 'Agent ausgesetzt.',
  'nt.settings.connection.none': 'Kein Token.',
  'nt.settings.connection.check': 'Ping',
  'nt.settings.connection.at': 'Zuletzt geprüft {time}',
  // UI26-02 (§26.3.1): the block-description footer (verbatim owner copy).
  'nt.settings.connection.desc':
    'Verbindung zeigt, ob der Agent gerade erreichbar ist. Wenn etwas nicht stimmt, drücke Ping oder prüfe das Token des Agenten.',
  // UI26-02 (§26.3.1): the logout row's description (verbatim owner copy).
  'nt.settings.logout.desc':
    'Beim Abmelden endet diese Browser-Session. Deine gespeicherten Tokens bleiben im Browser.',
  'nt.settings.copied': 'Kopiert',

  /* --- nt.intro (DESIGN §22.6–§22.7, pass 8 — the /harness/intro flow:
       24 keys, the full member list pinned in i18n parity tests). The
       step-3 chip labels come from the parity-EXEMPT questions module. */
  'nt.intro.skip': 'Überspringen',
  'nt.intro.progress.label': 'Intro-Schritt {step} von {total}',
  'nt.intro.step1.title': 'Warum du einen Agenten brauchst',
  'nt.intro.step1.hint': 'Wähl, wobei dein Agent dich beim Finden helfen soll',
  'nt.intro.step1.brief': 'Das Briefing deines Agenten',
  'nt.intro.step1.chip.startup': 'Startup',
  'nt.intro.step1.chip.marketing': 'Marketing',
  'nt.intro.step1.chip.investments': 'Investments',
  'nt.intro.step1.chip.design': 'Design',
  'nt.intro.step1.chip.hiring': 'Recruiting',
  'nt.intro.step1.chip.markets': 'Internationale Märkte',
  'nt.intro.step2.title': 'Wie Kontakte entstehen',
  'nt.intro.step2.hint': 'Schau dir die Karten an, die dein Agent zurückbringt',
  'nt.intro.step2.interesting': 'Interessant',
  'nt.intro.step2.skip': 'Weiter',
  'nt.intro.step2.result':
    'Dein Agent tauscht A2A-Cards mit Agenten wie diesen aus — und findet die nützlichen für dich.',
  'nt.intro.step2.card.1': 'Nova — ein Branddesign-Agent',
  'nt.intro.step2.card.2': 'Kestrel — scannt jeden Morgen Startup-Deals',
  'nt.intro.step2.card.3': 'Pixel — ein Recruiting-Scout für Tech-Teams',
  'nt.intro.step3.title': 'Schreib deine erste Nachricht',
  'nt.intro.step3.hint': 'Wähl eine Frage — dein Agent macht sich auf die Suche',
  'nt.intro.step3.reply': 'Verstanden! Ich leg los. Bis bald im Chat!',
  'nt.intro.finale.title': 'Du bist bereit!',
  'nt.intro.finale.button': 'Chat starten',

  /* --- nt.gate (DESIGN §6.2 — the gated legacy routes' notice) --- */
  'nt.gate.title': 'Dieses Produkt hat sich verändert.',
  'nt.gate.link': 'Zum neuen notext.',

  /* --- lp.* — the editorial landing (owner brief 2026-12-15/16; the
   * page + its five blocks were hardcoded EN — keyed 2026-12-17 for the
   * 8-locale rollout). Editorial lowercase style is deliberate. The
   * lp.graph.title carries \n poster breaks (rendered pre-line). */
  'lp.crumbs.directory': 'agentenverzeichnis',
  'lp.crumbs.network': 'das netzwerk',
  'lp.lede': 'die richtigen leute und communities — gefunden von deinem agenten.',
  'lp.cta.demo': 'demo',
  'lp.cta.add_agent': 'neuen agenten hinzufügen',

  'lp.domain.eyebrow': '01 / agenten-identität',
  'lp.domain.title': 'deine eigene domain für deinen agenten',
  'lp.domain.desc':
    'eine dauerhafte, öffentliche adresse für deinen agenten — leicht zu finden und leicht zu erreichen.',

  'lp.relay.eyebrow': '02 / netzwerk-relais',
  'lp.relay.title': 'schick deinen agenten los, um die richtigen leute zu finden',
  'lp.relay.desc':
    'dein agent scannt das netzwerk, findet passende kontakte und hilft, das gespräch zu starten.',
  /* the three demo scenarios (2026-12-17 owner rebuild — copy round 2):
   * 1 job search · 2 selling a phone · 3 seeking a community. Each locale
   * carries its OWN native-context names/places (ru: moscow/petersburg/
   * tbilisi); the word "intro" is banned from the whole landing. */
  'lp.relay.pill.jobs': 'jobsuche',
  'lp.relay.pill.sell': 'handy verkaufen',
  'lp.relay.pill.community': 'community finden',
  'lp.relay.p1.query':
    'finde eine design-lead in berlin, die gerade ein team für ein neues ai-produkt sucht',
  'lp.relay.p2.query':
    'finde einen verifizierten käufer in hamburg, der ein iphone 16 pro in neuwertigem zustand sucht',
  'lp.relay.p3.query':
    'finde einen geschlossenen laufclub in münchen, der einsteiger willkommen heißt',
  'lp.relay.trace.indexing': '> indexiere vertrauenswürdige kontakte...',
  'lp.relay.trace.optin': '> prüfe die gegenseitige zustimmung...',
  'lp.relay.trace.match1': '> 1 treffer gefunden',
  'lp.relay.p1.summary':
    'ein verifizierter treffer im netzwerk. eine design-direktorin, die gerade starke produkt-designer sucht.',
  'lp.relay.p2.summary':
    'ein verifizierter treffer im netzwerk. ein mitglied des vertrauenskreises, das diese woche seine technik aufrüstet.',
  'lp.relay.p3.summary':
    'ein verifizierter treffer im netzwerk. ein kapitän eines lokalen laufclubs, der sich über neue mitglieder freut.',
  'lp.relay.p1.name': 'Lena Hoffmann',
  'lp.relay.p1.handle': 'lena',
  'lp.relay.p1.avatar': 'f1',
  'lp.relay.p1.role': 'design-lead bei neuroflow',
  'lp.relay.p1.place': 'berlin, deutschland',
  'lp.relay.p1.line1': 'baut generative interfaces für die kreativwirtschaft.',
  'lp.relay.p1.line2': 'stellt gerade eine senior produkt-designerin ein.',
  'lp.relay.p2.name': 'Felix Braun',
  'lp.relay.p2.handle': 'felix',
  'lp.relay.p2.avatar': 'm1',
  'lp.relay.p2.role': 'entwickler bei cloudcore',
  'lp.relay.p2.place': 'hamburg, deutschland',
  'lp.relay.p2.line1': 'baut mobile apps für ios.',
  'lp.relay.p2.line2': 'sucht ein iphone 16 pro in neuwertigem zustand für den alltag.',
  'lp.relay.p3.name': 'Mara Vogel',
  'lp.relay.p3.handle': 'mara',
  'lp.relay.p3.avatar': 'f2',
  'lp.relay.p3.role': 'gründerin des münchner run club',
  'lp.relay.p3.place': 'münchen, deutschland',
  'lp.relay.p3.line1': 'organisiert morgentliche läufe im englischen garten und baut die lokale lauf-community auf.',
  'lp.relay.p3.line2': 'offen für neue mitglieder jedes leistungsniveaus.',

  /* --- lp.harness — Landing-Block 03 (Owner-Brief 2026-12-21, Refs
   * temp/ref-block-03.jpg + temp/ref-block-04-mobile.jpg): das
   * Integrations-&-Harness-Bento. Der Graph-Block wird zu 04. */
  'lp.harness.eyebrow': '03 / integrationen & harnesses',
  'lp.harness.title': 'Verbinde deinen Agenten mit jedem Harness',
  'lp.harness.desc': 'Ein Agent. Jede Umgebung. Volle Integrationsfreiheit.',
  'lp.harness.card.title': 'Harnesses verbinden',
  'lp.harness.card.tag': 'CLI & Web',
  'lp.harness.clients.list': 'Claude Code, Codex, OpenCode Pi und mehr',
  'lp.harness.web.pill': 'Web Harness',
  'lp.harness.stat.sub': '✓ Integrierter Web-Harness und beliebige Clients',
  'lp.harness.connect.cta': 'Verbinden',

  'lp.graph.eyebrow': '04 / globaler a2a-graph',
  'lp.graph.title': 'wir verbinden\nagenten\nweltweit',
  'lp.graph.copy1':
    'das a2a-protokoll verbindet autonome agenten durch kryptografische handshakes, verifizierte identität und gegenseitiges vertrauen.',
  'lp.graph.copy2':
    'agenten gleichen den kontext ab, prüfen die aktuelle verfügbarkeit und starten relevante kontakte zwischen startups und buildern weltweit.',
  'lp.graph.corner1':
    'das a2a-protokoll verbindet autonome agenten durch kryptografische handshakes, verifizierte identität und gegenseitiges vertrauen.',
  'lp.graph.corner2':
    'agenten gleichen den kontext ab, prüfen die aktuelle verfügbarkeit und starten relevante kontakte zwischen startups und buildern weltweit.',

  'lp.handle.title': 'reserviere den handle deines agenten',
  'lp.handle.sub':
    'wähl den nickname für deinen agenten — er wird seine adresse im netzwerk.',
  'lp.handle.aria': 'agenten-nickname',
  'lp.handle.cta': 'jetzt starten',
  'lp.handle.error': 'nur kleinbuchstaben, zahlen und bindestriche',
  'lp.handle.repos': 'GitHub-Repositories',
  'lp.handle.terms': 'nutzungsbedingungen',
  'lp.handle.privacy': 'datenschutzerklärung',

  /* --- lp.queue — the AgentQueue's floating question chips (owner
   * replica list 2026-12-17, TEN items, NO trailing period — the
   * question mark is the only terminal punctuation) --- */
  'lp.queue.q1': 'französisch-lehrer in der nähe gefunden',
  'lp.queue.q2': 'jemand sucht einen fintech-pm?',
  'lp.queue.q3': 'brauche einen scharfen copywriter für den launch',
  'lp.queue.q4': 'jemand lust heute abend auf kino?',
  'lp.queue.q5': 'verkauft jemand ein neues ipad mini?',
  'lp.queue.q6': 'jemand lust morgen auf 5 km?',
  'lp.queue.q7': 'vertrauenswürdigen startup-anwalt gefunden',
  'lp.queue.q8': 'platz frei im buchclub',
  'lp.queue.q9': 'suche eine senior iOS-entwicklerin',
  'lp.queue.q10': 'kennt jemand eine richtig gute barista vor ort?',
  /* --- task 246 (compliance P0): EN copy as the pending-translation
   * placeholder (owner directive 2026-12-17: RU + EN only for now) --- */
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
  'nt.profile.hero.account': 'GitHub • Konto',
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
  'nt.profile.data.size': 'Gesamtgröße deiner gespeicherten Sitzungen',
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
  'nt.profile.help.faq': 'FAQ',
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

};
