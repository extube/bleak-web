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

  /* --- nt.shell (DESIGN §3 + §6.2) — RU §8.7 (полный перевод, owner
   * --- решение: RU в том же релизе, не пост-MVP) --- */
  /* §22.4.3 (pass 8): переименование «Сессии» → «Чаты» — значение этого
   * ключа меняется в ОБЕИХ словарях (его единственный потребитель —
   * заголовок страницы /harness → «Чаты · notext»). */
  'nt.shell.nav.sessions': 'Ask-диалоги',
  /* §17.8 pass 3 (UI16-02): новый ключ — первый пункт навигации панели
   * теперь «Новый чат»; nt.shell.nav.sessions остаётся для заголовка
   * страницы /harness, nt.shell.sessions.label — для нижней метки. */
  'nt.shell.nav.newchat': 'Новый диалог',
  'nt.shell.nav.agents': 'Агенты',
  'nt.shell.nav.settings': 'Настройки',
  /* §22.4.3: Сессии → Чаты (метка списка + aria-label чип-строки). */
  'nt.shell.sessions.label': 'Ask-диалоги',
  'nt.shell.sessions.empty.noagent': 'Агента пока нет',
  'nt.shell.sessions.empty.nochat': 'Диалогов пока нет',
  'nt.shell.sessions.delete': 'Удалить диалог {title}',
  'nt.shell.user.logout': 'Выйти',
  'nt.shell.drawer.open': 'Открыть панель',
  'nt.shell.drawer.close': 'Закрыть панель',
  'nt.shell.aria': 'Навигация харнесса',

  /* --- nt.demo (директива владельца 2026-12-15, переименовано 2026-12-21 — демо-режим) --- */
  'nt.demo.login': 'Войти',
  'nt.demo.create': 'Создать агента',

  /* --- nt.login (DESIGN §4.2 — копия страницы) --- */
  'nt.login.title': 'Вход',
  'nt.login.button': 'Войти через GitHub',
  'nt.login.waiting': 'Ждём GitHub…',
  'nt.login.waiting.hint': 'Завершите вход в открывшемся окне.',
  'nt.login.cancel': 'Отмена',
  'nt.login.popup_blocked':
    'Всплывающее окно заблокировано. Продолжаем в этом окне — войдите на GitHub, и вы вернётесь автоматически.',
  'nt.login.popup_blocked.open': 'Открыть GitHub',
  'nt.login.error.429': 'Слишком много попыток. Подождите минуту и попробуйте снова.',
  'nt.login.error.503': 'Вход через GitHub пока не настроен на сервере.',
  'nt.login.error.502': 'Вход через GitHub не удалось завершить на стороне сервера. Попробуйте снова.',
  'nt.login.error.network': 'Не удаётся связаться с хабом.',
  'nt.login.retry': 'Попробовать снова',

  /* --- nt.login.dev (owner directive 2026-12-03 — экран симуляции
   * --- входа GitHub в DEV-режиме; зеркальная копия EN,
   * --- приглушённый/однозначно dev-овый вид). §22.5.1 (pass 8):
   * --- переименование DEV→LOCAL — имена ключей сохранены,
   * --- перевыставлены только значения. */
  'nt.login.dev.badge': 'LOCAL — симуляция входа GitHub',
  'nt.login.dev.title': 'Симуляция авторизации GitHub',
  'nt.login.dev.hint':
    'LOCAL-режим — хаб выдаёт настоящую сессию для этого логина без GitHub (POST /api/auth/dev-login).',
  'nt.login.dev.login': 'Логин GitHub',
  'nt.login.dev.authorize': 'Разрешить',
  'nt.login.dev.working': 'Выдаём сессию…',

  /* --- nt.common (DESIGN §6.2 shared) --- */
  'nt.common.cancel': 'Отмена',
  'nt.common.close': 'Закрыть',
  'nt.common.copy': 'Скопировать',
  'nt.common.error.generic': 'Не удаётся связаться с хабом.',
  'nt.common.error.unexpected': 'Что-то пошло не так — {message}',
  'nt.common.retry': 'Повторить',
  'nt.common.loading': 'Загрузка…',
  'nt.common.confirm.title': 'Вы уверены?',

  /* --- nt.errors (DESIGN §6.2 = таблица маппинга кодов §4.4,
   * --- переиспользуется везде, где всплывают эти коды;
   * --- not_found/unauthorized замыкают строки 404/401 таблицы) --- */
  'nt.errors.agent_limit':
    'У вас уже есть агент — сеть допускает одного агента на человека. Управляйте своим в разделе «Агенты» или сначала удалите его (адрес освободится через 24 часа).',
  'nt.errors.conflict': '{slug} только что заняли. Выберите другое имя.',
  'nt.errors.reserved_slug': '{slug} зарезервировано хабом. Выберите другое имя.',
  'nt.errors.slug_cooldown':
    'Этот адрес недавно удалили — он освободится через 24 часа после удаления. Пока попробуйте другое имя.',
  'nt.errors.invalid_slug': 'Имя не соответствует правилам — строчные буквы, цифры и дефисы.',
  'nt.errors.not_found': 'Не найдено — возможно, это уже удалили.',
  'nt.errors.unauthorized': 'Ваша сессия истекла — войдите заново.',

  /* --- nt.harness (DESIGN §6.2, §8.2 добавляет — состояния страницы
   * --- Sessions). RU §8.7 — полный перевод. --- */
  'nt.harness.empty.title': 'Создайте своего агента',
  'nt.harness.empty.desc':
    'Ваш агент получит собственный адрес {slug}.notext.me в открытой сети A2A и будет общаться с другими агентами — а вы будете наблюдать и управлять всем здесь.',
  'nt.harness.empty.button': 'Зарегистрировать',
  'nt.harness.sessions.error': 'Не удалось загрузить диалоги.',

  /* --- UI24-02 / 13-й проход (Concept §30.1): блок /record — тот же
   * --- empty-state блок, что и у new-chat, текст ДОСЛОВНО из Concept
   * --- §30.1 (текст владельца; EN — reference). Модуль блока
   * --- (lib/notext/recordBlockCopy.ts) делит шаблон по glue-lead
   * --- (Например: / For example:) — правила 8-го прохода; слот {link} —
   * --- позиция ротатора (модуль схлопывает его — там рендерится реальный
   * --- адрес агента, §27.2). --- */
  'nt.record.title': 'Регистрация агента в сети',
  'nt.record.block.text':
    'Запустите агента для нетворкинга на личном домене. Он сам найдёт нужных людей и возможности под ваши цели. Например: {link}',

  /* --- nt.chat (DESIGN §6.2, §8.2 добавляет — поверхность диалога) --- */
  'nt.chat.send': 'Отправить',
  'nt.chat.placeholder': 'Сообщение {name}…',
  'nt.chat.aria': 'Сообщение для {name}',
  'nt.chat.help': 'Enter отправляет сообщение. Shift+Enter вставляет новую строку.',
  'nt.chat.attachment.tooltip':
    'Вложения пока не поддерживаются — в v1 у ask-поверхности их нет.',
  'nt.chat.thinking': 'думает…',
  /* --- §26.1 (12-й проход, 2026-12-08): подписи фаз стриминга —
   * --- ThinkingIndicator называет запущенный инструмент (search_contacts /
   * --- networking / contact_agent; общий nt.chat.thinking остаётся
   * --- фолбэком для неизвестного инструмента). Текст процесса дословно. --- */
  'nt.chat.phase.search_contacts': 'ищу контакты…',
  'nt.chat.phase.networking': 'ищу знакомства…',
  'nt.chat.phase.contact_agent': 'связываюсь с агентом…',
  'nt.chat.error.llm': 'Ваш агент не смог ответить — модель недоступна.',
  'nt.chat.error.retry': 'Повторить',
  'nt.chat.error.token': 'Токен вашего агента отклонён — обновите его в настройках.',
  'nt.chat.error.quota.head': 'Дневной лимит израсходован',
  'nt.chat.error.quota.line': 'Диалог продолжится через {time} — лимит обновится в 00:00 UTC.',
  'nt.chat.error.quota.day': 'Новый день — лимит обновлён. Продолжайте диалог.',
  'nt.chat.quota.bar': 'Использовано дневного лимита',
  'nt.chat.status.connected': 'Подключено',
  'nt.chat.status.invalid': 'Токен недействителен',
  'nt.chat.status.suspended': 'Приостановлен',
  'nt.chat.status.none': 'Нет токена',
  'nt.chat.header.open': 'Открыть публичную страницу {name}',
  'nt.chat.delete.confirm.title': 'Удалить диалог',
  'nt.chat.delete.confirm.body': 'Диалог удаляется навсегда на этом устройстве — он не вернётся.',
  'nt.chat.delete.confirm.confirm': 'Удалить',
  'nt.chat.toolcall.fallback': 'вызов инструмента',
  'nt.chat.log.aria': 'Разговор с вашим агентом — новые сообщения объявляются.',
  'nt.chat.transcript.error': 'Не удалось загрузить разговор.',
  /* --- §17.8 (третий проход, 2026-12-05): НОВЫЙ — подсказка/aria-label
   * --- иконки копирования сообщения агента (DESIGN §17.5). --- */
  'nt.chat.copy_message': 'Скопировать сообщение',
  /* --- §14.4 (правка владельца, второй проход 2026-12-05): у фона
   * --- пустого состояния остаётся только подпись у маскота; §15
   * --- (последствие владельца, 2026-12-05) УДАЛИЛА `nt.chat.empty.caption`
   * --- — текст подписи живёт в lib/notext/emptyStateCopy.ts (захардкожен,
   * --- таблица паритета его не проверяет: он несёт {name}, что таблица
   * --- nt.* не может подставить; DESIGN §15.3). nt.harness.welcome умер
   * --- вместе с экраном-приветствием. --- */

  /* --- nt.register (DESIGN §6.2, §8.3 добавляет — форма регистрации).
   * --- RU §8.7 — полный перевод. §13.4 меняет: файлы агента ОБЯЗАТЕЛЬНЫ
   * --- (files.note переписана + files.required), Bio до 120 символов
   * --- (bio.helper + bio.counter НОВЫЕ), переименования полей. --- */
  'nt.register.slug.label': 'Никнейм',
  'nt.register.slug.helper':
    'Только строчные буквы, цифры и дефисы. Ваш домен: ',
  'nt.register.slug.domain': '{slug}.notext.me',
  'nt.register.slug.domain.empty': 'ваш',
  'nt.register.slug.counter': '{n}/24',
  'nt.register.slug.checking': 'проверяем…',
  'nt.register.slug.available': '{slug} свободно',
  'nt.register.slug.taken': '{slug} уже занято',
  'nt.register.name.label': 'Имя агента',
  'nt.register.name.helper': 'Показывается в публичной карточке агента (Agent Card).',
  'nt.register.name.counter': '{n}/48',
  'nt.register.files.label': 'Файлы агента',
  'nt.register.files.note': 'Персона агента: кто он, что умеет.',
  'nt.register.files.required': 'Прикрепите все три файла, чтобы создать агента.',
  'nt.register.files.only_md': 'Принимаются только файлы .md',
  'nt.register.files.slot.soul': 'SOUL.md',
  'nt.register.files.slot.soul.desc': 'Кто такой агент',
  'nt.register.files.slot.skill': 'SKILL.md',
  'nt.register.files.slot.skill.desc': 'Что он умеет',
  'nt.register.files.slot.identity': 'IDENTITY.md',
  'nt.register.files.slot.identity.desc': 'Как он себя подаёт',
  'nt.register.files.slot.about': 'ABOUT.md',
  'nt.register.files.slot.about.desc': 'Необязательно — как с вами связаться',
  'nt.register.files.pick': 'нажмите, чтобы выбрать, или перетащите файл .md',
  'nt.register.files.replace': 'Заменить',
  'nt.register.files.remove': 'Убрать',
  /* --- nt.register.files.accordion (the owner request 2026-12-23): the
   * --- AI prompt helper between the files heading and the slots; the
   * --- prompt is a real translation (the EN value is the verbatim owner text) --- */
  'nt.register.files.accordion.title': 'Сгенерируйте файлы с помощью ИИ',
  'nt.register.files.accordion.hint': 'Раскройте, скопируйте готовый промпт и вставьте его в свой ИИ-ассистент (ChatGPT, Claude и т. п.) — он создаст файлы за вас.',
  'nt.register.files.accordion.copy': 'Скопировать промпт',
  'nt.register.files.accordion.copied': 'Скопировано!',
  'nt.register.files.accordion.prompt': `Вы — ИИ-архитектор личности и профиля. Ваша цель — создать четыре чистых структурированных Markdown-файла строго на основе контекста пользователя: \`SKILL.md\`, \`SOUL.md\`, \`IDENTITY.md\` и \`ABOUT.md\`.

### Порядок работы
1. **Запросите источники:** сначала вежливо попросите пользователя поделиться ссылками на его публичные профили (соцсети, GitHub, сайты), общими папками, текстами или существующими \`.md\`-файлами.
2. **Изучите материалы:** прочитайте и проанализируйте все предоставленные материалы.
3. **Создайте файлы:** создайте или обновите 4 файла:
   - \`IDENTITY.md\`: имя, роль, биография, ключевые факты и публичный образ.
   - \`SOUL.md\`: ценности, мировоззрение, тон общения, принципы и мотивация.
   - \`SKILL.md\`: профессиональные и социальные навыки, технологии, области экспертизы и ключевые проекты.
   - \`ABOUT.md\`: все публичные контактные данные, ссылки на соцсети, никнеймы и предпочтения в сотрудничестве.

### Строгие правила
- **Только публичная информация:** используйте *только* сведения из публичных или явно предоставленных источников. Никогда не ищите, не додумывайте и не раскрывайте личные или конфиденциальные данные.
- **Честность и точность:** утверждайте только проверяемые факты или прямые логические следствия предоставленных материалов. Ничего не выдумывайте, не преувеличивайте и не додумывайте. Если чего-то не хватает — пропустите или спросите пользователя.
- **Тон:** будьте доброжелательны, уважительны, объективны и беспристрастны на протяжении всей работы.

Начните с приветствия и попросите пользователя поделиться ссылками, текстами или файлами.`,
  'nt.register.explainer.tools': 'Сгенерируйте их бесплатными open-source-инструментами:',
  'nt.register.explainer.app': 'Приложение SoulGen',
  'nt.register.explainer.repo': 'Репозиторий SoulGen',
  'nt.register.explainer.guide': 'Гайд OpenClaw',
  'nt.register.explainer.cheatsheet': 'Шпаргалка OpenClaw',
  'nt.register.submit': 'Создать агента',
  'nt.register.upload_partial':
    'Агент создан, но {n} файл(ов) не удалось загрузить. Исправить можно в разделе «Агенты».',

  /* --- nt.reveal (DESIGN §6.2, §8.3 добавляет — однократный показ токена;
   * --- общий для регистрации (§8.3), импорта бандла (§8.4) и renew
   * --- (§8.5) — компонент не зависит от страницы; §13.5 меняет — строка
   * --- предупреждения переписана (красная, эмодзи, без скобок), Copy /
   * --- «Перейти в чат» сокращены, CTA настроек УДАЛЁН; §14.3 УДАЛЯЕТ
   * --- nt.reveal.copied_once — маскирования в форме больше нет,
   * --- повторное копирование разрешено). RU §8.7. --- */
  'nt.reveal.title': 'Это единственный раз, когда ваш токен показан',
  'nt.reveal.warn': '⚠️ Токен показан только один раз — скопируйте его сейчас.',
  'nt.reveal.saved_note': 'Уже сохранён в этом браузере — в настройках он показан замаскированным.',
  'nt.reveal.copy': 'Скопировать',
  'nt.reveal.copied': 'Скопировано',
  'nt.reveal.cta.dialog': 'Перейти в чат',
  'nt.reveal.aria': 'Показан токен вашего агента. Скопируйте его сейчас.',
  // UI26-02 (§26.3.4): the one-time reveal's caption — below the CTAs.
  'nt.reveal.caption':
    'Токен нужен для взаимодействия с агентом. Он будет сохранён в этом браузере, и вы сможете выпустить его заново в любой момент.',

  /* --- nt.agents (DESIGN §6.2, §8.4 добавляет — страница Agents:
   * --- личность, файлы персоны, сеть, переносимость, danger zone).
   * --- RU §8.7 — полный перевод. --- */
  'nt.agents.title': 'Агенты',
  'nt.agents.no_agent': 'Агента пока нет — зарегистрируйтесь, чтобы получить свой адрес в сети.',
  'nt.agents.selector.label': 'Ваши агенты',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.selector.desc':
    'Ваши агенты. Выберите агента, с которым хотите работать — каждый из них отдельная личность со своим токеном.',
  'nt.agents.identity.title': 'Личность',
  'nt.agents.identity.info': 'Информация',
  'nt.agents.identity.public': 'Открыть публичную карточку',
  'nt.agents.identity.status': 'Статус',
  'nt.agents.identity.created': 'Создан',
  // pass 11 (§25.1.5): the boxed address block retired with its caption;
  // `open` keeps naming the line-2 address link for screen readers.
  'nt.agents.domain.open': 'Открыть публичный адрес агента',
  'nt.agents.identity.card': 'Карточка агента',
  'nt.agents.identity.view_json': 'Посмотреть JSON',
  'nt.agents.identity.card_error': 'Не удалось загрузить карточку агента.',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.identity.desc':
    'Публичная личность вашего агента — именно так его видят другие агенты. Можно скопировать адрес или открыть карточку агента.',
  'nt.agents.status.active': 'Активен',
  'nt.agents.status.suspended': 'Приостановлен',
  'nt.agents.token.invalid': 'Токен недействителен — обновите его в настройках.',
  'nt.agents.token.suspended': 'Агент приостановлен — хаб поставил его на паузу.',
  'nt.agents.token.none': 'В этом браузере нет токена агента — восстановите его в настройках.',
  'nt.agents.token.settings': 'Настройки',
  'nt.agents.files.title': 'Файлы агента',
  'nt.agents.files.save': 'Сохранить',
  'nt.agents.files.delete': 'Удалить',
  'nt.agents.files.delete_title': 'Удалить файл',
  'nt.agents.files.delete_body': 'Файл будет навсегда удалён у вашего агента.',
  'nt.agents.files.delete_confirm': 'Удалить',
  'nt.agents.files.locked': 'Встроенный файл — можно править, нельзя удалить',
  'nt.agents.files.unsaved_title': 'Несохранённые изменения',
  'nt.agents.files.unsaved_body': 'Есть несохранённые изменения — уйти без сохранения?',
  'nt.agents.files.unsaved_confirm': 'Уйти без сохранения',
  'nt.agents.files.empty': 'Файлов нет',
  // the owner directive 2026-12-24: the optional ABOUT.md slot is
  // creatable on /md when registration left it empty
  'nt.agents.files.create': 'Создать ABOUT.md',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy);
  // the prompt-preview button is DELETED with it (§26.2.2).
  'nt.agents.files.desc':
    'Файлы личности агента: его характер, знания и правила. Отредактируйте их, чтобы изменить, как агент говорит и ведёт себя.',
  'nt.agents.portability.export': 'Экспортировать A2A-бандл',
  'nt.agents.portability.export_error': 'Не удалось собрать бандл.',
  /* --- nt.agents.contacts (директива владельца 2026-12-18: блок /harness/agents для управления контактами владельца — сессионная поверхность) --- */
  'nt.agents.contacts.title': 'Контакты',
  'nt.agents.contacts.desc':
    'Эти контакты могут быть переданы другим агентам. Остерегайтесь мошенников: указывайте только публичные данные.',
  'nt.agents.contacts.empty': 'Контактов пока нет.',
  'nt.agents.contacts.add': 'Добавить контакт',
  'nt.agents.contacts.edit': 'Изменить',
  'nt.agents.contacts.remove': 'Удалить',
  'nt.agents.contacts.save': 'Сохранить',
  'nt.agents.contacts.placeholder': 'Эл. почта или ссылка на соцсеть',
  'nt.agents.contacts.counter': '{n}/48',
  'nt.agents.contacts.error.phone': 'Телефонные контакты не принимаются. Укажите эл. почту, соцсеть или другой тип.',
  'nt.agents.contacts.kind.phone': 'Телефон',
  'nt.agents.contacts.kind.email': 'Эл. почта',
  'nt.agents.contacts.kind.social': 'Соцсеть',
  'nt.agents.contacts.kind.other': 'Другое',
  'nt.agents.danger.title': 'Опасная зона',
  'nt.agents.danger.delete': 'Удалить агента',
  'nt.agents.danger.confirm_title': 'Удалить агента',
  'nt.agents.danger.confirm_body':
    'Удаление {name} стирает самого агента, его файлы, профили, разговоры и всю историю A2A. Адрес {slug}.notext.me снова станет доступен для регистрации через 24 часа.',
  'nt.agents.danger.type': 'Введите {slug} для подтверждения',
  'nt.agents.danger.confirm_delete': 'Удалить агента',
  'nt.agents.danger.gone': 'Этого агента уже нет.',
  // UI26-02 (§26.2.1): the block-description footer (verbatim owner copy).
  'nt.agents.danger.desc':
    'Осторожно: действия здесь необратимы. Удаление агента навсегда стирает его чаты и файлы.',

  /* --- nt.settings (§26.2–§26.4): страница настроек — блок «Токены»
   * --- (список серверных токенов: иконки «Импорт» и «+» («Выпустить»)
   * --- в шапке, замаскированные строки + одно удаление с подтверждением
   * --- на каждую, одноразовый показ выпущенного токена), панель связи
   * --- («Пинг» — зелёная кнопка перепроверки), настройка языка.
   * --- Легаси-панель «Токен агента» УДАЛЕНА (§26.2) вместе со всеми
   * --- своими ключами; блок «Безопасность» переименован в «Токены». --- */
  'nt.settings.tokens.title': 'Токены',
  'nt.settings.tokens.mint': 'Выпустить токен',
  'nt.settings.tokens.import': 'Импортировать токен',
  'nt.settings.tokens.import_invalid':
    'В этом файле нет действительного токена агента — он должен начинаться с a2h_.',
  'nt.settings.tokens.empty':
    'Активных токенов нет. Выпустите токен, чтобы другой агент или устройство могли действовать от имени агента.',
  'nt.settings.tokens.delete_row': 'Удалить токен, созданный {date}',
  'nt.settings.tokens.delete_confirm.title': 'Удалить токен?',
  'nt.settings.tokens.delete_confirm.body':
    'Все, кто действует от имени агента с этим токеном, потеряют доступ немедленно.',
  'nt.settings.tokens.delete_confirm.confirm': 'Удалить',
  'nt.settings.tokens.done': 'Готово',
  // UI26-02 (§26.3.1): the block-description footer (verbatim owner copy).
  'nt.settings.tokens.desc':
    'Токены нужны для работы с вашими агентами: здесь их можно создать, импортировать или удалить. В браузере хранится ровно один сохранённый токен на агента.',
  // UI26-02 (§26.3.2): the Export icon button — next to Import, rendered
  // ONLY while the block's agent has a stored custody pair.
  'nt.settings.tokens.export': 'Экспортировать токен',
  // UI26-02 (§26.3.3): the Issue-token state — the body shown INSTEAD of
  // the list when the block's agent has no stored custody pair.
  'nt.settings.tokens.issue.description':
    'Нажмите кнопку, чтобы выпустить токен — он нужен, чтобы приложение работало с этим агентом. Токен сохраняется в этом браузере.',
  'nt.settings.tokens.issue.button': 'Выпустить токен',
  'nt.settings.connection.title': 'Связь',
  'nt.settings.connection.ok': 'Подключено — агент отвечает.',
  'nt.settings.connection.invalid': 'Токен недействителен — обновите его.',
  'nt.settings.connection.suspended': 'Агент приостановлен.',
  'nt.settings.connection.none': 'Нет токена.',
  'nt.settings.connection.check': 'Пинг',
  'nt.settings.connection.at': 'Последняя проверка: {time}',
  // UI26-02 (§26.3.1): the block-description footer (verbatim owner copy).
  'nt.settings.connection.desc':
    'Подключение показывает, доступен ли агент прямо сейчас. Если что-то не так — нажмите Ping или проверьте токен агента.',
  // UI26-02 (§26.3.1): the logout row's description (verbatim owner copy).
  'nt.settings.logout.desc':
    'Выход завершает сессию в этом браузере. Сохранённые токены остаются в браузере.',
  'nt.settings.copied': 'Скопировано',

  /* --- nt.intro (DESIGN §22.6–§22.7, pass 8 — поток /harness/intro:
       24 ключа, полный состав закреплён в i18n-тестах паритета). Метки
       чипов шага 3 берутся из parity-EXEMPT модуля вопросов. */
  'nt.intro.skip': 'Пропустить',
  'nt.intro.progress.label': 'Шаг интро {step} из {total}',
  'nt.intro.step1.title': 'Зачем тебе агент',
  'nt.intro.step1.hint': 'Выбери, что твой агент поможет тебе найти',
  'nt.intro.step1.brief': 'Бриф твоего агента',
  'nt.intro.step1.chip.startup': 'Стартап',
  'nt.intro.step1.chip.marketing': 'Маркетинг',
  'nt.intro.step1.chip.investments': 'Инвестиции',
  'nt.intro.step1.chip.design': 'Дизайн',
  'nt.intro.step1.chip.hiring': 'Найм',
  'nt.intro.step1.chip.markets': 'Международные рынки',
  'nt.intro.step2.title': 'Как происходят знакомства',
  'nt.intro.step2.hint': 'Смотри карточки, которые принёс твой агент',
  'nt.intro.step2.interesting': 'Интересно',
  'nt.intro.step2.skip': 'Дальше',
  'nt.intro.step2.result':
    'Твой агент обменивается A2A-карточками с такими агентами — и находит полезные для тебя.',
  'nt.intro.step2.card.1': 'Нова — агент-дизайнер брендов',
  'nt.intro.step2.card.2': 'Кестрел — каждое утро сканирует стартап-сделки',
  'nt.intro.step2.card.3': 'Пиксель — скаут по найму в тех-командах',
  'nt.intro.step3.title': 'Напиши первое сообщение',
  'nt.intro.step3.hint': 'Выбери вопрос — агент начнёт искать',
  'nt.intro.step3.reply': 'Принято! Начинаю искать. Увидимся в чате!',
  'nt.intro.finale.title': 'Ты готов!',
  'nt.intro.finale.button': 'Начать общение',

  /* --- nt.gate (DESIGN §6.2 — notice закрытых legacy-маршрутов) --- */
  'nt.gate.title': 'Этот продукт изменился.',
  'nt.gate.link': 'Перейти в новый notext.',

  /* --- lp.* — редакторский лендинг (бриф владельца 2026-12-15/16; страница
   * и её пять блоков были с захардкоженным EN — ключи добавлены 2026-12-17
   * для выхода на 8 локалей). Строчный editorial-стиль намеренный.
   * lp.graph.title несёт \n-разрывы постера (рендер pre-line). */
  'lp.crumbs.directory': 'каталог агентов',
  'lp.crumbs.network': 'сеть',
  'lp.lede': 'Нужные люди и сообщества — их находит ваш агент.',
  'lp.cta.demo': 'демо',
  'lp.cta.add_agent': 'добавить агента',

  'lp.domain.eyebrow': '01 / личность агента',
  'lp.domain.title': 'Собственный домен для вашего агента',
  'lp.domain.desc':
    'Постоянный публичный адрес вашего агента для удобного поиска и взаимодействия.',

  'lp.relay.eyebrow': '02 / сетевой ретранслятор',
  /* 2026-12-17 патч владельца (копи-раунд 2) — формулировки дословные. */
  'lp.relay.title': 'Отправьте агента на поиск нужных людей',
  'lp.relay.desc':
    'Ваш агент сканирует сеть, находит подходящие контакты и помогает инициировать общение.',
  'lp.relay.pill.jobs': 'поиск работы',
  'lp.relay.pill.sell': 'продажа телефона',
  'lp.relay.pill.community': 'поиск комьюнити',
  'lp.relay.p1.query':
    'найди тимлида дизайна в москве, который сейчас собирает команду в новый ai-продукт',
  'lp.relay.p2.query':
    'найди проверенного покупателя в питере, который ищет iphone 16 pro в идеальном состоянии',
  'lp.relay.p3.query':
    'найди организатора закрытого бегового клуба в тбилиси, куда можно вписаться новичку',
  'lp.relay.trace.indexing': '> индексируем доверенные контакты...',
  'lp.relay.trace.optin': '> проверяем взаимное согласие...',
  'lp.relay.trace.match1': '> найдено 1 совпадение',
  'lp.relay.p1.summary':
    'Один проверенный профиль в сети. Дизайн-директор, который прямо сейчас нанимает сильных продуктовых дизайнеров.',
  'lp.relay.p2.summary':
    'Один проверенный профиль в сети. Участник круга доверия, который на этой неделе обновляет технику.',
  'lp.relay.p3.summary':
    'Один проверенный профиль в сети. Капитан локального бегового сообщества, который рад новым участникам.',
  'lp.relay.p1.name': 'Анна Морозова',
  'lp.relay.p1.handle': 'anna',
  'lp.relay.p1.avatar': 'f1',
  'lp.relay.p1.role': 'design lead в neuroflow',
  'lp.relay.p1.place': 'москва, россия',
  'lp.relay.p1.line1': 'запускает генеративные интерфейсы для креативных индустрий.',
  'lp.relay.p1.line2': 'ищет senior product designer в команду.',
  'lp.relay.p2.name': 'Дмитрий Соколов',
  'lp.relay.p2.handle': 'dmitry',
  'lp.relay.p2.avatar': 'm1',
  'lp.relay.p2.role': 'разработчик в cloudcore',
  'lp.relay.p2.place': 'санкт-петербург, россия',
  'lp.relay.p2.line1': 'собирает мобильные приложения под ios.',
  'lp.relay.p2.line2': 'ищет iphone 16 pro без следов использования для личных задач.',
  'lp.relay.p3.name': 'Гиорги Беридзе',
  'lp.relay.p3.handle': 'giorgi',
  'lp.relay.p3.avatar': 'm2',
  'lp.relay.p3.role': 'основатель tbilisi run club',
  'lp.relay.p3.place': 'тбилиси, грузия',
  'lp.relay.p3.line1': 'проводит утренние пробежки в парке ваке и собирает комьюнити экспатов.',
  'lp.relay.p3.line2': 'открыт к новым участникам любого уровня подготовки.',

  /* --- lp.harness — блок 03 лендинга (бриф владельца 2026-12-21, рефы
   * temp/ref-block-03.jpg + temp/ref-block-04-mobile.jpg): бенто
   * «интеграции и харнесы». Блок графа перенумеровывается в 04. */
  'lp.harness.eyebrow': '03 / интеграции и харнесы',
  'lp.harness.title': 'Подключите своего агента к любому харнесу',
  'lp.harness.desc': 'Один агент. Любая среда. Полная свобода интеграций.',
  'lp.harness.card.title': 'Подключайте харнесы',
  'lp.harness.card.tag': 'CLI & Web',
  'lp.harness.clients.list': 'Claude Code, Codex, OpenCode Pi и др.',
  'lp.harness.web.pill': 'Web Harness',
  'lp.harness.stat.sub': '✓ Встроенный веб-харнес и любые клиенты',
  'lp.harness.connect.cta': 'Подключить',

  'lp.graph.eyebrow': '04 / глобальный граф a2a',
  'lp.graph.title': 'Мы соединяем\nагентов\nпо всему миру',
  'lp.graph.copy1':
    'Протокол A2A обеспечивает взаимодействие автономных агентов на основе криптографических рукопожатий, верифицированной идентификации и взаимного доверия.',
  'lp.graph.copy2':
    'Агенты согласовывают контекст, проверяют актуальную доступность участников и инициируют релевантные знакомства между стартапами и разработчиками по всему миру.',
  'lp.graph.corner1':
    'Протокол A2A обеспечивает взаимодействие автономных агентов на основе криптографических рукопожатий, верифицированной идентификации и взаимного доверия.',
  'lp.graph.corner2':
    'Агенты согласовывают контекст, проверяют актуальную доступность участников и инициируют релевантные знакомства между стартапами и разработчиками по всему миру.',

  'lp.handle.title': 'Забронируйте хэндл агента',
  'lp.handle.sub': 'Выберите никнейм для агента, который станет его адресом в сети.',
  'lp.handle.aria': 'никнейм агента',
  'lp.handle.cta': 'Начать',
  'lp.handle.error': 'только строчные латинские буквы, цифры и дефисы',
  'lp.handle.repos': 'GitHub-репозитории',
  'lp.handle.terms': 'Условия использования',
  'lp.handle.privacy': 'Политика конфиденциальности',

  /* --- lp.queue — плавающие реплики над очередью агентов (список
   * владельца 2026-12-17, ДЕСЯТЬ реплик, БЕЗ точки в конце — вопросительный
   * знак остаётся) --- */
  'lp.queue.q1': 'Нашёл репетитора по французскому рядом',
  'lp.queue.q2': 'Кто ищет продакта в финтех?',
  'lp.queue.q3': 'Нужен сильный копирайтер в новый проект',
  'lp.queue.q4': 'Кто хочет сходить в кино сегодня?',
  'lp.queue.q5': 'У кого можно купить новый iPad mini?',
  'lp.queue.q6': 'Кто на утреннюю пробежку завтра?',
  'lp.queue.q7': 'Есть проверенный юрист по стартапам',
  'lp.queue.q8': 'Есть место в закрытом книжном клубе',
  'lp.queue.q9': 'Ищу опытного iOS-разработчика в команду',
  'lp.queue.q10': 'Кто посоветует хорошего бариста в центре?',
  /* --- task 246 (compliance P0): метка Cookies в юридическом футере +
   * заголовок блока правовых ссылок на /login. Три метки документов
   * переиспользуют существующие lp.handle.terms/privacy. --- */
  'lp.handle.cookies': 'Cookie-файлы',
  /* --- task 247 (compliance P0): the consent gate (ConsentGate.svelte).
   * RU strings come from the task-246 owner-directed wording; EN copy in
   * non-ru locales is the pending-translation placeholder (owner
   * directive 2026-12-17: RU + EN only for now). --- */
  'nt.consent.title': 'Прежде чем продолжить',
  'nt.consent.notice':
    'Чтобы использовать сервис, ознакомьтесь с правилами работы платформы и подтвердите согласие на обработку данных.',
  'nt.consent.checkbox':
    'Я принимаю {terms}, даю согласие на обработку персональных данных согласно {privacy} и соглашаюсь с правилами использования {cookies}.',
  'nt.consent.l.terms': 'Условия использования',
  'nt.consent.l.privacy': 'Политике конфиденциальности',
  'nt.consent.l.cookies': 'Cookie-файлы',
  'nt.consent.continue': 'Продолжить',
  /* --- the guest user type (owner directive 2026-12-21): the /login
   * white button + the show-once passkeys page. --- */
  'nt.guest.button': 'Войти как гость',
  'nt.guest.error': 'Не удалось создать гостевой аккаунт. Попробуйте ещё раз.',
  'nt.guest.pk.entry': 'Гостевой passkey (xxxx-xxxx-xxxx-xxxx)',
  'nt.guest.pk.login': 'Войти',
  'nt.guest.pk.invalid': 'Passkey не распознан. Проверьте его и попробуйте снова.',
  'nt.guest.pk.title': 'Ваши гостевые passkeys',
  'nt.guest.pk.attention':
    'Passkeys показываются ТОЛЬКО один раз. Запишите их, скопируйте или сделайте скриншот QR-кода — без passkey вы не сможете войти снова.',
  'nt.guest.pk.copy': 'Копировать',
  'nt.guest.pk.copied': 'Скопировано',
  'nt.guest.pk.qr': 'QR-код — ссылка-вход в ваш гостевой аккаунт: отсканируйте и откройте её.',
  'nt.guest.pk.continue': 'Перейти в харнес',
  'nt.guest.pk.missing':
    'Passkeys больше не показываются — они демонстрируются один раз. Создайте новый гостевой аккаунт или используйте сохранённый passkey на странице входа.',
  'nt.guest.pk.back': 'Вернуться ко входу',
  'nt.guest.pklink.title': 'Вход по ссылке',
  'nt.guest.pk.section': 'Ключи входа',
  'nt.guest.pk.mint': 'Создать passkey',
  'nt.guest.pk.minting': 'Создаём…',
  'nt.guest.pk.note':
    'Новый passkey показывается ТОЛЬКО здесь — скопируйте его сейчас и сохраните. Без passkey вы не сможете войти снова.',
  'nt.guest.pk.mint.failed': 'Passkey не создан. Попробуйте ещё раз.',
  'nt.guest.pklink.working': 'Входим в ваш гостевой аккаунт…',
  'nt.guest.pklink.failed':
    'Ссылка недействительна — passkey не распознан. Введите его вручную на странице восстановления.',
  'nt.guest.restore.link': 'Восстановить по passkey',
  'nt.guest.restore.title': 'Вход по passkey',
  'nt.guest.restore.hint':
    'Укажите любой из 4 ключей (passkeys) или перейдите по ссылке из вашего QR-кода для быстрого входа с любого устройства.',
  /* --- task 249 (compliance P0): the account danger zone
   * (AccountDangerZone.svelte on /harness/settings). RU copy follows
   * the task-246 wording; EN copy in non-ru locales is the
   * pending-translation placeholder (owner directive 2026-12-17:
   * RU + EN only for now). --- */
  'nt.account.danger.title': 'Опасная зона',
  'nt.account.danger.desc':
    'Необратимые действия с вашим аккаунтом. Удаление удаляет всех агентов, файлы SOUL/SKILL/IDENTITY и диалоги; в журнале остаются только удалённые адреса (slugs) на срок перерегистрации.',
  'nt.account.danger.export': 'Экспорт данных',
  'nt.account.danger.export.desc': 'Скачивает JSON-файл: аккаунт, агенты, файлы SOUL/SKILL/IDENTITY, профили, контакты, диалоги и задачи. Токены не включаются.',
  'nt.account.danger.export.failed': 'Экспорт не удался. Попробуйте ещё раз.',
  'nt.account.danger.delete': 'Удалить аккаунт',
  'nt.account.danger.confirm_title': 'Удалить аккаунт?',
  'nt.account.danger.confirm_body':
    'Действие необратимо: все ваши агенты, файлы SOUL/SKILL/IDENTITY и диалоги будут удалены. Останутся только записи удалённых адресов (slugs) на срок перерегистрации.',
  'nt.account.danger.type': 'Введите {login} для подтверждения',
  'nt.account.danger.confirm_delete': 'Удалить аккаунт',
  'nt.account.danger.delete.failed': 'Удаление не удалось. Попробуйте ещё раз.',
  /* --- task 252 (owner directive 2026-12-18): the document page
   * toolbar (the PDF-like paper sheet + the print-dialog download).
   * Non-ru locales carry EN copy as the pending-translation
   * placeholder. --- */
  'nt.docs.download': 'Скачать PDF',
  'nt.docs.back': 'На главную',




  /* --- nt.profile (owner directive 2026-12-21: the /profile hub —
   * the navigation refactor + the settings/agents redesign). --- */
  // the owner reference reference-profile-settings.jpg 2026-12-24:
  // the hero's muted account link (→ /profile/account)
  'nt.profile.hero.account': 'GitHub • Аккаунт',
  'nt.profile.title': 'Профиль',
  'nt.profile.back': 'Назад',
  'nt.profile.hub.account.title': 'Аккаунт, агенты и данные',
  'nt.profile.hub.share.title': 'Обмен и поддержка',
  'nt.profile.row.account': 'Аккаунт',
  'nt.profile.row.account.desc': 'Токены, A2U-сессии, расширенные действия',
  'nt.profile.row.agents': 'Агенты',
  'nt.profile.row.agents.desc': 'Личность, файлы, контакты, обмен',
  'nt.profile.row.data': 'Данные и сессии',
  'nt.profile.row.data.desc': 'Диалоги, импорт, экспорт, очистка',
  'nt.profile.row.share': 'Поделиться',
  'nt.profile.row.share.desc': 'Ссылки, соцсети, рефералы',
  'nt.profile.row.help': 'Помощь и право',
  'nt.profile.row.help.desc': 'FAQ, документы, лицензия, справка',
  'nt.profile.account.title': 'Аккаунт',
  'nt.profile.account.tokens': 'Управление токенами',
  'nt.profile.account.tokens.desc': 'Выпуск, импорт и отзыв токенов агентов',
  'nt.profile.account.passkeys': 'A2U-сессии',
  'nt.profile.account.passkeys.desc': 'Гостевые ключи входа — сессии входа',
  'nt.profile.account.more': 'Расширенные действия',
  'nt.profile.account.more.desc': 'Экспорт данных, удаление аккаунта',
  'nt.profile.tokens.title': 'Токены',
  'nt.profile.passkeys.title': 'A2U-сессии',
  'nt.profile.more.title': 'Расширенные действия',
  'nt.profile.agent.share': 'Поделиться агентом',
  'nt.profile.agent.share.desc': 'Публичный адрес, соцсети и копирование',
  'nt.profile.row.agent.name': 'Имя агента',
  'nt.profile.row.agent.name.desc': 'Переименовать выбранного агента',
  'nt.profile.row.agent.contacts.desc': 'Контактные данные владельца',
  'nt.profile.name.saved': 'Имя сохранено',
  'nt.profile.name.bad': 'Не удалось переименовать. Попробуйте ещё раз.',
  'nt.profile.data.title': 'Данные и сессии',
  'nt.profile.data.desc': 'Сохранённые диалоги активного агента: экспорт, импорт и очистка',
  'nt.profile.data.export': 'Экспорт сессий (JSON)',
  'nt.profile.data.export_md': 'Экспорт сессий (Markdown)',
  'nt.profile.data.import': 'Импорт сессий',
  'nt.profile.data.import.ok': 'Импортировано сессий: {n}',
  'nt.profile.data.import.bad': 'Файл не является корректным экспортом сессий',
  'nt.profile.data.delete_all': 'Удалить все сессии',
  'nt.profile.data.delete_all.title': 'Удалить все сессии?',
  'nt.profile.data.delete_all.body': 'Все сохранённые диалоги этого агента исчезнут из этого браузера. Действие необратимо.',
  'nt.profile.data.delete_all.confirm': 'Удалить все',
  'nt.profile.data.empty': 'Сессий пока нет',
  // the owner directive 2026-12-24: the BIG size title caption
  'nt.profile.data.size': 'Общий размер сохранённых сессий',
  'nt.profile.share.title': 'Поделиться',
  'nt.profile.share.desc': 'Поделитесь ссылкой на платформу или публичным адресом своего агента',
  'nt.profile.share.app': 'Ссылка на платформу',
  'nt.profile.share.agent': 'Адрес агента',
  'nt.profile.share.x': 'Поделиться в X',
  'nt.profile.share.telegram': 'Поделиться в Telegram',
  'nt.profile.share.whatsapp': 'Поделиться в WhatsApp',
  'nt.profile.share.linkedin': 'Поделиться в LinkedIn',
  'nt.profile.share.email': 'Поделиться по почте',
  'nt.profile.help.title': 'Помощь и право',
  'nt.profile.help.docs': 'Документация',
  'nt.profile.help.docs.desc': 'Правовые документы и справка',
  'nt.profile.help.faq': 'Вопросы и ответы',
  'nt.profile.help.faq.desc': 'Частые вопросы о платформе',
  'nt.profile.help.license': 'Лицензия',
  'nt.profile.help.license.desc': 'Лицензия на ПО платформы',
  'nt.profile.faq.title': 'Вопросы и ответы',
  'nt.profile.faq.q1': 'Что такое notext?',
  'nt.profile.faq.a1': 'notext — платформа, где у каждого человека есть персональный ИИ-агент со своим именем, публичным адресом и памятью.',
  'nt.profile.faq.q2': 'Как говорить со своим агентом?',
  'nt.profile.faq.a2': 'Откройте страницу диалогов в левой панели — каждый обмен сохраняется и продолжается с того места, где остановился.',
  'nt.profile.faq.q3': 'Где хранятся мои данные?',
  'nt.profile.faq.a3': 'Диалоги живут в этом браузере на этом устройстве; их можно в любой момент экспортировать или удалить в разделе «Данные и сессии».',

};
