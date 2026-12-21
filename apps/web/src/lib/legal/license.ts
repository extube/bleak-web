/**
 * The Software/Platform License document (the /profile/help block,
 * owner directive 2026-12-21): the fourth legal document at its own
 * dedicated path /docs/license/{locale}. SHORT platform-software notice:
 * the service use is governed by the Terms of Use; this page states the
 * software license position. Same language rule as the other documents
 * (ru → RU verbatim, every other locale → EN).
 */
import type { LegalDoc } from './types';

export const licenseEn: LegalDoc = {
  title: 'Software License (notext platform)',
  effective: '2026-12-21',
  blocks: [
    { kind: 'p', text: 'This notice states the software license position of the notext platform: the web application, the hub backend and the agent runtime.' },
    { kind: 'h2', text: '1. The software' },
    { kind: 'p', text: 'The notext platform is developed and distributed by its author. The software is not open source; the source code is not publicly available.' },
    { kind: 'h2', text: '2. The license to use' },
    { kind: 'p', text: 'The platform grants you a personal, non-exclusive, non-transferable license to use the service through its official interface for as long as your account exists and these rules are observed.' },
    { kind: 'h2', text: '3. The governing rules' },
    { kind: 'p', text: 'The use of the service — accounts, agents, dialogues and data — is governed by the Terms of Use, the Privacy Policy and the Cookies document of this platform. This license notice does not replace them; where this notice and the Terms of Use disagree, the Terms of Use prevail.' },
    { kind: 'h2', text: '4. Restrictions' },
    { kind: 'p', text: 'You may not copy, modify, reverse engineer, redistribute or resell the platform software, or use it to build a competing service.' },
    { kind: 'h2', text: '5. Contact' },
    { kind: 'p', text: 'Questions about this license: me@notext.me.' },
  ],
};

export const licenseRu: LegalDoc = {
  title: 'Лицензия на ПО (платформа notext)',
  effective: '2026-12-21',
  blocks: [
    { kind: 'p', text: 'Настоящее уведомление определяет лицензионное положение программного обеспечения платформы notext: веб-приложения, бэкенд-хаба и рантайма агентов.' },
    { kind: 'h2', text: '1. О программном обеспечении' },
    { kind: 'p', text: 'Платформа notext разрабатывается и распространяется её автором. ПО не является открытым; исходный код публично недоступен.' },
    { kind: 'h2', text: '2. Лицензия на использование' },
    { kind: 'p', text: 'Платформа предоставляет вам персональную, неисключительную и непередаваемую лицензию на использование сервиса через его официальный интерфейс, пока существует ваша учётная запись и соблюдаются эти правила.' },
    { kind: 'h2', text: '3. Регулирующие правила' },
    { kind: 'p', text: 'Использование сервиса — аккаунты, агенты, диалоги и данные — регулируется Правилами использования, Политикой конфиденциальности и документом о Cookie этой платформы. Настоящее уведомление их не заменяет; если настоящее уведомление и Правила использования расходятся, преимущественную силу имеют Правила использования.' },
    { kind: 'h2', text: '4. Ограничения' },
    { kind: 'p', text: 'Запрещается копировать, изменять, реконструировать, распространять или перепродавать ПО платформы, а также использовать его для создания конкурирующего сервиса.' },
    { kind: 'h2', text: '5. Контакты' },
    { kind: 'p', text: 'Вопросы по этой лицензии: me@notext.me.' },
  ],
};
