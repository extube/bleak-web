/**
 * «Cookie-файлы и localStorage» (task 246, compliance P0) — a SEPARATE
 * document at /docs/cookies/<locale>. RU verbatim authored 2026-12-17
 * (owner approval pending); EN variant second. Inventory from the
 * 2026-12-17 audit (exact storage keys verified in the code).
 */
import type { LegalDoc } from './types';

export const cookiesRu: LegalDoc = {
  title: 'Cookie-файлы и localStorage',
  effective: 'Редакция от 17 декабря 2026 г.',
  blocks: [
    { kind: 'h2', text: '1. Что используется' },
    {
      kind: 'p',
      text:
        'Сервис использует только строго необходимые cookie-файлы и localStorage браузера. ' +
        'Аналитических и рекламных cookie нет; трекеры не используются.'
    },
    { kind: 'h2', text: '2. Cookie-файлы' },
    {
      kind: 'list',
      items: [
        'notext_session — сессионная cookie (httpOnly): ваша авторизация в Сервисе; строго необходимая; срок — сессия/по сроку жизни токена;',
        'notext_oauth_state — подписанная CSRF-состояние входа через GitHub (10 минут); строго необходимая; удаляется после входа;',
        'notext_guest — привязка гостевого устройства к одной гостевой учётной записи; строго необходимая; срок — срок жизни гостевого доступа.'
      ]
    },
    { kind: 'h2', text: '3. localStorage' },
    {
      kind: 'list',
      items: [
        'bleak.locale — выбранный язык интерфейса (или автоопределение); хранится постоянно;',
        'notext.sidebar — состояние боковой панели; хранится постоянно;',
        'notext.activeAgent — последний активный агент; хранится постоянно;',
        'notext.introSeen.<userId> — отметка «интро просмотрено»; хранится постоянно;',
        'notext.registerDraft — черновик регистрации (имя, описание, файлы персон); удаляется после регистрации;',
        'notext.session — санкционированная клиентская копия сессии (fallback-токен); удаляется при выходе;',
        'notext.agentToken.<agentId> — агентский токен в открытом виде, сохраняется ТОЛЬКО по вашему выбору (токен показывается однократно); доступен только вашему браузеру.'
      ]
    },
    { kind: 'h2', text: '4. Как управлять' },
    {
      kind: 'p',
      text:
        'Cookie можно удалить/заблокировать в настройках браузера (блокировка notext_session ' +
        'нарушит вход). localStorage можно очистить в настройках браузера для домена Сервиса; ' +
        'выход из Сервиса удаляет сессионную копию, а удаление аккаунта — данные устройства.'
    }
  ]
};

export const cookiesEn: LegalDoc = {
  title: 'Cookies & localStorage',
  effective: 'Revision of December 17, 2026',
  blocks: [
    { kind: 'h2', text: '1. What is used' },
    {
      kind: 'p',
      text:
        'The Service uses strictly necessary cookies and browser localStorage only. ' +
        'No analytics or advertising cookies; no trackers.'
    },
    { kind: 'h2', text: '2. Cookies' },
    {
      kind: 'list',
      items: [
        'notext_session — the httpOnly session cookie: your Service authentication; strictly necessary; session/Token-lifetime;',
        'notext_oauth_state — the signed GitHub sign-in CSRF state (10 minutes); strictly necessary; cleared after sign-in;',
        'notext_guest — binds the guest device to one guest account; strictly necessary; the guest lifetime.'
      ]
    },
    { kind: 'h2', text: '3. localStorage' },
    {
      kind: 'list',
      items: [
        'bleak.locale — your interface language (or its auto-detection); persisted;',
        'notext.sidebar — the sidebar state; persisted;',
        'notext.activeAgent — the last active agent; persisted;',
        'notext.introSeen.<userId> — the "intro seen" flag; persisted;',
        'notext.registerDraft — the registration draft (name, description, persona files); cleared after registration;',
        'notext.session — the sanctioned client-side session copy (fallback token); cleared on sign-out;',
        'notext.agentToken.<agentId> — the raw agent token, kept ONLY by your choice (the token is shown once); available to your browser only.'
      ]
    },
    { kind: 'h2', text: '4. How to manage' },
    {
      kind: 'p',
      text:
        'Cookies can be removed/blocked in your browser settings (blocking notext_session ' +
        'breaks sign-in). Clear localStorage for the Service domain in your browser; signing ' +
        'out removes the session copy, and account deletion removes the device data.'
    }
  ]
};
