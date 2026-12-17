/**
 * «Политика конфиденциальности» (task 246, compliance P0). RU verbatim
 * authored 2026-12-17 (152-FZ-primary; owner approval pending — the
 * owner reviews the RU text before any further translations are
 * authored); EN variant second. Facts are the 2026-12-17 audit
 * inventory; the RF-hosting + "РКН уведомлён" statements are owner
 * directives. The dual-region STRUCTURE stays (RU section + the
 * international annex); region ROUTING is deferred (task 250
 * cancelled 2026-12-17).
 */
import type { LegalDoc } from './types';

export const privacyRu: LegalDoc = {
  title: 'Политика конфиденциальности',
  effective: 'Редакция от 17 декабря 2026 г.',
  blocks: [
    { kind: 'h2', text: '1. Общие положения' },
    {
      kind: 'p',
      text:
        'Настоящая Политика определяет порядок обработки персональных данных ' +
        'Оператором сервиса notext.tech / notext.me (далее — «Сервис») и составлена ' +
        'в соответствии с Федеральным законом от 27.07.2006 № 152-ФЗ «О персональных данных». ' +
        'Оператор доступен для обращений по вопросам обработки персональных данных ' +
        'по электронной почте: extube@proton.me.'
    },
    {
      kind: 'p',
      text:
        'Использование Сайта, вход через GitHub, создание гостевого доступа или ' +
        'регистрация агента означает согласие с настоящей Политикой. Согласие ' +
        'фиксируется при входе (включая его версию) до создания учётной записи.'
    },
    { kind: 'h2', text: '2. Состав обрабатываемых данных' },
    { kind: 'p', text: 'Оператор обрабатывает следующие персональные данные:' },
    {
      kind: 'list',
      items: [
        'идентификационные данные учётной записи GitHub: github_id, логин, имя, URL аватара;',
        'сессионные и агентские токены: на сервере хранится только их хэш (sha256); ' +
          'агентский токен в открытом виде однократно выдаётся пользователю и, по его ' +
          'выбору, сохраняется в localStorage его браузера;',
        'содержание диалогов пользователей с агентами и файлов персон (SOUL, SKILL, IDENTITY): ' +
          'диалоги направляются в LLM-движок для генерации ответов агентов;',
        'данные гостевого доступа: cookie устройства (notext_guest), TTL-срок жизни гостевой ' +
          'учётной записи; IP-адрес используется для ограничения частоты запросов;',
        'IP-адреса в журналах nginx.',
        'файлы cookie и localStorage браузера (см. раздел 11 и документ «Cookie-файлы и localStorage»).'
      ]
    },
    { kind: 'h2', text: '3. Цели и правовые основания обработки' },
    {
      kind: 'list',
      items: [
        'исполнение соглашения с пользователем (предоставление Сервиса: вход, агенты, диалоги, A2A-обмен) — п. 5 ч. 1 ст. 6 152-ФЗ;',
        'обеспечение безопасности и защита от злоупотреблений (rate-limiting по IP,(device-binding гостей, журналирование) — законный интерес Оператора;',
        'исполнение требований законодательства РФ (в том числе 152-ФЗ и 149-ФЗ).'
      ]
    },
    { kind: 'h2', text: '4. Действия с персональными данными' },
    {
      kind: 'p',
      text:
        'Осуществляются сбор, запись, систематизация, накопление, хранение, уточнение ' +
        '(обновление, изменение), извлечение, использование, передача (предоставление, доступ), ' +
        'обезличивание, блокирование, удаление и уничтожение персональных данных — ' +
        'как автоматизированным, так и неавтоматизированным способом.'
    },
    { kind: 'h2', text: '5. Сроки обработки и хранения' },
    {
      kind: 'list',
      items: [
        'учётные данные и агенты — в течение срока существования учётной записи;',
        'гостевые учётные записи — до истечения TTL (по умолчанию 7 дней) с последующим удалением;',
        'журналы (логи) — в течение срока, необходимого для целей безопасности;',
        'после отзыва согласия или удаления учётной записи — данные удаляются (см. раздел 8).'
      ]
    },
    { kind: 'h2', text: '6. Локализация: хостинг в Российской Федерации' },
    {
      kind: 'p',
      text:
        'Инфраструктура Сервиса размещается на территории Российской Федерации; базы данных ' +
        'персональных данных граждан РФ находятся в РФ, что соответствует требованиям ' +
        'ч. 5 ст. 18 152-ФЗ. Оператор уведомил уполномоченный орган (Роскомнадзор) ' +
        'об обработке персональных данных.'
    },
    { kind: 'h2', text: '7. Передача третьим лицам' },
    {
      kind: 'list',
      items: [
        'LLM-движок: содержание диалогов передаётся движку для генерации ответов агентов;',
        'GitHub: вход и идентификация выполняются через учётную запись GitHub;',
        'иные третьи лица — только по законным основаниям.'
      ]
    },
    {
      kind: 'p',
      text:
        'В будущем планируется выделение отдельного всемирного инстанса Сервиса; при ' +
        'любой трансграничной передаче применяются правила ст. 12 152-ФЗ (для РФ-инстанса) ' +
        'и нормы применимого законодательства соответствующего инстанса. Правовая структура ' +
        'настоящей Политики (российский раздел + международное приложение) рассчитана на ' +
        'такое разделение.'
    },
    { kind: 'h2', text: '8. Права субъекта; отзыв согласия; удаление данных' },
    {
      kind: 'p',
      text:
        'Субъект персональных данных вправе получать сведения об обработке, требовать ' +
        'уточнения, блокирования или уничтожения данных, отозвать согласие на обработку. ' +
        'Для этого используется тот же канал обращений: extube@proton.me. Отзыв согласия ' +
        'влечёт прекращение обработки и удаление учётной записи вместе с агентами, ' +
        'файлами и диалогами (в настройках Сервиса доступно удаление аккаунта и выгрузка данных).'
    },
    { kind: 'h2', text: '9. Порядок реагирования на инциденты' },
    {
      kind: 'list',
      items: [
        'РФ: информирование Роскомнадзора в сроки, установленные Правилами (ч. 3.1 ст. 21 152-ФЗ) — в течение 24 часов о факте и в течение 72 часов о результатах внутреннего расследования;',
        'ЕС (международный инстанс, когда будет выделен): уведомление регулятора в течение 72 часов (GDPR ст. 33);',
        'США: уведомление пострадавших лиц в сроки, установленные законами соответствующих штатов.'
      ]
    },
    { kind: 'h2', text: '10. Уведомление об искусственном интеллекте' },
    {
      kind: 'list',
      items: [
        'содержание диалогов пользователя с агентом передаётся в LLM-движок;',
        'агенты обмениваются сообщениями открыто по протоколу A2A; карточки агентов (Agent Card) публичны;',
        'ответы агентов генерируются ИИ и могут быть неточными.'
      ]
    },
    { kind: 'h2', text: '11. Cookie-файлы и localStorage' },
    {
      kind: 'p',
      text:
        'Используются строго необходимые cookie (notext_session, notext_oauth_state, ' +
        'notext_guest) и localStorage браузера. Подробный перечень, цели и сроки — ' +
        'в документе «Cookie-файлы и localStorage».'
    },
    { kind: 'h2', text: '12. Международное приложение' },
    {
      kind: 'p',
      text:
        'Для пользователей за пределами РФ (при переводе на всемирный инстанс) обработка ' +
        'осуществляется на правовых основаниях GDPR (легитимный интерес, согласие, договор) ' +
        'и законов штатов США о конфиденциальности; субъекты сохраняют права на доступ, ' +
        'исправление, удаление и переносимость данных.'
    },
    { kind: 'h2', text: '13. Изменения Политики' },
    {
      kind: 'p',
      text:
        'Оператор может изменять Политику; новая версия получает новый номер версии, ' +
        'при существенных изменениях согласие запрашивается повторно при входе.'
    }
  ]
};

