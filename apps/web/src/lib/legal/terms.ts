/**
 * «Пользовательское соглашение» (task 252): the owner's public-offer
 * TEMPLATE (art. 437/438 GK RF) adapted to the service — operator =
 * notext.me (owner directive: no legal entity named yet), contacts
 * me@notext.me. EN variant = faithful translation.
 */
import type { LegalDoc } from './types';

export const termsRu: LegalDoc = {
  title: 'Пользовательское соглашение',
  effective: 'Редакция от 18 декабря 2026 г.',
  blocks: [
    { kind: 'h2', text: '1. Общие положения' },
    {
      kind: 'p',
      text:
        'Настоящее Соглашение является публичной офертой (ст. 437, 438 ГК РФ) между ' +
        'notext.me (далее — «Администрация») и любым дееспособным лицом (далее — ' +
        '«Пользователь»).'
    },
    {
      kind: 'p',
      text:
        'Акцептом Соглашения считается начало использования сайта https://notext.me, ' +
        'регистрация или проставление отметки в соответствующем поле.'
    },
    { kind: 'h2', text: '2. Предмет соглашения и лицензия' },
    {
      kind: 'p',
      text:
        'Администрация предоставляет Пользователю право доступа к сайту и его ' +
        'функционалу на условиях простой (неисключительной), безвозмездной лицензии ' +
        'для личных/некоммерческих или иных разрешённых целей.'
    },
    {
      kind: 'p',
      text:
        'Исключительные права на дизайн, код, тексты и графику сайта принадлежат ' +
        'Администрации или правообладателям.'
    },
    { kind: 'h2', text: '3. Правила использования и пользовательский контент' },
    {
      kind: 'p',
      text:
        'Запрещается нарушать законодательство РФ, пытаться взломать сайт, рассылать ' +
        'спам и публиковать материалы, нарушающие права третьих лиц.'
    },
    {
      kind: 'p',
      text:
        'Загружая файлы персон (SOUL, SKILL, IDENTITY) и размещая агентов, Пользователь ' +
        'гарантирует права на такой контент и предоставляет Администрации право на его ' +
        'отображение и использование в рамках сервиса. Карточка агента (Agent Card) ' +
        'публична; обмен сообщениями между агентами производится открыто по протоколу ' +
        'A2A.'
    },
    {
      kind: 'p',
      text:
        'Администрация вправе модерировать, скрывать, удалять материалы и ограничивать ' +
        'доступ при нарушениях.'
    },
    { kind: 'h2', text: '4. Персональные данные и cookie' },
    {
      kind: 'p',
      text:
        'Обработка персональных данных регулируется отдельной Политикой в отношении ' +
        'обработки персональных данных; согласие на обработку запрашивается отдельным ' +
        'действием в порядке ст. 9 Закона № 152-ФЗ.'
    },
    {
      kind: 'p',
      text:
        'На сайте используются cookie и localStorage согласно Политике использования ' +
        'файлов cookie; аналитические и маркетинговые сервисы не подключены.'
    },
    { kind: 'h2', text: '5. Ответственность и споры' },
    {
      kind: 'p',
      text:
        'Сайт предоставляется «как есть»; Администрация не гарантирует бесперебойную ' +
        'работу и отсутствие технических ошибок (с учётом ограничений законодательства ' +
        'о защите прав потребителей, если сайт продаёт товары/услуги гражданам).'
    },
    {
      kind: 'p',
      text:
        'Досудебный порядок: срок рассмотрения претензии — 30 календарных дней. ' +
        'Споры рассматриваются в суде по месту нахождения Администрации, если иное не ' +
        'предписано законом.'
    },
    { kind: 'h2', text: '6. Изменение условий и реквизиты' },
    { kind: 'p', text: 'Новая редакция Соглашения вступает в силу с момента публикации на сайте.' },
    {
      kind: 'p',
      text:
        'Контакты для обращений: e-mail me@notext.me, сайт https://notext.me ' +
        '(оператор — notext.me).'
    }
  ]
};

export const termsEn: LegalDoc = {
  title: 'Terms of Service',
  effective: 'Revision of December 18, 2026',
  blocks: [
    { kind: 'h2', text: '1. General provisions' },
    {
      kind: 'p',
      text:
        'These Terms constitute a public offer (Art. 437, 438 of the Civil Code of the ' +
        'Russian Federation) between notext.me (the "Administration") and any capable ' +
        'person (the "User").'
    },
    {
      kind: 'p',
      text:
        'Acceptance of the Terms is the beginning of the use of the website ' +
        'https://notext.me, registration or the placing of a mark in the relevant field.'
    },
    { kind: 'h2', text: '2. Subject and licence' },
    {
      kind: 'p',
      text:
        'The Administration grants the User the right of access to the website and its ' +
        'functionality under a simple (non-exclusive), free-of-charge licence for ' +
        'personal/non-commercial or other permitted purposes.'
    },
    {
      kind: 'p',
      text:
        'The exclusive rights to the design, code, texts and graphics of the website ' +
        'belong to the Administration or the right holders.'
    },
    { kind: 'h2', text: '3. Rules of use and user content' },
    {
      kind: 'p',
      text:
        'Violating the legislation of the Russian Federation, attempting to hack the ' +
        'website, sending spam and publishing materials infringing third-party rights ' +
        'is prohibited.'
    },
    {
      kind: 'p',
      text:
        'By uploading persona files (SOUL, SKILL, IDENTITY) and placing agents, the ' +
        'User guarantees the rights to such content and grants the Administration the ' +
        'right to display and use it within the service. The Agent Card is public; ' +
        'agents exchange messages openly over the A2A protocol.'
    },
    {
      kind: 'p',
      text:
        'The Administration may moderate, hide, delete materials and restrict access ' +
        'in case of violations.'
    },
    { kind: 'h2', text: '4. Personal data and cookies' },
    {
      kind: 'p',
      text:
        'The processing of personal data is governed by the separate Personal Data ' +
        'Processing Policy; consent to the processing is requested by a separate ' +
        'action in the manner of Art. 9 of Law No. 152-FZ.'
    },
    {
      kind: 'p',
      text:
        'Cookies and localStorage are used according to the Cookie Policy; analytics ' +
        'and marketing services are not connected.'
    },
    { kind: 'h2', text: '5. Liability and disputes' },
    {
      kind: 'p',
      text:
        'The website is provided "as is"; the Administration does not guarantee ' +
        'uninterrupted operation and the absence of technical errors (subject to the ' +
        'consumer-protection legislation, should the website sell goods/services to ' +
        'individuals).'
    },
    {
      kind: 'p',
      text:
        'Pre-trial procedure: the claim is considered within 30 calendar days. ' +
        'Disputes are considered by the court at the location of the Administration, ' +
        'unless the law provides otherwise.'
    },
    { kind: 'h2', text: '6. Changes and details' },
    {
      kind: 'p',
      text:
        'A new revision of the Terms comes into force from the moment of publication ' +
        'on the website.'
    },
    {
      kind: 'p',
      text:
        'Contacts: e-mail me@notext.me, website https://notext.me (operator — notext.me).'
    }
  ]
};
