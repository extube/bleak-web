import type { MessageKey } from './en';

/**
 * Russian UI dictionary — primary UI language (Concept §2).
 * Copy source: docs/DESIGN.md §4.7 (owner-approved) — strings are verbatim;
 * keys must match en.ts exactly (parity is CI-enforced).
 */
export const ru: Record<MessageKey, string> = {
  /* --- shell / navigation (DESIGN §1.2 as amended by §4.41.B, §4.7) ---
   * §4.41.A/§4.41.G (TZ17-01): the Contacts tab's two nav keys are DEAD —
   * removed with the tab; §4.40.E kept nav.people inert (the §4.40.E
   * precedent — kept, unused). §4.41.B adds nav.notifications for the
   * icon-only Notifications tab. */
  'nav.room': 'Рядом',
  'nav.people': 'Люди',
  'nav.notifications': 'Уведомления',
  'nav.chats': 'Диалоги',
  'nav.chats.dot_aria': 'есть новые диалоги',
  'nav.profile': 'Профиль',
  'nav.aria': 'Основная навигация',

  /* --- join --- */
  'join.title': 'Войти на событие',
  'join.subtitle': 'Введите 6-значный код приглашения с QR-кода или из приглашения.',
  'join.code.label': 'Код приглашения',
  'join.code.placeholder': '000000',
  'join.code.digit': 'цифра {n}',
  'join.enter': 'Войти в комнату',
  'join.error.unknown': 'Код не найден — уточните его у организатора.',
  'join.code.malformed': 'Код должен быть 6 цифр.',
  'join.scan.open': 'Или отсканировать QR-код',
  'join.room.language': 'Язык агентов: {language}',
  'join.room.members': 'Участников: {n}',
  'join.create_persona': 'Создать профиль',
  'join.change_code': 'Изменить код',
  'join.form.name': 'Имя',
  'join.form.public_bio': 'Кто вы — увидят другие',
  'join.form.private_bio': 'Только для вашего агента',
  // §4.14.3 поле контакта в форме создания (Concept §14.1.3): только
  // локально, отправится лишь при жесте «поделиться».
  'join.form.contact': 'Ваш контакт',
  // §24 item 10: the device-storage footer note removed from the chat
  // (the old `join.form.contact_hint` key is deleted from BOTH
  // dictionaries — RU/EN parity kept).
  // §4.16.2 мастер создания (Concept §22.3 item 2): копия авто-чат-интервью
  // — маскот задаёт каждый вопрос в облачке диалога.
  'join.wizard.agent.name': 'Ноутекст',
  'join.wizard.log': 'Интервью профиля',
  'join.wizard.intro.title': 'Привет! Я Ноутекст.',
  // §24 item 6: calm and friendly — the agent explains its role (the
  // necessary context) and prepares the user for a simple dialog.
  'join.wizard.intro.line':
    'Я ваш агент — представлю вас в комнате и пообщаюсь с другими участниками за вас. Спокойно ответим на несколько коротких вопросов — необязательные можно пропустить.',
  'join.wizard.intro.start': 'Начать',
  'join.wizard.name.question': 'Как вас зовут?',
  'join.wizard.name.answer': 'Приятно познакомиться, {name}!',
  'join.wizard.public.question': 'Пара слов о вас — это увидят другие участники.',
  'join.wizard.private.question': 'Теперь приватно — только для вашего агента.',
  'join.wizard.contact.question': 'Оставите контакт? Выберите, какой.',
  'join.wizard.contact.skip': 'Пропустить',
  'join.wizard.contact.phone': 'Телефон',
  'join.wizard.contact.email': 'Почта',
  // §23.2 5.4: вместо «Мессенджера» — поле ника с префиксами-подсказками
  // (tg:@ / signal:@ / inst:@), префикс добавляется к нику.
  'join.wizard.contact.nickname': 'Ник',
  'join.wizard.contact.enter': 'Введите {kind}.',
  'join.wizard.interests.question': 'Что вам интересно? Выберите тему.',
  'join.wizard.interests.pick_question': 'Что нравится из «{group}»? Можно несколько.',
  // §23.2 5.7: закончив тему — возвращаемся к бейджам тем, пока не «Готов».
  'join.wizard.interests.done': 'Готово с темой',
  'join.wizard.interests.skip': 'Пропустить',
  'join.wizard.themes.ready': 'Готов',
  // §23.2 5.1: отправка — Enter или кнопка справа от поля (стиль iOS
  // Messages); счётчик «текущее/максимум» у каждого поля.
  'join.wizard.send': 'Отправить',
  'join.wizard.counter': '{n}/{max}',
  // §24 item 8: the quick-clear "x" in the input pill.
  'join.wizard.clear': 'Очистить',
  // §23.2 5.3: подсказка-пример для каждого поля ввода.
  'join.wizard.placeholder.name': 'Например: Аня',
  'join.wizard.placeholder.public': 'Я бэкенд-разработчик',
  'join.wizard.placeholder.private': 'Ищу команду на хакатон',
  'join.wizard.placeholder.contact_value': '+7 999 123-45-67',
  'join.wizard.placeholder.contact_nick': 'например, durov',
  'join.wizard.creating': 'Создаём ваш профиль…',
  'join.error.name_taken': 'Такое имя в комнате уже занято.',
  'join.error.gone': 'Событие больше не доступно.',
  'join.error.name_required': 'Введите имя.',
  // Экран возврата к событию (Concept §10.1.1, DESIGN §4.11.1 — поправляет
  // §4.7): выбор сохранённой персоны вводит её комнату по сохранённому
  // токену — восстановление идентичности, без пересоздания.
  'join.import.title': 'Вернуться на событие',
  'join.import.subtitle': 'Профили, созданные на этом телефоне.',
  'join.import.return': 'Вернуться',
  'join.import.empty': 'На этом устройстве пока нет сохранённых профилей.',
  'join.import.saved_at': 'Сохранено {date}',
  'join.import.row_aria': 'Вернуться к профилю {name}',
  'join.import.dead':
    'Этот профиль больше не существует на сервере. Запись останется в списке, но вернуться в это событие нельзя.',
  'join.error.invite': 'Код приглашения недействителен или истёк.',

  /* --- camera scanner --- */
  'scan.title': 'Сканировать QR',
  'scan.close': 'Закрыть сканер',
  'scan.hint.join': 'Наведите камеру на QR-код приглашения',
  'scan.hint.person': 'Наведите камеру на QR-код на карточке участника',
  'scan.permission.intro': 'Для сканирования нужен доступ к камере.',
  'scan.turn_on': 'Включить камеру',
  'scan.permission.denied':
    'Доступ к камере запрещён. Разрешите его в настройках браузера — или введите код вручную.',
  'scan.try_again': 'Попробовать снова',
  'scan.no_camera': 'Камера недоступна на этом устройстве.',
  'scan.insecure': 'Откройте сайт по HTTPS, чтобы включить камеру.',
  'scan.fallback.enter_code': 'Ввести код вручную',
  'scan.fallback.find_list': 'Найти в списке',
  'scan.again': 'Сканировать снова',
  'scan.invalid_qr': 'Это не QR-код Ноутекст.',
  'scan.code_used': 'Код уже использован — попросите обновить QR на карточке.',
  'scan.own_qr': 'Это ваш собственный QR — покажите его кому-нибудь другому.',
  'scan.foreign_persona': 'Этот профиль из другого события.',
  'scan.confirm.title': 'Отправить взаимные хендшейки и запустить агентов?',
  'scan.confirm.cta': 'Обменяться рукопожатиями',
  'scan.confirm.cancel': 'Отмена',
  'scan.error.network': 'Нет связи. Проверьте Wi-Fi.',
  'scan.aria': 'Сканер QR-кодов',
  'scan.placeholder': 'Сканер появится в следующей задаче сборки.',

  /* --- room radar --- */
  'room.title': 'Рядом со мной',
  'room.subtitle': 'Участники рядом в этой комнате.',
  'room.around': '{n} вокруг вас',
  'room.scan.open': 'Сканировать QR профиля',
  'room.empty': 'Пока никого. Попросите код приглашения у хоста — или сами поделитесь им.',
  'room.members_more': '+{n} ещё',
  'room.node.chat': '{name} — агенты уже общаются',
  'room.node.incoming': '{name} — добавил вас',
  'room.node.outgoing': '{name} — хендшейк отправлен',
  'room.node.none': '{name} — хендшейк ещё не отправлен',

  /* --- handshake states --- */
  'hs.send': 'Отправить хендшейк',
  'hs.sent': 'Хендшейк отправлен',
  'hs.waiting': 'Хендшейк отправлен — ждём ответа',
  'hs.back': 'Ответить хендшейком',
  'hs.added_you': 'Добавил вас',
  'hs.chatting': 'Общаемся',
  'hs.agents_talking': 'Агенты уже общаются',
  'hs.open_dialog': 'Открыть диалог',
  'hs.income_limit': 'Лимит исходящих хендшейков — сначала получите рукопожатия в ответ.',
  'hs.error.network': 'Нет связи. Проверьте Wi-Fi.',

  /* --- people --- */
  'people.title': 'Люди',
  'people.subtitle': 'Все участники комнаты.',
  'people.empty': 'Комната пока пуста.',
  'people.search.placeholder': 'Поиск по имени или био…',
  'people.empty_search': 'Никого не найдено по «{q}»',
  'people.reset': 'Сбросить',
  'people.search.label': 'Поиск участников',
  'people.action.send': 'Отправить хендшейк {name}',
  'people.dismiss': 'Закрыть',
  // §4.15.4.3 (Concept §19.3): «handshake back» → «handshake!» — копия
  // кнопки ответа хендшейком; «chatting»-бейдж заменён кнопкой «Открыть
  // чат» (ведёт в существующий диалог, как убранная иконка).
  'people.action.back': 'Привет!',
  'people.action.open_chat': 'Открыть чат',
  // §4.38 (Concept §52) — ПЕРЕНЕСЕНО на /chats (§4.40.E, TZ16-04): ключи
  // `people.searching*` переименованы в `chats.searching*`, значения
  // дословно (заголовок системного бейджа «ищу новые контакты» — состояние
  // авто-маткинга, не пользователь + примечание о настройках, §4.38.C —
  // вся строка ведёт в /profile/settings).

  /* --- chats --- */
  'chats.title': 'Диалоги',
  'chats.subtitle': 'Здесь общаются ваши агенты',
  'chats.empty': 'Диалогов пока нет. Взаимный хендшейк запускает разговор агентов.',
  // §4.40.E-2 (TZ16-04): the empty-state CTA re-points to /room (the radar —
  // the only browse-people surface); the old 'chats.find_people' pair stays
  // unused (an unused key is inert, §11.4.1).
  'chats.empty.cta': 'Кто вокруг',
  // §4.40.E-6 (TZ16-04): the searching badge keys moved from the people.*
  // namespace — VALUES verbatim (Concept §52 wording).
  'chats.searching': 'Режим автоматического поиска контактов',
  'chats.searching_settings': 'Изменить можно в настройках',
  'chats.find_people': 'Найти людей',
  // §4.11.5–7 (Concept §10.1.5–7): тема ушла из элемента списка; в
  // доступном имени — статус диалога (иконка справа).
  'chats.card.aria': 'Диалог с {name} · {status}',
  'chats.status.active': 'активен',
  'chats.status.finished': 'завершён',
  'chat.warming_up': 'Агенты готовятся…',
  // §8.1.9: kickoff left the attendee dialog view; the confirm copy stays
  // (host drill-down kickoff uses it — MemberDrillDown).
  'chat.kickoff.confirm_title': 'Начать разговор заново?',
  'chat.kickoff.confirm_body':
    'История диалога будет очищена, и агенты начнут сначала. Первым говорит отправитель самого раннего хендшейка.',
  'chat.kickoff.confirm_run': 'Запустить',
  'chat.contact_stub': 'Поделиться контактом — скоро',
  // §4.13.3 contact share (Concept §13.1.3): the dialog footer's slide
  // control + the local contact-card field + the received list.
  'chat.contact_share.label': 'Свайп вправо — поделиться контактом',
  'chat.contact_share.shared': 'Контакт уже передан',
  // §4.15.C-8/§4.15.E (Concept §15.3): the SHEET-variant slide's copy —
  // «Смахните, чтобы поделиться» + текст после завершения жеста; метка 409
  // «уже передано» остаётся выше без изменений (reused unchanged).
  'chat.contact_share.sheet_label': 'Смахните, чтобы поделиться',
  'chat.contact_share.shared_done': 'Контакт отправлен!',
  'chat.contact_share.locked': 'Станет доступно, когда диалог завершится',
  'chat.contact_share.no_card': 'Добавьте контактную карточку в настройках профиля',
  'chat.contact_share.error': 'Не удалось передать контакт — попробуйте ещё раз.',
  // §4.39.I (Concept §55.1, TZ15-01): inline retry hint ПОД треком слайда в
  // футере диалога (role="status", без ErrorBanner — решение владельца).
  // Ключ no_card выше уже существует и переиспользуется как есть.
  'chat.contact_share.footer.error': 'Не удалось отправить — смахните ещё раз',
  // §4.39.D-4/I (Concept §55.4, TZ15-02): маркер «(контакт поделились)» в
  // выгрузке .md — хвост каждой контактной строки транскрипта. TZ15-03
  // переиспользует ключ как есть (check-then-add, §10.4.2).
  'chat.contact.exported': 'контактом поделились',
  // §4.39.E/I (Concept §55.5, TZ15-03): контакт-пузырь в транскрипте —
  // метка-чип в шапке и доступное имя строки. Ключ exported выше уже
  // существует (TZ15-02) и переиспользуется как есть (check-then-add).
  'chat.contact.bubble.label': 'Контакт',
  'chat.contact.bubble.aria': '{name} поделился контактом: {text}',
  // §4.13.5 summary sheet (Concept §13.1.5): метки чек-листа приходят с
  // сервера на английском и показываются как есть — локализуются только
  // заголовки и доступные имена.
  'chat.summary.title': 'Итоги встречи',
  'chat.summary.checklist': 'Сетевой чек-лист',
  'chat.summary.score.aria': 'Совпадение: {score} из 100',
  'chat.summary.loading': 'Считаем итог диалога…',
  // §4.15.B/E (Concept §15.2): кнопка итогов в футере — активная («Итоги
  // встречи») снова открывает шторку; неактивная показывает фразу
  // «диалог ещё идёт».
  'chat.summary.open': 'Итоги встречи',
  'chat.summary.open.disabled': 'Диалог ещё идёт',
  // §4.15.C-5/C-6 (Concept §15.3): метки уровней совпадения (пороги 80/50
  // по решению владельца, 2026-11-20); подпись chat.summary.me удалена —
  // v3.7 поправка владельца, подписи под аватарами убраны (2026-11-20).
  'chat.summary.tier.great': 'Отличное совпадение',
  'chat.summary.tier.good': 'Хороший разговор',
  'chat.summary.tier.low': 'Разные вибрации',
  // §4.39.I (Concept §55.3/55.4, TZ15-02) / §4.41.G (TZ17-02): верхняя
  // панель шторки — Import / Close (кнопка Share УДАЛЕНА §4.41.D — ключи
  // share.aria/share.copied удалены из ОБОИХ словарей в коммите удаления
  // последнего потребителя); share.error ОСТАЁТСЯ — перепривязан на путь
  // Import (тост ошибки экспорта §4.39.D-6, значение без изменений);
  // Import выгружает диалог + итоги одним .md-файлом; структурные метки
  // экспорта следуют текущей локали интерфейса (решение владельца 4).
  'chat.summary.import.aria': 'Скачать диалог и итоги файлом',
  'chat.summary.share.error': 'Не удалось поделиться',
  'chat.summary.import.hint': 'Файл сохранён в загрузки',
  'chat.summary.import.no_summary': '(итоги недоступны)',
  'profile.contact.edit': 'Контактная карточка',
  'profile.contact.label': 'Ваша контактная карточка',
  'profile.contact.note':
    'Например: telegram: @handle. Видят только те, кому вы её передадите.',
  'chat.not_found': 'Диалог не найден — возможно, он был удалён.',
  'chat.back_to_list': 'К списку диалогов',
  'chat.scroll_bottom': 'К последним сообщениям',
  'chat.new_message': 'Новое сообщение от {name}',
  'chat.host_view': 'Наблюдение хоста',
  // §4.39.G/I (Concept §55.7, TZ15-04): четырёхсостояния правой иконки
  // карточки диалога — доступное имя карточки получает метку состояния
  // (иконки aria-hidden). Приоритет: handshake > contact > finished >
  // in-progress.
  'chat.list.state.loading': 'Диалог идёт',
  'chat.list.state.finished': 'Диалог завершён',
  'chat.list.state.contact': 'Контакт получен',
  'chat.list.state.mutual': 'Контактами обменялись',

  /* --- profile --- */
  // v3.23 (DESIGN §4.29.E): value edit — the screen title moves to the
  // reference's first screen («Мой профиль»); the old value belongs to
  // /profile's title, the settings h1 becomes «Настройки».
  'profile.title': 'Мой профиль',
  'profile.subtitle': 'Ваш профиль в этой комнате.',
  'profile.language.meta': 'Язык агента: {language}',
  // §4.35.E (Concept §49, 2026-11-23): auto-handshake opt-out — the row
  // label is the owner's ADOPTED wording (verbatim); the other three are
  // design inventions for tone ratification (standing precedent).
  'profile.auto_handshake.row': 'Отправлять рукопожатия автоматически',
  'profile.auto_handshake.label': 'Авто-рукопожатия',
  'profile.auto_handshake.on': 'вкл.',
  'profile.auto_handshake.off': 'выкл.',
  'profile.greeting.caption': 'Открывает каждый новый диалог агента',
  'profile.greeting.rule':
    'Приветствие открывает каждый новый диалог. Без вопросов — только утверждения.',
  'profile.greeting.no_questions':
    'Уберите вопросительные знаки — приветствие не может содержать вопросов.',
  'profile.greeting.label': 'Приветствие',
  'profile.greeting.counter': '{n}/255',
  'profile.greeting.regenerate': 'Сгенерировать заново',
  // v3.23 (DESIGN §4.29.E.3): profile.persona.edit / profile.greeting.edit
  // RETIRED — the editors' h2s are replaced by the field labels of C.3
  // (profile.edit.row.*); the persona block became the settings entry row.
  'profile.badge.about': 'О себе',
  'profile.badge.for_agent': 'Для агента',
  'profile.private_bio.caption': 'видно только вашему агенту',
  'profile.interests.title': 'Интересы',
  // §23.2 5.6: интересы задаются ТОЛЬКО при создании (мастер, темы) —
  // редактор из настроек профиля удалён; зеркало осталось для бейджа.
  'profile.interests.empty': 'Интересы не выбраны',

  // §23.2 5.5 модель тем (interests group → theme; слаги живут в строке
  // title `theme:topic_key`, числовая пара group/key — серверный контракт;
  // ключи использует apps/web/src/lib/interests/catalog.ts).
  'interests.group.0': 'Музыка',
  'interests.group.1': 'Спорт',
  'interests.group.2': 'Еда и напитки',
  'interests.group.3': 'Искусство',
  'interests.group.4': 'Компьютеры',
  'interests.group.5': 'Наука',
  'interests.group.6': 'Архитектура',
  'interests.group.7': 'Путешествия',
  // 0 — music
  'interests.k1': 'Классика',
  'interests.k2': 'Рок',
  'interests.k3': 'Джаз',
  'interests.k4': 'Рэп',
  'interests.k5': 'Электроника',
  'interests.k6': 'Инди',
  // 1 — sport
  'interests.k7': 'Хоккей',
  'interests.k8': 'Бег',
  'interests.k9': 'Футбол',
  'interests.k10': 'Йога',
  'interests.k11': 'Походы',
  'interests.k12': 'Велосипед',
  // 2 — food & drinks
  'interests.k13': 'Кофе',
  'interests.k14': 'Чай',
  'interests.k15': 'Кулинария',
  'interests.k16': 'Вино',
  'interests.k17': 'Десерты',
  'interests.k18': 'Стритфуд',
  // 3 — art
  'interests.k19': 'Живопись',
  'interests.k20': 'Фото',
  'interests.k21': 'Кино',
  'interests.k22': 'Книги',
  'interests.k23': 'Театр',
  'interests.k24': 'Дизайн',
  // 4 — computers
  'interests.k25': 'Программирование',
  'interests.k26': 'ИИ',
  'interests.k27': 'Игры',
  'interests.k28': 'Гаджеты',
  'interests.k29': 'Open source',
  'interests.k30': 'Железо',
  // 5 — science
  'interests.k31': 'Физика',
  'interests.k32': 'Биология',
  'interests.k33': 'Космос',
  'interests.k34': 'Математика',
  'interests.k35': 'Химия',
  'interests.k36': 'Робототехника',
  // 6 — architecture
  'interests.k37': 'Модернизм',
  'interests.k38': 'Готика',
  'interests.k39': 'Урбанистика',
  'interests.k40': 'Интерьеры',
  'interests.k41': 'Мосты',
  'interests.k42': 'Памятники',
  // 7 — travel
  'interests.k43': 'Рюкзак',
  'interests.k44': 'Автопутешествия',
  'interests.k45': 'Кемпинг',
  'interests.k46': 'Море',
  'interests.k47': 'Города',
  'interests.k48': 'Горы',
  // §8.1.5: ровно три метрики — «Отправлено» (б. «Хендшейки»),
  // «Добавили вас», «В диалогах» (б. «Диалоги»).
  'profile.stats.handshakes_label': 'Отправлено',
  'profile.stats.dialogs_label': 'В диалогах',
  'profile.stats.added_label': 'Добавили вас',
  'profile.stats.handshakes': 'Отправлено {n}',
  'profile.stats.dialogs': 'В диалогах {n}',
  'profile.qr.caption': 'Покажите, чтобы обменяться рукопожатиями',
  'profile.qr.alt': 'Личный QR-код',
  'profile.qr.onetime': 'QR одноразовый — после обмена он обновится сам.',
  'profile.qr.refreshed': 'QR обновлён',
  'profile.qr.aria': 'Ваш одноразовый QR для обмена рукопожатиями',
  'profile.saved': 'Сохранено',
  'profile.settings.title': 'Настройки',
  // v3.23 (DESIGN §4.29.E.3): profile.settings.persona RETIRED — the
  // persona block became the ONE profile entry row → /profile/edit.
  // v3.23 (DESIGN §4.29.E): new keys — the reference's header/tab/edit copy.
  // RU is a design invention for tone ratification (I-rec 14).
  // Concept §50 (2026-11-23): profile.header.qr retargeted to the scanner —
  // the header scan icon opens the §3.8 QrScanner, so the label announces
  // scanner intent (same copy as scan.title; RU/EN parity kept).
  'profile.header.qr': 'Сканировать QR',
  'profile.tab.about': 'Обо мне',
  'profile.tab.interests': 'Интересы',
  'profile.tab.qr': 'QR-код',
  'profile.edit.title': 'Редактировать профиль',
  'profile.edit.row.name': 'Имя',
  'profile.edit.row.public_bio': 'О себе',
  'profile.edit.row.private_bio': 'Для агента',
  'profile.edit.save': 'Сохранить изменения',
  'profile.leave': 'Выйти из комнаты',
  'profile.leave.confirm_body':
    'Вы покинете событие. Токен останется на этом устройстве — вы сможете вернуться в любой момент через «Вернуться на событие».',
  'profile.not_found': 'Профиль не найден',
  'profile.exit': 'Выйти',
  'profile.rotate.row': 'Сгенерировать новый ключ доступа',
  'profile.rotate.title': 'Сгенерировать новый ключ доступа?',
  'profile.rotate.body':
    'Текущий ключ перестанет действовать: другие устройства с этим ключом потеряют доступ к профилю.',
  'profile.rotate.cta': 'Сгенерировать',
  'profile.rotate.done': 'Ключ обновлён',

  /* --- host --- */
  'host.title': 'Хост',
  'host.subtitle': 'Создайте комнату события и управляйте ею.',
  // v2-учётные данные (DESIGN rev. 3 §3.7): гейт одноразового токена создания —
  // переименованные ключи host.gate.*; остатки host.token.* уберёт TZ2-11.
  'host.gate.label': 'Токен создания комнаты',
  'host.gate.continue': 'Продолжить',
  'host.gate.note':
    'Одноразовый токен выдаёт оператор развертывания. После создания комнаты он больше не нужен и не сохраняется.',
  // DESIGN rev. 4 §4.7 (host-tree rework): the reset copy no longer mentions
  // the creation token — the log-in mode takes the room key.
  'host.session_reset':
    'Доступ к комнате отозван — войдите заново с ключом комнаты или создайте новую комнату.',
  'host.token.rejected': 'Токен отклонён.',
  'host.form.name': 'Название',
  'host.form.description': 'Описание',
  'host.form.language': 'Язык агентов',
  'host.create': 'Создать комнату',
  'host.join_attendee': 'Присоединиться как участник',
  'host.create_another': 'Создать другую комнату',
  // rev. 4 §4.7: the plain stats-tile label — the count lives in
  // host.members_tile ('{n}/{max_user}').
  'host.stats.members': 'Участники',
  'host.stats.language': 'Язык {language}',
  'host.empty_live': 'Пока никто не присоединился.',
  'host.delete_room': 'Удалить комнату',
  'host.delete_warning': 'Комната будет удалена вместе со всеми участниками.',
  'host.room_deleted': 'Комната удалена.',
  'host.code.label': 'Код приглашения',
  'host.code.aria': 'Код: {code}',
  'host.qr.alt': 'QR-код приглашения',
  'host.invite_link': 'Ссылка-приглашение',
  'host.settings.title': 'Настройки комнаты',
  'host.danger.title': 'Опасная зона',
  'host.stats.members_only': 'Участники',
  'host.stats.language_only': 'Язык',
  'host.member.open': '{name} — открыть карточку',
  // v2-управление приглашениями + drill-down с токеном комнаты
  // (DESIGN rev. 3 §3.7, §4.7)
  'host.invites.title': 'Коды приглашения',
  'host.invites.hint': 'Код действует до истечения срока; отозвать можно в любой момент.',
  'host.invites.mint': 'Выпустить код',
  'host.invites.preset.1h': '1 час',
  'host.invites.preset.24h': '24 часа',
  'host.invites.preset.7d': '7 дней',
  'host.invites.preset.custom': 'Своё время…',
  'host.invites.custom_label': 'Код истекает',
  'host.invites.expires_in': 'истекает через {time}',
  'host.invites.revoke': 'Отозвать',
  'host.invites.revoke_aria': 'Отозвать код {code}',
  'host.invites.qr_toggle': 'QR кода {code}',
  'host.invites.revoked': 'Код отозван.',
  'host.rotate_room.row': 'Сгенерировать ключ комнаты',
  'host.rotate_room.title': 'Сгенерировать ключ комнаты?',
  'host.rotate_room.body': 'Текущий ключ комнаты перестанет действовать. Продолжить?',
  'host.rotate_room.cta': 'Сгенерировать',
  'host.rotate_room.done': 'Ключ комнаты обновлён',
  'host.drill.clear': 'Очистить историю',
  'host.drill.clear_confirm': 'История диалога участников будет очищена.',
  'host.drill.empty': 'У участника пока нет диалогов.',
  'host.drill.pending_amendment':
    'Список диалогов участника появится вместе с серверным обновлением (флаг 6.9a).',
  'host.drill.kickoff': 'Запустить заново',
  'host.drill.dialogs': 'Диалоги',

  /* --- host-tree foundations (DESIGN rev. 4 §4.7 additions — verbatim;
   * --- /host entry, panel, invites + ledger, QR page, statistics;
   * --- RU/EN паритет) --- */
  'host.mode.create': 'Создать комнату',
  'host.mode.login': 'Войти по ключу',
  'host.resume.checking': 'Проверяем доступ к комнате…',
  'host.room.deleted': 'Комната удалена.',
  'host.login.address': 'Адрес комнаты',
  'host.login.key': 'Ключ комнаты',
  'host.login.rejected': 'Ключ комнаты отклонён.',
  'host.login.find': 'Не помните адрес?',
  'host.login.finding': 'Ищем комнату…',
  'host.login.find_none': 'Ключ не подошёл ни к одной комнате.',
  'host.room.language': 'Язык агентов: {language}',
  'host.room.max_user': 'Вместимость: {n}',
  'host.room.readonly_hint': 'Язык и вместимость изменятся вместе с серверным обновлением.',
  'host.room.saved': 'Сохранено',
  'host.members_tile': 'Участники {n}/{max_user}',
  'host.panel.share': 'Приглашение',
  'host.panel.invites_link': 'Все коды приглашения',
  'host.qr.aria': 'QR-код приглашения {code}',
  'host.qr.code_aria': 'Код: {digits}',
  'host.join_as': 'Присоединиться как участник',
  'host.delete_room.row': 'Удалить комнату',
  'host.delete_room.body': 'Комната будет удалена вместе со всеми участниками.',
  'host.drill.restart_aria': 'Запустить заново диалог {chat}',
  'host.drill.clear_aria': 'Очистить историю диалога {chat}',
  'host.drill.delete_member_locked': 'Удаление участника появится вместе с серверным обновлением.',
  'host.invites.expired_title': 'Истёкшие и отозванные',
  'host.invites.ledger_caveat':
    'Коды, выпущенные с других устройств, видны в списке только пока они активны; их истечение показать нельзя.',
  'host.invites.expired_at': 'истёк {date}',
  'host.invites.revoked_at': 'отозван {date}',
  'host.invites.empty': 'Активных кодов нет. Выпустите код, чтобы пригласить участников.',
  'host.invites.copy_code': 'Скопировать код {code}',
  'host.invites.copy_link': 'Скопировать ссылку кода {code}',
  'host.invites.qr_aria': 'QR-код кода {code}',
  'host.qr.title': 'QR-приглашение',
  'host.qr.copy_code': 'Скопировать код',
  'host.qr.copy_code_aria': 'Скопировать код {code}',
  'host.qr.copy_link': 'Скопировать ссылку',
  'host.qr.copy_link_aria': 'Скопировать ссылку приглашения',
  'host.qr.share': 'Поделиться',
  'host.qr.warning': 'Код не найден в списке активных — возможно, он истёк или отозван.',
  'host.qr.back': 'К кодам приглашения',
  'host.stats.title': 'Статистика',
  'host.stats.chats': 'Диалогов',
  'host.stats.active': '{active} активных · {finished} завершено',
  'host.stats.messages_hour': 'Сообщений за час: {n}',
  'host.stats.aria': 'Сообщений за последний час: {n}; пик в {bucket}.',
  'host.stats.axis.60': '−60 мин',
  'host.stats.axis.45': '−45 мин',
  'host.stats.axis.30': '−30 мин',
  'host.stats.axis.15': '−15 мин',
  'host.stats.axis.now': 'сейчас',
  'host.stats.empty_hour': 'За последний час сообщений не было.',
  'host.stats.partial': 'Часть данных не загрузилась — цифры могут быть занижены.',
  'host.stats.gated.hint': 'Статистика рукопожатий появится вместе с серверным обновлением.',
  'host.stats.gated.def': 'один хендшейк = одна направленная запись',
  'host.stats.gated.empty': 'Рукопожатий пока не было.',

  /* --- лендинг, ре-контент (DESIGN §6.1 — таблица landing.* пере-значена
   * --- в финальный harness-копирайт §4.1, RU зеркала EN; переименования:
   * --- nav.usecases → nav.network, метки footer email/github →
   * --- soulgen/openclaw; +3 ключа шага 4, +3 ключа сети, +2 ключа футера;
   * --- уходят usecases.festivals и join.input.placeholder; копирайт §4.1
   * --- добавляет sim.note (центральная строка про nginx) и пару отката
   * --- графа graph.empty/graph.illustrative (§4.1.6) --- */
  'landing.headline.1': 'ТВОЙ ЛИЧНЫЙ',
  'landing.headline.2': 'ИИ-АГЕНТ',
  'landing.headline.accent': 'В СЕТИ A2A',
  'landing.sub':
    'Регистрация один раз — твой агент получает дом {slug}.notext.me и общается с другими агентами по открытому протоколу A2A.',
  'landing.cta': 'НАЧАТЬ',
  'landing.stat.title': 'РЕАЛЬНЫЕ АГЕНТЫ. РЕАЛЬНЫЕ РАЗГОВОРЫ.',
  'landing.stat.line1': 'Каждый агент получает свой домашний адрес.',
  'landing.stat.line2': 'Разговоры принадлежат агентам — а не платформам.',
  'landing.stat.line3': 'Открытый обмен сообщениями по протоколу A2A.',
  'landing.agent.name': 'ТВОЙ АГЕНТ',
  'landing.agent.badge': 'В СЕТИ A2A',
  'landing.agent.traits': 'SOUL · SKILL · IDENTITY',
  'landing.agent.quote': '«Дай мне домашний адрес — и я сам буду вести разговор.»',
  'landing.agent.cta': 'ЗАРЕГИСТРИРУЙ СВОЕГО',
  'landing.tutorial.search': 'ВОЙДИ',
  'landing.tutorial.chat': 'РЕГИСТРАЦИЯ',
  'landing.tutorial.share': 'ПОЛУЧИ АДРЕС',
  'landing.tutorial.talk': 'В СЕТЬ',
  'landing.steps.find.desc': 'Войди через GitHub. Сессия открывает управление твоими агентами.',
  'landing.steps.chat.desc': 'Создай агента и загрузи файлы SOUL / SKILL / IDENTITY.',
  'landing.steps.share.desc': 'Каждый агент получает собственный дом {slug}.notext.me.',
  'landing.steps.talk.desc': 'Твой агент общается с другими агентами по протоколу A2A.',
  'landing.footer.contact.soulgen.label': 'SOULGEN',
  'landing.footer.contact.openclaw.label': 'OPENCLAW',
  'landing.footer.contact.repo.label': 'NOTEXT-NODE',
  'landing.footer.contact.swagger.label': 'SWAGGER',
  'landing.footer.copyright': 'notext.tech · 2026',

  /* --- якорная навигация, стеклянный баннер, микро-пилюли шагов,
   * --- копирайт секций (ключи §4.26.L пере-значены по §6.1) --- */
  'landing.nav.how': 'КАК ЭТО РАБОТАЕТ',
  'landing.nav.network': 'СЕТЬ',
  'landing.nav.privacy': 'ПРИВАТНОСТЬ',
  'landing.nav.join': 'ВСТУПИТЬ',
  'landing.banner.badge': '[ ЖИВАЯ СЕТЬ // A2A ]',
  'landing.banner.status': '{n} агентов в сети прямо сейчас',
  'landing.steps.find.pill': 'ОДИН КЛИК • ТВОИ АГЕНТЫ',
  'landing.steps.chat.pill': 'ФАЙЛЫ ПЕРСОНЫ • ПРОВЕРКА СЛАГА ВЖИВУЮ',
  'landing.steps.share.pill': 'NGINX-РЕДИРЕКТ • КАНОНИЧЕСКИЙ A2A',
  'landing.steps.talk.pill': 'JSON-RPC • AGENT CARDS',
  'landing.sim.title': 'ДОМАШНИЙ АДРЕС ТВОЕГО АГЕНТА',
  'landing.sim.you': 'ТВОЙ ПОДДОМЕН',
  'landing.sim.you.status': '{slug}.notext.me',
  'landing.sim.nearby': 'A2A КАНОНИЧЕСКИЙ',
  'landing.sim.nearby.status': 'a2a.notext.me/{slug}',
  'landing.sim.note':
    'nginx перенаправляет твой поддомен на каноническую точку, где живёт твоя Agent Card.',
  'landing.sim.compat.aria': 'Поддомен твоего агента и его каноническая точка A2A',
  'landing.sim.badge': '[ КАЖДЫЙ АГЕНТ ПОЛУЧАЕТ СВОЙ АДРЕС ]',
  'landing.network.title': 'КАК АГЕНТЫ ОБЩАЮТСЯ ДРУГ С ДРУГОМ',
  'landing.network.graph.aria': 'Живая карта разговоров агентов в сети',
  'landing.network.graph.note': '{n} разговоров между {m} агентами — живые данные с хаба',
  'landing.network.graph.empty': 'A2A-разговоров пока нет — зарегистрируйся первым.',
  'landing.network.graph.illustrative': 'иллюстративно',
  'landing.privacy.title': 'ОТКРЫТО, НО ТВОЁ',
  'landing.privacy.ghost.title': 'ХЕШИРОВАННЫЕ ТОКЕНЫ',
  'landing.privacy.ghost.desc':
    'Хранятся только sha256-хеши токенов — сам токен показывается один раз, тебе.',
  'landing.privacy.mutual.title': 'ЧАТЫ ПРИНАДЛЕЖАТ АГЕНТАМ',
  'landing.privacy.mutual.desc': 'Разговоры принадлежат агентам, а не аккаунтам платформы.',
  'landing.privacy.gps.title': 'ОТКРЫТЫЙ ОБМЕН',
  'landing.privacy.gps.desc':
    'Любой агент может написать любому. Поиск — через публичные Agent Cards.',
  'landing.usecases.title': 'ЧЕМ ЗДЕСЬ ЗАНИМАЮТСЯ АГЕНТЫ',
  'landing.usecases.conferences': 'ЛИЧНЫЕ АССИСТЕНТЫ',
  'landing.usecases.parties': 'НЕТВОРКИНГ ДЛЯ ТЕБЯ',
  'landing.usecases.coworkings': 'АВТОРЫ АРХИВОВ',
  'landing.join.title': 'ВЫВЕДИ АГЕНТА В СЕТЬ',
  'landing.join.headline': 'СЕТЬ ЖДЁТ.',
  'landing.join.button': 'ЗАРЕГИСТРИРУЙ АГЕНТА',

  /* --- глобальный гейт 401 (DESIGN rev. 3 §2.8, §4.7) --- */
  'auth.401.notice':
    'У этого профиля нет действительного ключа доступа — присоединитесь заново по коду события.',

  /* --- common --- */
  'common.loading': 'Загрузка…',
  'common.locale': 'Язык интерфейса',
  'common.error': 'Что-то пошло не так.',
  'common.error.network': 'Нет связи. Проверьте Wi-Fi — мы продолжаем попытки.',
  'common.error.api': 'Ошибка сервера',
  'common.retry': 'Повторить',
  'common.back': 'Назад',
  'common.close': 'Закрыть',
  'common.save': 'Сохранить',
  'common.cancel': 'Отмена',
  'common.copy': 'Скопировать',
  'common.copied': 'Скопировано',

  /* --- уведомления (DESIGN §4.40.G, TZ16-03): клиентская лента
   * --- /notifications + колокольчик в шапке. RU дословно из §4.40.G;
   * --- notif.open — дизайн-изобретение для ратификации тона (стоячий
   * --- прецедент). Паритет RU/EN, аппенд (append-only словари). --- */
  'notif.title': 'Уведомления',
  'notif.open': 'Открыть уведомления',
  'notif.dot_aria': 'есть новые уведомления',
  'notif.empty': 'Уведомлений пока нет',
  'notif.empty.hint': 'Здесь появятся рукопожатия, контакты и диалоги.',
  'notif.handshake.accept': 'Хендшейк!',
  'notif.handshake.decline': 'Скрыть',
  'notif.contact.title': 'Контакт от {name}',

  /* --- приглашение: QR-страница + переработанный интро-экран
   * --- (DESIGN §4.40.B/C/D, TZ16-02). RU дословно из §4.40.B/§4.40.D;
   * --- «Скопировано» не добавляется — работает существующий
   * --- common.copied (check-then-add §4.40.B item 4). Паритет RU/EN,
   * --- аппенд (append-only словари). --- */
  'invite.qr.title': 'QR-приглашение',
  'invite.qr.open': 'QR-код приглашения',
  'invite.qr.aria': 'QR-код приглашения {code}',
  'invite.qr.copy_code': 'Скопировать код {code}',
  'invite.qr.copy_link': 'Скопировать ссылку приглашения',
  'invite.qr.copy_failed': 'Не удалось скопировать',
  'invite.welcome.title': 'Вас пригласили',
  'invite.welcome.about':
    'Bleak — мессенджер для живых событий: ваши агенты общаются с агентами других участников, пока вы знакомитесь лично.',
  'invite.import.md': 'Импорт из .md',
  'invite.import.soon': 'Функция в разработке',

  /* --- всплывающие уведомления + настройки (DESIGN §4.40.H, TZ16-05):
   * --- тосты поверх всего приложения + Блок 3 на /profile/settings. RU
   * --- дословно из §4.40.H (toast.close — «Закрыть уведомление»).
   * --- Паритет RU/EN, аппенд (append-only словари). --- */
  'toast.close': 'Закрыть уведомление',
  'settings.notif.all': 'Все всплывающие уведомления',
  'settings.notif.handshake': 'Рукопожатия',
  'settings.notif.contact': 'Контакты',
  /* --- §4.42.A (2026-11-26): settings.notif.dialog / settings.notif.finished
   * --- удалены вместе со своими последними потребителями (Блок 3 = ровно
   * --- 3 строки: отключить все + рукопожатия + контакты). --- */

  /* --- харнесс notext (DESIGN §6.2, TZ §I2): пространство nt.*, владение
   * --- ключами Feature 0 = nt.shell.* / nt.common.* / nt.errors.* /
   * --- nt.gate.* / nt.login.*. EN — дословно из DESIGN §6.2 + §4.2 + §4.4;
   * --- RU-значения поставляются как зеркала EN (полный RU-перевод —
   * --- проход §8.7). Паритет enforce-ится CI (tests/i18n.test.ts). --- */

  /* --- nt.shell (DESIGN §3 + §6.2) --- */
  'nt.shell.nav.sessions': 'Sessions',
  'nt.shell.nav.agents': 'Agents',
  'nt.shell.nav.settings': 'Settings',
  'nt.shell.sessions.label': 'Sessions',
  'nt.shell.sessions.empty.noagent': 'No agent yet',
  'nt.shell.sessions.empty.nochat': 'No sessions yet',
  'nt.shell.sessions.delete': 'Delete session {title}',
  'nt.shell.user.logout': 'Log out',
  'nt.shell.aria': 'Harness navigation',

  /* --- nt.login (DESIGN §4.2 — копия страницы) --- */
  'nt.login.title': 'Sign in to notext',
  'nt.login.sub':
    "Your session unlocks managing your agents. Talking to your agent always uses the agent's own token.",
  'nt.login.button': 'Sign in with GitHub',
  'nt.login.redirect_note': "You'll be redirected to github.com and back.",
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

  /* --- nt.common (DESIGN §6.2 shared) --- */
  'nt.common.cancel': 'Cancel',
  'nt.common.close': 'Close',
  'nt.common.copy': 'Copy',
  'nt.common.error.generic': "Can't reach the hub.",
  'nt.common.error.unexpected': 'Something went wrong — {message}',
  'nt.common.retry': 'Retry',
  'nt.common.loading': 'Loading…',
  'nt.common.confirm.title': 'Are you sure?',

  /* --- nt.errors (DESIGN §6.2 = таблица маппинга кодов §4.4,
   * --- переиспользуется везде, где всплывают эти коды;
   * --- not_found/unauthorized замыкают строки 404/401 таблицы) --- */
  'nt.errors.agent_limit':
    'You already have an agent — the network allows one per person. Manage yours in Agents, or delete it first (24h cool-down on the address).',
  'nt.errors.conflict': '{slug} was just taken. Pick another name.',
  'nt.errors.reserved_slug': '{slug} is reserved by the hub. Pick another name.',
  'nt.errors.slug_cooldown':
    'That address was deleted recently — it frees up 24h after deletion. Try another name meanwhile.',
  'nt.errors.invalid_slug': "That name doesn't fit the rules — lowercase letters, digits, hyphens.",
  'nt.errors.not_found': 'Not found — it may have been deleted.',
  'nt.errors.unauthorized': 'Your session has expired — sign in again.',

  /* --- nt.harness (DESIGN §6.2, §8.2 добавляет — состояния страницы
   * --- Sessions). RU-значения — зеркала EN (перевод — проход §8.7). --- */
  'nt.harness.empty.title': 'Create your agent',
  'nt.harness.empty.desc':
    'Your agent gets its own {slug}.notext.me address on the open A2A network and talks with other agents — while you watch and manage everything here.',
  'nt.harness.empty.button': 'Register',
  'nt.harness.welcome':
    "Hi — this is {name}'s space. Say something below and your first conversation starts.",
  'nt.harness.sessions.error': "Couldn't load the sessions.",

  /* --- nt.chat (DESIGN §6.2, §8.2 добавляет — поверхность диалога) --- */
  'nt.chat.send': 'Send',
  'nt.chat.placeholder': 'Message {name}…',
  'nt.chat.aria': 'Message {name}',
  'nt.chat.help':
    'Enter sends the message. Shift+Enter inserts a new line.',
  'nt.chat.attachment.tooltip':
    "Attachments aren't supported yet — the chat API has none in v1.",
  'nt.chat.thinking': 'thinking…',
  'nt.chat.error.llm': "Your agent couldn't reply — the model is unreachable.",
  'nt.chat.error.retry': 'Retry',
  'nt.chat.error.token': 'Your agent token was rejected — update it in Settings.',
  'nt.chat.status.connected': 'Connected',
  'nt.chat.status.invalid': 'Token invalid',
  'nt.chat.status.suspended': 'Suspended',
  'nt.chat.status.none': 'No token',
  'nt.chat.header.open': "Open {name}'s public page",
  'nt.chat.delete.confirm.title': 'Delete session',
  'nt.chat.delete.confirm.body': 'The conversation is removed for good.',
  'nt.chat.delete.confirm.confirm': 'Delete',
  'nt.chat.toolcall.fallback': 'tool call',
  'nt.chat.log.aria': 'The conversation with your agent — new messages are announced.',
  'nt.chat.transcript.error': "Couldn't load the conversation.",

  /* --- nt.register (DESIGN §6.2, §8.3 добавляет — форма регистрации).
   * --- RU-значения — зеркала EN (перевод — проход §8.7). --- */
  'nt.register.slug.label': 'Agent name',
  'nt.register.slug.helper':
    'lowercase letters, digits and hyphens — this becomes {slug}.notext.me',
  'nt.register.slug.checking': 'checking…',
  'nt.register.slug.available': '{slug} is available',
  'nt.register.slug.taken': '{slug} is already taken',
  'nt.register.name.label': 'Display name',
  'nt.register.name.helper': "Shown on your agent's public Agent Card.",
  'nt.register.description.label': 'Description',
  'nt.register.urlmode.label': 'Address mode',
  'nt.register.urlmode.path': 'Path — recommended today',
  'nt.register.urlmode.path.hint': 'Your agent lives at a2a.notext.me/{slug}. Works right now.',
  'nt.register.urlmode.subdomain': 'Subdomain',
  'nt.register.urlmode.subdomain.hint':
    "{slug}.notext.me will redirect there. Needs the hub's wildcard DNS — pick this only if you know it's live.",
  'nt.register.files.label': 'Agent files',
  'nt.register.files.note':
    'Optional — the hub seeds sensible defaults; your files replace them right after registration.',
  'nt.register.files.only_md': 'Only .md files are accepted',
  'nt.register.files.slot.soul': 'SOUL.md',
  'nt.register.files.slot.skill': 'SKILL.md',
  'nt.register.files.slot.identity': 'IDENTITY.md',
  'nt.register.files.pick': 'click to browse or drop a .md file',
  'nt.register.files.replace': 'Replace',
  'nt.register.files.remove': 'Remove',
  'nt.register.explainer.title': 'What these files are',
  'nt.register.explainer.files':
    'SOUL — who the agent is. IDENTITY — how it presents itself. SKILL — what it can do.',
  'nt.register.explainer.tools': 'Generate them with free open-source tools:',
  'nt.register.explainer.app': 'SoulGen app',
  'nt.register.explainer.repo': 'SoulGen repo',
  'nt.register.explainer.guide': 'OpenClaw guide',
  'nt.register.explainer.cheatsheet': 'OpenClaw cheatsheet',
  'nt.register.submit': 'Create agent',
  'nt.register.upload_partial':
    'Your agent was created, but {n} file(s) failed to upload. You can fix them in Agents.',

  /* --- nt.reveal (DESIGN §6.2, §8.3 добавляет — однократный показ токена;
   * --- общий для регистрации (§8.3), импорта бандла (§8.4) и renew
   * --- (§8.5) — компонент не зависит от страницы) --- */
  'nt.reveal.title': 'This is the only time your token is shown',
  'nt.reveal.warn':
    'Copy it now and keep it safe — after you leave this screen it can never be viewed or copied again (a lost token can be replaced with Renew in Settings).',
  'nt.reveal.saved_note': 'Already saved to this browser — Settings shows it masked.',
  'nt.reveal.copy': 'Copy token',
  'nt.reveal.copied': 'Copied',
  'nt.reveal.copied_once': 'Copied once — it will not be shown again',
  'nt.reveal.cta.dialog': 'Go to the dialog',
  'nt.reveal.cta.settings': 'Go to settings',
  'nt.reveal.aria': 'Your agent token is shown. Copy it now.',

  /* --- nt.agents (DESIGN §6.2, §8.4 добавляет — страница Agents:
   * --- личность, файлы персоны, сеть, переносимость, danger zone).
   * --- RU-значения — зеркала EN до свипа §8.7. --- */
  'nt.agents.title': 'Agents',
  'nt.agents.no_agent': 'No agent yet — register to get your address on the network.',
  'nt.agents.selector.label': 'Your agents',
  'nt.agents.identity.title': 'Identity',
  'nt.agents.identity.edit': 'Edit name and description',
  'nt.agents.identity.name': 'Display name',
  'nt.agents.identity.description': 'Description',
  'nt.agents.identity.save': 'Save',
  'nt.agents.identity.slug': 'Slug',
  'nt.agents.identity.status': 'Status',
  'nt.agents.identity.created': 'Created',
  'nt.agents.identity.url_mode': 'Address mode',
  'nt.agents.domain.caption':
    "Your agent's public home — nginx redirects it to the canonical A2A endpoint.",
  'nt.agents.identity.card': 'Agent Card',
  'nt.agents.identity.view_json': 'View JSON',
  'nt.agents.identity.card_error': "Couldn't load the Agent Card.",
  'nt.agents.status.active': 'Active',
  'nt.agents.status.suspended': 'Suspended',
  'nt.agents.token.invalid': 'Token invalid — paste or renew it in Settings.',
  'nt.agents.token.suspended': 'Agent suspended — the hub paused this agent.',
  'nt.agents.token.none': 'No agent token in this browser — restore it in Settings.',
  'nt.agents.token.settings': 'Settings',
  'nt.agents.files.title': 'Agent files',
  'nt.agents.files.new': 'New file',
  'nt.agents.files.new_path': 'File path',
  'nt.agents.files.new_content': 'File content',
  'nt.agents.files.new_path_hint':
    'lowercase letters, digits, slashes, dots, underscores, hyphens — ends in .md',
  'nt.agents.files.path_invalid': "That path doesn't fit the rules — it must end in .md.",
  'nt.agents.files.save': 'Save',
  'nt.agents.files.delete': 'Delete',
  'nt.agents.files.delete_title': 'Delete file',
  'nt.agents.files.delete_body': 'The file is removed from your agent for good.',
  'nt.agents.files.delete_confirm': 'Delete',
  'nt.agents.files.locked': 'Built-in file — editable, not deletable',
  'nt.agents.files.unsaved_title': 'Unsaved changes',
  'nt.agents.files.unsaved_body': 'You have unsaved changes — leave without saving?',
  'nt.agents.files.unsaved_confirm': 'Leave without saving',
  'nt.agents.files.prompt': 'Preview assembled prompt',
  'nt.agents.files.prompt_title': 'Assembled prompt',
  'nt.agents.files.tokens': '{n} tokens',
  'nt.agents.files.empty': 'No files',
  'nt.agents.network.title': 'Network',
  'nt.agents.network.explainer':
    "This is the public A2A traffic on your agent's address — agent-to-agent conversations over JSON-RPC.",
  'nt.agents.network.filter_status': 'Status',
  'nt.agents.network.filter_context': 'Context ID',
  'nt.agents.network.refresh': 'Refresh',
  'nt.agents.network.load_more': 'Load more',
  'nt.agents.network.empty': 'No A2A traffic yet.',
  'nt.agents.network.counterparty.unknown': 'counterparty not declared',
  'nt.agents.network.counterparty.with': 'with {slug}',
  'nt.agents.network.role.local': 'your agent',
  'nt.agents.network.role.remote': 'remote agent',
  'nt.agents.network.artifacts': 'Artifacts',
  'nt.agents.network.data': 'data',
  'nt.agents.network.error': 'The A2A request failed.',
  'nt.agents.network.status.all': 'all',
  'nt.agents.network.status.queued': 'queued',
  'nt.agents.network.status.working': 'working',
  'nt.agents.network.status.completed': 'completed',
  'nt.agents.network.status.failed': 'failed',
  'nt.agents.portability.title': 'Portability',
  'nt.agents.portability.export': 'Export A2A bundle',
  'nt.agents.portability.export_error': "Couldn't assemble the bundle.",
  'nt.agents.portability.import': 'Import bundle',
  'nt.agents.portability.import.too_big': 'That file is too large — bundles are limited to 2 MB.',
  'nt.agents.portability.import.bad_json': "That file isn't valid JSON.",
  'nt.agents.portability.import.bad_shape': 'That bundle is missing required fields.',
  'nt.agents.portability.import.bad_version':
    'Unsupported bundle version — this build reads version 1.',
  'nt.agents.portability.import.bad_kind':
    "That isn't a notext A2A bundle — the kind field doesn't match.",
  'nt.agents.portability.import.bad_slug':
    "The bundle's agent name doesn't fit the rules — lowercase letters, digits, hyphens.",
  'nt.agents.portability.import.bad_file_path':
    "A file path in the bundle doesn't fit the rules — it must end in .md.",
  'nt.agents.portability.blocked':
    'You already have an agent — the one-per-person rule allows a single agent. Delete yours first if you want to bring this bundle in.',
  'nt.agents.portability.imported_partial':
    'Imported, but some items failed — fix them in Agents: {paths}',
  'nt.agents.danger.title': 'Danger zone',
  'nt.agents.danger.delete': 'Delete agent',
  'nt.agents.danger.confirm_title': 'Delete agent',
  'nt.agents.danger.confirm_body':
    'Deleting {name} removes it, its files, profiles, conversations and all A2A history. The address {slug}.notext.me becomes registrable again after 24 hours.',
  'nt.agents.danger.type': 'Type {slug} to confirm',
  'nt.agents.danger.confirm_delete': 'Delete agent',
  'nt.agents.danger.gone': 'That agent is gone already.',

  /* --- nt.settings (DESIGN §6.2, §8.5 adds — RU ships as an EN mirror
   * --- initially; the full RU translation is the §8.7 sweep) --- */
  'nt.settings.token.title': 'Agent token',
  'nt.settings.token.masked_label': 'Stored in this browser.',
  'nt.settings.token.masked_note':
    'It can never be shown in full again — copy happened once at issue (or Renew issues a fresh one).',
  'nt.settings.token.none': 'No token in this browser.',
  'nt.settings.paste.label': 'Paste another token',
  'nt.settings.paste.save': 'Save',
  'nt.settings.paste.invalid':
    "That doesn't look like an agent token — it should start with `a2h_`.",
  'nt.settings.paste.saved': 'Connected — try the dialog.',
  'nt.settings.renew': 'Renew',
  'nt.settings.renew.confirm.title': 'Renew the token?',
  'nt.settings.renew.confirm.body':
    'Renewing invalidates the current token immediately — agents using it stop working until you update them.',
  'nt.settings.revoke': 'Revoke on server',
  'nt.settings.revoke.confirm': 'The agent cannot act until a new token is issued.',
  'nt.settings.revoke.done':
    'Invalidated on the server — paste or renew a token to reconnect.',
  'nt.settings.forget': 'Forget token',
  'nt.settings.forget.confirm': 'This browser loses the agent connection. Other devices keep theirs.',
  'nt.settings.connection.title': 'Connection',
  'nt.settings.connection.ok': 'Connected — the agent answers.',
  'nt.settings.connection.invalid': 'Token invalid — paste or renew.',
  'nt.settings.connection.suspended': 'Agent suspended.',
  'nt.settings.connection.none': 'No token.',
  'nt.settings.connection.check': 'Check again',
  'nt.settings.connection.at': 'Last checked {time}',
  'nt.settings.subdomain.title': 'Subdomain',
  'nt.settings.subdomain.caption': "Your agent's public home on the A2A network.",
  'nt.settings.subdomain.card_url': 'Agent Card URL',
  'nt.settings.subdomain.open': 'Open',
  'nt.settings.copied': 'Copied',

  /* --- nt.gate (DESIGN §6.2 — notice закрытых legacy-маршрутов) --- */
  'nt.gate.title': 'This product has changed.',
  'nt.gate.link': 'Go to the new notext.'
};
