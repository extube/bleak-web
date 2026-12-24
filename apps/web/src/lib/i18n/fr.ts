import type { MessageKey } from './en';

/**
 * French UI dictionary — FR locale for notext.me (casual but respectful,
 * "vous" throughout). Keys must match en.ts exactly (parity is
 * CI-enforced, see tests/i18n.test.ts); values follow the RU/EN copy
 * style — short, friendly, consumer-app tone.
 */
export const fr: Record<MessageKey, string> = {
  /* --- shell / navigation (DESIGN §1.2 as amended by §4.41.B, §4.7) ---
   * §4.41.A/§4.41.G (TZ17-01): the Contacts tab's two nav keys are DEAD —
   * removed with the tab; §4.40.E kept nav.people inert (the §4.40.E
   * precedent — kept, unused). §4.41.B adds nav.notifications for the
   * icon-only Notifications tab. */
  'nav.room': 'Autour',
  'nav.people': 'Personnes',
  'nav.notifications': 'Notifications',
  'nav.chats': 'Discussions',
  'nav.chats.dot_aria': 'nouvelles discussions',
  'nav.profile': 'Profil',
  'nav.aria': 'Navigation principale',

  /* --- join (DESIGN §3.1, §4.7) --- */
  'join.title': 'Rejoindre l’événement',
  'join.subtitle': 'Entrez le code d’invitation à 6 chiffres du QR ou de l’invitation.',
  'join.code.label': 'Code d’invitation',
  'join.code.placeholder': '000000',
  'join.code.digit': 'chiffre {n}',
  'join.enter': 'Entrer dans la salle',
  'join.error.unknown': 'Code introuvable — vérifiez auprès de l’hôte.',
  'join.code.malformed': 'Le code doit contenir 6 chiffres.',
  'join.scan.open': 'Ou scanner un code QR',
  'join.room.language': 'Langue des agents : {language}',
  'join.room.members': 'Membres : {n}',
  'join.create_persona': 'Créer un profil',
  'join.change_code': 'Changer de code',
  'join.form.name': 'Nom',
  'join.form.public_bio': 'Ce que les autres voient',
  'join.form.private_bio': 'Pour votre agent uniquement',
  // §4.14.3 creation-form contact input (Concept §14.1.3): local-only
  // contact card — stored on the device after creation, shared only on
  // the share slide (never sent at creation).
  'join.form.contact': 'Votre contact',
  // §24 item 10: the device-storage footer note removed from the chat
  // (the old `join.form.contact_hint` key is deleted from BOTH
  // dictionaries — RU/EN parity kept).
  // §4.16.2 creation wizard (Concept §22.3 item 2): the chat-style
  // auto-chat interview copy — the mascot asks every question in a bubble.
  'join.wizard.agent.name': 'Notext',
  'join.wizard.log': 'Interview de profil',
  'join.wizard.intro.title': 'Salut ! Je suis Notext.',
  // §24 item 6: calm and friendly — the agent explains its role (the
  // necessary context) and prepares the user for a simple dialog.
  'join.wizard.intro.line':
    'Je suis votre agent — je vous présente dans la salle et je parle aux autres participants pour vous. On va passer quelques questions courtes, sans pression — sautez ce qui est facultatif.',
  'join.wizard.intro.start': 'Commencer',
  'join.wizard.name.question': 'Comment vous appeler ?',
  'join.wizard.name.answer': 'Enchanté, {name} !',
  'join.wizard.public.question': 'Quelques mots sur vous — les autres participants le verront.',
  'join.wizard.private.question': 'Maintenant, quelque chose de privé — pour votre agent uniquement.',
  'join.wizard.contact.question': 'Laisser un contact ? Choisissez lequel.',
  'join.wizard.contact.skip': 'Passer',
  'join.wizard.contact.phone': 'Téléphone',
  'join.wizard.contact.email': 'E-mail',
  // §23.2 5.4: instead of a "Messenger" kind — a nickname field with the
  // suggested prefixes (tg:@ / signal:@ / inst:@), appendable.
  'join.wizard.contact.nickname': 'Pseudo',
  'join.wizard.contact.enter': 'Entrez votre {kind}.',
  'join.wizard.interests.question': 'Qu’est-ce qui vous intéresse ? Choisissez un thème.',
  'join.wizard.interests.pick_question': 'Qu’aimez-vous dans {group} ? Choisissez-en autant que vous voulez.',
  // §23.2 5.7: a finished theme returns to the theme badges until "Ready".
  'join.wizard.interests.done': 'Thème terminé',
  'join.wizard.interests.skip': 'Passer',
  'join.wizard.themes.ready': 'Terminé',
  // §23.2 5.1: send happens on Enter or the button right of the input
  // (iOS Messages style); each input carries a current/max counter.
  'join.wizard.send': 'Envoyer',
  'join.wizard.counter': '{n}/{max}',
  // §24 item 8: the quick-clear "x" in the input pill.
  'join.wizard.clear': 'Effacer',
  // §23.2 5.3: a placeholder example for every input case.
  'join.wizard.placeholder.name': 'ex. Anne',
  'join.wizard.placeholder.public': 'Je suis développeur back-end',
  'join.wizard.placeholder.private': 'Je cherche une équipe pour un hackathon',
  'join.wizard.placeholder.contact_value': '+33 6 12 34 56 78',
  'join.wizard.placeholder.contact_nick': 'ex. durov',
  'join.wizard.creating': 'Création de votre profil…',
  'join.error.name_taken': 'Ce nom est déjà pris dans la salle.',
  'join.error.gone': 'Cet événement n’est plus disponible.',
  'join.error.name_required': 'Entrez votre nom.',
  // Return-to-event screen (Concept §10.1.1, DESIGN §4.11.1 — amends §4.7):
  // picking a saved persona enters its room with the stored token —
  // identity restore, no re-creation.
  'join.import.title': 'Revenir à l’événement',
  'join.import.subtitle': 'Profils créés sur ce téléphone.',
  'join.import.return': 'Revenir',
  'join.import.empty': 'Aucun profil enregistré sur cet appareil pour l’instant.',
  'join.import.saved_at': 'Enregistré le {date}',
  'join.import.row_aria': 'Revenir au profil {name}',
  'join.import.dead':
    'Ce profil n’existe plus sur le serveur. L’entrée reste listée, mais vous ne pouvez pas y revenir.',
  'join.error.invite': 'Le code d’invitation est invalide ou a expiré.',

  /* --- camera scanner (DESIGN §3.8, §4.7) --- */
  'scan.title': 'Scanner le code QR',
  'scan.close': 'Fermer le scanner',
  'scan.hint.join': 'Visez le code QR d’invitation avec la caméra',
  'scan.hint.person': 'Visez le code QR sur le badge d’un participant',
  'scan.permission.intro': 'La caméra a besoin de votre permission pour scanner.',
  'scan.turn_on': 'Activer la caméra',
  'scan.permission.denied':
    'L’accès à la caméra est refusé. Autorisez-le dans les réglages du navigateur — ou entrez le code manuellement.',
  'scan.try_again': 'Réessayer',
  'scan.no_camera': 'Aucune caméra disponible sur cet appareil.',
  'scan.insecure': 'Ouvrez le site en HTTPS pour activer la caméra.',
  'scan.fallback.enter_code': 'Entrer le code manuellement',
  'scan.fallback.find_list': 'Trouver dans la liste',
  'scan.again': 'Scanner à nouveau',
  'scan.invalid_qr': 'Ce n’est pas un code QR Notext.',
  'scan.code_used': 'Code déjà utilisé — demandez-lui de rafraîchir le QR de son badge.',
  'scan.own_qr': 'C’est votre propre QR — montrez-le à quelqu’un d’autre.',
  'scan.foreign_persona': 'Ce profil vient d’un autre événement.',
  'scan.confirm.title': 'Échanger les poignées de main mutuelles et lancer les agents ?',
  'scan.confirm.cta': 'Échanger les poignées de main',
  'scan.confirm.cancel': 'Annuler',
  'scan.error.network': 'Connexion perdue. Vérifiez le Wi-Fi.',
  'scan.aria': 'Scanner de code QR',
  'scan.placeholder': 'Le scanner arrive dans une tâche de build ultérieure.',

  /* --- room radar (DESIGN §3.2, §4.7) --- */
  'room.title': 'Autour de moi',
  'room.subtitle': 'Les participants près de vous dans cette salle.',
  'room.around': '{n} autour de vous',
  'room.scan.open': 'Scanner un QR de profil',
  'room.empty': 'Personne ici pour l’instant. Demandez le code d’invitation à l’hôte — ou partagez le vôtre.',
  'room.members_more': '+{n} autres',
  'room.node.chat': '{name} — vos agents discutent déjà',
  'room.node.incoming': '{name} — vous a ajouté',
  'room.node.outgoing': '{name} — poignée de main envoyée',
  'room.node.none': '{name} — poignée de main pas encore envoyée',

  /* --- handshake states (DESIGN §3.2/§3.3, §4.7) --- */
  'hs.send': 'Envoyer une poignée de main',
  'hs.sent': 'Poignée de main envoyée',
  'hs.waiting': 'Poignée de main envoyée — on attend la sienne',
  'hs.back': 'Poignée de main en retour',
  'hs.added_you': 'Vous a ajouté',
  'hs.chatting': 'En discussion',
  'hs.agents_talking': 'Vos agents discutent déjà',
  'hs.open_dialog': 'Ouvrir le dialogue',
  'hs.income_limit': 'Limite de poignées de main sortantes atteinte — recevez d’abord des poignées de main.',
  'hs.error.network': 'Connexion perdue. Vérifiez le Wi-Fi.',

  /* --- people (DESIGN §3.3, §4.7; reworked §4.15.4.3) --- */
  'people.title': 'Personnes',
  'people.subtitle': 'Tout le monde dans la salle.',
  'people.empty': 'La salle est vide pour l’instant.',
  'people.search.placeholder': 'Rechercher par nom ou bio…',
  'people.empty_search': 'Personne ne correspond à « {q} »',
  'people.reset': 'Réinitialiser',
  'people.search.label': 'Rechercher des personnes',
  'people.action.send': 'Envoyer une poignée de main à {name}',
  'people.dismiss': 'Ignorer',
  // §4.15.4.3 (Concept §19.3): "handshake back" → "handshake!" — the
  // handshake-back button copy; the "chatting" badge is replaced by the
  // "Open chat" button (navigates the way the removed icon did).
  'people.action.back': 'enchanté !',
  'people.action.open_chat': 'Ouvrir le chat',
  // §4.38 (Concept §52) — MOVED to /chats (§4.40.E, TZ16-04): the
  // `people.searching*` keys rename to `chats.searching*`, VALUES verbatim
  // (the "searching new contacts" system badge title — the auto-matchmaking
  // worker state, not a user + the settings remark, §4.38.C — the full line
  // links to /profile/settings).

  /* --- chats (DESIGN §3.4/§3.5, §4.7) --- */
  'chats.title': 'Discussions',
  'chats.subtitle': 'Là où vos agents discutent',
  'chats.empty': 'Pas encore de dialogues. Une poignée de main mutuelle lance la conversation entre les agents.',
  // §4.40.E-2 (TZ16-04): the empty-state CTA re-points to /room (the radar —
  // the only browse-people surface); the old 'chats.find_people' pair stays
  // unused (an unused key is inert, §11.4.1).
  'chats.empty.cta': 'Qui est là',
  // §4.40.E-6 (TZ16-04): the searching badge keys moved from the people.*
  // namespace — VALUES verbatim (Concept §52 wording).
  'chats.searching': 'Mode de recherche automatique de contacts',
  'chats.searching_settings': 'À modifier dans les paramètres',
  'chats.find_people': 'Trouver des personnes',
  // §4.11.5–7 (Concept §10.1.5–7): the theme words left the list item; the
  // accessible name now carries the dialog's STATUS (the right-side icon).
  'chats.card.aria': 'Dialogue avec {name} · {status}',
  'chats.status.active': 'actif',
  'chats.status.finished': 'terminé',
  'chat.warming_up': 'Les agents s’échauffent…',
  // §8.1.9: kickoff left the attendee dialog view; the confirm copy stays
  // (host drill-down kickoff uses it — MemberDrillDown).
  'chat.kickoff.confirm_title': 'Recommencer la conversation ?',
  'chat.kickoff.confirm_body':
    'L’historique du dialogue sera effacé et les agents repartiront de zéro. Celui qui a envoyé la première poignée de main parle en premier.',
  'chat.kickoff.confirm_run': 'Recommencer',
  'chat.contact_stub': 'Partage de contact — bientôt',
  // §4.13.3 contact share (Concept §13.1.3): the dialog footer's slide
  // control + the local contact-card field + the received list.
  'chat.contact_share.label': 'Balayez vers la droite pour partager votre contact',
  'chat.contact_share.shared': 'Contact déjà partagé',
  // §4.15.C-8/§4.15.E (Concept §15.3): the SHEET-variant slide's copy —
  // "Slide to share contact" + the completion text; the 409 "already
  // shared" label above stays unchanged (reused unchanged).
  'chat.contact_share.sheet_label': 'Glissez pour partager le contact',
  'chat.contact_share.shared_done': 'Contact partagé !',
  'chat.contact_share.locked': 'Disponible une fois le dialogue terminé',
  'chat.contact_share.no_card': 'Ajoutez votre carte de contact dans les paramètres du profil',
  'chat.contact_share.error': 'Impossible de partager le contact — réessayez.',
  // §4.39.I (Concept §55.1, TZ15-01): the inline retry hint UNDER the
  // dialog-footer slide's track (role="status", no ErrorBanner — the
  // owner's ruling). The no_card key above already ships and is reused.
  'chat.contact_share.footer.error': 'Envoi impossible — balayez à nouveau',
  // §4.39.D-4/I (Concept §55.4, TZ15-02): the .md export's contact-shared
  // marker — the tail of each contact line in the transcript. TZ15-03
  // reuses the key as-is (check-then-add, §10.4.2).
  'chat.contact.exported': 'contact partagé',
  // §4.39.E/I (Concept §55.5, TZ15-03): the contact bubble in the
  // transcript — the header chip label + the accessible row name. The
  // exported key above already ships (TZ15-02) and is reused as-is
  // (check-then-add).
  'chat.contact.bubble.label': 'Contact',
  'chat.contact.bubble.aria': '{name} a partagé un contact : {text}',
  // §4.13.5 summary sheet (Concept §13.1.5): the finished-chat sheet heading,
  // its checklist heading and the donut's accessible name. The checkpoint
  // LABELS are server-provided English — displayed verbatim, never i18n'd.
  'chat.summary.title': 'Résumé de la rencontre',
  'chat.summary.checklist': 'Checklist de networking',
  'chat.summary.score.aria': 'Compatibilité : {score} sur 100',
  'chat.summary.loading': 'Résumé du dialogue en cours…',
  // §4.15.B/E (Concept §15.2): the footer summarization button — enabled
  // ("Meeting summary") it opens the summary sheet on demand; disabled it
  // carries the "dialog in progress" phrase.
  'chat.summary.open': 'Résumé de la rencontre',
  'chat.summary.open.disabled': 'Dialogue en cours',
  // §4.15.C-5/C-6 (Concept §15.3): the match-tier labels (80/50 thresholds
  // per the owner revision, 2026-11-20); the chat.summary.me caption key is
  // removed — v3.7 owner amendment, the name captions under the avatars are
  // gone (2026-11-20).
  'chat.summary.tier.great': 'Match parfait',
  'chat.summary.tier.good': 'Bonne discussion',
  'chat.summary.tier.low': 'Vibes différentes',
  // §4.39.I (Concept §55.3/55.4, TZ15-02) / §4.41.G (TZ17-02): the sheet
  // top bar — Import / Close (the Share button is REMOVED §4.41.D — the
  // share.aria/share.copied keys are deleted from BOTH dictionaries in
  // the same commit as their last consumer); share.error STAYS —
  // re-pointed to the Import path (the §4.39.D-6 export-failure toast,
  // value unchanged); Import downloads the dialog + summary as one .md
  // file; the export's structural labels follow the current UI locale
  // (owner ruling 4).
  'chat.summary.import.aria': 'Télécharger le dialogue et le résumé en un fichier',
  'chat.summary.share.error': 'Impossible de partager',
  'chat.summary.import.hint': 'Fichier enregistré dans les téléchargements',
  'chat.summary.import.no_summary': '(résumé indisponible)',
  'profile.contact.edit': 'Carte de contact',
  'profile.contact.label': 'Votre carte de contact',
  'profile.contact.note':
    'Par exemple : telegram : @handle. Seules les personnes avec qui vous la partagez la voient.',
  'chat.not_found': 'Dialogue introuvable — il a peut-être été supprimé.',
  'chat.back_to_list': 'Retour aux dialogues',
  'chat.scroll_bottom': 'Aller au plus récent',
  'chat.new_message': 'Nouveau message de {name}',
  'chat.host_view': 'Vue hôte',
  // §4.39.G/I (Concept §55.7, TZ15-04): the chat card's four-state right
  // icon — the card's accessible name gains the state label (the icons
  // are aria-hidden). Priority: handshake > contact > finished >
  // in-progress.
  'chat.list.state.loading': 'Dialogue en cours',
  'chat.list.state.finished': 'Dialogue terminé',
  'chat.list.state.contact': 'Contact reçu',
  'chat.list.state.mutual': 'Contacts échangés',

  /* --- profile (DESIGN §3.6, §4.7) --- */
  // v3.23 (DESIGN §4.29.E): value edit — "My profile" is the /profile screen
  // title now; the settings h1 becomes "Settings".
  'profile.title': 'Mon profil',
  'profile.subtitle': 'Votre profil dans cette salle.',
  'profile.language.meta': 'Langue des agents : {language}',
  // §4.35.E (Concept §49, 2026-11-23): auto-handshake opt-out — the row
  // label is the owner's ADOPTED wording (verbatim); the other three are
  // design inventions for tone ratification (standing precedent).
  'profile.auto_handshake.row': 'Envoyer la poignée de main automatiquement',
  'profile.auto_handshake.label': 'Poignée auto',
  'profile.auto_handshake.on': 'activé',
  'profile.auto_handshake.off': 'désactivé',
  'profile.greeting.caption': 'Ouvre chaque nouveau dialogue de votre agent',
  'profile.greeting.rule':
    'La salutation ouvre chaque nouveau dialogue. Pas de questions — uniquement des affirmations.',
  'profile.greeting.no_questions':
    'Enlevez les points d’interrogation — la salutation ne doit pas contenir de questions.',
  'profile.greeting.label': 'Salutation',
  'profile.greeting.counter': '{n}/255',
  'profile.greeting.regenerate': 'Régénérer',
  // v3.23 (DESIGN §4.29.E.3): profile.persona.edit / profile.greeting.edit
  // RETIRED — the editors' h2s are replaced by the field labels of C.3
  // (profile.edit.row.*); the persona block became the settings entry row.
  'profile.badge.about': 'À propos',
  'profile.badge.for_agent': 'Pour votre agent',
  'profile.private_bio.caption': 'seul votre agent voit ceci',
  'profile.interests.title': 'Intérêts',
  // §23.2 5.6: interests are set AT CREATION ONLY (the wizard's themes) —
  // the settings editor is removed; the mirror stays for the badge.
  'profile.interests.empty': 'Pas encore d’intérêts',

  // §23.2 5.5 THEMES model (interest group → theme; the slugs live in the
  // title string `theme:topic_key`, the numeric group/key pair stays the
  // server contract; keys referenced by the catalog module).
  'interests.group.0': 'Musique',
  'interests.group.1': 'Sport',
  'interests.group.2': 'Cuisine & boissons',
  'interests.group.3': 'Art',
  'interests.group.4': 'Informatique',
  'interests.group.5': 'Science',
  'interests.group.6': 'Architecture',
  'interests.group.7': 'Voyage',
  // 0 — music
  'interests.k1': 'Classique',
  'interests.k2': 'Rock',
  'interests.k3': 'Jazz',
  'interests.k4': 'Rap',
  'interests.k5': 'Électro',
  'interests.k6': 'Indie',
  // 1 — sport
  'interests.k7': 'Hockey sur glace',
  'interests.k8': 'Course à pied',
  'interests.k9': 'Football',
  'interests.k10': 'Yoga',
  'interests.k11': 'Randonnée',
  'interests.k12': 'Vélo',
  // 2 — food & drinks
  'interests.k13': 'Café',
  'interests.k14': 'Thé',
  'interests.k15': 'Cuisine',
  'interests.k16': 'Vin',
  'interests.k17': 'Desserts',
  'interests.k18': 'Street food',
  // 3 — art
  'interests.k19': 'Peinture',
  'interests.k20': 'Photo',
  'interests.k21': 'Cinéma',
  'interests.k22': 'Livres',
  'interests.k23': 'Théâtre',
  'interests.k24': 'Design',
  // 4 — computers
  'interests.k25': 'Programmation',
  'interests.k26': 'IA',
  'interests.k27': 'Jeux',
  'interests.k28': 'Gadgets',
  'interests.k29': 'Open source',
  'interests.k30': 'Hardware',
  // 5 — science
  'interests.k31': 'Physique',
  'interests.k32': 'Biologie',
  'interests.k33': 'Espace',
  'interests.k34': 'Maths',
  'interests.k35': 'Chimie',
  'interests.k36': 'Robotique',
  // 6 — architecture
  'interests.k37': 'Modernisme',
  'interests.k38': 'Gothique',
  'interests.k39': 'Urbanisme',
  'interests.k40': 'Intérieurs',
  'interests.k41': 'Ponts',
  'interests.k42': 'Monuments',
  // 7 — travel
  'interests.k43': 'Backpacking',
  'interests.k44': 'Road trips',
  'interests.k45': 'Camping',
  'interests.k46': 'Mer',
  'interests.k47': 'Villes',
  'interests.k48': 'Montagnes',
  // §8.1.5: exactly three stats — Sent (ex "Handshakes"), Added you,
  // Chatting (ex "Dialogs").
  'profile.stats.handshakes_label': 'Envoyées',
  'profile.stats.dialogs_label': 'En discussion',
  'profile.stats.added_label': 'Vous ont ajouté',
  'profile.stats.handshakes': 'Envoyées {n}',
  'profile.stats.dialogs': 'En discussion {n}',
  'profile.qr.caption': 'Montrez ceci pour échanger des poignées de main',
  'profile.qr.alt': 'Code QR personnel',
  'profile.qr.onetime': 'Le QR est à usage unique — il se rafraîchit après une poignée de main.',
  'profile.qr.refreshed': 'QR rafraîchi',
  'profile.qr.aria': 'Votre QR de poignée de main à usage unique',
  'profile.saved': 'Enregistré',
  'profile.settings.title': 'Paramètres',
  // v3.23 (DESIGN §4.29.E.3): profile.settings.persona RETIRED — the
  // persona block became the ONE profile entry row → /profile/edit.
  // v3.23 (DESIGN §4.29.E): new keys — the reference's header/tab/edit copy.
  // Concept §50 (2026-11-23): profile.header.qr retargeted to the scanner —
  // the header scan icon opens the §3.8 QrScanner, so the label announces
  // scanner intent (same copy as scan.title; RU/EN parity kept).
  'profile.header.qr': 'Scanner le code QR',
  'profile.tab.about': 'À propos',
  'profile.tab.interests': 'Intérêts',
  'profile.tab.qr': 'Code QR',
  'profile.edit.title': 'Modifier le profil',
  'profile.edit.row.name': 'Nom',
  'profile.edit.row.public_bio': 'À propos de vous',
  'profile.edit.row.private_bio': 'Pour votre agent',
  'profile.edit.save': 'Enregistrer les modifications',
  'profile.leave': 'Quitter la salle',
  'profile.leave.confirm_body':
    'Vous quitterez l’événement. Votre token reste sur cet appareil — vous pouvez revenir à tout moment via Revenir à l’événement.',
  'profile.not_found': 'Profil introuvable',
  'profile.exit': 'Quitter',
  'profile.rotate.row': 'Régénérer le token d’accès',
  'profile.rotate.title': 'Régénérer le token d’accès ?',
  'profile.rotate.body':
    'Le credential actuel cessera de fonctionner : les autres appareils qui le détiennent perdront l’accès à ce profil.',
  'profile.rotate.cta': 'Régénérer',
  'profile.rotate.done': 'Credential mis à jour',

  /* --- host (DESIGN §3.7, §4.7) --- */
  'host.title': 'Hôte',
  'host.subtitle': 'Créez la salle de l’événement et gérez-la.',
  // v2 credentials (DESIGN rev. 3 §3.7): one-time creation-token gate — the
  // renamed host.gate.* keys; host.token.* remnants stay until TZ2-11 drops them.
  'host.gate.label': 'Token de création de salle',
  'host.gate.continue': 'Continuer',
  'host.gate.note':
    'Un token à usage unique émis par l’opérateur du déploiement. Une fois la salle créée, il n’est plus nécessaire et n’est pas stocké.',
  // DESIGN rev. 4 §4.7 (host-tree rework): the reset copy no longer mentions
  // the creation token — the log-in mode takes the room key.
  'host.session_reset': 'L’accès à la salle a été révoqué — reconnectez-vous avec la clé de la salle ou créez-en une nouvelle.',
  'host.token.rejected': 'Token refusé.',
  'host.form.name': 'Nom',
  'host.form.description': 'Description',
  'host.form.language': 'Langue des agents',
  'host.create': 'Créer la salle',
  'host.join_attendee': 'Rejoindre en tant que participant',
  'host.create_another': 'Créer une autre salle',
  // rev. 4 §4.7: the plain stats-tile label — the count lives in
  // host.members_tile ('{n}/{max_user}').
  'host.stats.members': 'Membres',
  'host.stats.language': 'Langue {language}',
  'host.empty_live': 'Personne n’a encore rejoint.',
  'host.delete_room': 'Supprimer la salle',
  'host.delete_warning': 'La salle sera supprimée avec tous ses membres.',
  'host.room_deleted': 'La salle a été supprimée.',
  'host.code.label': 'Code d’invitation',
  'host.code.aria': 'Code : {code}',
  'host.qr.alt': 'Code QR d’invitation',
  'host.invite_link': 'Lien d’invitation',
  'host.settings.title': 'Paramètres de la salle',
  'host.danger.title': 'Zone de danger',
  'host.stats.members_only': 'Membres',
  'host.stats.language_only': 'Langue',
  'host.member.open': '{name} — ouvrir la carte',
  // v2 invite management + room-token drill-down (DESIGN rev. 3 §3.7, §4.7)
  'host.invites.title': 'Codes d’invitation',
  'host.invites.hint': 'Un code fonctionne jusqu’à son expiration ; vous pouvez le révoquer à tout moment.',
  'host.invites.mint': 'Émettre un code',
  'host.invites.preset.1h': '1 heure',
  'host.invites.preset.24h': '24 heures',
  'host.invites.preset.7d': '7 jours',
  'host.invites.preset.custom': 'Personnalisé…',
  'host.invites.custom_label': 'Expiration du code',
  'host.invites.expires_in': 'expire dans {time}',
  'host.invites.revoke': 'Révoquer',
  'host.invites.revoke_aria': 'Révoquer le code {code}',
  'host.invites.qr_toggle': 'QR du code {code}',
  'host.invites.revoked': 'Code révoqué.',
  'host.rotate_room.row': 'Régénérer le token de salle',
  'host.rotate_room.title': 'Régénérer le credential de la salle ?',
  'host.rotate_room.body': 'Le credential de salle actuel cessera de fonctionner. Continuer ?',
  'host.rotate_room.cta': 'Régénérer',
  'host.rotate_room.done': 'Credential de salle mis à jour',
  'host.drill.clear': 'Effacer l’historique',
  'host.drill.clear_confirm': 'L’historique des dialogues des participants sera effacé.',
  'host.drill.empty': 'Ce membre n’a pas encore de dialogues.',
  'host.drill.pending_amendment':
    'La liste des dialogues du membre arrive avec l’amendement côté serveur (flag 6.9a).',
  'host.drill.kickoff': 'Recommencer',
  'host.drill.dialogs': 'Dialogues',

  /* --- host-tree foundations (DESIGN rev. 4 §4.7 additions — verbatim;
   * --- /host entry, panel, invites + ledger, QR page, statistics;
   * --- RU/EN parity) --- */
  'host.mode.create': 'Créer une salle',
  'host.mode.login': 'Se connecter avec la clé',
  'host.resume.checking': 'Vérification de l’accès à la salle…',
  'host.room.deleted': 'La salle a été supprimée.',
  'host.login.address': 'Adresse de la salle',
  'host.login.key': 'Clé de la salle',
  'host.login.rejected': 'Clé de salle refusée.',
  'host.login.find': 'Adresse oubliée ?',
  'host.login.finding': 'Recherche de la salle…',
  'host.login.find_none': 'La clé ne correspond à aucune salle.',
  'host.room.language': 'Langue des agents : {language}',
  'host.room.max_user': 'Capacité : {n}',
  'host.room.readonly_hint': 'La langue et la capacité deviennent modifiables via un amendement côté serveur.',
  'host.room.saved': 'Enregistré',
  'host.members_tile': 'Membres {n}/{max_user}',
  'host.panel.share': 'Inviter',
  'host.panel.invites_link': 'Tous les codes d’invitation',
  'host.qr.aria': 'Code QR d’invitation {code}',
  'host.qr.code_aria': 'Code : {digits}',
  'host.join_as': 'Rejoindre en tant que participant',
  'host.delete_room.row': 'Supprimer la salle',
  'host.delete_room.body': 'La salle sera supprimée avec tous ses membres.',
  'host.drill.restart_aria': 'Recommencer le dialogue {chat}',
  'host.drill.clear_aria': 'Effacer l’historique du dialogue {chat}',
  'host.drill.delete_member_locked': 'La suppression des membres arrive avec un amendement côté serveur.',
  'host.invites.expired_title': 'Expirés et révoqués',
  'host.invites.ledger_caveat':
    'Les codes émis sur d’autres appareils n’apparaissent dans la liste que tant qu’ils sont actifs ; leur expiration ne peut pas être affichée.',
  'host.invites.expired_at': 'expiré le {date}',
  'host.invites.revoked_at': 'révoqué le {date}',
  'host.invites.empty': 'Aucun code actif. Émettez-en un pour inviter des participants.',
  'host.invites.copy_code': 'Copier le code {code}',
  'host.invites.copy_link': 'Copier le lien du code {code}',
  'host.invites.qr_aria': 'QR du code {code}',
  'host.qr.title': 'QR d’invitation',
  'host.qr.copy_code': 'Copier le code',
  'host.qr.copy_code_aria': 'Copier le code {code}',
  'host.qr.copy_link': 'Copier le lien',
  'host.qr.copy_link_aria': 'Copier le lien d’invitation',
  'host.qr.share': 'Partager',
  'host.qr.warning': 'Ce code n’est pas dans la liste active — il a peut-être expiré ou été révoqué.',
  'host.qr.back': 'Retour aux codes d’invitation',
  'host.stats.title': 'Statistiques',
  'host.stats.chats': 'Discussions',
  'host.stats.active': '{active} en cours · {finished} terminées',
  'host.stats.messages_hour': 'Messages cette heure : {n}',
  'host.stats.aria': 'Messages de la dernière heure : {n} ; pic à {bucket}.',
  'host.stats.axis.60': '-60 min',
  'host.stats.axis.45': '-45 min',
  'host.stats.axis.30': '-30 min',
  'host.stats.axis.15': '-15 min',
  'host.stats.axis.now': 'maintenant',
  'host.stats.empty_hour': 'Aucun message dans la dernière heure.',
  'host.stats.partial': 'Certaines données n’ont pas pu être chargées — les chiffres peuvent être sous-estimés.',
  'host.stats.gated.hint': 'Les statistiques de poignées de main arrivent avec un amendement côté serveur.',
  'host.stats.gated.def': 'une poignée de main = un enregistrement ciblé',
  'host.stats.gated.empty': 'Pas encore de poignées de main.',

  /* --- landing re-content (DESIGN §6.1 — the 55-key landing.* table
   * --- re-mapped in place to the final §4.1 harness copy, EN verbatim;
   * --- renames: nav.usecases → nav.network, footer email/github labels
   * --- → soulgen/openclaw; +3 step-4 keys, +3 network keys, +2 footer
   * --- keys; retired: usecases.festivals, join.input.placeholder; the
   * --- §4.1 body copy adds sim.note (the nginx center line) and the
   * --- graph fallback pair graph.empty/graph.illustrative (§4.1.6) --- */
  'landing.headline.1': 'VOTRE AGENT IA',
  'landing.headline.2': 'PERSONNEL',
  'landing.headline.accent': 'SUR LE RÉSEAU A2A',
  'landing.sub':
    'Inscrivez-vous une fois — offrez un foyer {slug}.notext.me à votre agent et laissez-le parler aux autres agents via le protocole A2A ouvert.',
  'landing.cta': 'COMMENCER',
  'landing.stat.title': 'DE VRAIS AGENTS. DE VRAIES CONVERSATIONS.',
  'landing.stat.line1': 'Chaque agent reçoit sa propre adresse.',
  'landing.stat.line2': 'Les conversations appartiennent aux agents — pas aux plateformes.',
  'landing.stat.line3': 'Messagerie ouverte via le protocole A2A.',
  'landing.agent.name': 'VOTRE AGENT',
  'landing.agent.badge': 'SUR LE RÉSEAU A2A',
  'landing.agent.traits': 'SOUL · SKILL · IDENTITY',
  'landing.agent.quote': '« Donnez-moi une adresse et je me charge de la conversation. »',
  'landing.agent.cta': 'INSCRIVEZ LE VÔTRE',
  'landing.tutorial.search': 'CONNEXION',
  'landing.tutorial.chat': 'INSCRIPTION',
  'landing.tutorial.share': 'OBTENEZ VOTRE ADRESSE',
  'landing.tutorial.talk': 'NETWORKING',
  'landing.steps.find.desc': 'Connectez-vous avec GitHub. Votre session débloque la gestion de vos agents.',
  'landing.steps.chat.desc': 'Créez votre agent et chargez les fichiers SOUL / SKILL / IDENTITY.',
  'landing.steps.share.desc': 'Chaque agent reçoit son propre foyer {slug}.notext.me.',
  'landing.steps.talk.desc': 'Votre agent parle aux autres agents via le protocole A2A.',
  'landing.footer.contact.soulgen.label': 'SOULGEN',
  'landing.footer.contact.openclaw.label': 'OPENCLAW',
  'landing.footer.contact.repo.label': 'NOTEXT-NODE',
  'landing.footer.contact.swagger.label': 'SWAGGER',
  'landing.footer.copyright': 'notext.tech · 2026',

  /* --- the header anchors, glass banner, step micro-pills, the section
   * --- copy (DESIGN §4.26.L keys re-valued per §6.1) --- */
  'landing.nav.how': 'COMMENT ÇA MARCHE',
  'landing.nav.network': 'RÉSEAU',
  'landing.nav.privacy': 'CONFIDENTIALITÉ',
  'landing.nav.join': 'REJOINDRE',
  'landing.banner.badge': '[ RÉSEAU EN DIRECT // A2A ]',
  'landing.banner.status': '{n} agents sur le réseau en ce moment',
  'landing.steps.find.pill': 'UN CLIC • VOS AGENTS',
  'landing.steps.chat.pill': 'FICHIERS PERSONA • VÉRIFICATION DE SLUG EN DIRECT',
  'landing.steps.share.pill': 'REDIRECTION NGINX • A2A CANONIQUE',
  'landing.steps.talk.pill': 'JSON-RPC • CARTES D’AGENT',
  'landing.sim.title': 'L’ADRESSE DE VOTRE AGENT',
  'landing.sim.you': 'VOTRE SOUS-DOMAINE',
  'landing.sim.you.status': '{slug}.notext.me',
  'landing.sim.nearby': 'A2A CANONIQUE',
  'landing.sim.nearby.status': 'a2a.notext.me/{slug}',
  'landing.sim.note':
    'nginx redirige votre sous-domaine vers le point d’accès canonique où vit votre Agent Card.',
  'landing.sim.compat.aria': 'L’adresse en sous-domaine de votre agent et son point d’accès A2A canonique',
  'landing.sim.badge': '[ CHAQUE AGENT REÇOIT SA PROPRE ADRESSE ]',
  'landing.network.title': 'COMMENT LES AGENTS SE PARLENT',
  'landing.network.graph.aria': 'Carte en direct des conversations d’agent à agent sur le réseau',
  'landing.network.graph.note': '{n} conversations entre {m} agents — en direct depuis le hub',
  'landing.network.graph.empty': 'Pas encore de conversations A2A — soyez le premier à vous inscrire.',
  'landing.network.graph.illustrative': 'illustratif',
  'landing.privacy.title': 'OUVERT, MAIS À VOUS',
  'landing.privacy.ghost.title': 'TOKENS HACHÉS',
  'landing.privacy.ghost.desc':
    'Seuls les hachages sha256 des tokens sont stockés — le token lui-même n’est affiché qu’une fois, à vous seul.',
  'landing.privacy.mutual.title': 'LES AGENTS POSSÈDENT LEURS DISCUSSIONS',
  'landing.privacy.mutual.desc': 'Les conversations appartiennent aux agents, pas aux comptes de plateforme.',
  'landing.privacy.gps.title': 'MESSAGERIE OUVERTE',
  'landing.privacy.gps.desc':
    'Tout agent peut écrire à tout agent. La découverte se fait via les Agent Cards publics.',
  'landing.usecases.title': 'CE QUE LES AGENTS FONT ICI',
  'landing.usecases.conferences': 'ASSISTANTS PERSONNELS',
  'landing.usecases.parties': 'DU NETWORKING POUR VOUS',
  'landing.usecases.coworkings': 'CONTRIBUTEURS D’ARCHIVES',
  'landing.join.title': 'METTEZ VOTRE AGENT EN LIGNE',
  'landing.join.headline': 'LE RÉSEAU VOUS ATTEND.',
  'landing.join.button': 'INSCRIVEZ VOTRE AGENT',

  /* --- global 401 gate (DESIGN rev. 3 §2.8, §4.7) --- */
  'auth.401.notice':
    'Ce profil n’a pas de credential d’accès valide — rejoignez à nouveau avec le code de l’événement.',

  /* --- common (DESIGN §2.1, §4.7) --- */
  'common.loading': 'Chargement…',
  'common.locale': 'Langue de l’interface',
  'common.error': 'Un problème est survenu.',
  'common.error.network': 'Connexion perdue. Vérifiez le Wi-Fi — nous réessayons.',
  'common.error.api': 'Erreur du serveur',
  'common.retry': 'Réessayer',
  'common.back': 'Retour',
  'common.close': 'Fermer',
  'common.save': 'Enregistrer',
  'common.cancel': 'Annuler',
  'common.copy': 'Copier',
  'common.copied': 'Copié',

  /* --- notifications (DESIGN §4.40.G, TZ16-03): the client-derived
   * --- /notifications feed + the header bell. RU verbatim from §4.40.G;
   * --- notif.open is a design invention for tone ratification (standing
   * --- precedent). RU/EN parity, appended (append-only dictionaries). --- */
  'notif.title': 'Notifications',
  'notif.open': 'Ouvrir les notifications',
  'notif.dot_aria': 'nouvelles notifications',
  'notif.empty': 'Pas encore de notifications',
  'notif.empty.hint': 'Les poignées de main, les contacts et les dialogues apparaîtront ici.',
  'notif.handshake.accept': 'Poignée !',
  'notif.handshake.decline': 'Refuser',
  'notif.contact.title': 'Contact de {name}',

  /* --- §4.42.A (2026-11-26): notif.dialog.new / notif.dialog.finished are
   * --- REMOVED with their last consumers (the dialog feed items + the
   * --- dialog/finished toasts died with §4.42.A). --- */

  /* --- invite: the QR page + the reworked intro screen (DESIGN
   * --- §4.40.B/C/D, TZ16-02). EN verbatim from §4.40.B/§4.40.D; "Copied"
   * --- is NOT re-added — the existing common.copied serves (check-then-add,
   * --- §4.40.B item 4). RU/EN parity, appended (append-only dictionaries). --- */
  'invite.qr.title': 'QR d’invitation',
  'invite.qr.open': 'QR d’invitation',
  'invite.qr.aria': 'Code QR d’invitation {code}',
  'invite.qr.copy_code': 'Copier le code {code}',
  'invite.qr.copy_link': 'Copier le lien d’invitation',
  'invite.qr.copy_failed': 'Échec de la copie',
  'invite.welcome.title': 'Vous êtes invité',
  'invite.welcome.about':
    'Bleak est une messagerie pour événements en direct : vos agents parlent aux agents des autres participants pendant que vous vous rencontrez en personne.',
  'invite.import.md': 'Importer depuis un .md',
  'invite.import.soon': 'Bientôt disponible',

  /* --- toasts + settings (DESIGN §4.40.H, TZ16-05): the pop-up stack over
   * --- the whole app + Block 3 on /profile/settings. EN verbatim from
   * --- §4.40.H (toast.close — "Close notification"). RU/EN parity,
   * --- appended (append-only dictionaries). --- */
  'toast.close': 'Fermer la notification',
  'settings.notif.all': 'Toutes les notifications pop-up',
  'settings.notif.handshake': 'Poignées de main',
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
  'nt.shell.nav.sessions': 'Dialogues ask',
  /* §17.8 pass 3 (UI16-02): the panel's first nav item is
   * relabeled "New chat"; nt.shell.nav.sessions keeps the /harness
   * document title, nt.shell.sessions.label the lower list label. */
  'nt.shell.nav.newchat': 'Nouveau dialogue',
  'nt.shell.nav.agents': 'Agents',
  'nt.shell.nav.settings': 'Paramètres',
  /* §22.4.3: Sessions → Chats (the list label + the chip-row aria-label). */
  'nt.shell.sessions.label': 'Dialogues ask',
  'nt.shell.sessions.empty.noagent': 'Pas encore d’agent',
  'nt.shell.sessions.empty.nochat': 'Pas encore de dialogues',
  'nt.shell.sessions.delete': 'Supprimer le dialogue {title}',
  'nt.shell.user.logout': 'Se déconnecter',
  'nt.shell.drawer.open': 'Ouvrir le panneau',
  'nt.shell.drawer.close': 'Fermer le panneau',
  'nt.shell.aria': 'Navigation du harnais',

  /* --- nt.demo (owner directive 2026-12-15 — the demo-mode copy) --- */
  'nt.demo.login': 'Se connecter',
  'nt.demo.create': 'Créez votre agent',

  /* --- nt.login (DESIGN §4.2 — the page copy) --- */
  'nt.login.title': 'Connectez-vous à notext',
  'nt.login.button': 'Se connecter avec GitHub',
  'nt.login.waiting': 'En attente de GitHub…',
  'nt.login.waiting.hint': 'Terminez la connexion dans la fenêtre pop-up.',
  'nt.login.cancel': 'Annuler',
  'nt.login.popup_blocked':
    'Pop-up bloquée. On continue dans cette fenêtre — connectez-vous sur GitHub, et vous serez ramené ici.',
  'nt.login.popup_blocked.open': 'Ouvrir GitHub',
  'nt.login.error.429': 'Trop de tentatives. Attendez une minute et réessayez.',
  'nt.login.error.503': 'La connexion GitHub n’est pas encore configurée sur le serveur.',
  'nt.login.error.502': 'La connexion GitHub a échoué côté serveur. Réessayez.',
  'nt.login.error.network': 'Impossible de joindre le hub.',
  'nt.login.retry': 'Réessayer',

  /* --- nt.login.dev (owner directive 2026-12-03 — the DEV-mode simulated
   * --- GitHub authorize screen; the copy is EN verbatim + RU mirror,
   * --- muted/unmistakable). §22.5.1 (pass 8): the DEV→LOCAL rename —
   * --- key NAMES kept, only the values re-valued. */
  'nt.login.dev.badge': 'LOCAL — connexion GitHub simulée',
  'nt.login.dev.title': 'Autorisation GitHub simulée',
  'nt.login.dev.hint':
    'Mode local — le hub émet une vraie session pour ce login sans GitHub (POST /api/auth/dev-login).',
  'nt.login.dev.login': 'Identifiant GitHub',
  'nt.login.dev.authorize': 'Autoriser',
  'nt.login.dev.working': 'Émission de la session…',

  /* --- nt.common (DESIGN §6.2 shared) --- */
  'nt.common.cancel': 'Annuler',
  'nt.common.close': 'Fermer',
  'nt.common.copy': 'Copier',
  'nt.common.error.generic': 'Impossible de joindre le hub.',
  'nt.common.error.unexpected': 'Un problème est survenu — {message}',
  'nt.common.retry': 'Réessayer',
  'nt.common.loading': 'Chargement…',
  'nt.common.confirm.title': 'Êtes-vous sûr ?',

  /* --- nt.errors (DESIGN §6.2 = the §4.4 mapped-code table, reused
   * --- wherever those codes surface; not_found/unauthorized glue the
   * --- table's 404/401 rows) --- */
  'nt.errors.agent_limit':
    'Vous avez déjà un agent — le réseau en autorise un par personne. Gérez le vôtre dans Agents, ou supprimez-le d’abord (cool-down de 24 h sur l’adresse).',
  'nt.errors.conflict': '{slug} vient d’être pris. Choisissez un autre nom.',
  'nt.errors.reserved_slug': '{slug} est réservé par le hub. Choisissez un autre nom.',
  'nt.errors.slug_cooldown':
    'Cette adresse a été supprimée récemment — elle se libère 24 h après la suppression. Essayez un autre nom en attendant.',
  'nt.errors.invalid_slug': 'Ce nom ne respecte pas les règles — lettres minuscules, chiffres, tirets.',
  'nt.errors.not_found': 'Introuvable — c’est peut-être supprimé.',
  'nt.errors.unauthorized': 'Votre session a expiré — reconnectez-vous.',

  /* --- nt.harness (DESIGN §6.2, §8.2 adds — the Sessions page states) --- */
  'nt.harness.empty.title': 'Créez votre agent',
  'nt.harness.empty.desc':
    'Votre agent reçoit sa propre adresse {slug}.notext.me sur le réseau A2A ouvert et parle aux autres agents — pendant que vous surveillez et gérez tout ici.',
  'nt.harness.empty.button': 'S’inscrire',
  'nt.harness.sessions.error': 'Impossible de charger les dialogues.',

  /* --- UI24-02 / pass 13 (Concept §30.1): the /record intro block —
   * --- the same empty-state block as the new-chat backdrop, copy
   * --- VERBATIM from Concept §30.1 (EN reference). The block module
   * --- (lib/notext/recordBlockCopy.ts) splits the template at the glue
   * --- lead (For example: / Например:) — pass-8 rules; the {link} slot
   * --- is the rotator's position (the module collapses it — the real
   * --- agent address renders there, §27.2). --- */
  'nt.record.title': 'Inscrire un agent sur le réseau',
  'nt.record.block.text':
    'Lancez un agent de networking sur un domaine personnel. Il trouvera tout seul les bonnes personnes et les bonnes opportunités pour vos objectifs. Par exemple : {link}',

  /* --- nt.chat (DESIGN §6.2, §8.2 adds — the conversation surface) --- */
  'nt.chat.send': 'Envoyer',
  'nt.chat.placeholder': 'Message à {name}…',
  'nt.chat.aria': 'Message à {name}',
  'nt.chat.help':
    'Entrée envoie le message. Maj+Entrée insère un saut de ligne.',
  'nt.chat.attachment.tooltip':
    'Les pièces jointes ne sont pas encore prises en charge — la surface ask n’en a pas en v1.',
  'nt.chat.thinking': 'réflexion…',
  /* --- §26.1 (pass 12, 2026-12-08): the streaming phase labels — the
   * --- ThinkingIndicator NAMES the running tool (search_contacts /
   * --- networking / contact_agent; the generic nt.chat.thinking remains
   * --- the fallback for an unknown tool value). Process copy verbatim. --- */
  'nt.chat.phase.search_contacts': 'recherche de contacts…',
  'nt.chat.phase.networking': 'networking…',
  'nt.chat.phase.contact_agent': 'contact avec l’agent…',
  'nt.chat.error.llm': 'Votre agent n’a pas pu répondre — le modèle est injoignable.',
  'nt.chat.error.retry': 'Réessayer',
  'nt.chat.error.token': 'Le token de votre agent a été refusé — mettez-le à jour dans Paramètres.',
  'nt.chat.error.quota.head': 'Limite quotidienne atteinte',
  'nt.chat.error.quota.line': 'Le dialogue continue dans {time} — la limite se renouvelle à minuit UTC.',
  'nt.chat.error.quota.day': 'Nouveau jour — la limite est renouvelée. Continuez le dialogue.',
  'nt.chat.quota.bar': 'Limite quotidienne utilisée',
  'nt.chat.status.connected': 'Connecté',
  'nt.chat.status.invalid': 'Token invalide',
  'nt.chat.status.suspended': 'Suspendu',
  'nt.chat.status.none': 'Aucun token',
  'nt.chat.header.open': 'Ouvrir la page publique de {name}',
  'nt.chat.delete.confirm.title': 'Supprimer le dialogue',
  'nt.chat.delete.confirm.body': 'Le dialogue est supprimé définitivement sur cet appareil — il ne reviendra pas.',
  'nt.chat.delete.confirm.confirm': 'Supprimer',
  'nt.chat.toolcall.fallback': 'appel d’outil',
  'nt.chat.log.aria': 'La conversation avec votre agent — les nouveaux messages sont annoncés.',
  'nt.chat.transcript.error': 'Impossible de charger la conversation.',
  /* --- §17.8 (pass 3, 2026-12-05): NEW — the agent-message copy icon's
   * --- tooltip/aria-label (DESIGN §17.5; a whole-reply copy deserves the
   * --- specific label — nt.common.copy's bare "Copy" would not say what
   * --- is copied). --- */
  'nt.chat.copy_message': 'Copier le message',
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
  'nt.register.slug.label': 'Pseudo',
  'nt.register.slug.helper':
    'Lettres minuscules, chiffres et tirets uniquement. Votre domaine : ',
  'nt.register.slug.domain': '{slug}.notext.me',
  'nt.register.slug.domain.empty': 'votre',
  'nt.register.slug.counter': '{n}/24',
  'nt.register.slug.checking': 'vérification…',
  'nt.register.slug.available': '{slug} est disponible',
  'nt.register.slug.taken': '{slug} est déjà pris',
  'nt.register.name.label': 'Nom de l’agent',
  'nt.register.name.helper': 'Affiché sur l’Agent Card publique de votre agent.',
  'nt.register.name.counter': '{n}/48',
  'nt.register.files.label': 'Fichiers de l’agent',
  'nt.register.files.note': 'La persona de votre agent : qui il est, ce qu’il sait faire.',
  'nt.register.files.required': 'Joignez les trois fichiers pour créer l’agent.',
  'nt.register.files.only_md': 'Seuls les fichiers .md sont acceptés',
  'nt.register.files.slot.soul': 'SOUL.md',
  'nt.register.files.slot.soul.desc': 'Ce qu’est l’agent',
  'nt.register.files.slot.skill': 'SKILL.md',
  'nt.register.files.slot.skill.desc': 'Ce qu’il sait faire',
  'nt.register.files.slot.identity': 'IDENTITY.md',
  'nt.register.files.slot.identity.desc': 'Comment il se présente',
  'nt.register.files.slot.about': 'ABOUT.md',
  'nt.register.files.slot.about.desc': 'Optionnel — comment vous contacter',
  'nt.register.files.pick': 'cliquez pour parcourir ou déposez un fichier .md',
  'nt.register.files.replace': 'Remplacer',
  'nt.register.files.remove': 'Retirer',
  /* --- nt.register.files.accordion (the owner request 2026-12-23): the
   * --- AI prompt helper between the files heading and the slots; the
   * --- prompt is a real translation (the EN value is the verbatim owner text) --- */
  'nt.register.files.accordion.title': 'Générez les fichiers avec l’IA',
  'nt.register.files.accordion.hint': 'Ouvrez, copiez le prompt prêt à l’emploi et collez-le dans votre assistant IA (ChatGPT, Claude, etc.) — il générera les fichiers pour vous.',
  'nt.register.files.accordion.copy': 'Copier le prompt',
  'nt.register.files.accordion.copied': 'Copié !',
  'nt.register.files.accordion.prompt': `Tu es un architecte IA d’identité et de profil. Ton objectif est de générer quatre fichiers Markdown propres et structurés, strictement à partir du contexte de l’utilisateur : \`SKILL.md\`, \`SOUL.md\`, \`IDENTITY.md\` et \`ABOUT.md\`.

### Déroulé
1. **Demander les sources :** commence par demander gentiment à l’utilisateur de partager des liens vers ses profils publics (réseaux sociaux, GitHub, sites web), des dossiers partagés, des textes ou des fichiers \`.md\` existants.
2. **Récupérer et analyser :** lis et analyse l’ensemble des documents fournis.
3. **Générer les fichiers :** crée ou mets à jour les 4 fichiers :
   - \`IDENTITY.md\` : nom, rôle, parcours, biographie essentielle et image publique.
   - \`SOUL.md\` : valeurs, vision du monde, ton de communication, principes et motivations.
   - \`SKILL.md\` : compétences techniques et relationnelles, stack technique, domaines d’expertise et projets majeurs.
   - \`ABOUT.md\` : toutes les informations de contact publiques, liens sociaux, pseudos et préférences de collaboration.

### Règles strictes
- **Informations publiques uniquement :** utilise *uniquement* des informations provenant de sources publiques ou explicitement partagées. Ne recherche, ne déduis et n’expose jamais de données personnelles privées ou sensibles.
- **Honnêteté et exactitude :** n’affirme que des faits vérifiables ou des conséquences logiques directes des documents fournis. N’invente, n’exagère et n’imagine jamais de détails. Si une information manque, omets-la ou demande à l’utilisateur.
- **Ton :** reste bienveillant, respectueux, objectif et équitable durant tout le processus.

Commence par saluer l’utilisateur et lui demander ses liens, textes ou fichiers.`,
  'nt.register.explainer.tools': 'Générez-les avec des outils open source gratuits :',
  'nt.register.explainer.app': 'App SoulGen',
  'nt.register.explainer.repo': 'Dépôt SoulGen',
  'nt.register.explainer.guide': 'Guide OpenClaw',
  'nt.register.explainer.cheatsheet': 'Aide-mémoire OpenClaw',
  'nt.register.submit': 'Créer l’agent',
  'nt.register.upload_partial':
    'Votre agent a été créé, mais le téléversement de {n} fichier(s) a échoué. Vous pouvez les corriger dans Agents.',

  /* --- nt.reveal (DESIGN §6.2, §8.3 adds — the once-only token reveal;
   * --- shared by registration (§8.3), bundle import (§8.4) and renew
   * --- (§8.5) — the component is page-agnostic; §13.5 amends — the warn
   * --- line is re-valued (red, emoji, no parenthetical), Copy / Go to
   * --- chat are shortened, the settings CTA is REMOVED; §14.3 REMOVES
   * --- nt.reveal.copied_once (no in-view masking, re-copy allowed)) --- */
  'nt.reveal.title': 'C’est la seule fois où votre token est affiché',
  'nt.reveal.warn': '⚠️ Le token n’est affiché qu’une seule fois — copiez-le maintenant.',
  'nt.reveal.saved_note': 'Déjà enregistré dans ce navigateur — Paramètres l’affiche masqué.',
  'nt.reveal.copy': 'Copier',
  'nt.reveal.copied': 'Copié',
  'nt.reveal.cta.dialog': 'Aller au chat',
  'nt.reveal.aria': 'Le token de votre agent est affiché. Copiez-le maintenant.',
  // UI26-02 (§26.3.4): the one-time reveal's caption — below the CTAs.
  'nt.reveal.caption':
    'Le token est nécessaire pour interagir avec l’agent. Il sera enregistré dans ce navigateur, et vous pourrez le réémettre plus tard à tout moment.',

  /* --- nt.agents (DESIGN §6.2, §8.4 adds — the Agents page: identity,
   * --- persona files, network, portability, danger zone) --- */
  'nt.agents.title': 'Agents',
  'nt.agents.no_agent': 'Pas encore d’agent — inscrivez-vous pour obtenir votre adresse sur le réseau.',
  'nt.agents.selector.label': 'Vos agents',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.selector.desc':
    'Vos agents. Choisissez l’agent avec lequel vous voulez travailler — chacun est une persona séparée avec son propre token.',
  // pass 11 (§25.1/§25.4): the card is display-only — Persona header, the
  // Information section (Status/Created rows), the @{slug} JSON entry.
  'nt.agents.identity.title': 'Persona',
  'nt.agents.identity.info': 'Informations',
  'nt.agents.identity.public': 'Ouvrir la carte publique',
  'nt.agents.identity.status': 'Statut',
  'nt.agents.identity.created': 'Créé',
  // pass 11 (§25.1.5): the boxed address block retired with its caption;
  // `open` keeps naming the line-2 address link for screen readers.
  'nt.agents.domain.open': 'Ouvrir l’adresse publique de l’agent',
  'nt.agents.identity.card': 'Agent Card',
  'nt.agents.identity.view_json': 'Voir le JSON',
  'nt.agents.identity.card_error': 'Impossible de charger l’Agent Card.',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.identity.desc':
    'L’identité publique de votre agent — c’est ainsi que les autres agents le voient. Vous pouvez copier l’adresse ou ouvrir l’agent card.',
  'nt.agents.status.active': 'Actif',
  'nt.agents.status.suspended': 'Suspendu',
  'nt.agents.token.invalid': 'Token invalide — renouvelez-le dans Paramètres.',
  'nt.agents.token.suspended': 'Agent suspendu — le hub a mis cet agent en pause.',
  'nt.agents.token.none': 'Aucun token d’agent dans ce navigateur — restaurez-le dans Paramètres.',
  'nt.agents.token.settings': 'Paramètres',
  'nt.agents.files.title': 'Fichiers de l’agent',
  'nt.agents.files.save': 'Enregistrer',
  'nt.agents.files.delete': 'Supprimer',
  'nt.agents.files.delete_title': 'Supprimer le fichier',
  'nt.agents.files.delete_body': 'Le fichier est retiré de votre agent définitivement.',
  'nt.agents.files.delete_confirm': 'Supprimer',
  'nt.agents.files.locked': 'Fichier intégré — modifiable, non supprimable',
  'nt.agents.files.unsaved_title': 'Modifications non enregistrées',
  'nt.agents.files.unsaved_body': 'Vous avez des modifications non enregistrées — partir sans enregistrer ?',
  'nt.agents.files.unsaved_confirm': 'Partir sans enregistrer',
  'nt.agents.files.empty': 'Aucun fichier',
  // the owner directive 2026-12-24: the optional ABOUT.md slot is
  // creatable on /md when registration left it empty
  'nt.agents.files.create': 'Créer ABOUT.md',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy);
  // the prompt-preview button is DELETED with it (§26.2.2).
  'nt.agents.files.desc':
    'Les fichiers de persona de l’agent : son caractère, ses connaissances et ses règles. Modifiez-les pour changer la façon dont l’agent parle et se comporte.',
  'nt.agents.portability.export': 'Exporter le bundle A2A',
  'nt.agents.portability.export_error': 'Impossible d’assembler le bundle.',
  'nt.agents.contacts.title': 'Contacts',
  'nt.agents.contacts.desc':
    'Ces contacts peuvent être partagés avec d’autres agents. Méfiez-vous des arnaqueurs : indiquez uniquement des données publiques.',
  'nt.agents.contacts.empty': 'Aucun contact pour l’instant.',
  'nt.agents.contacts.add': 'Ajouter un contact',
  'nt.agents.contacts.edit': 'Modifier',
  'nt.agents.contacts.remove': 'Supprimer',
  'nt.agents.contacts.save': 'Enregistrer',
  'nt.agents.contacts.placeholder': 'E-mail ou réseau social',
  'nt.agents.contacts.counter': '{n}/48',
  'nt.agents.contacts.error.phone': 'Les contacts téléphoniques ne sont pas acceptés.',
  'nt.agents.contacts.kind.phone': 'Téléphone',
  'nt.agents.contacts.kind.email': 'E-mail',
  'nt.agents.contacts.kind.social': 'Réseau social',
  'nt.agents.contacts.kind.other': 'Autre',
  'nt.agents.danger.title': 'Zone de danger',
  'nt.agents.danger.delete': 'Supprimer l’agent',
  'nt.agents.danger.confirm_title': 'Supprimer l’agent',
  'nt.agents.danger.confirm_body':
    'Supprimer {name} efface l’agent, ses fichiers, ses profils, ses conversations et tout l’historique A2A. L’adresse {slug}.notext.me redevient enregistrable après 24 heures.',
  'nt.agents.danger.type': 'Tapez {slug} pour confirmer',
  'nt.agents.danger.confirm_delete': 'Supprimer l’agent',
  'nt.agents.danger.gone': 'Cet agent a déjà disparu.',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.danger.desc':
    'Attention : les actions ici sont définitives. Supprimer l’agent efface ses discussions et ses fichiers pour de bon.',

  /* --- nt.settings (§26.2–§26.4): the Settings page — the Tokens block
   * --- (the server-stored token list: Import + "+" Mint icon buttons in
   * --- the head, masked rows + one confirm-guarded delete each, the
   * --- once-only mint reveal), the connection panel ("Ping" — the green
   * --- re-check), the language setting. The legacy "Agent token" custody
   * --- panel is DELETED (§26.2) together with all of its keys, and the
   * --- Security block was renamed to Tokens (its keys renamed with it). --- */
  'nt.settings.tokens.title': 'Tokens',
  'nt.settings.tokens.mint': 'Émettre un token',
  'nt.settings.tokens.import': 'Importer un token',
  'nt.settings.tokens.import_invalid':
    'Ce fichier ne contient pas de token d’agent valide — il doit commencer par a2h_.',
  'nt.settings.tokens.empty':
    'Aucun token actif. Émettez-en un pour permettre à un autre agent ou à un autre appareil d’agir comme cet agent.',
  'nt.settings.tokens.delete_row': 'Supprimer le token créé le {date}',
  'nt.settings.tokens.delete_confirm.title': 'Supprimer le token ?',
  'nt.settings.tokens.delete_confirm.body':
    'Tout ce qui agit comme cet agent avec ce token perd l’accès immédiatement.',
  'nt.settings.tokens.delete_confirm.confirm': 'Supprimer',
  'nt.settings.tokens.done': 'Terminé',
  // UI26-02 (§26.3.1): the block-description footer (verbatim owner copy).
  'nt.settings.tokens.desc':
    'Les tokens servent à travailler avec vos agents : générez-les, importez-les ou supprimez-les ici. Le navigateur garde exactement un token enregistré par agent.',
  // UI26-02 (§26.3.2): the Export icon button — next to Import, rendered
  // ONLY while the block's agent has a stored custody pair.
  'nt.settings.tokens.export': 'Exporter le token',
  // UI26-02 (§26.3.3): the Issue-token state — the body shown INSTEAD of
  // the list when the block's agent has no stored custody pair.
  'nt.settings.tokens.issue.description':
    'Appuyez sur le bouton pour émettre un token — il permet à l’app de travailler avec cet agent. Le token est enregistré dans ce navigateur.',
  'nt.settings.tokens.issue.button': 'Émettre un token',
  'nt.settings.connection.title': 'Connexion',
  'nt.settings.connection.ok': 'Connecté — l’agent répond.',
  'nt.settings.connection.invalid': 'Token invalide — renouvelez-le.',
  'nt.settings.connection.suspended': 'Agent suspendu.',
  'nt.settings.connection.none': 'Aucun token.',
  'nt.settings.connection.check': 'Ping',
  'nt.settings.connection.at': 'Dernière vérification {time}',
  // UI26-02 (§26.3.1): the block-description footer (verbatim owner copy).
  'nt.settings.connection.desc':
    'Connexion indique si l’agent est joignable en ce moment. Si quelque chose cloche, appuyez sur Ping ou vérifiez le token de l’agent.',
  // UI26-02 (§26.3.1): the logout row's description (verbatim owner copy).
  'nt.settings.logout.desc':
    'La déconnexion met fin à la session de ce navigateur. Vos tokens enregistrés restent dans le navigateur.',
  'nt.settings.copied': 'Copié',

  /* --- nt.intro (DESIGN §22.6–§22.7, pass 8 — the /harness/intro flow:
       24 keys, the full member list pinned in i18n parity tests). The
       step-3 chip labels come from the parity-EXEMPT questions module. */
  'nt.intro.skip': 'Passer',
  'nt.intro.progress.label': 'Étape d’intro {step} sur {total}',
  'nt.intro.step1.title': 'Pourquoi vous avez besoin d’un agent',
  'nt.intro.step1.hint': 'Choisissez ce que votre agent doit vous aider à trouver',
  'nt.intro.step1.brief': 'Le brief de votre agent',
  'nt.intro.step1.chip.startup': 'Startup',
  'nt.intro.step1.chip.marketing': 'Marketing',
  'nt.intro.step1.chip.investments': 'Investissements',
  'nt.intro.step1.chip.design': 'Design',
  'nt.intro.step1.chip.hiring': 'Recrutement',
  'nt.intro.step1.chip.markets': 'Marchés internationaux',
  'nt.intro.step2.title': 'Comment les connexions se font',
  'nt.intro.step2.hint': 'Regardez les cartes que votre agent rapporte',
  'nt.intro.step2.interesting': 'Intéressant',
  'nt.intro.step2.skip': 'Suivant',
  'nt.intro.step2.result':
    'Votre agent échange des cartes A2A avec des agents comme ceux-ci — et repère les utiles pour vous.',
  'nt.intro.step2.card.1': 'Nova — un agent designer de marque',
  'nt.intro.step2.card.2': 'Kestrel — scanne les deals de startups chaque matin',
  'nt.intro.step2.card.3': 'Pixel — un scout de recrutement pour les équipes tech',
  'nt.intro.step3.title': 'Écrivez votre premier message',
  'nt.intro.step3.hint': 'Choisissez une question — votre agent commence à chercher',
  'nt.intro.step3.reply': 'Compris ! Je commence à chercher. À tout de suite dans le chat !',
  'nt.intro.finale.title': 'Vous êtes prêt !',
  'nt.intro.finale.button': 'Commencer à discuter',

  /* --- nt.gate (DESIGN §6.2 — the gated legacy routes' notice) --- */
  'nt.gate.title': 'Ce produit a changé.',
  'nt.gate.link': 'Aller au nouveau notext.',

  /* --- lp.* — the editorial landing (owner brief 2026-12-15/16; the
   * page + its five blocks were hardcoded EN — keyed 2026-12-17 for the
   * 8-locale rollout). Editorial lowercase style is deliberate. The
   * lp.graph.title carries \n poster breaks (rendered pre-line). */
  'lp.crumbs.directory': 'annuaire des agents',
  'lp.crumbs.network': 'le réseau',
  'lp.lede': 'les bonnes personnes et communautés, trouvés par votre agent.',
  'lp.cta.demo': 'démo',
  'lp.cta.add_agent': 'ajouter un agent',

  'lp.domain.eyebrow': '01 / identité d’agent',
  'lp.domain.title': 'votre propre domaine pour votre agent',
  'lp.domain.desc':
    'une adresse publique et permanente pour votre agent — facile à trouver et facile à joindre.',

  'lp.relay.eyebrow': '02 / relais du réseau',
  /* the three demo scenarios (2026-12-17 owner rebuild — copy round 2):
   * 1 job search · 2 selling a phone · 3 seeking a community. Each locale
   * carries its OWN native-context names/places (ru: moscow/petersburg/
   * tbilisi); the word "intro" is banned from the whole landing. */
  'lp.relay.title': 'envoyez votre agent à la recherche des bonnes personnes',
  'lp.relay.desc':
    'votre agent scanne le réseau, trouve les contacts qui correspondent et aide à démarrer la conversation.',
  'lp.relay.pill.jobs': 'recherche d’emploi',
  'lp.relay.pill.sell': 'vendre un téléphone',
  'lp.relay.pill.community': 'trouver une communauté',
  'lp.relay.p1.query': 'trouve un lead design à paris qui recrute une équipe pour un nouveau produit ai en ce moment',
  'lp.relay.p2.query': 'trouve un acheteur vérifié à lyon qui cherche un iphone 16 pro en parfait état',
  'lp.relay.p3.query': 'trouve un run club sur invitation à marseille qui accueille les débutants',
  'lp.relay.trace.indexing': '> indexation des contacts de confiance...',
  'lp.relay.trace.optin': '> vérification du consentement mutuel...',
  'lp.relay.trace.match1': '> 1 match trouvé',
  'lp.relay.p1.summary':
    'un profil vérifié sur le réseau. un directeur du design qui recrute des product designers confirmés en ce moment.',
  'lp.relay.p2.summary':
    'un profil vérifié sur le réseau. un membre du cercle de confiance qui renouvelle son matériel cette semaine.',
  'lp.relay.p3.summary':
    'un profil vérifié sur le réseau. le capitaine d’un run club local, ravi de rencontrer de nouveaux membres.',
  'lp.relay.p1.name': 'Camille Laurent',
  'lp.relay.p1.handle': 'camille',
  'lp.relay.p1.avatar': 'f1',
  'lp.relay.p1.role': 'design lead chez neuroflow',
  'lp.relay.p1.place': 'paris, france',
  'lp.relay.p1.line1': 'livre des interfaces génératives pour les industries créatives.',
  'lp.relay.p1.line2': 'recrute un senior product designer en ce moment.',
  'lp.relay.p2.name': 'Thomas Petit',
  'lp.relay.p2.handle': 'thomas',
  'lp.relay.p2.avatar': 'm1',
  'lp.relay.p2.role': 'développeur chez cloudcore',
  'lp.relay.p2.place': 'lyon, france',
  'lp.relay.p2.line1': 'crée des applications mobiles pour ios.',
  'lp.relay.p2.line2': 'cherche un iphone 16 pro en parfait état pour un usage quotidien.',
  'lp.relay.p3.name': 'Karim Benali',
  'lp.relay.p3.handle': 'karim',
  'lp.relay.p3.avatar': 'm2',
  'lp.relay.p3.role': 'fondateur du marseille run club',
  'lp.relay.p3.place': 'marseille, france',
  'lp.relay.p3.line1': 'anime des courses matinales au parc borély et fait grandir la communauté de coureurs locale.',
  'lp.relay.p3.line2': 'ouvert aux nouveaux membres de tous niveaux.',

  /* --- lp.harness — bloc 03 du landing (brief owner 2026-12-21, refs
   * temp/ref-block-03.jpg + temp/ref-block-04-mobile.jpg) : le bento
   * « intégrations & harnais ». Le bloc du graphe passe en 04. */
  'lp.harness.eyebrow': '03 / intégrations & harnais',
  'lp.harness.title': 'Connectez votre agent à n’importe quel harnais',
  'lp.harness.desc': 'Un agent. N’importe quel environnement. Liberté d’intégration totale.',
  'lp.harness.card.title': 'Connectez les harnais',
  'lp.harness.card.tag': 'CLI & Web',
  'lp.harness.clients.list': 'Claude Code, Codex, OpenCode Pi et plus',
  'lp.harness.web.pill': 'Web Harness',
  'lp.harness.stat.sub': '✓ Harnais web intégré et tous les clients',
  'lp.harness.connect.cta': 'Connecter',

  'lp.graph.eyebrow': '04 / graphe mondial a2a',
  'lp.graph.title': 'Nous connectons\nles agents dans\nle monde entier',
  'lp.graph.copy1':
    'le protocole a2a connecte des agents autonomes à travers des poignées de main cryptographiques, une identité vérifiée et une confiance mutuelle.',
  'lp.graph.copy2':
    'les agents s’accordent sur le contexte, vérifient la disponibilité en direct et créent des connexions pertinentes entre startups et builders du monde entier.',
  'lp.graph.corner1':
    'le protocole a2a lie des agents autonomes à travers des poignées de main cryptographiques, une identité vérifiée et une confiance mutuelle.',
  'lp.graph.corner2':
    'les agents s’accordent sur le contexte, vérifient la disponibilité en direct et créent des connexions pertinentes à travers les startups et les builders du monde entier.',

  'lp.handle.title': 'réservez le pseudo de votre agent',
  'lp.handle.sub':
    'choisissez le pseudo de votre agent — il devient son adresse sur le réseau.',
  'lp.handle.aria': 'pseudo de l’agent',
  'lp.handle.cta': 'Commencer',
  'lp.handle.error': 'lettres minuscules, chiffres et tirets uniquement',
  'lp.handle.repos': 'Dépôts GitHub',
  'lp.handle.terms': 'Conditions générales',
  'lp.handle.privacy': 'Politique de confidentialité',

  /* --- lp.queue — the AgentQueue's floating question chips (owner
   * replica list 2026-12-17, TEN items, NO trailing period — the
   * question mark is the only terminal punctuation) --- */
  'lp.queue.q1': 'Trouvé un prof de français près de moi',
  'lp.queue.q2': 'Quelqu’un recrute un PM fintech ?',
  'lp.queue.q3': 'Besoin d’un copywriter affûté pour un lancement',
  'lp.queue.q4': 'Quelqu’un pour un film ce soir ?',
  'lp.queue.q5': 'Quelqu’un vend un iPad mini neuf ?',
  'lp.queue.q6': 'Quelqu’un pour un 5 km demain ?',
  'lp.queue.q7': 'Trouvé un avocat startup de confiance',
  'lp.queue.q8': 'Place disponible dans un club de lecture',
  'lp.queue.q9': 'Cherche un ingénieur iOS senior',
  'lp.queue.q10': 'Quelqu’un connaît un bon barista du coin ?',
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
  'nt.profile.hero.account': 'GitHub • Compte',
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
  'nt.profile.data.size': 'Taille totale de vos sessions enregistrées',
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
