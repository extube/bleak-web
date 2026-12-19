/**
 * «Политика использования файлов cookie» (task 252): the owner's
 * cookie-policy TEMPLATE adapted to the ACTUAL inventory (audit
 * 2026-12-17): only strictly necessary cookies + localStorage; NO
 * analytics, NO marketing, NO third-party services. Operator =
 * notext.me, e-mail me@notext.me. EN variant = faithful translation.
 */
import type { LegalDoc } from './types';

export const cookiesRu: LegalDoc = {
  title: 'Политика использования файлов cookie',
  effective: 'Редакция от 18 декабря 2026 г.',
  blocks: [
    { kind: 'h2', text: 'Общие сведения' },
    { kind: 'p', text: 'Сайт: https://notext.me' },
    { kind: 'p', text: 'Оператор: notext.me, e-mail для обращений: me@notext.me.' },
    { kind: 'h2', text: '1. Общие положения' },
    {
      kind: 'p',
      text:
        '1.1. Настоящая Политика использования файлов cookie (далее — «Политика») ' +
        'применяется в дополнение к Политике в отношении обработки персональных данных ' +
        'Оператора и описывает, какие файлы cookie и аналогичные технологии используются ' +
        'на Сайте, зачем они нужны и как пользователь может ими управлять.'
    },
    {
      kind: 'p',
      text:
        '1.2. Файл cookie — это небольшой текстовый файл или фрагмент данных, который ' +
        'сохраняется браузером на устройстве пользователя при посещении Сайта.'
    },
    { kind: 'h2', text: '2. Виды файлов cookie и сроки хранения' },
    {
      kind: 'p',
      text:
        'По времени жизни выделяются сеансовые (временные) cookie — удаляются после ' +
        'закрытия браузера — и постоянные, которые остаются на устройстве до истечения ' +
        'срока действия или удаления пользователем.'
    },
    { kind: 'p', text: 'На Сайте используются только НЕОБХОДИМЫЕ (технические) cookie:' },
    {
      kind: 'list',
      items: [
        'notext_session — авторизация в Сервисе (httpOnly); срок хранения: срок жизни сессии (cookie сессии);',
        'notext_oauth_state — подписанное CSRF-состояние входа через GitHub; срок хранения: 10 минут, удаляется после входа;',
        'notext_guest — привязка гостевого устройства к одной гостевой учётной записи; срок хранения: срок жизни гостевого доступа.'
      ]
    },
    { kind: 'p', text: 'Функциональное хранение реализуется через localStorage браузера:' },
    {
      kind: 'list',
      items: [
        'bleak.locale — выбранный язык интерфейса; постоянно;',
        'notext.sidebar — состояние боковой панели; постоянно;',
        'notext.activeAgent — последний активный агент; постоянно;',
        'notext.introSeen.<userId> — отметка «интро просмотрено»; постоянно;',
        'notext.registerDraft — черновик регистрации; удаляется после регистрации;',
        'notext.session — клиентская копия сессии (fallback); удаляется при выходе;',
        'notext.agentToken.<agentId> — агентский токен в открытом виде, сохраняется только по выбору пользователя; доступен только его браузеру.'
      ]
    },
    { kind: 'p', text: 'Аналитические и маркетинговые cookie на Сайте НЕ используются.' },
    { kind: 'h2', text: '3. Цели использования и сторонние сервисы' },
    {
      kind: 'p',
      text:
        '3.1. Оператор использует cookie для обеспечения работы и безопасности Сайта ' +
        'и поддержки пользовательских сценариев.'
    },
    {
      kind: 'p',
      text:
        '3.2. Сторонние аналитические и рекламные сервисы (счётчики, пиксели, виджеты) ' +
        'на Сайте не подключены; передача данных таким сервисам через cookie не ' +
        'производится.'
    },
    { kind: 'h2', text: '4. Согласие и управление cookie' },
    {
      kind: 'p',
      text:
        '4.1. Технические cookie применяются для работы запрашиваемых функций Сайта и ' +
        'не требуют согласия. Необязательные категории cookie (аналитика, маркетинг) ' +
        'не используются, поэтому баннер выбора не применяется.'
    },
    {
      kind: 'p',
      text:
        '4.2. Пользователь может удалить и заблокировать cookie в настройках браузера ' +
        '(Chrome, Firefox, Safari, Edge и др.), а также очистить localStorage для ' +
        'домена Сайта.'
    },
    {
      kind: 'p',
      text:
        '4.3. Отключение отдельных cookie может ухудшить отображение страниц или ' +
        'работу личного кабинета и форм (блокировка notext_session нарушит вход).'
    },
    { kind: 'h2', text: '5. Контакты и изменения Политики' },
    {
      kind: 'p',
      text:
        '5.1. По вопросам обработки cookie и обращений субъектов данных пишите на ' +
        'me@notext.me.'
    },
    { kind: 'p', text: '5.2. Актуальная редакция всегда размещается по адресу https://notext.me.' }
  ]
};

