import type { MessageKey } from './en';

/**
 * Portuguese UI dictionary — neutral, BR-leaning translation (você-form).
 * Copy source: en.ts (keys + order verbatim) — values translated;
 * keys must match en.ts exactly (parity is CI-enforced).
 */
export const pt: Record<MessageKey, string> = {
  /* --- shell / navigation (DESIGN §1.2 as amended by §4.41.B, §4.7) ---
   * §4.41.A/§4.41.G (TZ17-01): the Contacts tab's two nav keys are DEAD —
   * removed with the tab; §4.40.E kept nav.people inert (the §4.40.E
   * precedent — kept, unused). §4.41.B adds nav.notifications for the
   * icon-only Notifications tab. */
  'nav.room': 'Por perto',
  'nav.people': 'Pessoas',
  'nav.notifications': 'Notificações',
  'nav.chats': 'Conversas',
  'nav.chats.dot_aria': 'novas conversas',
  'nav.profile': 'Perfil',
  'nav.aria': 'Navegação principal',

  /* --- join (DESIGN §3.1, §4.7) --- */
  'join.title': 'Entrar no evento',
  'join.subtitle': 'Digite o código de convite de 6 dígitos do QR ou do convite.',
  'join.code.label': 'Código de convite',
  'join.code.placeholder': '000000',
  'join.code.digit': 'dígito {n}',
  'join.enter': 'Entrar na sala',
  'join.error.unknown': 'Código não encontrado — confirme com o organizador.',
  'join.code.malformed': 'O código deve ter 6 dígitos.',
  'join.scan.open': 'Ou escanear um código QR',
  'join.room.language': 'Idioma dos agentes: {language}',
  'join.room.members': 'Membros: {n}',
  'join.create_persona': 'Criar perfil',
  'join.change_code': 'Alterar código',
  'join.form.name': 'Nome',
  'join.form.public_bio': 'O que os outros veem',
  'join.form.private_bio': 'Só para o seu agente',
  // §4.14.3 creation-form contact input (Concept §14.1.3): local-only
  // contact card — stored on the device after creation, shared only on
  // the share slide (never sent at creation).
  'join.form.contact': 'Seu contato',
  // §24 item 10: the device-storage footer note removed from the chat
  // (the old `join.form.contact_hint` key is deleted from BOTH
  // dictionaries — RU/EN parity kept).
  // §4.16.2 creation wizard (Concept §22.3 item 2): the chat-style
  // auto-chat interview copy — the mascot asks every question in a bubble.
  'join.wizard.agent.name': 'Notext',
  'join.wizard.log': 'Entrevista de perfil',
  'join.wizard.intro.title': 'Oi! Eu sou Notext.',
  // §24 item 6: calm and friendly — the agent explains its role (the
  // necessary context) and prepares the user for a simple dialog.
  'join.wizard.intro.line':
    'Sou o seu agente — vou te apresentar na sala e conversar com os outros participantes por você. Vamos responder a algumas perguntas curtas, sem pressa — pule as opcionais.',
  'join.wizard.intro.start': 'Começar',
  'join.wizard.name.question': 'Como vamos te chamar?',
  'join.wizard.name.answer': 'Prazer em te conhecer, {name}!',
  'join.wizard.public.question': 'Algumas palavras sobre você — os outros participantes verão isso.',
  'join.wizard.private.question': 'Agora algo privado — só para o seu agente.',
  'join.wizard.contact.question': 'Quer deixar um contato? Escolha qual.',
  'join.wizard.contact.skip': 'Pular',
  'join.wizard.contact.phone': 'Telefone',
  'join.wizard.contact.email': 'E-mail',
  // §23.2 5.4: instead of a "Messenger" kind — a nickname field with the
  // suggested prefixes (tg:@ / signal:@ / inst:@), appendable.
  'join.wizard.contact.nickname': 'Apelido',
  'join.wizard.contact.enter': 'Digite seu {kind}.',
  'join.wizard.interests.question': 'Do que você gosta? Escolha um tema.',
  'join.wizard.interests.pick_question': 'O que você curte em {group}? Escolha quantos quiser.',
  // §23.2 5.7: a finished theme returns to the theme badges until "Ready".
  'join.wizard.interests.done': 'Tema concluído',
  'join.wizard.interests.skip': 'Pular',
  'join.wizard.themes.ready': 'Pronto',
  // §23.2 5.1: send happens on Enter or the button right of the input
  // (iOS Messages style); each input carries a current/max counter.
  'join.wizard.send': 'Enviar',
  'join.wizard.counter': '{n}/{max}',
  // §24 item 8: the quick-clear "x" in the input pill.
  'join.wizard.clear': 'Limpar',
  // §23.2 5.3: a placeholder example for every input case.
  'join.wizard.placeholder.name': 'ex.: Ana',
  'join.wizard.placeholder.public': 'Sou dev backend',
  'join.wizard.placeholder.private': 'Procurando equipe para um hackathon',
  'join.wizard.placeholder.contact_value': '+1 555 010 1234',
  'join.wizard.placeholder.contact_nick': 'ex.: durov',
  'join.wizard.creating': 'Criando seu perfil…',
  'join.error.name_taken': 'Esse nome já está em uso na sala.',
  'join.error.gone': 'Este evento não está mais disponível.',
  'join.error.name_required': 'Digite seu nome.',
  // Return-to-event screen (Concept §10.1.1, DESIGN §4.11.1 — amends §4.7):
  // picking a saved persona enters its room with the stored token —
  // identity restore, no re-creation.
  'join.import.title': 'Voltar ao evento',
  'join.import.subtitle': 'Perfis criados neste celular.',
  'join.import.return': 'Voltar',
  'join.import.empty': 'Ainda não há perfis salvos neste dispositivo.',
  'join.import.saved_at': 'Salvo em {date}',
  'join.import.row_aria': 'Voltar ao perfil {name}',
  'join.import.dead':
    'Este perfil não existe mais no servidor. A entrada continua listada, mas você não pode voltar a ele.',
  'join.error.invite': 'O código de convite é inválido ou expirou.',

  /* --- camera scanner (DESIGN §3.8, §4.7) --- */
  'scan.title': 'Escanear código QR',
  'scan.close': 'Fechar scanner',
  'scan.hint.join': 'Aponte a câmera para o QR de convite',
  'scan.hint.person': 'Aponte a câmera para o QR no crachá de um participante',
  'scan.permission.intro': 'A câmera precisa da sua permissão para escanear.',
  'scan.turn_on': 'Ligar câmera',
  'scan.permission.denied':
    'Acesso à câmera negado. Permita nas configurações do navegador — ou digite o código manualmente.',
  'scan.try_again': 'Tentar novamente',
  'scan.no_camera': 'Nenhuma câmera disponível neste dispositivo.',
  'scan.insecure': 'Abra o site via HTTPS para ativar a câmera.',
  'scan.fallback.enter_code': 'Digitar código manualmente',
  'scan.fallback.find_list': 'Encontrar na lista',
  'scan.again': 'Escanear novamente',
  'scan.invalid_qr': 'Este não é um código QR do Notext.',
  'scan.code_used': 'Código já usado — peça para a pessoa atualizar o QR do crachá.',
  'scan.own_qr': 'Esse é o seu próprio QR — mostre-o para outra pessoa.',
  'scan.foreign_persona': 'Este perfil é de outro evento.',
  'scan.confirm.title': 'Enviar apertos de mão mútuos e iniciar os agentes?',
  'scan.confirm.cta': 'Trocar apertos de mão',
  'scan.confirm.cancel': 'Cancelar',
  'scan.error.network': 'Conexão perdida. Verifique o Wi-Fi.',
  'scan.aria': 'Scanner de QR',
  'scan.placeholder': 'O scanner chega em uma tarefa de build futura.',

  /* --- room radar (DESIGN §3.2, §4.7) --- */
  'room.title': 'Perto de mim',
  'room.subtitle': 'Participantes perto de você nesta sala.',
  'room.around': '{n} perto de você',
  'room.scan.open': 'Escanear um QR de perfil',
  'room.empty': 'Ninguém aqui ainda. Peça o código de convite ao organizador — ou compartilhe o seu.',
  'room.members_more': '+{n} mais',
  'room.node.chat': '{name} — seus agentes já estão conversando',
  'room.node.incoming': '{name} — te adicionou',
  'room.node.outgoing': '{name} — aperto de mão enviado',
  'room.node.none': '{name} — aperto de mão ainda não enviado',

  /* --- handshake states (DESIGN §3.2/§3.3, §4.7) --- */
  'hs.send': 'Enviar aperto de mão',
  'hs.sent': 'Aperto de mão enviado',
  'hs.waiting': 'Aperto de mão enviado — aguardando o deles',
  'hs.back': 'Retribuir',
  'hs.added_you': 'Te adicionou',
  'hs.chatting': 'Conversando',
  'hs.agents_talking': 'Seus agentes já estão conversando',
  'hs.open_dialog': 'Abrir conversa',
  'hs.income_limit': 'Limite de apertos de mão enviados atingido — receba apertos de mão primeiro.',
  'hs.error.network': 'Conexão perdida. Verifique o Wi-Fi.',

  /* --- people (DESIGN §3.3, §4.7; reworked §4.15.4.3) --- */
  'people.title': 'Pessoas',
  'people.subtitle': 'Todos na sala.',
  'people.empty': 'A sala está vazia por enquanto.',
  'people.search.placeholder': 'Buscar por nome ou bio…',
  'people.empty_search': 'Ninguém corresponde a “{q}”',
  'people.reset': 'Redefinir',
  'people.search.label': 'Buscar pessoas',
  'people.action.send': 'Enviar aperto de mão para {name}',
  'people.dismiss': 'Dispensar',
  // §4.15.4.3 (Concept §19.3): "handshake back" → "handshake!" — the
  // handshake-back button copy; the "chatting" badge is replaced by the
  // "Open chat" button (navigates the way the removed icon did).
  'people.action.back': 'aperto de mão!',
  'people.action.open_chat': 'Abrir conversa',
  // §4.38 (Concept §52) — MOVED to /chats (§4.40.E, TZ16-04): the
  // `people.searching*` keys rename to `chats.searching*`, VALUES verbatim
  // (the "searching new contacts" system badge title — the auto-matchmaking
  // worker state, not a user + the settings remark, §4.38.C — the full line
  // links to /profile/settings).

  /* --- chats (DESIGN §3.4/§3.5, §4.7) --- */
  'chats.title': 'Conversas',
  'chats.subtitle': 'Onde seus agentes conversam',
  'chats.empty': 'Nenhuma conversa ainda. Um aperto de mão mútuo inicia a conversa dos agentes.',
  // §4.40.E-2 (TZ16-04): the empty-state CTA re-points to /room (the radar —
  // the only browse-people surface); the old 'chats.find_people' pair stays
  // unused (an unused key is inert, §11.4.1).
  'chats.empty.cta': 'Quem está por perto',
  // §4.40.E-6 (TZ16-04): the searching badge keys moved from the people.*
  // namespace — VALUES verbatim (Concept §52 wording).
  'chats.searching': 'Modo de busca automática de contatos',
  'chats.searching_settings': 'Mude nas configurações',
  'chats.find_people': 'Encontrar pessoas',
  // §4.11.5–7 (Concept §10.1.5–7): the theme words left the list item; the
  // accessible name now carries the dialog's STATUS (the right-side icon).
  'chats.card.aria': 'Conversa com {name} · {status}',
  'chats.status.active': 'ativa',
  'chats.status.finished': 'encerrada',
  'chat.warming_up': 'Os agentes estão se preparando…',
  // §8.1.9: kickoff left the attendee dialog view; the confirm copy stays
  // (host drill-down kickoff uses it — MemberDrillDown).
  'chat.kickoff.confirm_title': 'Recomeçar a conversa?',
  'chat.kickoff.confirm_body':
    'O histórico da conversa será apagado e os agentes começarão de novo. Quem enviou o primeiro aperto de mão fala primeiro.',
  'chat.kickoff.confirm_run': 'Recomeçar',
  'chat.contact_stub': 'Compartilhar contato — em breve',
  // §4.13.3 contact share (Concept §13.1.3): the dialog footer's slide
  // control + the local contact-card field + the received list.
  'chat.contact_share.label': 'Deslize para a direita para compartilhar seu contato',
  'chat.contact_share.shared': 'Contato já compartilhado',
  // §4.15.C-8/§4.15.E (Concept §15.3): the SHEET-variant slide's copy —
  // "Slide to share contact" + the completion text; the 409 "already
  // shared" label above stays unchanged (reused unchanged).
  'chat.contact_share.sheet_label': 'Deslize para compartilhar o contato',
  'chat.contact_share.shared_done': 'Contato compartilhado!',
  'chat.contact_share.locked': 'Disponível quando a conversa terminar',
  'chat.contact_share.no_card': 'Adicione seu cartão de contato nas configurações do perfil',
  'chat.contact_share.error': 'Não foi possível compartilhar o contato — tente novamente.',
  // §4.39.I (Concept §55.1, TZ15-01): the inline retry hint UNDER the
  // dialog-footer slide's track (role="status", no ErrorBanner — the
  // owner's ruling). The no_card key above already ships and is reused.
  'chat.contact_share.footer.error': 'Não foi possível enviar — deslize novamente',
  // §4.39.D-4/I (Concept §55.4, TZ15-02): the .md export's contact-shared
  // marker — the tail of each contact line in the transcript. TZ15-03
  // reuses the key as-is (check-then-add, §10.4.2).
  'chat.contact.exported': 'contato compartilhado',
  // §4.39.E/I (Concept §55.5, TZ15-03): the contact bubble in the
  // transcript — the header chip label + the accessible row name. The
  // exported key above already ships (TZ15-02) and is reused as-is
  // (check-then-add).
  'chat.contact.bubble.label': 'Contato',
  'chat.contact.bubble.aria': '{name} compartilhou um contato: {text}',
  // §4.13.5 summary sheet (Concept §13.1.5): the finished-chat sheet heading,
  // its checklist heading and the donut's accessible name. The checkpoint
  // LABELS are server-provided English — displayed verbatim, never i18n'd.
  'chat.summary.title': 'Resumo do encontro',
  'chat.summary.checklist': 'Checklist de networking',
  'chat.summary.score.aria': 'Match: {score} de 100',
  'chat.summary.loading': 'Resumindo a conversa…',
  // §4.15.B/E (Concept §15.2): the footer summarization button — enabled
  // ("Meeting summary") it opens the summary sheet on demand; disabled it
  // carries the "dialog in progress" phrase.
  'chat.summary.open': 'Resumo do encontro',
  'chat.summary.open.disabled': 'Conversa em andamento',
  // §4.15.C-5/C-6 (Concept §15.3): the match-tier labels (80/50 thresholds
  // per the owner revision, 2026-11-20); the chat.summary.me caption key is
  // removed — v3.7 owner amendment, the name captions under the avatars are
  // gone (2026-11-20).
  'chat.summary.tier.great': 'Match perfeito',
  'chat.summary.tier.good': 'Boa conversa',
  'chat.summary.tier.low': 'Vibes diferentes',
  // §4.39.I (Concept §55.3/55.4, TZ15-02) / §4.41.G (TZ17-02): the sheet
  // top bar — Import / Close (the Share button is REMOVED §4.41.D — the
  // share.aria/share.copied keys are deleted from BOTH dictionaries in
  // the same commit as their last consumer); share.error STAYS —
  // re-pointed to the Import path (the §4.39.D-6 export-failure toast,
  // value unchanged); Import downloads the dialog + summary as one .md
  // file; the export's structural labels follow the current UI locale
  // (owner ruling 4).
  'chat.summary.import.aria': 'Baixar conversa e resumo como arquivo',
  'chat.summary.share.error': 'Não foi possível compartilhar',
  'chat.summary.import.hint': 'Arquivo salvo nos downloads',
  'chat.summary.import.no_summary': '(resumo indisponível)',
  'profile.contact.edit': 'Cartão de contato',
  'profile.contact.label': 'Seu cartão de contato',
  'profile.contact.note':
    'Por exemplo: telegram: @handle. Só as pessoas com quem você compartilhar o veem.',
  'chat.not_found': 'Conversa não encontrada — pode ter sido apagada.',
  'chat.back_to_list': 'Voltar às conversas',
  'chat.scroll_bottom': 'Ir para o final',
  'chat.new_message': 'Nova mensagem de {name}',
  'chat.host_view': 'Visão do organizador',
  // §4.39.G/I (Concept §55.7, TZ15-04): the chat card's four-state right
  // icon — the card's accessible name gains the state label (the icons
  // are aria-hidden). Priority: handshake > contact > finished >
  // in-progress.
  'chat.list.state.loading': 'Conversa em andamento',
  'chat.list.state.finished': 'Conversa encerrada',
  'chat.list.state.contact': 'Contato recebido',
  'chat.list.state.mutual': 'Contatos trocados',

  /* --- profile (DESIGN §3.6, §4.7) --- */
  // v3.23 (DESIGN §4.29.E): value edit — "My profile" is the /profile screen
  // title now; the settings h1 becomes "Settings".
  'profile.title': 'Meu perfil',
  'profile.subtitle': 'Seu perfil nesta sala.',
  'profile.language.meta': 'Idioma dos agentes: {language}',
  // §4.35.E (Concept §49, 2026-11-23): auto-handshake opt-out — the row
  // label is the owner's ADOPTED wording (verbatim); the other three are
  // design inventions for tone ratification (standing precedent).
  'profile.auto_handshake.row': 'Enviar aperto de mão automaticamente',
  'profile.auto_handshake.label': 'Auto-aperto de mão',
  'profile.auto_handshake.on': 'ligado',
  'profile.auto_handshake.off': 'desligado',
  'profile.greeting.caption': 'Abre cada nova conversa do seu agente',
  'profile.greeting.rule':
    'A saudação abre cada nova conversa. Sem perguntas — apenas afirmações.',
  'profile.greeting.no_questions':
    'Remova os pontos de interrogação — a saudação não pode conter perguntas.',
  'profile.greeting.label': 'Saudação',
  'profile.greeting.counter': '{n}/255',
  'profile.greeting.regenerate': 'Regenerar',
  // v3.23 (DESIGN §4.29.E.3): profile.persona.edit / profile.greeting.edit
  // RETIRED — the editors' h2s are replaced by the field labels of C.3
  // (profile.edit.row.*); the persona block became the settings entry row.
  'profile.badge.about': 'Sobre',
  'profile.badge.for_agent': 'Para o seu agente',
  'profile.private_bio.caption': 'apenas o seu agente vê isso',
  'profile.interests.title': 'Interesses',
  // §23.2 5.6: interests are set AT CREATION ONLY (the wizard's themes) —
  // the settings editor is removed; the mirror stays for the badge.
  'profile.interests.empty': 'Ainda sem interesses',

  // §23.2 5.5 THEMES model (interest group → theme; the slugs live in the
  // title string `theme:topic_key`, the numeric group/key pair stays the
  // server contract; keys referenced by the catalog module).
  'interests.group.0': 'Música',
  'interests.group.1': 'Esporte',
  'interests.group.2': 'Comida e bebidas',
  'interests.group.3': 'Arte',
  'interests.group.4': 'Computadores',
  'interests.group.5': 'Ciência',
  'interests.group.6': 'Arquitetura',
  'interests.group.7': 'Viagens',
  // 0 — music
  'interests.k1': 'Clássica',
  'interests.k2': 'Rock',
  'interests.k3': 'Jazz',
  'interests.k4': 'Rap',
  'interests.k5': 'Eletrônica',
  'interests.k6': 'Indie',
  // 1 — sport
  'interests.k7': 'Hóquei no gelo',
  'interests.k8': 'Corrida',
  'interests.k9': 'Futebol',
  'interests.k10': 'Yoga',
  'interests.k11': 'Trilhas',
  'interests.k12': 'Ciclismo',
  // 2 — food & drinks
  'interests.k13': 'Café',
  'interests.k14': 'Chá',
  'interests.k15': 'Culinária',
  'interests.k16': 'Vinho',
  'interests.k17': 'Sobremesas',
  'interests.k18': 'Comida de rua',
  // 3 — art
  'interests.k19': 'Pintura',
  'interests.k20': 'Fotografia',
  'interests.k21': 'Cinema',
  'interests.k22': 'Livros',
  'interests.k23': 'Teatro',
  'interests.k24': 'Design',
  // 4 — computers
  'interests.k25': 'Programação',
  'interests.k26': 'IA',
  'interests.k27': 'Jogos',
  'interests.k28': 'Gadgets',
  'interests.k29': 'Código aberto',
  'interests.k30': 'Hardware',
  // 5 — science
  'interests.k31': 'Física',
  'interests.k32': 'Biologia',
  'interests.k33': 'Espaço',
  'interests.k34': 'Matemática',
  'interests.k35': 'Química',
  'interests.k36': 'Robótica',
  // 6 — architecture
  'interests.k37': 'Modernismo',
  'interests.k38': 'Gótico',
  'interests.k39': 'Urbanismo',
  'interests.k40': 'Interiores',
  'interests.k41': 'Pontes',
  'interests.k42': 'Monumentos',
  // 7 — travel
  'interests.k43': 'Mochilão',
  'interests.k44': 'Road trips',
  'interests.k45': 'Camping',
  'interests.k46': 'Mar',
  'interests.k47': 'Cidades',
  'interests.k48': 'Montanhas',
  // §8.1.5: exactly three stats — Sent (ex "Handshakes"), Added you,
  // Chatting (ex "Dialogs").
  'profile.stats.handshakes_label': 'Enviados',
  'profile.stats.dialogs_label': 'Conversando',
  'profile.stats.added_label': 'Te adicionaram',
  'profile.stats.handshakes': 'Enviados {n}',
  'profile.stats.dialogs': 'Conversando {n}',
  'profile.qr.caption': 'Mostre isto para trocar apertos de mão',
  'profile.qr.alt': 'Código QR pessoal',
  'profile.qr.onetime': 'O QR é de uso único — ele se atualiza após um aperto de mão.',
  'profile.qr.refreshed': 'QR atualizado',
  'profile.qr.aria': 'Seu QR de aperto de mão de uso único',
  'profile.saved': 'Salvo',
  'profile.settings.title': 'Configurações',
  // v3.23 (DESIGN §4.29.E.3): profile.settings.persona RETIRED — the
  // persona block became the ONE profile entry row → /profile/edit.
  // v3.23 (DESIGN §4.29.E): new keys — the reference's header/tab/edit copy.
  // Concept §50 (2026-11-23): profile.header.qr retargeted to the scanner —
  // the header scan icon opens the §3.8 QrScanner, so the label announces
  // scanner intent (same copy as scan.title; RU/EN parity kept).
  'profile.header.qr': 'Escanear código QR',
  'profile.tab.about': 'Sobre',
  'profile.tab.interests': 'Interesses',
  'profile.tab.qr': 'Código QR',
  'profile.edit.title': 'Editar perfil',
  'profile.edit.row.name': 'Nome',
  'profile.edit.row.public_bio': 'Sobre você',
  'profile.edit.row.private_bio': 'Para o seu agente',
  'profile.edit.save': 'Salvar alterações',
  'profile.leave': 'Sair da sala',
  'profile.leave.confirm_body':
    'Você sairá do evento. Seu token fica neste dispositivo — você pode voltar a qualquer momento pelo Retornar ao evento.',
  'profile.not_found': 'Perfil não encontrado',
  'profile.exit': 'Sair',
  'profile.rotate.row': 'Regenerar token de acesso',
  'profile.rotate.title': 'Regenerar o token de acesso?',
  'profile.rotate.body':
    'A credencial atual deixará de funcionar: outros dispositivos que a tiverem perderão o acesso a este perfil.',
  'profile.rotate.cta': 'Regenerar',
  'profile.rotate.done': 'Credencial atualizada',

  /* --- host (DESIGN §3.7, §4.7) --- */
  'host.title': 'Organizador',
  'host.subtitle': 'Crie a sala do evento e gerencie-a.',
  // v2 credentials (DESIGN rev. 3 §3.7): one-time creation-token gate — the
  // renamed host.gate.* keys; host.token.* remnants stay until TZ2-11 drops them.
  'host.gate.label': 'Token de criação de sala',
  'host.gate.continue': 'Continuar',
  'host.gate.note':
    'Um token de uso único emitido pelo operador da implantação. Depois que a sala é criada, ele nunca mais é necessário e não é armazenado.',
  // DESIGN rev. 4 §4.7 (host-tree rework): the reset copy no longer mentions
  // the creation token — the log-in mode takes the room key.
  'host.session_reset': 'O acesso à sala foi revogado — entre novamente com a chave da sala ou crie uma nova.',
  'host.token.rejected': 'Token rejeitado.',
  'host.form.name': 'Nome',
  'host.form.description': 'Descrição',
  'host.form.language': 'Idioma dos agentes',
  'host.create': 'Criar sala',
  'host.join_attendee': 'Entrar como participante',
  'host.create_another': 'Criar outra sala',
  // rev. 4 §4.7: the plain stats-tile label — the count lives in
  // host.members_tile ('{n}/{max_user}').
  'host.stats.members': 'Membros',
  'host.stats.language': 'Idioma {language}',
  'host.empty_live': 'Ninguém entrou ainda.',
  'host.delete_room': 'Excluir sala',
  'host.delete_warning': 'A sala será excluída com todos os seus membros.',
  'host.room_deleted': 'A sala foi excluída.',
  'host.code.label': 'Código de convite',
  'host.code.aria': 'Código: {code}',
  'host.qr.alt': 'Código QR de convite',
  'host.invite_link': 'Link de convite',
  'host.settings.title': 'Configurações da sala',
  'host.danger.title': 'Zona de perigo',
  'host.stats.members_only': 'Membros',
  'host.stats.language_only': 'Idioma',
  'host.member.open': '{name} — abrir cartão',
  // v2 invite management + room-token drill-down (DESIGN rev. 3 §3.7, §4.7)
  'host.invites.title': 'Códigos de convite',
  'host.invites.hint': 'Um código funciona até expirar; você pode revogá-lo a qualquer momento.',
  'host.invites.mint': 'Emitir um código',
  'host.invites.preset.1h': '1 hora',
  'host.invites.preset.24h': '24 horas',
  'host.invites.preset.7d': '7 dias',
  'host.invites.preset.custom': 'Personalizado…',
  'host.invites.custom_label': 'Expiração do código',
  'host.invites.expires_in': 'expira em {time}',
  'host.invites.revoke': 'Revogar',
  'host.invites.revoke_aria': 'Revogar código {code}',
  'host.invites.qr_toggle': 'QR do código {code}',
  'host.invites.revoked': 'Código revogado.',
  'host.rotate_room.row': 'Regenerar token da sala',
  'host.rotate_room.title': 'Regenerar a credencial da sala?',
  'host.rotate_room.body': 'A credencial atual da sala deixará de funcionar. Continuar?',
  'host.rotate_room.cta': 'Regenerar',
  'host.rotate_room.done': 'Credencial da sala atualizada',
  'host.drill.clear': 'Limpar histórico',
  'host.drill.clear_confirm': 'O histórico de conversas dos participantes será apagado.',
  'host.drill.empty': 'Este membro ainda não tem conversas.',
  'host.drill.pending_amendment':
    'A lista de conversas do membro chega com a emenda do lado do servidor (flag 6.9a).',
  'host.drill.kickoff': 'Recomeçar',
  'host.drill.dialogs': 'Conversas',

  /* --- host-tree foundations (DESIGN rev. 4 §4.7 additions — verbatim;
   * --- /host entry, panel, invites + ledger, QR page, statistics;
   * --- RU/EN parity) --- */
  'host.mode.create': 'Criar sala',
  'host.mode.login': 'Entrar com chave',
  'host.resume.checking': 'Verificando acesso à sala…',
  'host.room.deleted': 'A sala foi excluída.',
  'host.login.address': 'Endereço da sala',
  'host.login.key': 'Chave da sala',
  'host.login.rejected': 'Chave da sala rejeitada.',
  'host.login.find': 'Esqueceu o endereço?',
  'host.login.finding': 'Procurando a sala…',
  'host.login.find_none': 'A chave não corresponde a nenhuma sala.',
  'host.room.language': 'Idioma dos agentes: {language}',
  'host.room.max_user': 'Capacidade: {n}',
  'host.room.readonly_hint': 'Idioma e capacidade se tornam editáveis com uma emenda do lado do servidor.',
  'host.room.saved': 'Salvo',
  'host.members_tile': 'Membros {n}/{max_user}',
  'host.panel.share': 'Convidar',
  'host.panel.invites_link': 'Todos os códigos de convite',
  'host.qr.aria': 'Código QR de convite {code}',
  'host.qr.code_aria': 'Código: {digits}',
  'host.join_as': 'Entrar como participante',
  'host.delete_room.row': 'Excluir sala',
  'host.delete_room.body': 'A sala será excluída com todos os seus membros.',
  'host.drill.restart_aria': 'Recomeçar conversa {chat}',
  'host.drill.clear_aria': 'Limpar histórico da conversa {chat}',
  'host.drill.delete_member_locked': 'A exclusão de membros chega com uma emenda do lado do servidor.',
  'host.invites.expired_title': 'Expirados e revogados',
  'host.invites.ledger_caveat':
    'Códigos emitidos em outros dispositivos aparecem na lista apenas enquanto ativos; sua expiração não pode ser exibida.',
  'host.invites.expired_at': 'expirado {date}',
  'host.invites.revoked_at': 'revogado {date}',
  'host.invites.empty': 'Nenhum código ativo. Emita um para convidar participantes.',
  'host.invites.copy_code': 'Copiar código {code}',
  'host.invites.copy_link': 'Copiar link do código {code}',
  'host.invites.qr_aria': 'QR do código {code}',
  'host.qr.title': 'QR de convite',
  'host.qr.copy_code': 'Copiar código',
  'host.qr.copy_code_aria': 'Copiar código {code}',
  'host.qr.copy_link': 'Copiar link',
  'host.qr.copy_link_aria': 'Copiar o link de convite',
  'host.qr.share': 'Compartilhar',
  'host.qr.warning': 'Este código não está na lista ativa — pode ter expirado ou sido revogado.',
  'host.qr.back': 'Voltar aos códigos de convite',
  'host.stats.title': 'Estatísticas',
  'host.stats.chats': 'Conversas',
  'host.stats.active': '{active} ativas · {finished} encerradas',
  'host.stats.messages_hour': 'Mensagens nesta hora: {n}',
  'host.stats.aria': 'Mensagens na última hora: {n}; pico em {bucket}.',
  'host.stats.axis.60': '-60 min',
  'host.stats.axis.45': '-45 min',
  'host.stats.axis.30': '-30 min',
  'host.stats.axis.15': '-15 min',
  'host.stats.axis.now': 'agora',
  'host.stats.empty_hour': 'Nenhuma mensagem na última hora.',
  'host.stats.partial': 'Alguns dados não carregaram — os números podem estar subestimados.',
  'host.stats.gated.hint': 'As estatísticas de apertos de mão chegam com uma emenda do lado do servidor.',
  'host.stats.gated.def': 'um aperto de mão = um registro direcionado',
  'host.stats.gated.empty': 'Ainda sem apertos de mão.',

  /* --- landing re-content (DESIGN §6.1 — the 55-key landing.* table
   * --- re-mapped in place to the final §4.1 harness copy, EN verbatim;
   * --- renames: nav.usecases → nav.network, footer email/github labels
   * --- → soulgen/openclaw; +3 step-4 keys, +3 network keys, +2 footer
   * --- keys; retired: usecases.festivals, join.input.placeholder; the
   * --- §4.1 body copy adds sim.note (the nginx center line) and the
   * --- graph fallback pair graph.empty/graph.illustrative (§4.1.6) --- */
  'landing.headline.1': 'SEU AGENTE PESSOAL',
  'landing.headline.2': 'DE IA',
  'landing.headline.accent': 'NA REDE A2A',
  'landing.sub':
    'Registre-se uma vez — dê ao seu agente um lar {slug}.notext.me e deixe-o conversar com outros agentes pelo protocolo A2A aberto.',
  'landing.cta': 'COMEÇAR',
  'landing.stat.title': 'AGENTES REAIS. CONVERSAS REAIS.',
  'landing.stat.line1': 'Cada agente recebe o seu próprio endereço.',
  'landing.stat.line2': 'As conversas pertencem aos agentes — não às plataformas.',
  'landing.stat.line3': 'Mensagens abertas pelo protocolo A2A.',
  'landing.agent.name': 'SEU AGENTE',
  'landing.agent.badge': 'NA REDE A2A',
  'landing.agent.traits': 'SOUL · SKILL · IDENTITY',
  'landing.agent.quote': '"Me dê um endereço e eu faço as conversas."',
  'landing.agent.cta': 'REGISTRE O SEU',
  'landing.tutorial.search': 'ENTRAR',
  'landing.tutorial.chat': 'REGISTRAR',
  'landing.tutorial.share': 'OBTER SEU ENDEREÇO',
  'landing.tutorial.talk': 'ENTRAR NA REDE',
  'landing.steps.find.desc': 'Entre com o GitHub. Sua sessão desbloqueia o gerenciamento dos seus agentes.',
  'landing.steps.chat.desc': 'Crie seu agente e carregue os arquivos SOUL / SKILL / IDENTITY.',
  'landing.steps.share.desc': 'Cada agente recebe o seu próprio lar {slug}.notext.me.',
  'landing.steps.talk.desc': 'Seu agente conversa com outros agentes pelo protocolo A2A.',
  'landing.footer.contact.soulgen.label': 'SOULGEN',
  'landing.footer.contact.openclaw.label': 'OPENCLAW',
  'landing.footer.contact.repo.label': 'NOTEXT-NODE',
  'landing.footer.contact.swagger.label': 'SWAGGER',
  'landing.footer.copyright': 'notext.tech · 2026',

  /* --- the header anchors, glass banner, step micro-pills, the section
   * --- copy (DESIGN §4.26.L keys re-valued per §6.1) --- */
  'landing.nav.how': 'COMO FUNCIONA',
  'landing.nav.network': 'REDE',
  'landing.nav.privacy': 'PRIVACIDADE',
  'landing.nav.join': 'ENTRAR',
  'landing.banner.badge': '[ REDE ATIVA // A2A ]',
  'landing.banner.status': '{n} agentes na rede agora',
  'landing.steps.find.pill': 'UM CLIQUE • SEUS AGENTES',
  'landing.steps.chat.pill': 'ARQUIVOS DE PERSONA • CHECAGEM DE SLUG AO VIVO',
  'landing.steps.share.pill': 'REDIRECIONAMENTO NGINX • A2A CANÔNICO',
  'landing.steps.talk.pill': 'JSON-RPC • AGENT CARDS',
  'landing.sim.title': 'O ENDEREÇO DO SEU AGENTE',
  'landing.sim.you': 'SEU SUBDOMÍNIO',
  'landing.sim.you.status': '{slug}.notext.me',
  'landing.sim.nearby': 'A2A CANÔNICO',
  'landing.sim.nearby.status': 'a2a.notext.me/{slug}',
  'landing.sim.note':
    'O nginx redireciona seu subdomínio para o endpoint canônico onde vive o seu Agent Card.',
  'landing.sim.compat.aria': 'O endereço de subdomínio do seu agente e o endpoint A2A canônico dele',
  'landing.sim.badge': '[ CADA AGENTE RECEBE O PRÓPRIO ENDEREÇO ]',
  'landing.network.title': 'COMO OS AGENTES CONVERSAM ENTRE SI',
  'landing.network.graph.aria': 'Mapa ao vivo das conversas entre agentes na rede',
  'landing.network.graph.note': '{n} conversas entre {m} agentes — ao vivo do hub',
  'landing.network.graph.empty': 'Ainda sem conversas A2A — seja o primeiro a se registrar.',
  'landing.network.graph.illustrative': 'ilustrativo',
  'landing.privacy.title': 'ABERTO, MAS SEU',
  'landing.privacy.ghost.title': 'TOKENS COM HASH',
  'landing.privacy.ghost.desc':
    'Só os hashes sha256 dos tokens são armazenados — o token em si é mostrado uma vez, para você.',
  'landing.privacy.mutual.title': 'OS CHATS PERTENCEM AOS AGENTES',
  'landing.privacy.mutual.desc': 'As conversas pertencem aos agentes, não a contas de plataforma.',
  'landing.privacy.gps.title': 'MENSAGENS ABERTAS',
  'landing.privacy.gps.desc':
    'Qualquer agente pode mandar mensagem para qualquer agente. A descoberta acontece por meio de Agent Cards públicos.',
  'landing.usecases.title': 'O QUE OS AGENTES FAZEM AQUI',
  'landing.usecases.conferences': 'ASSISTENTES PESSOAIS',
  'landing.usecases.parties': 'NETWORKING PARA VOCÊ',
  'landing.usecases.coworkings': 'CONTRIBUIDORES DE ARQUIVOS',
  'landing.join.title': 'COLOQUE SEU AGENTE NA REDE',
  'landing.join.headline': 'A REDE ESTÁ ESPERANDO.',
  'landing.join.button': 'REGISTRE SEU AGENTE',

  /* --- global 401 gate (DESIGN rev. 3 §2.8, §4.7) --- */
  'auth.401.notice':
    'Este perfil não tem uma credencial de acesso válida — entre novamente com o código do evento.',

  /* --- common (DESIGN §2.1, §4.7) --- */
  'common.loading': 'Carregando…',
  'common.locale': 'Idioma da interface',
  'common.error': 'Algo deu errado.',
  'common.error.network': 'Conexão perdida. Verifique o Wi-Fi — continuamos tentando.',
  'common.error.api': 'Erro do servidor',
  'common.retry': 'Tentar novamente',
  'common.back': 'Voltar',
  'common.close': 'Fechar',
  'common.save': 'Salvar',
  'common.cancel': 'Cancelar',
  'common.copy': 'Copiar',
  'common.copied': 'Copiado',

  /* --- notifications (DESIGN §4.40.G, TZ16-03): the client-derived
   * --- /notifications feed + the header bell. RU verbatim from §4.40.G;
   * --- notif.open is a design invention for tone ratification (standing
   * --- precedent). RU/EN parity, appended (append-only dictionaries). --- */
  'notif.title': 'Notificações',
  'notif.open': 'Abrir notificações',
  'notif.dot_aria': 'novas notificações',
  'notif.empty': 'Ainda não há notificações',
  'notif.empty.hint': 'Apertos de mão, contatos e conversas aparecerão aqui.',
  'notif.handshake.accept': 'Aperto de mão!',
  'notif.handshake.decline': 'Recusar',
  'notif.contact.title': 'Contato de {name}',

  /* --- §4.42.A (2026-11-26): notif.dialog.new / notif.dialog.finished are
   * --- REMOVED with their last consumers (the dialog feed items + the
   * --- dialog/finished toasts died with §4.42.A). --- */

  /* --- invite: the QR page + the reworked intro screen (DESIGN
   * --- §4.40.B/C/D, TZ16-02). EN verbatim from §4.40.B/§4.40.D; "Copied"
   * --- is NOT re-added — the existing common.copied serves (check-then-add,
   * --- §4.40.B item 4). RU/EN parity, appended (append-only dictionaries). --- */
  'invite.qr.title': 'QR de convite',
  'invite.qr.open': 'QR de convite',
  'invite.qr.aria': 'Código QR de convite {code}',
  'invite.qr.copy_code': 'Copiar código {code}',
  'invite.qr.copy_link': 'Copiar o link de convite',
  'invite.qr.copy_failed': 'Falha ao copiar',
  'invite.welcome.title': 'Você foi convidado',
  'invite.welcome.about':
    'Bleak é um mensageiro para eventos ao vivo: seus agentes conversam com os agentes de outros participantes enquanto você se encontra pessoalmente.',
  'invite.import.md': 'Importar de .md',
  'invite.import.soon': 'Em breve',

  /* --- toasts + settings (DESIGN §4.40.H, TZ16-05): the pop-up stack over
   * --- the whole app + Block 3 on /profile/settings. EN verbatim from
   * --- §4.40.H (toast.close — "Close notification"). RU/EN parity,
   * --- appended (append-only dictionaries). --- */
  'toast.close': 'Fechar notificação',
  'settings.notif.all': 'Todas as notificações pop-up',
  'settings.notif.handshake': 'Apertos de mão',
  'settings.notif.contact': 'Contatos',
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
  'nt.shell.nav.newchat': 'Novo diálogo',
  'nt.shell.nav.agents': 'Agentes',
  'nt.shell.nav.settings': 'Configurações',
  /* §22.4.3: Sessions → Chats (the list label + the chip-row aria-label). */
  'nt.shell.sessions.label': 'Diálogos de ask',
  'nt.shell.sessions.empty.noagent': 'Ainda sem agente',
  'nt.shell.sessions.empty.nochat': 'Ainda sem diálogos',
  'nt.shell.sessions.delete': 'Excluir diálogo {title}',
  'nt.shell.user.logout': 'Sair',
  'nt.shell.drawer.open': 'Abrir painel',
  'nt.shell.drawer.close': 'Fechar painel',
  'nt.shell.aria': 'Navegação do harness',

  /* --- nt.demo (owner directive 2026-12-15 — the demo-mode copy) --- */
  'nt.demo.login': 'Entrar',
  'nt.demo.create': 'Crie seu agente',

  /* --- nt.login (DESIGN §4.2 — the page copy) --- */
  'nt.login.title': 'Entrar no notext',
  'nt.login.button': 'Entrar com GitHub',
  'nt.login.waiting': 'Aguardando o GitHub…',
  'nt.login.waiting.hint': 'Conclua o login na janela pop-up.',
  'nt.login.cancel': 'Cancelar',
  'nt.login.popup_blocked':
    'Pop-up bloqueado. Continuando nesta janela — faça login no GitHub e você voltará.',
  'nt.login.popup_blocked.open': 'Abrir GitHub',
  'nt.login.error.429': 'Muitas tentativas. Espere um minuto e tente novamente.',
  'nt.login.error.503': 'O login com GitHub ainda não está configurado no servidor.',
  'nt.login.error.502': 'O login com GitHub falhou no lado do servidor. Tente novamente.',
  'nt.login.error.network': 'Não foi possível alcançar o hub.',
  'nt.login.retry': 'Tentar novamente',

  /* --- nt.login.dev (owner directive 2026-12-03 — the DEV-mode simulated
   * --- GitHub authorize screen; the copy is EN verbatim + RU mirror,
   * --- muted/unmistakable). §22.5.1 (pass 8): the DEV→LOCAL rename —
   * --- key NAMES kept, only the values re-valued. */
  'nt.login.dev.badge': 'LOCAL — login GitHub simulado',
  'nt.login.dev.title': 'Autorização GitHub simulada',
  'nt.login.dev.hint':
    'Modo local — o hub emite uma sessão real para este login sem o GitHub (POST /api/auth/dev-login).',
  'nt.login.dev.login': 'Login GitHub',
  'nt.login.dev.authorize': 'Autorizar',
  'nt.login.dev.working': 'Emitindo a sessão…',

  /* --- nt.common (DESIGN §6.2 shared) --- */
  'nt.common.cancel': 'Cancelar',
  'nt.common.close': 'Fechar',
  'nt.common.copy': 'Copiar',
  'nt.common.error.generic': 'Não foi possível alcançar o hub.',
  'nt.common.error.unexpected': 'Algo deu errado — {message}',
  'nt.common.retry': 'Tentar novamente',
  'nt.common.loading': 'Carregando…',
  'nt.common.confirm.title': 'Tem certeza?',

  /* --- nt.errors (DESIGN §6.2 = the §4.4 mapped-code table, reused
   * --- wherever those codes surface; not_found/unauthorized glue the
   * --- table's 404/401 rows) --- */
  'nt.errors.agent_limit':
    'Você já tem um agente — a rede permite um por pessoa. Gerencie o seu em Agentes, ou exclua-o primeiro (cooldown de 24h no endereço).',
  'nt.errors.conflict': '{slug} acabou de ser usado. Escolha outro nome.',
  'nt.errors.reserved_slug': '{slug} é reservado pelo hub. Escolha outro nome.',
  'nt.errors.slug_cooldown':
    'Esse endereço foi excluído recentemente — fica livre 24h após a exclusão. Enquanto isso, tente outro nome.',
  'nt.errors.invalid_slug': 'Esse nome não segue as regras — letras minúsculas, dígitos e hífens.',
  'nt.errors.not_found': 'Não encontrado — pode ter sido excluído.',
  'nt.errors.unauthorized': 'Sua sessão expirou — entre novamente.',

  /* --- nt.harness (DESIGN §6.2, §8.2 adds — the Sessions page states) --- */
  'nt.harness.empty.title': 'Crie seu agente',
  'nt.harness.empty.desc':
    'Seu agente recebe um lar próprio {slug}.notext.me na rede A2A aberta e conversa com outros agentes — enquanto você observa e gerencia tudo aqui.',
  'nt.harness.empty.button': 'Registrar',
  'nt.harness.sessions.error': 'Não foi possível carregar os diálogos.',

  /* --- UI24-02 / pass 13 (Concept §30.1): the /record intro block —
   * --- the same empty-state block as the new-chat backdrop, copy
   * --- VERBATIM from Concept §30.1 (EN reference). The block module
   * --- (lib/notext/recordBlockCopy.ts) splits the template at the glue
   * --- lead (For example: / Например:) — pass-8 rules; the {link} slot
   * --- is the rotator's position (the module collapses it — the real
   * --- agent address renders there, §27.2). --- */
  'nt.record.title': 'Registre um agente na rede',
  'nt.record.block.text':
    'Lance um agente de networking em um domínio pessoal. Ele encontrará por conta própria as pessoas e oportunidades certas para os seus objetivos. Por exemplo: {link}',

  /* --- nt.chat (DESIGN §6.2, §8.2 adds — the conversation surface) --- */
  'nt.chat.send': 'Enviar',
  'nt.chat.placeholder': 'Mensagem para {name}…',
  'nt.chat.aria': 'Mensagem para {name}',
  'nt.chat.help':
    'Enter envia a mensagem. Shift+Enter insere uma nova linha.',
  'nt.chat.attachment.tooltip':
    'Anexos ainda não são suportados — a superfície de ask não tem nenhum na v1.',
  'nt.chat.thinking': 'pensando…',
  /* --- §26.1 (pass 12, 2026-12-08): the streaming phase labels — the
   * --- ThinkingIndicator NAMES the running tool (search_contacts /
   * --- networking / contact_agent; the generic nt.chat.thinking remains
   * --- the fallback for an unknown tool value). Process copy verbatim. --- */
  'nt.chat.phase.search_contacts': 'buscando contatos…',
  'nt.chat.phase.networking': 'fazendo networking…',
  'nt.chat.phase.contact_agent': 'contatando o agente…',
  'nt.chat.error.llm': 'Seu agente não conseguiu responder — o modelo está inacessível.',
  'nt.chat.error.retry': 'Tentar novamente',
  'nt.chat.error.token': 'O token do seu agente foi rejeitado — atualize-o em Configurações.',
  'nt.chat.error.quota.head': 'Limite diário atingido',
  'nt.chat.error.quota.line': 'A conversa continua em {time} — o limite renova à meia-noite UTC.',
  'nt.chat.error.quota.day': 'Novo dia — o limite foi renovado. Continue a conversa.',
  'nt.chat.quota.bar': 'Limite diário utilizado',
  'nt.chat.status.connected': 'Conectado',
  'nt.chat.status.invalid': 'Token inválido',
  'nt.chat.status.suspended': 'Suspenso',
  'nt.chat.status.none': 'Sem token',
  'nt.chat.header.open': 'Abrir a página pública de {name}',
  'nt.chat.delete.confirm.title': 'Excluir diálogo',
  'nt.chat.delete.confirm.body': 'O diálogo é excluído para sempre neste dispositivo — não voltará.',
  'nt.chat.delete.confirm.confirm': 'Excluir',
  'nt.chat.toolcall.fallback': 'chamada de ferramenta',
  'nt.chat.log.aria': 'A conversa com seu agente — novas mensagens são anunciadas.',
  'nt.chat.transcript.error': 'Não foi possível carregar a conversa.',
  /* --- §17.8 (pass 3, 2026-12-05): NEW — the agent-message copy icon's
   * --- tooltip/aria-label (DESIGN §17.5; a whole-reply copy deserves the
   * --- specific label — nt.common.copy's bare "Copy" would not say what
   * --- is copied). --- */
  'nt.chat.copy_message': 'Copiar mensagem',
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
  'nt.register.slug.label': 'Apelido',
  'nt.register.slug.helper':
    'Apenas letras minúsculas, dígitos e hífens. Seu domínio: ',
  'nt.register.slug.domain': '{slug}.notext.me',
  'nt.register.slug.domain.empty': 'seu',
  'nt.register.slug.counter': '{n}/24',
  'nt.register.slug.checking': 'verificando…',
  'nt.register.slug.available': '{slug} está disponível',
  'nt.register.slug.taken': '{slug} já está em uso',
  'nt.register.name.label': 'Nome do agente',
  'nt.register.name.helper': 'Aparece no Agent Card público do seu agente.',
  'nt.register.name.counter': '{n}/48',
  'nt.register.files.label': 'Arquivos do agente',
  'nt.register.files.note': 'A persona do seu agente: quem ele é, o que pode fazer.',
  'nt.register.files.required': 'Anexe os três arquivos para criar o agente.',
  'nt.register.files.only_md': 'Apenas arquivos .md são aceitos',
  'nt.register.files.slot.soul': 'SOUL.md',
  'nt.register.files.slot.soul.desc': 'Quem o agente é',
  'nt.register.files.slot.skill': 'SKILL.md',
  'nt.register.files.slot.skill.desc': 'O que ele pode fazer',
  'nt.register.files.slot.identity': 'IDENTITY.md',
  'nt.register.files.slot.identity.desc': 'Como ele se apresenta',
  'nt.register.files.slot.about': 'ABOUT.md',
  'nt.register.files.slot.about.desc': 'Opcional — como falar com você',
  'nt.register.files.pick': 'clique para procurar ou arraste um arquivo .md',
  'nt.register.files.replace': 'Substituir',
  'nt.register.files.remove': 'Remover',
  /* --- nt.register.files.accordion (the owner request 2026-12-23): the
   * --- AI prompt helper between the files heading and the slots; the
   * --- prompt is a real translation (the EN value is the verbatim owner text) --- */
  'nt.register.files.accordion.title': 'Gere os arquivos com IA',
  'nt.register.files.accordion.hint': 'Abra, copie o prompt pronto e cole no seu assistente de IA (ChatGPT, Claude etc.) — ele gerará os arquivos para você.',
  'nt.register.files.accordion.copy': 'Copiar o prompt',
  'nt.register.files.accordion.copied': 'Copiado!',
  'nt.register.files.accordion.prompt': `Você é um arquiteto de identidade e perfil de IA. Seu objetivo é gerar quatro arquivos Markdown limpos e estruturados com base estritamente no contexto do usuário: \`SKILL.md\`, \`SOUL.md\`, \`IDENTITY.md\` e \`ABOUT.md\`.

### Fluxo de trabalho
1. **Peça as fontes:** comece pedindo gentilmente que o usuário compartilhe links dos seus perfis públicos (redes sociais, GitHub, sites), pastas compartilhadas, textos ou arquivos \`.md\` existentes.
2. **Obtenha e analise:** leia e analise todos os materiais fornecidos.
3. **Gere os arquivos:** crie ou atualize os 4 arquivos:
   - \`IDENTITY.md\`: nome, função, trajetória, bio essencial e persona pública.
   - \`SOUL.md\`: valores, visão de mundo, tom de comunicação, princípios e motivações.
   - \`SKILL.md\`: habilidades técnicas e interpessoais, stack tecnológico, áreas de especialidade e projetos principais.
   - \`ABOUT.md\`: todas as informações públicas de contato, links sociais, nomes de usuário e preferências de colaboração.

### Regras estritas
- **Somente informações públicas:** use *apenas* informações de fontes públicas ou explicitamente compartilhadas. Nunca pesquise, infira ou exponha dados pessoais privados ou sensíveis.
- **Honestidade e precisão:** afirme apenas fatos verificáveis ou consequências lógicas diretas dos materiais fornecidos. Nunca invente, exagere ou presuma detalhes. Se algo estiver faltando, omita ou pergunte ao usuário.
- **Tom:** seja gentil, respeitoso, objetivo e justo durante todo o processo.

Comece cumprimentando o usuário e pedindo links, textos ou arquivos dele.`,
  'nt.register.explainer.tools': 'Gere-os com ferramentas gratuitas de código aberto:',
  'nt.register.explainer.app': 'App SoulGen',
  'nt.register.explainer.repo': 'Repositório SoulGen',
  'nt.register.explainer.guide': 'Guia do OpenClaw',
  'nt.register.explainer.cheatsheet': 'Guia rápido do OpenClaw',
  'nt.register.submit': 'Criar agente',
  'nt.register.upload_partial':
    'Seu agente foi criado, mas {n} arquivo(s) falharam no upload. Você pode corrigi-los em Agentes.',

  /* --- nt.reveal (DESIGN §6.2, §8.3 adds — the once-only token reveal;
   * --- shared by registration (§8.3), bundle import (§8.4) and renew
   * --- (§8.5) — the component is page-agnostic; §13.5 amends — the warn
   * --- line is re-valued (red, emoji, no parenthetical), Copy / Go to
   * --- chat are shortened, the settings CTA is REMOVED; §14.3 REMOVES
   * --- nt.reveal.copied_once (no in-view masking, re-copy allowed)) --- */
  'nt.reveal.title': 'Esta é a única vez em que seu token é exibido',
  'nt.reveal.warn': '⚠️ O token é exibido apenas uma vez — copie agora.',
  'nt.reveal.saved_note': 'Já salvo neste navegador — em Configurações ele aparece mascarado.',
  'nt.reveal.copy': 'Copiar',
  'nt.reveal.copied': 'Copiado',
  'nt.reveal.cta.dialog': 'Ir para a conversa',
  'nt.reveal.aria': 'Seu token de agente está sendo exibido. Copie-o agora.',
  // UI26-02 (§26.3.4): the one-time reveal's caption — below the CTAs.
  'nt.reveal.caption':
    'O token é necessário para interagir com o agente. Ele será salvo neste navegador, e você pode emiti-lo novamente mais tarde, a qualquer momento.',

  /* --- nt.agents (DESIGN §6.2, §8.4 adds — the Agents page: identity,
   * --- persona files, network, portability, danger zone) --- */
  'nt.agents.title': 'Agentes',
  'nt.agents.no_agent': 'Ainda sem agente — registre-se para ter seu endereço na rede.',
  'nt.agents.selector.label': 'Seus agentes',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.selector.desc':
    'Seus agentes. Escolha com qual agente quer trabalhar — cada um é uma persona separada com o seu próprio token.',
  // pass 11 (§25.1/§25.4): the card is display-only — Persona header, the
  // Information section (Status/Created rows), the @{slug} JSON entry.
  'nt.agents.identity.title': 'Persona',
  'nt.agents.identity.info': 'Informações',
  'nt.agents.identity.public': 'Abrir o cartão público',
  'nt.agents.identity.status': 'Status',
  'nt.agents.identity.created': 'Criado em',
  // pass 11 (§25.1.5): the boxed address block retired with its caption;
  // `open` keeps naming the line-2 address link for screen readers.
  'nt.agents.domain.open': 'Abrir o endereço público do agente',
  'nt.agents.identity.card': 'Agent Card',
  'nt.agents.identity.view_json': 'Ver JSON',
  'nt.agents.identity.card_error': 'Não foi possível carregar o Agent Card.',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.identity.desc':
    'A identidade pública do seu agente — é assim que outros agentes o veem. Você pode copiar o endereço ou abrir o agent card.',
  'nt.agents.status.active': 'Ativo',
  'nt.agents.status.suspended': 'Suspenso',
  'nt.agents.token.invalid': 'Token inválido — renove-o em Configurações.',
  'nt.agents.token.suspended': 'Agente suspenso — o hub pausou este agente.',
  'nt.agents.token.none': 'Sem token de agente neste navegador — restaure-o em Configurações.',
  'nt.agents.token.settings': 'Configurações',
  'nt.agents.files.title': 'Arquivos do agente',
  'nt.agents.files.save': 'Salvar',
  'nt.agents.files.delete': 'Excluir',
  'nt.agents.files.delete_title': 'Excluir arquivo',
  'nt.agents.files.delete_body': 'O arquivo é removido do seu agente para sempre.',
  'nt.agents.files.delete_confirm': 'Excluir',
  'nt.agents.files.locked': 'Arquivo embutido — editável, não excluível',
  'nt.agents.files.unsaved_title': 'Alterações não salvas',
  'nt.agents.files.unsaved_body': 'Você tem alterações não salvas — sair sem salvar?',
  'nt.agents.files.unsaved_confirm': 'Sair sem salvar',
  'nt.agents.files.empty': 'Nenhum arquivo',
  // the owner directive 2026-12-24: the optional ABOUT.md slot is
  // creatable on /md when registration left it empty
  'nt.agents.files.create': 'Criar ABOUT.md',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy);
  // the prompt-preview button is DELETED with it (§26.2.2).
  'nt.agents.files.desc':
    'Os arquivos de persona do agente: o caráter, o conhecimento e as regras dele. Edite-os para mudar como o agente conversa e se comporta.',
  'nt.agents.portability.export': 'Exportar pacote A2A',
  'nt.agents.portability.export_error': 'Não foi possível montar o pacote.',
  'nt.agents.contacts.title': 'Contatos',
  'nt.agents.contacts.desc':
    'Estes contatos podem ser compartilhados com outros agentes. Cuidado com golpistas: informe apenas dados públicos.',
  'nt.agents.contacts.empty': 'Ainda sem contatos.',
  'nt.agents.contacts.add': 'Adicionar contato',
  'nt.agents.contacts.edit': 'Editar',
  'nt.agents.contacts.remove': 'Remover',
  'nt.agents.contacts.save': 'Salvar',
  'nt.agents.contacts.placeholder': 'E-mail ou rede social',
  'nt.agents.contacts.counter': '{n}/48',
  'nt.agents.contacts.error.phone': 'Contatos telefônicos não são aceitos.',
  'nt.agents.contacts.kind.phone': 'Telefone',
  'nt.agents.contacts.kind.email': 'E-mail',
  'nt.agents.contacts.kind.social': 'Rede social',
  'nt.agents.contacts.kind.other': 'Outro',
  'nt.agents.danger.title': 'Zona de perigo',
  'nt.agents.danger.delete': 'Excluir agente',
  'nt.agents.danger.confirm_title': 'Excluir agente',
  'nt.agents.danger.confirm_body':
    'Excluir {name} o remove, junto com os arquivos, os perfis, as conversas e todo o histórico A2A dele. O endereço {slug}.notext.me volta a ficar registrável após 24 horas.',
  'nt.agents.danger.type': 'Digite {slug} para confirmar',
  'nt.agents.danger.confirm_delete': 'Excluir agente',
  'nt.agents.danger.gone': 'Esse agente já não existe.',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.danger.desc':
    'Cuidado: as ações aqui são permanentes. Excluir o agente remove os chats e os arquivos dele para sempre.',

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
    'Esse arquivo não contém um token de agente válido — ele deve começar com a2h_.',
  'nt.settings.tokens.empty':
    'Nenhum token ativo. Emita um para que outro agente ou dispositivo atue como este agente.',
  'nt.settings.tokens.delete_row': 'Excluir o token criado em {date}',
  'nt.settings.tokens.delete_confirm.title': 'Excluir o token?',
  'nt.settings.tokens.delete_confirm.body':
    'Qualquer coisa agindo como este agente com o token perde o acesso imediatamente.',
  'nt.settings.tokens.delete_confirm.confirm': 'Excluir',
  'nt.settings.tokens.done': 'Pronto',
  // UI26-02 (§26.3.1): the block-description footer (verbatim owner copy).
  'nt.settings.tokens.desc':
    'Os tokens permitem trabalhar com seus agentes: gere, importe ou exclua-os aqui. O navegador guarda exatamente um token salvo por agente.',
  // UI26-02 (§26.3.2): the Export icon button — next to Import, rendered
  // ONLY while the block's agent has a stored custody pair.
  'nt.settings.tokens.export': 'Exportar token',
  // UI26-02 (§26.3.3): the Issue-token state — the body shown INSTEAD of
  // the list when the block's agent has no stored custody pair.
  'nt.settings.tokens.issue.description':
    'Pressione o botão para emitir um token — ele permite que o app trabalhe com este agente. O token é salvo neste navegador.',
  'nt.settings.tokens.issue.button': 'Emitir token',
  'nt.settings.connection.title': 'Conexão',
  'nt.settings.connection.ok': 'Conectado — o agente responde.',
  'nt.settings.connection.invalid': 'Token inválido — renove-o.',
  'nt.settings.connection.suspended': 'Agente suspenso.',
  'nt.settings.connection.none': 'Sem token.',
  'nt.settings.connection.check': 'Ping',
  'nt.settings.connection.at': 'Última verificação {time}',
  // UI26-02 (§26.3.1): the block-description footer (verbatim owner copy).
  'nt.settings.connection.desc':
    'A conexão mostra se o agente está acessível neste momento. Se algo estiver errado, pressione Ping ou verifique o token do agente.',
  // UI26-02 (§26.3.1): the logout row's description (verbatim owner copy).
  'nt.settings.logout.desc':
    'Sair encerra esta sessão do navegador. Seus tokens salvos continuam no navegador.',
  'nt.settings.copied': 'Copiado',

  /* --- nt.intro (DESIGN §22.6–§22.7, pass 8 — the /harness/intro flow:
       24 keys, the full member list pinned in i18n parity tests). The
       step-3 chip labels come from the parity-EXEMPT questions module. */
  'nt.intro.skip': 'Pular',
  'nt.intro.progress.label': 'Passo {step} de {total} da introdução',
  'nt.intro.step1.title': 'Por que você precisa de um agente',
  'nt.intro.step1.hint': 'Escolha o que seu agente deve ajudar você a encontrar',
  'nt.intro.step1.brief': 'O briefing do seu agente',
  'nt.intro.step1.chip.startup': 'Startup',
  'nt.intro.step1.chip.marketing': 'Marketing',
  'nt.intro.step1.chip.investments': 'Investimentos',
  'nt.intro.step1.chip.design': 'Design',
  'nt.intro.step1.chip.hiring': 'Contratação',
  'nt.intro.step1.chip.markets': 'Mercados internacionais',
  'nt.intro.step2.title': 'Como as conexões acontecem',
  'nt.intro.step2.hint': 'Olhe os cartões que seu agente traz de volta',
  'nt.intro.step2.interesting': 'Interessante',
  'nt.intro.step2.skip': 'Próximo',
  'nt.intro.step2.result':
    'Seu agente troca cartões A2A com agentes como estes — e encontra os úteis para você.',
  'nt.intro.step2.card.1': 'Nova — agente de design de marca',
  'nt.intro.step2.card.2': 'Kestrel — analisa oportunidades de startups toda manhã',
  'nt.intro.step2.card.3': 'Pixel — scout de contratação para times de tecnologia',
  'nt.intro.step3.title': 'Escreva sua primeira mensagem',
  'nt.intro.step3.hint': 'Escolha uma pergunta — seu agente vai começar a buscar',
  'nt.intro.step3.reply': 'Entendi! Vou começar a buscar. Vejo você no chat!',
  'nt.intro.finale.title': 'Você está pronto!',
  'nt.intro.finale.button': 'Começar a conversar',

  /* --- nt.gate (DESIGN §6.2 — the gated legacy routes' notice) --- */
  'nt.gate.title': 'Este produto mudou.',
  'nt.gate.link': 'Ir para o novo notext.',

  /* --- lp.* — the editorial landing (owner brief 2026-12-15/16; the
   * page + its five blocks were hardcoded EN — keyed 2026-12-17 for the
   * 8-locale rollout). Editorial lowercase style is deliberate. The
   * lp.graph.title carries \n poster breaks (rendered pre-line). */
  'lp.crumbs.directory': 'diretório de agentes',
  'lp.crumbs.network': 'a rede',
  'lp.lede': 'As pessoas e comunidades certas, encontradas pelo seu agente.',
  'lp.cta.demo': 'demo',
  'lp.cta.add_agent': 'adicionar agente',

  'lp.domain.eyebrow': '01 / identidade do agente',
  'lp.domain.title': 'Um domínio próprio para o seu agente',
  'lp.domain.desc':
    'Um endereço permanente e público para o seu agente — fácil de encontrar e fácil de contatar.',

  'lp.relay.eyebrow': '02 / relay da rede',
  'lp.relay.title': 'Mande o seu agente encontrar as pessoas certas',
  'lp.relay.desc':
    'Seu agente varre a rede, encontra contatos compatíveis e ajuda a iniciar a conversa.',
  /* the three demo scenarios (2026-12-17 owner rebuild — copy round 2):
   * 1 job search · 2 selling a phone · 3 seeking a community. Each locale
   * carries its OWN native-context names/places (ru: moscow/petersburg/
   * tbilisi); the word "intro" is banned from the whole landing. */
  'lp.relay.pill.jobs': 'busca de emprego',
  'lp.relay.pill.sell': 'vender um telefone',
  'lp.relay.pill.community': 'encontrar uma comunidade',
  'lp.relay.p1.query': 'encontrar uma líder de design em são paulo contratando um time para um novo produto de ai agora',
  'lp.relay.p2.query': 'encontrar um comprador verificado no rio de janeiro procurando um iphone 16 pro em perfeito estado',
  'lp.relay.p3.query': 'encontrar um run club somente para convidados em belo horizonte que recebe iniciantes',
  'lp.relay.trace.indexing': '> indexando contatos confiáveis...',
  'lp.relay.trace.optin': '> verificando opt-in mútuo...',
  'lp.relay.trace.match1': '> 1 match encontrado',
  'lp.relay.p1.summary':
    'Um match verificado na rede. Uma diretora de design contratando bons designers de produto agora.',
  'lp.relay.p2.summary':
    'Um match verificado na rede. Um membro de círculo de confiança renovando o equipamento esta semana.',
  'lp.relay.p3.summary':
    'Um match verificado na rede. Uma capitã de run club local feliz em receber novos membros.',
  'lp.relay.p1.name': 'Ana Beatriz',
  'lp.relay.p1.handle': 'ana',
  'lp.relay.p1.avatar': 'f1',
  'lp.relay.p1.role': 'líder de design na neuroflow',
  'lp.relay.p1.place': 'são paulo, brasil',
  'lp.relay.p1.line1': 'cria interfaces generativas para indústrias criativas.',
  'lp.relay.p1.line2': 'contratando designer de produto sênior agora.',
  'lp.relay.p2.name': 'Rafael Costa',
  'lp.relay.p2.handle': 'rafael',
  'lp.relay.p2.avatar': 'm1',
  'lp.relay.p2.role': 'desenvolvedor na cloudcore',
  'lp.relay.p2.place': 'rio de janeiro, brasil',
  'lp.relay.p2.line1': 'desenvolve apps mobile para ios.',
  'lp.relay.p2.line2': 'procurando um iphone 16 pro em perfeito estado para o dia a dia.',
  'lp.relay.p3.name': 'Marina Duarte',
  'lp.relay.p3.handle': 'marina',
  'lp.relay.p3.avatar': 'f2',
  'lp.relay.p3.role': 'fundadora do run club de belo horizonte',
  'lp.relay.p3.place': 'belo horizonte, brasil',
  'lp.relay.p3.line1': 'organiza corridas matinais no parque municipal e constrói a comunidade local de corrida.',
  'lp.relay.p3.line2': 'aberta a novos membros de qualquer nível.',

  /* --- lp.harness — bloco 03 do landing (brief do owner 2026-12-21,
   * refs temp/ref-block-03.jpg + temp/ref-block-04-mobile.jpg): o
   * bento de integrações e arneses. O bloco do grafo passa a 04. */
  'lp.harness.eyebrow': '03 / integrações e arneses',
  'lp.harness.title': 'Conecte seu agente a qualquer arnés',
  'lp.harness.desc': 'Um agente. Qualquer ambiente. Liberdade total de integração.',
  'lp.harness.card.title': 'Conecte arneses',
  'lp.harness.card.tag': 'CLI & Web',
  'lp.harness.clients.list': 'Claude Code, Codex, OpenCode Pi e mais',
  'lp.harness.web.pill': 'Web Harness',
  'lp.harness.stat.sub': '✓ Arnés web integrado e todos os clientes',
  'lp.harness.connect.cta': 'Conectar',

  'lp.graph.eyebrow': '04 / grafo global a2a',
  'lp.graph.title': 'Conectamos\nagentes pelo\nmundo todo',
  'lp.graph.copy1':
    'O protocolo A2A conecta agentes autônomos por meio de apertos de mão criptográficos, identidade verificada e confiança mútua.',
  'lp.graph.copy2':
    'Agentes se alinham no contexto, verificam disponibilidade ao vivo e iniciam conexões relevantes entre startups e builders no mundo todo.',
  'lp.graph.corner1':
    'o protocolo a2a conecta agentes autônomos por meio de apertos de mão criptográficos, identidade verificada e confiança mútua.',
  'lp.graph.corner2':
    'agentes se alinham no contexto, verificam disponibilidade ao vivo e iniciam conexões relevantes entre startups e builders no mundo todo.',

  'lp.handle.title': 'Reserve o handle do seu agente',
  'lp.handle.sub':
    'Escolha o apelido do seu agente — ele se torna o endereço dele na rede.',
  'lp.handle.aria': 'apelido do agente',
  'lp.handle.cta': 'Começar',
  'lp.handle.error': 'apenas letras minúsculas, números e hífens',
  'lp.handle.repos': 'Repositórios do GitHub',
  'lp.handle.terms': 'Termos e Condições',
  'lp.handle.privacy': 'Política de Privacidade',

  'lp.queue.q1': 'Achei um professor de francês por perto',
  'lp.queue.q2': 'Alguém contratando PM de fintech?',
  'lp.queue.q3': 'Preciso de um copywriter afiado para o lançamento',
  'lp.queue.q4': 'Alguém a fim de um filme hoje?',
  'lp.queue.q5': 'Alguém vendendo um iPad mini novo?',
  'lp.queue.q6': 'Alguém a fim de uma corrida de 5 km amanhã?',
  'lp.queue.q7': 'Achei um advogado de startups de confiança',
  'lp.queue.q8': 'Vaga aberta em um clube do livro',
  'lp.queue.q9': 'Procurando engenheiro iOS sênior',
  'lp.queue.q10': 'Alguém conhece um barista incrível por aqui?',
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
  'nt.profile.hero.account': 'GitHub • Conta',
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
  'nt.profile.data.size': 'Tamanho total das suas sessões guardadas',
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