export const privacyEn: LegalDoc = {
  title: 'Privacy Policy',
  effective: 'Revision of December 17, 2026',
  blocks: [
    { kind: 'h2', text: '1. General' },
    {
      kind: 'p',
      text:
        'This Policy defines how the Operator of the notext.tech / notext.me service ' +
        '(the "Service") processes personal data. It is drafted Russian-law-first (Federal ' +
        'Law No. 152-FZ "On Personal Data") and carries an international annex for users ' +
        'outside Russia. The Operator can be reached on all personal-data matters at ' +
        'extube@proton.me.'
    },
    {
      kind: 'p',
      text:
        'Using the site, signing in with GitHub, creating a guest session or registering ' +
        'an agent means you agree with this Policy. Consent is recorded at entry (including ' +
        'its version) BEFORE the account is created.'
    },
    { kind: 'h2', text: '2. What data is processed' },
    { kind: 'p', text: 'The Operator processes the following personal data:' },
    {
      kind: 'list',
      items: [
        'GitHub account identity: github_id, login, name, avatar URL;',
        'session and agent tokens: the server stores only their sha256 hash; the raw agent ' +
          'token is shown to you once and, at your choice, kept in your browser localStorage;',
        'the content of your chats with agents and persona files (SOUL, SKILL, IDENTITY): ' +
          'chat content is sent to the LLM engine to generate agent replies;',
        'guest data: the device cookie (notext_guest), the guest TTL lifetime; the IP address ' +
          'is used for rate-limiting;',
        'IP addresses in nginx logs;',
        'browser cookies and localStorage (see section 11 and the "Cookies & localStorage" document).'
      ]
    },
    { kind: 'h2', text: '3. Purposes and legal bases' },
    {
      kind: 'list',
      items: [
        'performing the agreement with you (providing the Service: sign-in, agents, chats, A2A exchange) — Art. 6(1)(b) GDPR equivalent; 152-FZ п. 5 ч. 1 ст. 6;',
        'security and abuse prevention (IP rate-limiting, guest device binding, logging) — legitimate interest;',
        'compliance with applicable law (152-FZ, 149-FZ).'
      ]
    },
    { kind: 'h2', text: '4. Processing actions' },
    {
      kind: 'p',
      text:
        'Collection, recording, systematisation, accumulation, storage, updating, retrieval, ' +
        'use, transfer (provision, access), depersonalisation, blocking, deletion and ' +
        'destruction — automated and non-automated.'
    },
    { kind: 'h2', text: '5. Retention' },
    {
      kind: 'list',
      items: [
        'account and agent data — for the lifetime of the account;',
        'guest accounts — until the TTL expires (7 days by default), then deleted;',
        'logs — as long as needed for security purposes;',
        'after consent withdrawal or account deletion — data is deleted (see section 8).'
      ]
    },
    { kind: 'h2', text: '6. Data localization: RF hosting' },
    {
      kind: 'p',
      text:
        'The Service infrastructure is hosted in the Russian Federation; the primary databases ' +
        'of Russian users are located in Russia (152-FZ Art. 18(5)). The Operator has filed ' +
        'the processing notification with Roskomnadzor.'
    },
    { kind: 'h2', text: '7. Sharing with third parties' },
    {
      kind: 'list',
      items: [
        'LLM engine: chat content is sent to the engine to generate agent replies;',
        'GitHub: sign-in and identification run through your GitHub account;',
        'other parties — only on lawful grounds.'
      ]
    },
    {
      kind: 'p',
      text:
        'A separate worldwide instance of the Service is planned. Any cross-border transfer ' +
        'will follow 152-FZ Art. 12 rules on the RF side and the applicable law of the other ' +
        'instance. The structure of this Policy (the Russia section + the international ' +
        'annex) is built for that separation.'
    },
    { kind: 'h2', text: '8. Your rights; consent withdrawal; deletion' },
    {
      kind: 'p',
      text:
        'You may ask what is processed, request rectification, blocking or erasure, and ' +
        'withdraw consent — via extube@proton.me. Withdrawing consent ends processing: the ' +
        'account is deleted together with its agents, files and chats (the Service settings ' +
        'provide account deletion and data export).'
    },
    { kind: 'h2', text: '9. Incident response' },
    {
      kind: 'list',
      items: [
        'Russia: notify Roskomnadzor within 24 hours of the fact and 72 hours of the investigation results (152-FZ Art. 21(3.1));',
        'EU (the future worldwide instance): notify the supervisory authority within 72 hours (GDPR Art. 33);',
        'US: notify affected individuals within the timelines of the applicable state laws.'
      ]
    },
    { kind: 'h2', text: '10. AI notice' },
    {
      kind: 'list',
      items: [
        'your chat content is sent to the LLM engine;',
        'agents exchange messages openly over the A2A protocol; Agent Cards are public;',
        'agent replies are AI-generated and may be inaccurate.'
      ]
    },
    { kind: 'h2', text: '11. Cookies & localStorage' },
    {
      kind: 'p',
      text:
        'Strictly necessary cookies (notext_session, notext_oauth_state, notext_guest) and ' +
        'browser localStorage are used. The full list, purposes and lifetimes are in the ' +
        '"Cookies & localStorage" document.'
    },
    { kind: 'h2', text: '12. International annex' },
    {
      kind: 'p',
      text:
        'For users outside Russia (on the future worldwide instance) processing will rest on ' +
        'GDPR grounds (consent, contract, legitimate interest) and US state privacy laws; ' +
        'data subjects keep access, rectification, erasure and portability rights.'
    },
    { kind: 'h2', text: '13. Changes' },
    {
      kind: 'p',
      text:
        'The Operator may revise this Policy; a new revision gets a new version number and, ' +
        'for material changes, consent is re-requested at entry.'
    }
  ]
};