export const cookiesEn: LegalDoc = {
  title: 'Cookie Policy',
  effective: 'Revision of December 18, 2026',
  blocks: [
    { kind: 'h2', text: 'General information' },
    { kind: 'p', text: 'Website: https://notext.me' },
    { kind: 'p', text: 'Operator: notext.me, contact e-mail: me@notext.me.' },
    { kind: 'h2', text: '1. General provisions' },
    {
      kind: 'p',
      text:
        '1.1. This Cookie Policy supplements the Personal Data Processing Policy and ' +
        'describes which cookies and similar technologies the Website uses, why they ' +
        'are needed and how the user can manage them.'
    },
    {
      kind: 'p',
      text:
        '1.2. A cookie is a small text file or data fragment saved by the browser on ' +
        'the user\'s device when visiting the Website.'
    },
    { kind: 'h2', text: '2. Cookie types and retention' },
    {
      kind: 'p',
      text:
        'By lifetime: session (temporary) cookies — removed when the browser closes — ' +
        'and persistent cookies, which stay on the device until they expire or the ' +
        'user deletes them.'
    },
    { kind: 'p', text: 'Only NECESSARY (technical) cookies are used on the Website:' },
    {
      kind: 'list',
      items: [
        'notext_session — Service authentication (httpOnly); retention: the session lifetime (session cookie);',
        'notext_oauth_state — the signed CSRF state of the GitHub sign-in; retention: 10 minutes, cleared after sign-in;',
        'notext_guest — binds the guest device to one guest account; retention: the guest lifetime.'
      ]
    },
    { kind: 'p', text: 'Functional storage is implemented via the browser localStorage:' },
    {
      kind: 'list',
      items: [
        'bleak.locale — the chosen interface language; persistent;',
        'notext.sidebar — the sidebar state; persistent;',
        'notext.activeAgent — the last active agent; persistent;',
        'notext.introSeen.<userId> — the "intro seen" flag; persistent;',
        'notext.registerDraft — the registration draft; cleared after registration;',
        'notext.session — the client-side session copy (fallback); cleared on sign-out;',
        'notext.agentToken.<agentId> — the raw agent token, kept only by the user\'s choice; available to their browser only.'
      ]
    },
    { kind: 'p', text: 'Analytics and marketing cookies are NOT used on the Website.' },
    { kind: 'h2', text: '3. Purposes and third-party services' },
    {
      kind: 'p',
      text:
        '3.1. The Operator uses cookies to ensure the operation and security of the ' +
        'Website and to support user scenarios.'
    },
    {
      kind: 'p',
      text:
        '3.2. Third-party analytics and advertising services (counters, pixels, ' +
        'widgets) are not connected; no data is passed to such services through cookies.'
    },
    { kind: 'h2', text: '4. Consent and cookie management' },
    {
      kind: 'p',
      text:
        '4.1. Technical cookies serve the requested Website functions and require no ' +
        'consent. Optional categories (analytics, marketing) are not used, so no ' +
        'choice banner is applied.'
    },
    {
      kind: 'p',
      text:
        '4.2. The user may delete and block cookies in the browser settings (Chrome, ' +
        'Firefox, Safari, Edge, etc.) and clear the localStorage for the Website domain.'
    },
    {
      kind: 'p',
      text:
        '4.3. Disabling individual cookies may degrade page rendering or the account ' +
        'and form functionality (blocking notext_session breaks sign-in).'
    },
    { kind: 'h2', text: '5. Contacts and changes' },
    {
      kind: 'p',
      text: '5.1. For cookie-processing matters and data-subject requests write to me@notext.me.'
    },
    { kind: 'p', text: '5.2. The current revision is always available at https://notext.me.' }
  ]
};
