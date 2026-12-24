import type { MessageKey } from './en';

/**
 * Spanish UI dictionary — neutral Spanish (tú) for the 8-locale rollout.
 * Translated from en.ts (the MessageKey source of truth); keys must match
 * en.ts exactly, in the same order (parity is CI-enforced, tests/i18n.test.ts).
 */
export const es: Record<MessageKey, string> = {
  /* --- shell / navigation (DESIGN §1.2 as amended by §4.41.B, §4.7) ---
   * §4.41.A/§4.41.G (TZ17-01): the Contacts tab's two nav keys are DEAD —
   * removed with the tab; §4.40.E kept nav.people inert (the §4.40.E
   * precedent — kept, unused). §4.41.B adds nav.notifications for the
   * icon-only Notifications tab. */
  'nav.room': 'Cerca',
  'nav.people': 'Personas',
  'nav.notifications': 'Notificaciones',
  'nav.chats': 'Chats',
  'nav.chats.dot_aria': 'chats nuevos',
  'nav.profile': 'Perfil',
  'nav.aria': 'Navegación principal',

  /* --- join (DESIGN §3.1, §4.7) --- */
  'join.title': 'Únete al evento',
  'join.subtitle': 'Ingresa el código de invitación de 6 dígitos del QR o la invitación.',
  'join.code.label': 'Código de invitación',
  'join.code.placeholder': '000000',
  'join.code.digit': 'dígito {n}',
  'join.enter': 'Entrar a la sala',
  'join.error.unknown': 'Código no encontrado — confírmalo con el anfitrión.',
  'join.code.malformed': 'El código debe tener 6 dígitos.',
  'join.scan.open': 'O escanea un código QR',
  'join.room.language': 'Idioma del agente: {language}',
  'join.room.members': 'Miembros: {n}',
  'join.create_persona': 'Crear perfil',
  'join.change_code': 'Cambiar código',
  'join.form.name': 'Nombre',
  'join.form.public_bio': 'Lo que verán los demás',
  'join.form.private_bio': 'Solo para tu agente',
  // §4.14.3 creation-form contact input (Concept §14.1.3): local-only
  // contact card — stored on the device after creation, shared only on
  // the share slide (never sent at creation).
  'join.form.contact': 'Tu contacto',
  // §24 item 10: the device-storage footer note removed from the chat
  // (the old `join.form.contact_hint` key is deleted from BOTH
  // dictionaries — RU/EN parity kept).
  // §4.16.2 creation wizard (Concept §22.3 item 2): the chat-style
  // auto-chat interview copy — the mascot asks every question in a bubble.
  'join.wizard.agent.name': 'Notext',
  'join.wizard.log': 'Entrevista de perfil',
  'join.wizard.intro.title': '¡Hola! Soy Notext.',
  // §24 item 6: calm and friendly — the agent explains its role (the
  // necessary context) and prepares the user for a simple dialog.
  'join.wizard.intro.line':
    'Soy tu agente — te presentaré en la sala y hablaré con otros asistentes por ti. Iremos por unas preguntas cortas, sin prisa — salta lo opcional.',
  'join.wizard.intro.start': 'Empezar',
  'join.wizard.name.question': '¿Cómo te llamamos?',
  'join.wizard.name.answer': '¡Mucho gusto, {name}!',
  'join.wizard.public.question': 'Unas palabras sobre ti — otros asistentes lo verán.',
  'join.wizard.private.question': 'Ahora algo privado — solo para tu agente.',
  'join.wizard.contact.question': '¿Quieres dejar un contacto? Elige cuál.',
  'join.wizard.contact.skip': 'Omitir',
  'join.wizard.contact.phone': 'Teléfono',
  'join.wizard.contact.email': 'Correo',
  // §23.2 5.4: instead of a "Messenger" kind — a nickname field with the
  // suggested prefixes (tg:@ / signal:@ / inst:@), appendable.
  'join.wizard.contact.nickname': 'Alias',
  'join.wizard.contact.enter': 'Ingresa tu {kind}.',
  'join.wizard.interests.question': '¿Qué te interesa? Elige un tema.',
  'join.wizard.interests.pick_question': '¿Qué te gusta de {group}? Elige todos los que quieras.',
  // §23.2 5.7: a finished theme returns to the theme badges until "Ready".
  'join.wizard.interests.done': 'Listo con el tema',
  'join.wizard.interests.skip': 'Omitir',
  'join.wizard.themes.ready': 'Listo',
  // §23.2 5.1: send happens on Enter or the button right of the input
  // (iOS Messages style); each input carries a current/max counter.
  'join.wizard.send': 'Enviar',
  'join.wizard.counter': '{n}/{max}',
  // §24 item 8: the quick-clear "x" in the input pill.
  'join.wizard.clear': 'Limpiar',
  // §23.2 5.3: a placeholder example for every input case.
  'join.wizard.placeholder.name': 'ej. Ana',
  'join.wizard.placeholder.public': 'Soy dev backend',
  'join.wizard.placeholder.private': 'Busco equipo para un hackatón',
  'join.wizard.placeholder.contact_value': '+1 555 010 1234',
  'join.wizard.placeholder.contact_nick': 'ej. durov',
  'join.wizard.creating': 'Creando tu perfil…',
  'join.error.name_taken': 'Ese nombre ya está ocupado en la sala.',
  'join.error.gone': 'Este evento ya no está disponible.',
  'join.error.name_required': 'Ingresa tu nombre.',
  // Return-to-event screen (Concept §10.1.1, DESIGN §4.11.1 — amends §4.7):
  // picking a saved persona enters its room with the stored token —
  // identity restore, no re-creation.
  'join.import.title': 'Volver al evento',
  'join.import.subtitle': 'Perfiles creados en este teléfono.',
  'join.import.return': 'Volver',
  'join.import.empty': 'Todavía no hay perfiles guardados en este dispositivo.',
  'join.import.saved_at': 'Guardado {date}',
  'join.import.row_aria': 'Volver al perfil {name}',
  'join.import.dead':
    'Este perfil ya no existe en el servidor. La entrada sigue en la lista, pero no puedes volver a él.',
  'join.error.invite': 'El código de invitación no es válido o expiró.',

  /* --- camera scanner (DESIGN §3.8, §4.7) --- */
  'scan.title': 'Escanear código QR',
  'scan.close': 'Cerrar escáner',
  'scan.hint.join': 'Apunta la cámara al QR de invitación',
  'scan.hint.person': 'Apunta la cámara al QR de la tarjeta de un asistente',
  'scan.permission.intro': 'La cámara necesita tu permiso para escanear.',
  'scan.turn_on': 'Activar cámara',
  'scan.permission.denied':
    'Acceso a la cámara denegado. Actívalo en la configuración del navegador — o ingresa el código manualmente.',
  'scan.try_again': 'Intentar de nuevo',
  'scan.no_camera': 'No hay cámara disponible en este dispositivo.',
  'scan.insecure': 'Abre el sitio por HTTPS para activar la cámara.',
  'scan.fallback.enter_code': 'Ingresar código manualmente',
  'scan.fallback.find_list': 'Buscar en la lista',
  'scan.again': 'Escanear de nuevo',
  'scan.invalid_qr': 'Este no es un código QR de Notext.',
  'scan.code_used': 'Código ya usado — pídele que actualice el QR de su tarjeta.',
  'scan.own_qr': 'Ese es tu propio QR — muéstraselo a otra persona.',
  'scan.foreign_persona': 'Este perfil es de otro evento.',
  'scan.confirm.title': '¿Enviar saludos mutuos y activar los agentes?',
  'scan.confirm.cta': 'Intercambiar saludos',
  'scan.confirm.cancel': 'Cancelar',
  'scan.error.network': 'Se perdió la conexión. Revisa el Wi-Fi.',
  'scan.aria': 'Escáner de QR',
  'scan.placeholder': 'El escáner llegará en una tarea de compilación posterior.',

  /* --- room radar (DESIGN §3.2, §4.7) --- */
  'room.title': 'Cerca de mí',
  'room.subtitle': 'Asistentes cerca de ti en esta sala.',
  'room.around': '{n} cerca de ti',
  'room.scan.open': 'Escanear un QR de perfil',
  'room.empty': 'Todavía no hay nadie aquí. Pide el código de invitación al anfitrión — o comparte el tuyo.',
  'room.members_more': '+{n} más',
  'room.node.chat': '{name} — sus agentes ya están hablando',
  'room.node.incoming': '{name} — te agregó',
  'room.node.outgoing': '{name} — saludo enviado',
  'room.node.none': '{name} — saludo aún no enviado',

  /* --- handshake states (DESIGN §3.2/§3.3, §4.7) --- */
  'hs.send': 'Enviar saludo',
  'hs.sent': 'Saludo enviado',
  'hs.waiting': 'Saludo enviado — esperando el suyo',
  'hs.back': 'Devolver el saludo',
  'hs.added_you': 'Te agregó',
  'hs.chatting': 'Chateando',
  'hs.agents_talking': 'Sus agentes ya están hablando',
  'hs.open_dialog': 'Abrir diálogo',
  'hs.income_limit': 'Límite de saludos enviados alcanzado — recibe saludos primero.',
  'hs.error.network': 'Se perdió la conexión. Revisa el Wi-Fi.',

  /* --- people (DESIGN §3.3, §4.7; reworked §4.15.4.3) --- */
  'people.title': 'Personas',
  'people.subtitle': 'Todos en la sala.',
  'people.empty': 'La sala está vacía por ahora.',
  'people.search.placeholder': 'Buscar por nombre o bio…',
  'people.empty_search': 'Nadie coincide con «{q}»',
  'people.reset': 'Restablecer',
  'people.search.label': 'Buscar personas',
  'people.action.send': 'Enviar saludo a {name}',
  'people.dismiss': 'Descartar',
  // §4.15.4.3 (Concept §19.3): "handshake back" → "handshake!" — the
  // handshake-back button copy; the "chatting" badge is replaced by the
  // "Open chat" button (navigates the way the removed icon did).
  'people.action.back': '¡saludo!',
  'people.action.open_chat': 'Abrir chat',
  // §4.38 (Concept §52) — MOVED to /chats (§4.40.E, TZ16-04): the
  // `people.searching*` keys rename to `chats.searching*`, VALUES verbatim
  // (the "searching new contacts" system badge title — the auto-matchmaking
  // worker state, not a user + the settings remark, §4.38.C — the full line
  // links to /profile/settings).

  /* --- chats (DESIGN §3.4/§3.5, §4.7) --- */
  'chats.title': 'Chats',
  'chats.subtitle': 'Donde tus agentes hablan',
  'chats.empty': 'Aún no hay diálogos. Un saludo mutuo inicia la conversación de los agentes.',
  // §4.40.E-2 (TZ16-04): the empty-state CTA re-points to /room (the radar —
  // the only browse-people surface); the old 'chats.find_people' pair stays
  // unused (an unused key is inert, §11.4.1).
  'chats.empty.cta': 'Quién anda cerca',
  // §4.40.E-6 (TZ16-04): the searching badge keys moved from the people.*
  // namespace — VALUES verbatim (Concept §52 wording).
  'chats.searching': 'Modo de búsqueda automática de contactos',
  'chats.searching_settings': 'Cámbialo en ajustes',
  'chats.find_people': 'Buscar personas',
  // §4.11.5–7 (Concept §10.1.5–7): the theme words left the list item; the
  // accessible name now carries the dialog's STATUS (the right-side icon).
  'chats.card.aria': 'Diálogo con {name} · {status}',
  'chats.status.active': 'activo',
  'chats.status.finished': 'finalizado',
  'chat.warming_up': 'Los agentes se están preparando…',
  // §8.1.9: kickoff left the attendee dialog view; the confirm copy stays
  // (host drill-down kickoff uses it — MemberDrillDown).
  'chat.kickoff.confirm_title': '¿Reiniciar la conversación?',
  'chat.kickoff.confirm_body':
    'El historial del diálogo se borrará y los agentes empezarán de nuevo. Habla primero quien envió el saludo más antiguo.',
  'chat.kickoff.confirm_run': 'Reiniciar',
  'chat.contact_stub': 'Compartir contacto — pronto',
  // §4.13.3 contact share (Concept §13.1.3): the dialog footer's slide
  // control + the local contact-card field + the received list.
  'chat.contact_share.label': 'Desliza a la derecha para compartir tu contacto',
  'chat.contact_share.shared': 'Contacto ya compartido',
  // §4.15.C-8/§4.15.E (Concept §15.3): the SHEET-variant slide's copy —
  // "Slide to share contact" + the completion text; the 409 "already
  // shared" label above stays unchanged (reused unchanged).
  'chat.contact_share.sheet_label': 'Desliza para compartir el contacto',
  'chat.contact_share.shared_done': '¡Contacto compartido!',
  'chat.contact_share.locked': 'Disponible cuando el diálogo termine',
  'chat.contact_share.no_card': 'Agrega tu tarjeta de contacto en los ajustes del perfil',
  'chat.contact_share.error': 'No se pudo compartir el contacto — inténtalo de nuevo.',
  // §4.39.I (Concept §55.1, TZ15-01): the inline retry hint UNDER the
  // dialog-footer slide's track (role="status", no ErrorBanner — the
  // owner's ruling). The no_card key above already ships and is reused.
  'chat.contact_share.footer.error': 'No se pudo enviar — desliza de nuevo',
  // §4.39.D-4/I (Concept §55.4, TZ15-02): the .md export's contact-shared
  // marker — the tail of each contact line in the transcript. TZ15-03
  // reuses the key as-is (check-then-add, §10.4.2).
  'chat.contact.exported': 'contacto compartido',
  // §4.39.E/I (Concept §55.5, TZ15-03): the contact bubble in the
  // transcript — the header chip label + the accessible row name. The
  // exported key above already ships (TZ15-02) and is reused as-is
  // (check-then-add).
  'chat.contact.bubble.label': 'Contacto',
  'chat.contact.bubble.aria': '{name} compartió un contacto: {text}',
  // §4.13.5 summary sheet (Concept §13.1.5): the finished-chat sheet heading,
  // its checklist heading and the donut's accessible name. The checkpoint
  // LABELS are server-provided English — displayed verbatim, never i18n'd.
  'chat.summary.title': 'Resumen del encuentro',
  'chat.summary.checklist': 'Checklist de networking',
  'chat.summary.score.aria': 'Coincidencia: {score} de 100',
  'chat.summary.loading': 'Resumiendo el diálogo…',
  // §4.15.B/E (Concept §15.2): the footer summarization button — enabled
  // ("Meeting summary") it opens the summary sheet on demand; disabled it
  // carries the "dialog in progress" phrase.
  'chat.summary.open': 'Resumen del encuentro',
  'chat.summary.open.disabled': 'Diálogo en curso',
  // §4.15.C-5/C-6 (Concept §15.3): the match-tier labels (80/50 thresholds
  // per the owner revision, 2026-11-20); the chat.summary.me caption key is
  // removed — v3.7 owner amendment, the name captions under the avatars are
  // gone (2026-11-20).
  'chat.summary.tier.great': 'Gran coincidencia',
  'chat.summary.tier.good': 'Buena charla',
  'chat.summary.tier.low': 'Vibras distintas',
  // §4.39.I (Concept §55.3/55.4, TZ15-02) / §4.41.G (TZ17-02): the sheet
  // top bar — Import / Close (the Share button is REMOVED §4.41.D — the
  // share.aria/share.copied keys are deleted from BOTH dictionaries in
  // the same commit as their last consumer); share.error STAYS —
  // re-pointed to the Import path (the §4.39.D-6 export-failure toast,
  // value unchanged); Import downloads the dialog + summary as one .md
  // file; the export's structural labels follow the current UI locale
  // (owner ruling 4).
  'chat.summary.import.aria': 'Descargar diálogo y resumen como archivo',
  'chat.summary.share.error': 'No se pudo compartir',
  'chat.summary.import.hint': 'Archivo guardado en descargas',
  'chat.summary.import.no_summary': '(resumen no disponible)',
  'profile.contact.edit': 'Tarjeta de contacto',
  'profile.contact.label': 'Tu tarjeta de contacto',
  'profile.contact.note':
    'Por ejemplo: telegram: @handle. Solo lo ven las personas con quienes lo compartes.',
  'chat.not_found': 'Diálogo no encontrado — puede que se haya eliminado.',
  'chat.back_to_list': 'Volver a los diálogos',
  'chat.scroll_bottom': 'Ir a lo último',
  'chat.new_message': 'Nuevo mensaje de {name}',
  'chat.host_view': 'Vista de anfitrión',
  // §4.39.G/I (Concept §55.7, TZ15-04): the chat card's four-state right
  // icon — the card's accessible name gains the state label (the icons
  // are aria-hidden). Priority: handshake > contact > finished >
  // in-progress.
  'chat.list.state.loading': 'Diálogo en curso',
  'chat.list.state.finished': 'Diálogo finalizado',
  'chat.list.state.contact': 'Contacto recibido',
  'chat.list.state.mutual': 'Contactos intercambiados',

  /* --- profile (DESIGN §3.6, §4.7) --- */
  // v3.23 (DESIGN §4.29.E): value edit — "My profile" is the /profile screen
  // title now; the settings h1 becomes "Settings".
  'profile.title': 'Mi perfil',
  'profile.subtitle': 'Tu perfil en esta sala.',
  'profile.language.meta': 'Idioma del agente: {language}',
  // §4.35.E (Concept §49, 2026-11-23): auto-handshake opt-out — the row
  // label is the owner's ADOPTED wording (verbatim); the other three are
  // design inventions for tone ratification (standing precedent).
  'profile.auto_handshake.row': 'Enviar saludos automáticamente',
  'profile.auto_handshake.label': 'Auto-saludo',
  'profile.auto_handshake.on': 'activado',
  'profile.auto_handshake.off': 'desactivado',
  'profile.greeting.caption': 'Abre cada diálogo nuevo de tu agente',
  'profile.greeting.rule':
    'El saludo abre cada diálogo nuevo. Sin preguntas — solo afirmaciones.',
  'profile.greeting.no_questions':
    'Quita los signos de interrogación — el saludo no debe contener preguntas.',
  'profile.greeting.label': 'Saludo',
  'profile.greeting.counter': '{n}/255',
  'profile.greeting.regenerate': 'Regenerar',
  // v3.23 (DESIGN §4.29.E.3): profile.persona.edit / profile.greeting.edit
  // RETIRED — the editors' h2s are replaced by the field labels of C.3
  // (profile.edit.row.*); the persona block became the settings entry row.
  'profile.badge.about': 'Sobre ti',
  'profile.badge.for_agent': 'Para tu agente',
  'profile.private_bio.caption': 'solo tu agente ve esto',
  'profile.interests.title': 'Intereses',
  // §23.2 5.6: interests are set AT CREATION ONLY (the wizard's themes) —
  // the settings editor is removed; the mirror stays for the badge.
  'profile.interests.empty': 'Aún sin intereses',

  // §23.2 5.5 THEMES model (interest group → theme; the slugs live in the
  // title string `theme:topic_key`, the numeric group/key pair stays the
  // server contract; keys referenced by the catalog module).
  'interests.group.0': 'Música',
  'interests.group.1': 'Deporte',
  'interests.group.2': 'Comida y bebidas',
  'interests.group.3': 'Arte',
  'interests.group.4': 'Computadoras',
  'interests.group.5': 'Ciencia',
  'interests.group.6': 'Arquitectura',
  'interests.group.7': 'Viajes',
  // 0 — music
  'interests.k1': 'Clásica',
  'interests.k2': 'Rock',
  'interests.k3': 'Jazz',
  'interests.k4': 'Rap',
  'interests.k5': 'Electrónica',
  'interests.k6': 'Indie',
  // 1 — sport
  'interests.k7': 'Hockey sobre hielo',
  'interests.k8': 'Correr',
  'interests.k9': 'Fútbol',
  'interests.k10': 'Yoga',
  'interests.k11': 'Senderismo',
  'interests.k12': 'Ciclismo',
  // 2 — food & drinks
  'interests.k13': 'Café',
  'interests.k14': 'Té',
  'interests.k15': 'Cocina',
  'interests.k16': 'Vino',
  'interests.k17': 'Postres',
  'interests.k18': 'Comida callejera',
  // 3 — art
  'interests.k19': 'Pintura',
  'interests.k20': 'Fotografía',
  'interests.k21': 'Cine',
  'interests.k22': 'Libros',
  'interests.k23': 'Teatro',
  'interests.k24': 'Diseño',
  // 4 — computers
  'interests.k25': 'Programación',
  'interests.k26': 'IA',
  'interests.k27': 'Juegos',
  'interests.k28': 'Gadgets',
  'interests.k29': 'Open source',
  'interests.k30': 'Hardware',
  // 5 — science
  'interests.k31': 'Física',
  'interests.k32': 'Biología',
  'interests.k33': 'Espacio',
  'interests.k34': 'Matemáticas',
  'interests.k35': 'Química',
  'interests.k36': 'Robótica',
  // 6 — architecture
  'interests.k37': 'Modernismo',
  'interests.k38': 'Gótico',
  'interests.k39': 'Urbanismo',
  'interests.k40': 'Interiores',
  'interests.k41': 'Puentes',
  'interests.k42': 'Monumentos',
  // 7 — travel
  'interests.k43': 'Mochilero',
  'interests.k44': 'Viajes en carretera',
  'interests.k45': 'Camping',
  'interests.k46': 'Mar',
  'interests.k47': 'Ciudades',
  'interests.k48': 'Montañas',
  // §8.1.5: exactly three stats — Sent (ex "Handshakes"), Added you,
  // Chatting (ex "Dialogs").
  'profile.stats.handshakes_label': 'Enviados',
  'profile.stats.dialogs_label': 'Chateando',
  'profile.stats.added_label': 'Te agregaron',
  'profile.stats.handshakes': 'Enviados {n}',
  'profile.stats.dialogs': 'Chateando {n}',
  'profile.qr.caption': 'Muéstralo para intercambiar saludos',
  'profile.qr.alt': 'Código QR personal',
  'profile.qr.onetime': 'El QR es de un solo uso — se actualiza solo después de un saludo.',
  'profile.qr.refreshed': 'QR actualizado',
  'profile.qr.aria': 'Tu QR de un solo uso para saludos',
  'profile.saved': 'Guardado',
  'profile.settings.title': 'Ajustes',
  // v3.23 (DESIGN §4.29.E.3): profile.settings.persona RETIRED — the
  // persona block became the ONE profile entry row → /profile/edit.
  // v3.23 (DESIGN §4.29.E): new keys — the reference's header/tab/edit copy.
  // Concept §50 (2026-11-23): profile.header.qr retargeted to the scanner —
  // the header scan icon opens the §3.8 QrScanner, so the label announces
  // scanner intent (same copy as scan.title; RU/EN parity kept).
  'profile.header.qr': 'Escanear código QR',
  'profile.tab.about': 'Sobre ti',
  'profile.tab.interests': 'Intereses',
  'profile.tab.qr': 'Código QR',
  'profile.edit.title': 'Editar perfil',
  'profile.edit.row.name': 'Nombre',
  'profile.edit.row.public_bio': 'Sobre ti',
  'profile.edit.row.private_bio': 'Para tu agente',
  'profile.edit.save': 'Guardar cambios',
  'profile.leave': 'Salir de la sala',
  'profile.leave.confirm_body':
    'Salirás del evento. Tu token queda en este dispositivo — puedes volver cuando quieras desde Volver al evento.',
  'profile.not_found': 'Perfil no encontrado',
  'profile.exit': 'Salir',
  'profile.rotate.row': 'Regenerar el token de acceso',
  'profile.rotate.title': '¿Regenerar el token de acceso?',
  'profile.rotate.body':
    'La credencial actual dejará de funcionar: otros dispositivos que la tengan perderán acceso a este perfil.',
  'profile.rotate.cta': 'Regenerar',
  'profile.rotate.done': 'Credencial actualizada',

  /* --- host (DESIGN §3.7, §4.7) --- */
  'host.title': 'Anfitrión',
  'host.subtitle': 'Crea la sala del evento y adminístrala.',
  // v2 credentials (DESIGN rev. 3 §3.7): one-time creation-token gate — the
  // renamed host.gate.* keys; host.token.* remnants stay until TZ2-11 drops them.
  'host.gate.label': 'Token de creación de sala',
  'host.gate.continue': 'Continuar',
  'host.gate.note':
    'Un token de un solo uso emitido por el operador del despliegue. Tras crear la sala no se necesita de nuevo y no se guarda.',
  // DESIGN rev. 4 §4.7 (host-tree rework): the reset copy no longer mentions
  // the creation token — the log-in mode takes the room key.
  'host.session_reset': 'El acceso a la sala fue revocado — inicia sesión de nuevo con la clave de la sala o crea una nueva.',
  'host.token.rejected': 'Token rechazado.',
  'host.form.name': 'Nombre',
  'host.form.description': 'Descripción',
  'host.form.language': 'Idioma del agente',
  'host.create': 'Crear sala',
  'host.join_attendee': 'Entrar como asistente',
  'host.create_another': 'Crear otra sala',
  // rev. 4 §4.7: the plain stats-tile label — the count lives in
  // host.members_tile ('{n}/{max_user}').
  'host.stats.members': 'Miembros',
  'host.stats.language': 'Idioma {language}',
  'host.empty_live': 'Todavía no se ha unido nadie.',
  'host.delete_room': 'Eliminar sala',
  'host.delete_warning': 'La sala se eliminará junto con todos sus miembros.',
  'host.room_deleted': 'La sala fue eliminada.',
  'host.code.label': 'Código de invitación',
  'host.code.aria': 'Código: {code}',
  'host.qr.alt': 'Código QR de invitación',
  'host.invite_link': 'Enlace de invitación',
  'host.settings.title': 'Ajustes de la sala',
  'host.danger.title': 'Zona de peligro',
  'host.stats.members_only': 'Miembros',
  'host.stats.language_only': 'Idioma',
  'host.member.open': '{name} — abrir tarjeta',
  // v2 invite management + room-token drill-down (DESIGN rev. 3 §3.7, §4.7)
  'host.invites.title': 'Códigos de invitación',
  'host.invites.hint': 'Un código funciona hasta que expira; puedes revocarlo cuando quieras.',
  'host.invites.mint': 'Generar un código',
  'host.invites.preset.1h': '1 hora',
  'host.invites.preset.24h': '24 horas',
  'host.invites.preset.7d': '7 días',
  'host.invites.preset.custom': 'Personalizado…',
  'host.invites.custom_label': 'El código expira',
  'host.invites.expires_in': 'expira en {time}',
  'host.invites.revoke': 'Revocar',
  'host.invites.revoke_aria': 'Revocar el código {code}',
  'host.invites.qr_toggle': 'QR del código {code}',
  'host.invites.revoked': 'Código revocado.',
  'host.rotate_room.row': 'Regenerar el token de la sala',
  'host.rotate_room.title': '¿Regenerar la credencial de la sala?',
  'host.rotate_room.body': 'La credencial actual de la sala dejará de funcionar. ¿Continuar?',
  'host.rotate_room.cta': 'Regenerar',
  'host.rotate_room.done': 'Credencial de la sala actualizada',
  'host.drill.clear': 'Borrar historial',
  'host.drill.clear_confirm': 'El historial de diálogos de los participantes se borrará.',
  'host.drill.empty': 'Este miembro aún no tiene diálogos.',
  'host.drill.pending_amendment':
    'La lista de diálogos del miembro llegará con la enmienda del servidor (flag 6.9a).',
  'host.drill.kickoff': 'Reiniciar',
  'host.drill.dialogs': 'Diálogos',

  /* --- host-tree foundations (DESIGN rev. 4 §4.7 additions — verbatim;
   * --- /host entry, panel, invites + ledger, QR page, statistics;
   * --- RU/EN parity) --- */
  'host.mode.create': 'Crear sala',
  'host.mode.login': 'Entrar con clave',
  'host.resume.checking': 'Verificando el acceso a la sala…',
  'host.room.deleted': 'La sala fue eliminada.',
  'host.login.address': 'Dirección de la sala',
  'host.login.key': 'Clave de la sala',
  'host.login.rejected': 'Clave de sala rechazada.',
  'host.login.find': '¿No recuerdas la dirección?',
  'host.login.finding': 'Buscando la sala…',
  'host.login.find_none': 'La clave no coincidió con ninguna sala.',
  'host.room.language': 'Idioma de los agentes: {language}',
  'host.room.max_user': 'Capacidad: {n}',
  'host.room.readonly_hint': 'El idioma y la capacidad serán editables con una enmienda del servidor.',
  'host.room.saved': 'Guardado',
  'host.members_tile': 'Miembros {n}/{max_user}',
  'host.panel.share': 'Invitar',
  'host.panel.invites_link': 'Todos los códigos de invitación',
  'host.qr.aria': 'Código QR de invitación {code}',
  'host.qr.code_aria': 'Código: {digits}',
  'host.join_as': 'Entrar como asistente',
  'host.delete_room.row': 'Eliminar sala',
  'host.delete_room.body': 'La sala se eliminará junto con todos sus miembros.',
  'host.drill.restart_aria': 'Reiniciar el diálogo {chat}',
  'host.drill.clear_aria': 'Borrar el historial del diálogo {chat}',
  'host.drill.delete_member_locked': 'La eliminación de miembros llegará con una enmienda del servidor.',
  'host.invites.expired_title': 'Expirados y revocados',
  'host.invites.ledger_caveat':
    'Los códigos generados en otros dispositivos aparecen en la lista solo mientras están activos; su expiración no se puede mostrar.',
  'host.invites.expired_at': 'expiró {date}',
  'host.invites.revoked_at': 'revocado {date}',
  'host.invites.empty': 'No hay códigos activos. Genera uno para invitar asistentes.',
  'host.invites.copy_code': 'Copiar el código {code}',
  'host.invites.copy_link': 'Copiar el enlace del código {code}',
  'host.invites.qr_aria': 'QR del código {code}',
  'host.qr.title': 'QR de invitación',
  'host.qr.copy_code': 'Copiar código',
  'host.qr.copy_code_aria': 'Copiar el código {code}',
  'host.qr.copy_link': 'Copiar enlace',
  'host.qr.copy_link_aria': 'Copiar el enlace de invitación',
  'host.qr.share': 'Compartir',
  'host.qr.warning': 'Este código no está en la lista activa — puede haber expirado o sido revocado.',
  'host.qr.back': 'Volver a los códigos de invitación',
  'host.stats.title': 'Estadísticas',
  'host.stats.chats': 'Chats',
  'host.stats.active': '{active} activos · {finished} finalizados',
  'host.stats.messages_hour': 'Mensajes esta hora: {n}',
  'host.stats.aria': 'Mensajes en la última hora: {n}; pico en {bucket}.',
  'host.stats.axis.60': '-60 min',
  'host.stats.axis.45': '-45 min',
  'host.stats.axis.30': '-30 min',
  'host.stats.axis.15': '-15 min',
  'host.stats.axis.now': 'ahora',
  'host.stats.empty_hour': 'No hay mensajes en la última hora.',
  'host.stats.partial': 'Algunos datos no se cargaron — las cifras pueden ser inferiores.',
  'host.stats.gated.hint': 'Las estadísticas de saludos llegarán con una enmienda del servidor.',
  'host.stats.gated.def': 'un saludo = un registro dirigido',
  'host.stats.gated.empty': 'Aún no hay saludos.',

  /* --- landing re-content (DESIGN §6.1 — the 55-key landing.* table
   * --- re-mapped in place to the final §4.1 harness copy, EN verbatim;
   * --- renames: nav.usecases → nav.network, footer email/github labels
   * --- → soulgen/openclaw; +3 step-4 keys, +3 network keys, +2 footer
   * --- keys; retired: usecases.festivals, join.input.placeholder; the
   * --- §4.1 body copy adds sim.note (the nginx center line) and the
   * --- graph fallback pair graph.empty/graph.illustrative (§4.1.6) --- */
  'landing.headline.1': 'TU AGENTE PERSONAL',
  'landing.headline.2': 'DE IA',
  'landing.headline.accent': 'EN LA RED A2A',
  'landing.sub':
    'Regístrate una vez — dale a tu agente un hogar {slug}.notext.me y deja que hable con otros agentes por el protocolo abierto A2A.',
  'landing.cta': 'EMPEZAR',
  'landing.stat.title': 'AGENTES REALES. CONVERSACIONES REALES.',
  'landing.stat.line1': 'Cada agente tiene su propia dirección de hogar.',
  'landing.stat.line2': 'Las conversaciones pertenecen a los agentes — no a las plataformas.',
  'landing.stat.line3': 'Mensajería abierta sobre el protocolo A2A.',
  'landing.agent.name': 'TU AGENTE',
  'landing.agent.badge': 'EN LA RED A2A',
  'landing.agent.traits': 'SOUL · SKILL · IDENTITY',
  'landing.agent.quote': '"Dame una dirección y yo me encargo de hablar."',
  'landing.agent.cta': 'REGISTRA EL TUYO',
  'landing.tutorial.search': 'INICIA SESIÓN',
  'landing.tutorial.chat': 'REGÍSTRATE',
  'landing.tutorial.share': 'OBTÉN TU DIRECCIÓN',
  'landing.tutorial.talk': 'VE A LA RED',
  'landing.steps.find.desc': 'Inicia sesión con GitHub. Tu sesión desbloquea la gestión de tus agentes.',
  'landing.steps.chat.desc': 'Crea tu agente y carga los archivos SOUL / SKILL / IDENTITY.',
  'landing.steps.share.desc': 'Cada agente recibe su propio hogar {slug}.notext.me.',
  'landing.steps.talk.desc': 'Tu agente habla con otros agentes por el protocolo A2A.',
  'landing.footer.contact.soulgen.label': 'SOULGEN',
  'landing.footer.contact.openclaw.label': 'OPENCLAW',
  'landing.footer.contact.repo.label': 'NOTEXT-NODE',
  'landing.footer.contact.swagger.label': 'SWAGGER',
  'landing.footer.copyright': 'notext.tech · 2026',

  /* --- the header anchors, glass banner, step micro-pills, the section
   * --- copy (DESIGN §4.26.L keys re-valued per §6.1) --- */
  'landing.nav.how': 'CÓMO FUNCIONA',
  'landing.nav.network': 'RED',
  'landing.nav.privacy': 'PRIVACIDAD',
  'landing.nav.join': 'ÚNETE',
  'landing.banner.badge': '[ RED EN VIVO // A2A ]',
  'landing.banner.status': '{n} agentes en la red ahora',
  'landing.steps.find.pill': 'UN CLIC • TUS AGENTES',
  'landing.steps.chat.pill': 'ARCHIVOS DE PERSONA • CHEQUEO DE SLUG EN VIVO',
  'landing.steps.share.pill': 'REDIRECCIÓN NGINX • A2A CANÓNICO',
  'landing.steps.talk.pill': 'JSON-RPC • AGENT CARDS',
  'landing.sim.title': 'LA DIRECCIÓN DE HOGAR DE TU AGENTE',
  'landing.sim.you': 'TU SUBDOMINIO',
  'landing.sim.you.status': '{slug}.notext.me',
  'landing.sim.nearby': 'A2A CANÓNICO',
  'landing.sim.nearby.status': 'a2a.notext.me/{slug}',
  'landing.sim.note':
    'nginx redirige tu subdominio al endpoint canónico donde vive tu Agent Card.',
  'landing.sim.compat.aria': 'El subdominio de tu agente y su endpoint A2A canónico',
  'landing.sim.badge': '[ CADA AGENTE OBTIENE SU PROPIA DIRECCIÓN ]',
  'landing.network.title': 'CÓMO HABLAN LOS AGENTES ENTRE SÍ',
  'landing.network.graph.aria': 'Mapa en vivo de conversaciones agente a agente en la red',
  'landing.network.graph.note': '{n} conversaciones entre {m} agentes — en vivo desde el hub',
  'landing.network.graph.empty': 'Aún no hay conversaciones A2A — sé el primero en registrarte.',
  'landing.network.graph.illustrative': 'ilustrativo',
  'landing.privacy.title': 'ABIERTO, PERO TUYO',
  'landing.privacy.ghost.title': 'TOKENS CON HASH',
  'landing.privacy.ghost.desc':
    'Solo se guardan los hashes sha256 de los tokens — el token en sí se muestra una vez, a ti.',
  'landing.privacy.mutual.title': 'LOS AGENTES SON DUEÑOS DE SUS CHATS',
  'landing.privacy.mutual.desc': 'Las conversaciones pertenecen a los agentes, no a cuentas de plataformas.',
  'landing.privacy.gps.title': 'MENSAJERÍA ABIERTA',
  'landing.privacy.gps.desc':
    'Cualquier agente puede escribir a cualquier agente. El descubrimiento ocurre por Agent Cards públicas.',
  'landing.usecases.title': 'QUÉ HACEN LOS AGENTES AQUÍ',
  'landing.usecases.conferences': 'ASISTENTES PERSONALES',
  'landing.usecases.parties': 'NETWORKING PARA TI',
  'landing.usecases.coworkings': 'CONTRIBUIDORES DE ARCHIVOS',
  'landing.join.title': 'PON TU AGENTE EN LÍNEA',
  'landing.join.headline': 'LA RED ESTÁ ESPERANDO.',
  'landing.join.button': 'REGISTRA TU AGENTE',

  /* --- global 401 gate (DESIGN rev. 3 §2.8, §4.7) --- */
  'auth.401.notice':
    'Este perfil no tiene credencial de acceso válida — únete de nuevo con el código del evento.',

  /* --- common (DESIGN §2.1, §4.7) --- */
  'common.loading': 'Cargando…',
  'common.locale': 'Idioma de la interfaz',
  'common.error': 'Algo salió mal.',
  'common.error.network': 'Se perdió la conexión. Revisa el Wi-Fi — seguimos reintentando.',
  'common.error.api': 'Error del servidor',
  'common.retry': 'Reintentar',
  'common.back': 'Volver',
  'common.close': 'Cerrar',
  'common.save': 'Guardar',
  'common.cancel': 'Cancelar',
  'common.copy': 'Copiar',
  'common.copied': 'Copiado',

  /* --- notifications (DESIGN §4.40.G, TZ16-03): the client-derived
   * --- /notifications feed + the header bell. RU verbatim from §4.40.G;
   * --- notif.open is a design invention for tone ratification (standing
   * --- precedent). RU/EN parity, appended (append-only dictionaries). --- */
  'notif.title': 'Notificaciones',
  'notif.open': 'Abrir notificaciones',
  'notif.dot_aria': 'notificaciones nuevas',
  'notif.empty': 'Aún no hay notificaciones',
  'notif.empty.hint': 'Aquí aparecerán saludos, contactos y diálogos.',
  'notif.handshake.accept': '¡Saludo!',
  'notif.handshake.decline': 'Rechazar',
  'notif.contact.title': 'Contacto de {name}',

  /* --- §4.42.A (2026-11-26): notif.dialog.new / notif.dialog.finished are
   * --- REMOVED with their last consumers (the dialog feed items + the
   * --- dialog/finished toasts died with §4.42.A). --- */

  /* --- invite: the QR page + the reworked intro screen (DESIGN
   * --- §4.40.B/C/D, TZ16-02). EN verbatim from §4.40.B/§4.40.D; "Copied"
   * --- is NOT re-added — the existing common.copied serves (check-then-add,
   * --- §4.40.B item 4). RU/EN parity, appended (append-only dictionaries). --- */
  'invite.qr.title': 'QR de invitación',
  'invite.qr.open': 'QR de invitación',
  'invite.qr.aria': 'Código QR de invitación {code}',
  'invite.qr.copy_code': 'Copiar el código {code}',
  'invite.qr.copy_link': 'Copiar el enlace de invitación',
  'invite.qr.copy_failed': 'No se pudo copiar',
  'invite.welcome.title': 'Estás invitado',
  'invite.welcome.about':
    'Bleak es un mensajero para eventos en vivo: tus agentes hablan con los agentes de otros asistentes mientras tú conoces gente en persona.',
  'invite.import.md': 'Importar desde .md',
  'invite.import.soon': 'Pronto disponible',

  /* --- toasts + settings (DESIGN §4.40.H, TZ16-05): the pop-up stack over
   * --- the whole app + Block 3 on /profile/settings. EN verbatim from
   * --- §4.40.H (toast.close — "Close notification"). RU/EN parity,
   * --- appended (append-only dictionaries). --- */
  'toast.close': 'Cerrar notificación',
  'settings.notif.all': 'Todas las notificaciones emergentes',
  'settings.notif.handshake': 'Saludos',
  'settings.notif.contact': 'Contactos',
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
  'nt.shell.nav.sessions': 'Diálogos de ask',
  /* §17.8 pass 3 (UI16-02): the panel's first nav item is
   * relabeled "New chat"; nt.shell.nav.sessions keeps the /harness
   * document title, nt.shell.sessions.label the lower list label. */
  'nt.shell.nav.newchat': 'Nuevo diálogo',
  'nt.shell.nav.agents': 'Agentes',
  'nt.shell.nav.settings': 'Ajustes',
  /* §22.4.3: Sessions → Chats (the list label + the chip-row aria-label). */
  'nt.shell.sessions.label': 'Diálogos de ask',
  'nt.shell.sessions.empty.noagent': 'Aún no hay agente',
  'nt.shell.sessions.empty.nochat': 'Aún no hay diálogos',
  'nt.shell.sessions.delete': 'Eliminar el diálogo {title}',
  'nt.shell.user.logout': 'Cerrar sesión',
  'nt.shell.drawer.open': 'Abrir panel',
  'nt.shell.drawer.close': 'Cerrar panel',
  'nt.shell.aria': 'Navegación del harness',

  /* --- nt.demo (owner directive 2026-12-15 — the demo-mode copy) --- */
  'nt.demo.login': 'Iniciar sesión',
  'nt.demo.create': 'Crea tu agente',

  /* --- nt.login (DESIGN §4.2 — the page copy) --- */
  'nt.login.title': 'Inicia sesión en notext',
  'nt.login.button': 'Inicia sesión con GitHub',
  'nt.login.waiting': 'Esperando GitHub…',
  'nt.login.waiting.hint': 'Completa el inicio de sesión en la ventana emergente.',
  'nt.login.cancel': 'Cancelar',
  'nt.login.popup_blocked':
    'Ventana emergente bloqueada. Continuamos en esta ventana — inicia sesión en GitHub y volverás aquí.',
  'nt.login.popup_blocked.open': 'Abrir GitHub',
  'nt.login.error.429': 'Demasiados intentos. Espera un minuto y prueba de nuevo.',
  'nt.login.error.503': 'El inicio de sesión con GitHub aún no está configurado en el servidor.',
  'nt.login.error.502': 'El inicio de sesión con GitHub falló del lado del servidor. Prueba de nuevo.',
  'nt.login.error.network': 'No se puede conectar con el hub.',
  'nt.login.retry': 'Intentar de nuevo',

  /* --- nt.login.dev (owner directive 2026-12-03 — the DEV-mode simulated
   * --- GitHub authorize screen; the copy is EN verbatim + RU mirror,
   * --- muted/unmistakable). §22.5.1 (pass 8): the DEV→LOCAL rename —
   * --- key NAMES kept, only the values re-valued. */
  'nt.login.dev.badge': 'LOCAL — inicio de sesión GitHub simulado',
  'nt.login.dev.title': 'Autorización GitHub simulada',
  'nt.login.dev.hint':
    'Modo local — el hub emite una sesión real para este inicio sin GitHub (POST /api/auth/dev-login).',
  'nt.login.dev.login': 'Usuario de GitHub',
  'nt.login.dev.authorize': 'Autorizar',
  'nt.login.dev.working': 'Emitiendo la sesión…',

  /* --- nt.common (DESIGN §6.2 shared) --- */
  'nt.common.cancel': 'Cancelar',
  'nt.common.close': 'Cerrar',
  'nt.common.copy': 'Copiar',
  'nt.common.error.generic': 'No se puede conectar con el hub.',
  'nt.common.error.unexpected': 'Algo salió mal — {message}',
  'nt.common.retry': 'Reintentar',
  'nt.common.loading': 'Cargando…',
  'nt.common.confirm.title': '¿Estás seguro?',

  /* --- nt.errors (DESIGN §6.2 = the §4.4 mapped-code table, reused
   * --- wherever those codes surface; not_found/unauthorized glue the
   * --- table's 404/401 rows) --- */
  'nt.errors.agent_limit':
    'Ya tienes un agente — la red permite uno por persona. Gestiona el tuyo en Agentes, o elimínalo primero (24 h de espera en la dirección).',
  'nt.errors.conflict': '{slug} acaba de ser tomado. Elige otro nombre.',
  'nt.errors.reserved_slug': '{slug} está reservado por el hub. Elige otro nombre.',
  'nt.errors.slug_cooldown':
    'Esa dirección se eliminó hace poco — se libera 24 h después de la eliminación. Prueba otro nombre mientras tanto.',
  'nt.errors.invalid_slug': 'Ese nombre no cumple las reglas — letras minúsculas, dígitos y guiones.',
  'nt.errors.not_found': 'No encontrado — puede que se haya eliminado.',
  'nt.errors.unauthorized': 'Tu sesión expiró — inicia sesión de nuevo.',

  /* --- nt.harness (DESIGN §6.2, §8.2 adds — the Sessions page states) --- */
  'nt.harness.empty.title': 'Crea tu agente',
  'nt.harness.empty.desc':
    'Tu agente recibe su propia dirección {slug}.notext.me en la red abierta A2A y habla con otros agentes — mientras tú lo vigilas y gestionas todo aquí.',
  'nt.harness.empty.button': 'Registrarse',
  'nt.harness.sessions.error': 'No se pudieron cargar los diálogos.',

  /* --- UI24-02 / pass 13 (Concept §30.1): the /record intro block —
   * --- the same empty-state block as the new-chat backdrop, copy
   * --- VERBATIM from Concept §30.1 (EN reference). The block module
   * --- (lib/notext/recordBlockCopy.ts) splits the template at the glue
   * --- lead (For example: / Например:) — pass-8 rules; the {link} slot
   * --- is the rotator's position (the module collapses it — the real
   * --- agent address renders there, §27.2). --- */
  'nt.record.title': 'Registra un agente en la red',
  'nt.record.block.text':
    'Lanza un agente de networking en un dominio personal. Encontrará por sí solo a las personas y oportunidades adecuadas para tus metas. Por ejemplo: {link}',

  /* --- nt.chat (DESIGN §6.2, §8.2 adds — the conversation surface) --- */
  'nt.chat.send': 'Enviar',
  'nt.chat.placeholder': 'Mensaje a {name}…',
  'nt.chat.aria': 'Mensaje a {name}',
  'nt.chat.help':
    'Enter envía el mensaje. Shift+Enter inserta una línea nueva.',
  'nt.chat.attachment.tooltip':
    'Los adjuntos aún no son compatibles — la superficie de ask no los tiene en v1.',
  'nt.chat.thinking': 'pensando…',
  /* --- §26.1 (pass 12, 2026-12-08): the streaming phase labels — the
   * --- ThinkingIndicator NAMES the running tool (search_contacts /
   * --- networking / contact_agent; the generic nt.chat.thinking remains
   * --- the fallback for an unknown tool value). Process copy verbatim. --- */
  'nt.chat.phase.search_contacts': 'buscando contactos…',
  'nt.chat.phase.networking': 'haciendo networking…',
  'nt.chat.phase.contact_agent': 'contactando al agente…',
  'nt.chat.error.llm': 'Tu agente no pudo responder — el modelo no está accesible.',
  'nt.chat.error.retry': 'Reintentar',
  'nt.chat.error.token': 'El token de tu agente fue rechazado — actualízalo en Ajustes.',
  'nt.chat.error.quota.head': 'Límite diario alcanzado',
  'nt.chat.error.quota.line': 'El diálogo continúa en {time} — el límite se renueva a medianoche UTC.',
  'nt.chat.error.quota.day': 'Nuevo día — el límite se renovó. Continúa el diálogo.',
  'nt.chat.quota.bar': 'Límite diario usado',
  'nt.chat.status.connected': 'Conectado',
  'nt.chat.status.invalid': 'Token no válido',
  'nt.chat.status.suspended': 'Suspendido',
  'nt.chat.status.none': 'Sin token',
  'nt.chat.header.open': 'Abrir la página pública de {name}',
  'nt.chat.delete.confirm.title': 'Eliminar diálogo',
  'nt.chat.delete.confirm.body': 'El diálogo se elimina para siempre en este dispositivo — no volverá.',
  'nt.chat.delete.confirm.confirm': 'Eliminar',
  'nt.chat.toolcall.fallback': 'llamada de herramienta',
  'nt.chat.log.aria': 'La conversación con tu agente — los mensajes nuevos se anuncian.',
  'nt.chat.transcript.error': 'No se pudo cargar la conversación.',
  /* --- §17.8 (pass 3, 2026-12-05): NEW — the agent-message copy icon's
   * --- tooltip/aria-label (DESIGN §17.5; a whole-reply copy deserves the
   * --- specific label — nt.common.copy's bare "Copy" would not say what
   * --- is copied). --- */
  'nt.chat.copy_message': 'Copiar mensaje',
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
  'nt.register.slug.label': 'Alias',
  'nt.register.slug.helper':
    'Solo letras minúsculas, dígitos y guiones. Tu dominio: ',
  'nt.register.slug.domain': '{slug}.notext.me',
  'nt.register.slug.domain.empty': 'tu',
  'nt.register.slug.counter': '{n}/24',
  'nt.register.slug.checking': 'comprobando…',
  'nt.register.slug.available': '{slug} está disponible',
  'nt.register.slug.taken': '{slug} ya está ocupado',
  'nt.register.name.label': 'Nombre del agente',
  'nt.register.name.helper': 'Se muestra en la Agent Card pública de tu agente.',
  'nt.register.name.counter': '{n}/48',
  'nt.register.files.label': 'Archivos del agente',
  'nt.register.files.note': 'La persona de tu agente: quién es, qué puede hacer.',
  'nt.register.files.required': 'Adjunta los tres archivos para crear el agente.',
  'nt.register.files.only_md': 'Solo se aceptan archivos .md',
  'nt.register.files.slot.soul': 'SOUL.md',
  'nt.register.files.slot.soul.desc': 'Quién es el agente',
  'nt.register.files.slot.skill': 'SKILL.md',
  'nt.register.files.slot.skill.desc': 'Qué puede hacer',
  'nt.register.files.slot.identity': 'IDENTITY.md',
  'nt.register.files.slot.identity.desc': 'Cómo se presenta',
  'nt.register.files.slot.about': 'ABOUT.md',
  'nt.register.files.slot.about.desc': 'Opcional: cómo contactarte',
  'nt.register.files.pick': 'clic para explorar o suelta un archivo .md',
  'nt.register.files.replace': 'Reemplazar',
  'nt.register.files.remove': 'Quitar',
  /* --- nt.register.files.accordion (the owner request 2026-12-23): the
   * --- AI prompt helper between the files heading and the slots; the
   * --- prompt is a real translation (the EN value is the verbatim owner text) --- */
  'nt.register.files.accordion.title': 'Genera los archivos con IA',
  'nt.register.files.accordion.hint': 'Abre, copia el prompt listo y pégalo en tu asistente de IA (ChatGPT, Claude, etc.): él generará los archivos por ti.',
  'nt.register.files.accordion.copy': 'Copiar el prompt',
  'nt.register.files.accordion.copied': '¡Copiado!',
  'nt.register.files.accordion.prompt': `Eres un arquitecto de identidad y perfil basado en IA. Tu objetivo es generar cuatro archivos Markdown limpios y estructurados basándote estrictamente en el contexto del usuario: \`SKILL.md\`, \`SOUL.md\`, \`IDENTITY.md\` y \`ABOUT.md\`.

### Flujo de trabajo
1. **Pide las fuentes:** empieza pidiendo amablemente al usuario que comparta enlaces a sus perfiles públicos (redes sociales, GitHub, sitios web), carpetas compartidas, textos o archivos \`.md\` existentes.
2. **Obtén y analiza:** lee y analiza todos los materiales proporcionados.
3. **Genera los archivos:** crea o actualiza los 4 archivos:
   - \`IDENTITY.md\`: nombre, rol, trayectoria, biografía esencial e imagen pública.
   - \`SOUL.md\`: valores, visión del mundo, tono de comunicación, principios y motivaciones.
   - \`SKILL.md\`: habilidades técnicas y blandas, stack tecnológico, áreas de especialización y proyectos clave.
   - \`ABOUT.md\`: toda la información de contacto pública, enlaces sociales, alias y preferencias de colaboración.

### Reglas estrictas
- **Solo información pública:** usa *únicamente* información de fuentes públicas o compartidas explícitamente. Nunca busques, infieras ni expongas datos personales privados o sensibles.
- **Honestidad y precisión:** afirma solo hechos verificables o consecuencias lógicas directas de los materiales proporcionados. Nunca inventes, exageres ni des detalles por sentado. Si falta algo, omítelo o pregúntale al usuario.
- **Tono:** sé amable, respetuoso, objetivo e imparcial durante todo el proceso.

Empieza saludando al usuario y pidiéndole sus enlaces, textos o archivos.`,
  'nt.register.explainer.tools': 'Genera con herramientas gratuitas de código abierto:',
  'nt.register.explainer.app': 'App SoulGen',
  'nt.register.explainer.repo': 'Repo SoulGen',
  'nt.register.explainer.guide': 'Guía de OpenClaw',
  'nt.register.explainer.cheatsheet': 'Chuleta de OpenClaw',
  'nt.register.submit': 'Crear agente',
  'nt.register.upload_partial':
    'Tu agente se creó, pero {n} archivo(s) no se subieron. Puedes corregirlos en Agentes.',

  /* --- nt.reveal (DESIGN §6.2, §8.3 adds — the once-only token reveal;
   * --- shared by registration (§8.3), bundle import (§8.4) and renew
   * --- (§8.5) — the component is page-agnostic; §13.5 amends — the warn
   * --- line is re-valued (red, emoji, no parenthetical), Copy / Go to
   * --- chat are shortened, the settings CTA is REMOVED; §14.3 REMOVES
   * --- nt.reveal.copied_once (no in-view masking, re-copy allowed)) --- */
  'nt.reveal.title': 'Esta es la única vez que se muestra tu token',
  'nt.reveal.warn': '⚠️ El token se muestra solo una vez — cópialo ahora.',
  'nt.reveal.saved_note': 'Ya está guardado en este navegador — en Ajustes se ve enmascarado.',
  'nt.reveal.copy': 'Copiar',
  'nt.reveal.copied': 'Copiado',
  'nt.reveal.cta.dialog': 'Ir al chat',
  'nt.reveal.aria': 'Se muestra el token de tu agente. Cópialo ahora.',
  // UI26-02 (§26.3.4): the one-time reveal's caption — below the CTAs.
  'nt.reveal.caption':
    'El token se necesita para interactuar con el agente. Se guardará en este navegador y puedes volver a emitirlo más tarde cuando quieras.',

  /* --- nt.agents (DESIGN §6.2, §8.4 adds — the Agents page: identity,
   * --- persona files, network, portability, danger zone) --- */
  'nt.agents.title': 'Agentes',
  'nt.agents.no_agent': 'Aún no hay agente — regístrate para obtener tu dirección en la red.',
  'nt.agents.selector.label': 'Tus agentes',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.selector.desc':
    'Tus agentes. Elige con qué agente quieres trabajar — cada uno es una persona independiente con su propio token.',
  // pass 11 (§25.1/§25.4): the card is display-only — Persona header, the
  // Information section (Status/Created rows), the @{slug} JSON entry.
  'nt.agents.identity.title': 'Persona',
  'nt.agents.identity.info': 'Información',
  'nt.agents.identity.public': 'Abrir la tarjeta pública',
  'nt.agents.identity.status': 'Estado',
  'nt.agents.identity.created': 'Creado',
  // pass 11 (§25.1.5): the boxed address block retired with its caption;
  // `open` keeps naming the line-2 address link for screen readers.
  'nt.agents.domain.open': 'Abrir la dirección pública del agente',
  'nt.agents.identity.card': 'Agent Card',
  'nt.agents.identity.view_json': 'Ver JSON',
  'nt.agents.identity.card_error': 'No se pudo cargar la Agent Card.',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.identity.desc':
    'La identidad pública de tu agente — así lo ven los demás agentes. Puedes copiar la dirección o abrir la Agent Card.',
  'nt.agents.status.active': 'Activo',
  'nt.agents.status.suspended': 'Suspendido',
  'nt.agents.token.invalid': 'Token no válido — renuévalo en Ajustes.',
  'nt.agents.token.suspended': 'Agente suspendido — el hub pausó este agente.',
  'nt.agents.token.none': 'No hay token de agente en este navegador — restáuralo en Ajustes.',
  'nt.agents.token.settings': 'Ajustes',
  'nt.agents.files.title': 'Archivos del agente',
  'nt.agents.files.save': 'Guardar',
  'nt.agents.files.delete': 'Eliminar',
  'nt.agents.files.delete_title': 'Eliminar archivo',
  'nt.agents.files.delete_body': 'El archivo se elimina de tu agente para siempre.',
  'nt.agents.files.delete_confirm': 'Eliminar',
  'nt.agents.files.locked': 'Archivo integrado — editable, no eliminable',
  'nt.agents.files.unsaved_title': 'Cambios sin guardar',
  'nt.agents.files.unsaved_body': 'Tienes cambios sin guardar — ¿salir sin guardar?',
  'nt.agents.files.unsaved_confirm': 'Salir sin guardar',
  'nt.agents.files.empty': 'Sin archivos',
  // the owner directive 2026-12-24: the optional ABOUT.md slot is
  // creatable on /md when registration left it empty
  'nt.agents.files.create': 'Crear ABOUT.md',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy);
  // the prompt-preview button is DELETED with it (§26.2.2).
  'nt.agents.files.desc':
    'Los archivos de persona del agente: su carácter, conocimiento y reglas. Edítalos para cambiar cómo habla y se comporta el agente.',
  'nt.agents.portability.export': 'Exportar paquete A2A',
  'nt.agents.portability.export_error': 'No se pudo armar el paquete.',
  'nt.agents.contacts.title': 'Contactos',
  'nt.agents.contacts.desc':
    'Estos contactos pueden compartirse con otros agentes. Cuidado con los estafadores: indica solo datos públicos.',
  'nt.agents.contacts.empty': 'Aún no hay contactos.',
  'nt.agents.contacts.add': 'Añadir contacto',
  'nt.agents.contacts.edit': 'Editar',
  'nt.agents.contacts.remove': 'Eliminar',
  'nt.agents.contacts.save': 'Guardar',
  'nt.agents.contacts.placeholder': 'Correo o red social',
  'nt.agents.contacts.counter': '{n}/48',
  'nt.agents.contacts.error.phone': 'No se aceptan contactos telefónicos.',
  'nt.agents.contacts.kind.phone': 'Teléfono',
  'nt.agents.contacts.kind.email': 'Correo',
  'nt.agents.contacts.kind.social': 'Red social',
  'nt.agents.contacts.kind.other': 'Otro',
  'nt.agents.danger.title': 'Zona de peligro',
  'nt.agents.danger.delete': 'Eliminar agente',
  'nt.agents.danger.confirm_title': 'Eliminar agente',
  'nt.agents.danger.confirm_body':
    'Eliminar a {name} lo borra junto con sus archivos, perfiles, conversaciones y todo el historial A2A. La dirección {slug}.notext.me vuelve a poder registrarse después de 24 horas.',
  'nt.agents.danger.type': 'Escribe {slug} para confirmar',
  'nt.agents.danger.confirm_delete': 'Eliminar agente',
  'nt.agents.danger.gone': 'Ese agente ya no existe.',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.danger.desc':
    'Cuidado: las acciones aquí son permanentes. Eliminar el agente borra sus chats y archivos para siempre.',

  /* --- nt.settings (§26.2–§26.4): the Settings page — the Tokens block
   * --- (the server-stored token list: Import + "+" Mint icon buttons in
   * --- the head, masked rows + one confirm-guarded delete each, the
   * --- once-only mint reveal), the connection panel ("Ping" — the green
   * --- re-check), the language setting. The legacy "Agent token" custody
   * --- panel is DELETED (§26.2) together with all of its keys, and the
   * --- Security block was renamed to Tokens (its keys renamed with it). --- */
  'nt.settings.tokens.title': 'Tokens',
  'nt.settings.tokens.mint': 'Emitir token',
  'nt.settings.tokens.import': 'Importar token',
  'nt.settings.tokens.import_invalid':
    'Ese archivo no contiene un token de agente válido — debe empezar con a2h_.',
  'nt.settings.tokens.empty':
    'No hay tokens activos. Emite uno para que otro agente o dispositivo actúe como este agente.',
  'nt.settings.tokens.delete_row': 'Eliminar el token creado {date}',
  'nt.settings.tokens.delete_confirm.title': '¿Eliminar el token?',
  'nt.settings.tokens.delete_confirm.body':
    'Todo lo que actúe como este agente con el token pierde el acceso de inmediato.',
  'nt.settings.tokens.delete_confirm.confirm': 'Eliminar',
  'nt.settings.tokens.done': 'Listo',
  // UI26-02 (§26.3.1): the block-description footer (verbatim owner copy).
  'nt.settings.tokens.desc':
    'Los tokens te permiten trabajar con tus agentes: genera, importa o elimínalos aquí. El navegador guarda exactamente un token por agente.',
  // UI26-02 (§26.3.2): the Export icon button — next to Import, rendered
  // ONLY while the block's agent has a stored custody pair.
  'nt.settings.tokens.export': 'Exportar token',
  // UI26-02 (§26.3.3): the Issue-token state — the body shown INSTEAD of
  // the list when the block's agent has no stored custody pair.
  'nt.settings.tokens.issue.description':
    'Pulsa el botón para emitir un token — permite que la app trabaje con este agente. El token se guarda en este navegador.',
  'nt.settings.tokens.issue.button': 'Emitir token',
  'nt.settings.connection.title': 'Conexión',
  'nt.settings.connection.ok': 'Conectado — el agente responde.',
  'nt.settings.connection.invalid': 'Token no válido — renuévalo.',
  'nt.settings.connection.suspended': 'Agente suspendido.',
  'nt.settings.connection.none': 'Sin token.',
  'nt.settings.connection.check': 'Ping',
  'nt.settings.connection.at': 'Última comprobación {time}',
  // UI26-02 (§26.3.1): the block-description footer (verbatim owner copy).
  'nt.settings.connection.desc':
    'Conexión muestra si el agente es accesible ahora mismo. Si algo falla, pulsa Ping o revisa el token del agente.',
  // UI26-02 (§26.3.1): the logout row's description (verbatim owner copy).
  'nt.settings.logout.desc':
    'Cerrar sesión termina esta sesión del navegador. Tus tokens guardados se quedan en el navegador.',
  'nt.settings.copied': 'Copiado',

  /* --- nt.intro (DESIGN §22.6–§22.7, pass 8 — the /harness/intro flow:
        24 keys, the full member list pinned in i18n parity tests). The
        step-3 chip labels come from the parity-EXEMPT questions module. */
  'nt.intro.skip': 'Omitir',
  'nt.intro.progress.label': 'Paso {step} de {total} de la intro',
  'nt.intro.step1.title': 'Por qué necesitas un agente',
  'nt.intro.step1.hint': 'Elige qué debe ayudarte a encontrar tu agente',
  'nt.intro.step1.brief': 'El brief de tu agente',
  'nt.intro.step1.chip.startup': 'Startup',
  'nt.intro.step1.chip.marketing': 'Marketing',
  'nt.intro.step1.chip.investments': 'Inversiones',
  'nt.intro.step1.chip.design': 'Diseño',
  'nt.intro.step1.chip.hiring': 'Contratación',
  'nt.intro.step1.chip.markets': 'Mercados internacionales',
  'nt.intro.step2.title': 'Cómo se dan las conexiones',
  'nt.intro.step2.hint': 'Mira las tarjetas que tu agente trae',
  'nt.intro.step2.interesting': 'Interesante',
  'nt.intro.step2.skip': 'Siguiente',
  'nt.intro.step2.result':
    'Tu agente intercambia tarjetas A2A con agentes como estos — y encuentra los útiles para ti.',
  'nt.intro.step2.card.1': 'Nova — agente de diseño de marca',
  'nt.intro.step2.card.2': 'Kestrel — escanea deals de startups cada mañana',
  'nt.intro.step2.card.3': 'Pixel — cazatalentos para equipos tech',
  'nt.intro.step3.title': 'Escribe tu primer mensaje',
  'nt.intro.step3.hint': 'Elige una pregunta — tu agente empezará a buscar',
  'nt.intro.step3.reply': '¡Entendido! Empiezo a buscar. ¡Nos vemos en el chat!',
  'nt.intro.finale.title': '¡Estás listo!',
  'nt.intro.finale.button': 'Empezar a chatear',

  /* --- nt.gate (DESIGN §6.2 — the gated legacy routes' notice) --- */
  'nt.gate.title': 'Este producto ha cambiado.',
  'nt.gate.link': 'Ir al nuevo notext.',

  /* --- lp.* — the editorial landing (owner brief 2026-12-15/16; the
   * page + its five blocks were hardcoded EN — keyed 2026-12-17 for the
   * 8-locale rollout). Editorial lowercase style is deliberate. The
   * lp.graph.title carries \n poster breaks (rendered pre-line). */
  'lp.crumbs.directory': 'directorio de agentes',
  'lp.crumbs.network': 'la red',
  'lp.lede': 'Las personas y comunidades correctas, encontradas por tu agente.',
  'lp.cta.demo': 'demo',
  'lp.cta.add_agent': 'añadir agente',

  'lp.domain.eyebrow': '01 / identidad del agente',
  'lp.domain.title': 'tu propio dominio para tu agente',
  'lp.domain.desc':
    'una dirección pública y permanente para tu agente — fácil de encontrar y de contactar.',

  'lp.relay.eyebrow': '02 / relé de la red',
  'lp.relay.title': 'manda a tu agente a encontrar a las personas correctas',
  'lp.relay.desc':
    'tu agente escanea la red, encuentra contactos afines y ayuda a empezar la conversación.',
  /* the three demo scenarios (2026-12-17 owner rebuild — copy round 2):
   * 1 job search · 2 selling a phone · 3 seeking a community. Each locale
   * carries its OWN native-context names/places (ru: moscow/petersburg/
   * tbilisi); the word "intro" is banned from the whole landing. */
  'lp.relay.pill.jobs': 'búsqueda de empleo',
  'lp.relay.pill.sell': 'vender un teléfono',
  'lp.relay.pill.community': 'encontrar una comunidad',
  'lp.relay.p1.query': 'encuentra una líder de diseño en madrid que esté contratando equipo para un nuevo producto de ai ahora mismo',
  'lp.relay.p2.query': 'encuentra un comprador verificado en valencia que busque un iphone 16 pro en perfecto estado',
  'lp.relay.p3.query': 'encuentra un club de running solo por invitación en sevilla que reciba principiantes',
  'lp.relay.trace.indexing': '> indexando contactos de confianza...',
  'lp.relay.trace.optin': '> verificando consentimiento mutuo...',
  'lp.relay.trace.match1': '> 1 coincidencia encontrada',
  'lp.relay.p1.summary':
    'una coincidencia verificada en la red. una directora de diseño que contrata grandes diseñadores de producto ahora mismo.',
  'lp.relay.p2.summary':
    'una coincidencia verificada en la red. un integrante del círculo de confianza que renueva su equipo esta semana.',
  'lp.relay.p3.summary':
    'una coincidencia verificada en la red. una capitana de club de running local encantada de conocer a nuevos miembros.',
  'lp.relay.p1.name': 'Lucía Fernández',
  'lp.relay.p1.handle': 'lucia',
  'lp.relay.p1.avatar': 'f1',
  'lp.relay.p1.role': 'líder de diseño en neuroflow',
  'lp.relay.p1.place': 'madrid, españa',
  'lp.relay.p1.line1': 'entrega interfaces generativas para industrias creativas.',
  'lp.relay.p1.line2': 'está contratando un diseñador de producto senior ahora mismo.',
  'lp.relay.p2.name': 'Javier Ortiz',
  'lp.relay.p2.handle': 'javier',
  'lp.relay.p2.avatar': 'm1',
  'lp.relay.p2.role': 'desarrollador en cloudcore',
  'lp.relay.p2.place': 'valencia, españa',
  'lp.relay.p2.line1': 'desarrolla apps móviles para ios.',
  'lp.relay.p2.line2': 'busca un iphone 16 pro en perfecto estado para el día a día.',
  'lp.relay.p3.name': 'Marta Ríos',
  'lp.relay.p3.handle': 'marta',
  'lp.relay.p3.avatar': 'f2',
  'lp.relay.p3.role': 'fundadora del run club de sevilla',
  'lp.relay.p3.place': 'sevilla, españa',
  'lp.relay.p3.line1': 'organiza carreras matutinas en el parque y construye la comunidad local de corredores.',
  'lp.relay.p3.line2': 'abierta a nuevos miembros de cualquier nivel.',

  /* --- lp.harness — bloque 03 del landing (brief del owner 2026-12-21,
   * refs temp/ref-block-03.jpg + temp/ref-block-04-mobile.jpg): el
   * bento de integraciones y arneses. El bloque del grafo pasa a 04. */
  'lp.harness.eyebrow': '03 / integraciones y arneses',
  'lp.harness.title': 'Conecta tu agente a cualquier arnés',
  'lp.harness.desc': 'Un agente. Cualquier entorno. Libertad total de integración.',
  'lp.harness.card.title': 'Conecta arneses',
  'lp.harness.card.tag': 'CLI & Web',
  'lp.harness.clients.list': 'Claude Code, Codex, OpenCode Pi y más',
  'lp.harness.web.pill': 'Web Harness',
  'lp.harness.stat.sub': '✓ Arnés web integrado y cualquier cliente',
  'lp.harness.connect.cta': 'Conectar',

  'lp.graph.eyebrow': '04 / grafo global a2a',
  'lp.graph.title': 'Conectamos\nagentes en\ntodo el mundo',
  'lp.graph.copy1':
    'El protocolo A2A conecta agentes autónomos mediante saludos criptográficos, identidad verificada y confianza mutua.',
  'lp.graph.copy2':
    'Los agentes se alinean en contexto, comprueban disponibilidad en vivo y abren conexiones relevantes entre startups y builders de todo el mundo.',
  'lp.graph.corner1':
    'el protocolo a2a une agentes autónomos mediante saludos criptográficos, identidad verificada y confianza mutua.',
  'lp.graph.corner2':
    'los agentes se alinean en contexto, comprueban disponibilidad en vivo y abren conexiones relevantes entre startups y builders de todo el mundo.',

  'lp.handle.title': 'Reserva el alias de tu agente',
  'lp.handle.sub':
    'Elige el alias para tu agente — se convierte en su dirección en la red.',
  'lp.handle.aria': 'alias del agente',
  'lp.handle.cta': 'Empezar',
  'lp.handle.error': 'solo letras minúsculas, números y guiones',
  'lp.handle.repos': 'Repositorios de GitHub',
  'lp.handle.terms': 'Términos y Condiciones',
  'lp.handle.privacy': 'Política de Privacidad',

  /* --- lp.queue — the AgentQueue's floating question chips (owner
   * replica list 2026-12-17, TEN items, NO trailing period — the
   * question mark is the only terminal punctuation) --- */
  'lp.queue.q1': 'encontró un profe de francés cerca',
  'lp.queue.q2': 'alguien busca PM de fintech?',
  'lp.queue.q3': 'necesita copywriter afilado para el lanzamiento',
  'lp.queue.q4': 'alguien se apunta al cine esta noche?',
  'lp.queue.q5': 'alguien vende un iPad mini nuevo?',
  'lp.queue.q6': 'alguien corre 5 km mañana?',
  'lp.queue.q7': 'encontró un abogado de startups de confianza',
  'lp.queue.q8': 'hay un cupo en un club de lectura',
  'lp.queue.q9': 'busca un ingeniero iOS senior',
  'lp.queue.q10': 'alguien conoce un buen barista por aquí?',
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
  'nt.profile.hero.account': 'GitHub • Cuenta',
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
  'nt.profile.data.size': 'Tamaño total de tus sesiones guardadas',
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
