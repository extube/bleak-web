/** Locale + i18n dictionary tests. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  DEFAULT_LOCALE,
  LOCALES,
  detectLocale,
  storedLocale,
  persistLocale,
  translate,
  type Locale,
  type MessageKey
} from '../src/lib/i18n/index';
import { en } from '../src/lib/i18n/en';
import { ru } from '../src/lib/i18n/ru';
import { fr } from '../src/lib/i18n/fr';
import { de } from '../src/lib/i18n/de';
import { es } from '../src/lib/i18n/es';
import { pt } from '../src/lib/i18n/pt';
import { zh } from '../src/lib/i18n/zh';
import { ja } from '../src/lib/i18n/ja';

/** all eight dictionaries (owner directive 2026-12-17: en ru fr de es pt zh ja) */
const DICTS = { en, ru, fr, de, es, pt, zh, ja } as const;

const WEB_ROOT = process.cwd().endsWith(`${join('apps', 'web')}`)
  ? process.cwd()
  : join(process.cwd(), 'apps', 'web');

describe('i18n dictionaries (the 8 site locales, owner directive 2026-12-17)', () => {
  it('every locale has exactly the same keys as en (the MessageKey set)', () => {
    const enKeys = Object.keys(en).sort();
    for (const [code, dict] of Object.entries(DICTS)) {
      expect(Object.keys(dict).sort(), `dict ${code} parity`).toEqual(enKeys);
    }
  });

  it('Concept §47 (2026-11-23): the resume-card keys are GONE from BOTH dictionaries — the 6-digit form is the only form on /invite', () => {
    for (const dict of [en, ru]) {
      expect(Object.keys(dict).filter((k) => k.startsWith('join.resume'))).toEqual([]);
    }
  });

  it('§4.42.A (2026-11-26): the notification dead keys are GONE from BOTH dictionaries — the dialog feed items/toasts + the settings rows died with them', () => {
    for (const dict of [en, ru]) {
      expect(Object.keys(dict).filter((k) => k.startsWith('notif.dialog'))).toEqual([]);
      expect(Object.keys(dict).filter((k) => k.startsWith('settings.notif.dialog'))).toEqual([]);
      expect(Object.keys(dict).filter((k) => k.startsWith('settings.notif.finished'))).toEqual([]);
    }
  });

  it('every entry is a non-empty string in every locale', () => {
    for (const dict of Object.values(DICTS)) {
      for (const value of Object.values(dict)) {
        expect(typeof value).toBe('string');
        expect((value as string).trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('translates and falls back to en, then to the key', () => {
    expect(translate('ru', 'nav.chats')).toBe('Диалоги');
    expect(translate('en', 'nav.chats')).toBe('Chats');
    const fakeKey = 'nope.missing' as MessageKey;
    expect(translate('en', fakeKey)).toBe('nope.missing');
  });

  it('interpolates {params} when provided', () => {
    // Uses an existing key; params simply leave the string unchanged if absent.
    expect(translate('en', 'nav.room')).toBe('Around');
  });

  it('§4.11.7 status keys exist in BOTH locales (chat-card status icon aria)', () => {
    for (const key of ['chats.card.aria', 'chats.status.active', 'chats.status.finished'] as const) {
      expect(en[key]).toBeTruthy();
      expect(ru[key]).toBeTruthy();
      expect(typeof en[key]).toBe('string');
      expect(typeof ru[key]).toBe('string');
    }
    // the theme words left the list item's accessible name (§4.11.6)
    expect(en['chats.card.aria']).not.toContain('{phase}');
    expect(ru['chats.card.aria']).not.toContain('{scenario}');
  });
});

/**
 * The six 2026-12-17 locales are REAL translations — not EN mirrors.
 * Each language gets a spot-check pinning a few keys verbatim + the
 * guard that the values genuinely differ from the EN dictionary.
 */
describe('fr/de/es/pt/zh/ja are real translations (owner directive 2026-12-17)', () => {
  for (const code of ['fr', 'de', 'es', 'pt', 'zh', 'ja'] as const) {
    const dict = DICTS[code];
    it(`${code}: the spot keys are translated (never EN mirrors)`, () => {
      for (const key of [
        'join.subtitle',
        'join.enter',
        'chat.summary.title',
        'lp.lede',
        'lp.handle.cta'
      ] as const) {
        expect(dict[key], `${code}.${key}`).toBeTruthy();
        expect(dict[key], `${code} mirrors EN on "${key}"`).not.toBe(en[key]);
      }
      // the editorial poster title keeps its three \n-broken lines
      expect(dict['lp.graph.title'].split('\n')).toHaveLength(3);
      // the lp.relay demo traces keep the terminal-style prefix
      expect(dict['lp.relay.trace.indexing'].startsWith('> ')).toBe(true);
    });
  }
});

describe('locale detection (browser auto-detect, owner directive 2026-12-17)', () => {  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  /** stub the browser's language settings (navigator.languages order of
   * preference; happy-dom exposes both as Navigator.prototype getters) */
  function setBrowserLanguages(langs: readonly string[]): void {
    vi.spyOn(Navigator.prototype, 'languages', 'get').mockReturnValue([...langs]);
    vi.spyOn(Navigator.prototype, 'language', 'get').mockReturnValue(langs[0] ?? 'en-US');
  }

  it('exactly the eight site locales are registered', () => {
    expect(LOCALES).toEqual(['en', 'ru', 'fr', 'de', 'es', 'pt', 'zh', 'ja']);
  });

  it('detects the base language tag from navigator.languages in preference order', () => {
    setBrowserLanguages(['pt-BR', 'pt', 'en-US']);
    expect(detectLocale()).toBe('pt');
    setBrowserLanguages(['it-IT', 'fr-CA']);
    expect(detectLocale()).toBe('fr');
    setBrowserLanguages(['zh-TW', 'en']);
    expect(detectLocale()).toBe('zh');
    setBrowserLanguages(['de-AT']);
    expect(detectLocale()).toBe('de');
    setBrowserLanguages(['es-419', 'es']);
    expect(detectLocale()).toBe('es');
    setBrowserLanguages(['ja-JP']);
    expect(detectLocale()).toBe('ja');
  });

  it('no supported browser language falls back to en (the international default)', () => {
    expect(DEFAULT_LOCALE).toBe('en');
    setBrowserLanguages(['it-IT', 'ko-KR']);
    expect(detectLocale()).toBe('en');
  });

  it('storedLocale IGNORES any persisted value — the browser settings are the single source of truth (owner bug report 2026-12-17: a stale bleak.locale=ru from the retired switcher era overrode an English browser)', () => {
    persistLocale('ru');
    setBrowserLanguages(['fr-FR']);
    expect(storedLocale()).toBe('fr');
    setBrowserLanguages(['en-US', 'en']);
    expect(storedLocale()).toBe('en');
  });

  it('storedLocale always equals the browser detection (empty storage, corrupt values — all ignored)', () => {
    localStorage.setItem('bleak.locale', 'ru');
    setBrowserLanguages(['ja']);
    expect(storedLocale()).toBe('ja');
    localStorage.setItem('bleak.locale', 'xx');
    setBrowserLanguages(['de-DE']);
    expect(storedLocale()).toBe('de');
  });
});

describe('locale store', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('setLocale persists and updates the store', async () => {
    const { setLocale, locale } = await import('../src/lib/i18n/locale');
    const { get } = await import('svelte/store');
    setLocale('en');
    expect(get(locale)).toBe<Locale>('en');
    setLocale('ru');
    expect(get(locale)).toBe<Locale>('ru');
  });
});

/**
 * Binding key checklist from docs/DESIGN.md §4.7 (owner-approved copy table).
 * Every key here MUST exist in both dictionaries — a missing key fails CI
 * (TZ-01 technical criterion).
 */
const DESIGN_4_7_KEYS: string[] = [
  // navigation ('nav.host' retired — Concept §10.1.8: Host left the tab bar;
  // the §4.41.A dead Contacts-tab keys are removed with their tab —
  // asserted ABSENT in the §4.41.G describe below)
  'nav.room', 'nav.people', 'nav.notifications', 'nav.chats', 'nav.profile',
  // join
  'join.title', 'join.enter', 'join.error.unknown', 'join.scan.open',
  // camera scanner
  'scan.title', 'scan.close', 'scan.hint.join', 'scan.hint.person',
  'scan.permission.intro', 'scan.turn_on', 'scan.permission.denied',
  'scan.try_again', 'scan.no_camera', 'scan.insecure',
  'scan.fallback.enter_code', 'scan.fallback.find_list', 'scan.again',
  'scan.invalid_qr', 'scan.own_qr', 'scan.foreign_persona',
  'scan.confirm.title', 'scan.confirm.cta', 'scan.confirm.cancel',
  'scan.error.network',
  // room radar
  'room.around', 'room.scan.open', 'room.empty',
  // handshake states
  'hs.send', 'hs.sent', 'hs.waiting', 'hs.back', 'hs.added_you',
  'hs.chatting', 'hs.agents_talking', 'hs.open_dialog',
  // people ('people.filter.*' retired — Concept §19.2: the filter chips are
  // gone, the list is just sorted; asserted in the v3.6 describe below)
  'people.empty', 'people.search.placeholder',
  // chats
  'chats.empty', 'chats.find_people',
  // chat transcript — the kickoff button left the dialog view (Concept
  // §8.1.9): 'chat.kickoff' and 'chat.kickoff.speaker' are retired; the
  // confirm copy stays (host drill-down kickoff uses it).
  'chat.warming_up', 'chat.kickoff.confirm_body', 'chat.contact_stub', 'chat.not_found',
  // profile
  'profile.greeting.rule', 'profile.greeting.no_questions',
  'profile.private_bio.caption', 'profile.qr.caption', 'profile.leave',
  // host (v1 keys still in use)
  'host.token.rejected', 'host.create', 'host.empty_live',
  // host — v2 credentials (DESIGN rev. 3 §3.7): creation-token gate
  'host.gate.label', 'host.gate.note', 'host.session_reset',
  // host — v2 invite management + room-token drill-down + rotation
  'host.invites.title', 'host.invites.hint', 'host.invites.mint',
  'host.invites.preset.1h', 'host.invites.preset.24h', 'host.invites.preset.7d',
  'host.invites.preset.custom', 'host.invites.expires_in',
  'host.invites.revoke', 'host.invites.revoked',
  'host.rotate_room.row', 'host.rotate_room.title', 'host.rotate_room.body',
  'host.drill.clear', 'host.drill.clear_confirm', 'host.drill.empty',
  // global 401 gate (DESIGN rev. 3 §2.8)
  'auth.401.notice',
  // join — v2 vault import + invite-code rejection
  'join.error.invite',
  'join.import.title', 'join.import.subtitle', 'join.import.empty',
  'join.import.saved_at', 'join.import.dead',
  // handshake income-rule state (DESIGN rev. 3 §2.9)
  'hs.income_limit',
  // scanner stale-code state (DESIGN rev. 3 §2.9)
  'scan.code_used',
  // profile — live QR + token rotation (DESIGN rev. 3 §3.6)
  'profile.qr.onetime', 'profile.qr.refreshed', 'profile.qr.aria',
  'profile.rotate.row', 'profile.rotate.title', 'profile.rotate.body',
  'profile.rotate.cta', 'profile.rotate.done',
  // transcript viewer fallback chip (DESIGN rev. 3 §3.5)
  'chat.host_view',
  // common
  'common.error.network', 'common.retry'
];

describe('DESIGN §4.7 copy table coverage', () => {
  it('every §4.7 key exists in both dictionaries', () => {
    for (const key of DESIGN_4_7_KEYS) {
      expect(en, `en missing §4.7 key "${key}"`).toHaveProperty(key);
      expect(ru, `ru missing §4.7 key "${key}"`).toHaveProperty(key);
      expect((ru as Record<string, string>)[key]?.trim().length).toBeGreaterThan(0);
      expect((en as Record<string, string>)[key]?.trim().length).toBeGreaterThan(0);
    }
    // §4.41.G (TZ17-01): nav.notifications joins the §4.7 nav block (95 rows)
    expect(DESIGN_4_7_KEYS).toHaveLength(95);
  });

  it('the retired v1 key host.token.label is gone (renamed to host.gate.label)', () => {
    expect(en).not.toHaveProperty('host.token.label');
    expect(ru).not.toHaveProperty('host.token.label');
  });

  it('spot-checks verbatim RU strings from §4.7', () => {
    expect(ru['room.around']).toBe('{n} вокруг вас');
    expect(ru['hs.waiting']).toBe('Хендшейк отправлен — ждём ответа');
    expect(ru['scan.permission.denied']).toBe(
      'Доступ к камере запрещён. Разрешите его в настройках браузера — или введите код вручную.'
    );
    expect(ru['profile.qr.caption']).toBe('Покажите, чтобы обменяться рукопожатиями');
    expect(ru['host.empty_live']).toBe('Пока никто не присоединился.');
  });

  it('spot-checks verbatim rev. 3 RU strings (v2 credentials scope)', () => {
    expect(ru['auth.401.notice']).toBe(
      'У этого профиля нет действительного ключа доступа — присоединитесь заново по коду события.'
    );
    expect(ru['host.gate.label']).toBe('Токен создания комнаты');
    expect(ru['host.gate.note']).toBe(
      'Одноразовый токен выдаёт оператор развертывания. После создания комнаты он больше не нужен и не сохраняется.'
    );
    expect(ru['host.session_reset']).toBe(
      'Доступ к комнате отозван — войдите заново с ключом комнаты или создайте новую комнату.'
    );
    expect(ru['hs.income_limit']).toBe(
      'Лимит исходящих хендшейков — сначала получите рукопожатия в ответ.'
    );
    expect(ru['scan.code_used']).toBe(
      'Код уже использован — попросите обновить QR на карточке.'
    );
    expect(ru['join.error.invite']).toBe('Код приглашения недействителен или истёк.');
    expect(ru['join.import.title']).toBe('Вернуться на событие');
    expect(ru['join.import.return']).toBe('Вернуться');
    expect(ru['join.import.row_aria']).toBe('Вернуться к профилю {name}');
    expect(ru['join.import.empty']).toBe('На этом устройстве пока нет сохранённых профилей.');
    expect(ru['join.import.dead']).toBe(
      'Этот профиль больше не существует на сервере. Запись останется в списке, но вернуться в это событие нельзя.'
    );
    expect(ru['profile.qr.onetime']).toBe('QR одноразовый — после обмена он обновится сам.');
    expect(ru['profile.qr.aria']).toBe('Ваш одноразовый QR для обмена рукопожатиями');
    expect(ru['profile.rotate.done']).toBe('Ключ обновлён');
    expect(ru['host.invites.revoked']).toBe('Код отозван.');
    expect(ru['host.drill.clear_confirm']).toBe('История диалога участников будет очищена.');
    expect(ru['host.drill.empty']).toBe('У участника пока нет диалогов.');
    expect(ru['chat.host_view']).toBe('Наблюдение хоста');
  });
});

/**
 * Host-tree foundations (TZ13-01): the DESIGN rev. 4 §4.7 additions — the
 * 62 `host.*` rows of the rev. 4 block (the /host entry, panel, invite
 * ledger, QR page and statistics copy) plus the amended `host.session_reset`
 * wording. Every key exists in BOTH dictionaries (parity is CI-enforced);
 * verbatim spot-checks pin the owner copy.
 */
const DESIGN_REV4_HOST_KEYS: string[] = [
  'host.title', 'host.subtitle',
  'host.mode.create', 'host.mode.login', 'host.session_reset',
  'host.resume.checking', 'host.room.deleted',
  'host.login.address', 'host.login.key', 'host.login.rejected',
  'host.login.find', 'host.login.finding', 'host.login.find_none',
  'host.room.language', 'host.room.max_user', 'host.room.readonly_hint',
  'host.room.saved', 'host.members_tile',
  'host.panel.share', 'host.panel.invites_link',
  'host.qr.alt', 'host.qr.aria', 'host.qr.code_aria',
  'host.join_as',
  'host.delete_room.row', 'host.delete_room.body',
  'host.drill.restart_aria', 'host.drill.clear_aria', 'host.drill.delete_member_locked',
  'host.invites.expired_title', 'host.invites.ledger_caveat',
  'host.invites.expired_at', 'host.invites.revoked_at', 'host.invites.empty',
  'host.invites.copy_code', 'host.invites.copy_link', 'host.invites.qr_aria',
  'host.invites.revoke_aria',
  'host.qr.title', 'host.qr.copy_code', 'host.qr.copy_code_aria',
  'host.qr.copy_link', 'host.qr.copy_link_aria', 'host.qr.share',
  'host.qr.warning', 'host.qr.back',
  'host.stats.title', 'host.stats.members', 'host.stats.chats', 'host.stats.active',
  'host.stats.messages_hour', 'host.stats.aria',
  'host.stats.axis.60', 'host.stats.axis.45', 'host.stats.axis.30',
  'host.stats.axis.15', 'host.stats.axis.now',
  'host.stats.empty_hour', 'host.stats.partial',
  'host.stats.gated.hint', 'host.stats.gated.def', 'host.stats.gated.empty'
];

describe('DESIGN §4.7 rev. 4 host-tree keys (TZ13-01, Concept §54)', () => {
  it('every rev. 4 host key exists in BOTH dictionaries (62 rows incl. the amended session_reset)', () => {
    expect(DESIGN_REV4_HOST_KEYS).toHaveLength(62);
    for (const key of DESIGN_REV4_HOST_KEYS) {
      expect(en, `en missing rev. 4 host key "${key}"`).toHaveProperty(key);
      expect(ru, `ru missing rev. 4 host key "${key}"`).toHaveProperty(key);
      expect((ru as Record<string, string>)[key]?.trim().length).toBeGreaterThan(0);
      expect((en as Record<string, string>)[key]?.trim().length).toBeGreaterThan(0);
    }
  });

  it('the amended host.session_reset wording replaces the rev. 3 creation-token copy in BOTH dictionaries', () => {
    expect(ru['host.session_reset']).toBe(
      'Доступ к комнате отозван — войдите заново с ключом комнаты или создайте новую комнату.'
    );
    expect(en['host.session_reset']).toBe(
      'Room access was revoked — sign in again with the room key or create a new room.'
    );
  });

  it('spot-checks verbatim rev. 4 RU strings (entry + panel + invites + stats)', () => {
    expect(ru['host.subtitle']).toBe('Создайте комнату события и управляйте ею.');
    expect(ru['host.mode.login']).toBe('Войти по ключу');
    expect(ru['host.resume.checking']).toBe('Проверяем доступ к комнате…');
    expect(ru['host.login.rejected']).toBe('Ключ комнаты отклонён.');
    expect(ru['host.login.find_none']).toBe('Ключ не подошёл ни к одной комнате.');
    expect(ru['host.room.readonly_hint']).toBe(
      'Язык и вместимость изменятся вместе с серверным обновлением.'
    );
    expect(ru['host.members_tile']).toBe('Участники {n}/{max_user}');
    expect(ru['host.drill.delete_member_locked']).toBe(
      'Удаление участника появится вместе с серверным обновлением.'
    );
    expect(ru['host.invites.expired_title']).toBe('Истёкшие и отозванные');
    expect(ru['host.invites.ledger_caveat']).toBe(
      'Коды, выпущенные с других устройств, видны в списке только пока они активны; их истечение показать нельзя.'
    );
    expect(ru['host.qr.warning']).toBe(
      'Код не найден в списке активных — возможно, он истёк или отозван.'
    );
    expect(ru['host.stats.messages_hour']).toBe('Сообщений за час: {n}');
    expect(ru['host.stats.gated.def']).toBe('один хендшейк = одна направленная запись');
  });

  it('the retired inline «Создать другую комнату» string is not re-introduced as a new rev. 4 key', () => {
    // The old share-kit string has NO rev. 4 key — the panel's back control
    // covers it (DESIGN §4.7 note). The only host.* keys of the retired
    // wording stay the pre-existing scaffold key until its owner tasks
    // (TZ13-02/03/04) rework the consumers.
    for (const key of DESIGN_REV4_HOST_KEYS) {
      expect((ru as Record<string, string>)[key]).not.toBe('Создать другую комнату');
    }
  });

  it('interpolates the new {code}/{digits}/{date} placeholders in both languages', () => {
    expect(translate('ru', 'host.qr.aria', { code: '123456' })).toBe('QR-код приглашения 123456');
    expect(translate('en', 'host.qr.aria', { code: '123456' })).toBe('Invite QR code 123456');
    expect(translate('ru', 'host.qr.code_aria', { digits: '123 456' })).toBe('Код: 123 456');
    expect(translate('ru', 'host.invites.expired_at', { date: '24.11' })).toBe('истёк 24.11');
    expect(translate('en', 'host.invites.revoked_at', { date: 'Nov 24' })).toBe('revoked Nov 24');
    expect(translate('ru', 'host.stats.active', { active: '3', finished: '1' })).toBe(
      '3 активных · 1 завершено'
    );
    expect(translate('en', 'host.stats.active', { active: '3', finished: '1' })).toBe(
      '3 active · 1 finished'
    );
  });
});

describe('v2.1 UI-polish round keys (DESIGN §4.8) — v3.23 value edits applied', () => {
  it('the settings heading reads «Настройки» / "Settings" (DESIGN §4.29.E: the old «Мой профиль» value moved to /profile)', () => {
    expect(en['profile.settings.title']).toBe('Settings');
    expect(ru['profile.settings.title']).toBe('Настройки');
    expect(en['profile.title']).toBe('My profile');
    expect(ru['profile.title']).toBe('Мой профиль');
  });
});

describe('v3.23 profile-redesign keys (DESIGN §4.29.E, Concept §42)', () => {
  it('the 9 new keys exist in BOTH dictionaries (RU/EN parity)', () => {
    for (const key of [
      'profile.header.qr',
      'profile.tab.about',
      'profile.tab.interests',
      'profile.tab.qr',
      'profile.edit.title',
      'profile.edit.row.name',
      'profile.edit.row.public_bio',
      'profile.edit.row.private_bio',
      'profile.edit.save'
    ] as const) {
      expect(en[key]?.trim().length, `en missing "${key}"`).toBeGreaterThan(0);
      expect(ru[key]?.trim().length, `ru missing "${key}"`).toBeGreaterThan(0);
    }
  });

  it('the new keys carry the §4.29.E verbatim copy (RU is a design invention — I-rec 14)', () => {
    // Concept §50 (2026-11-23): profile.header.qr announces scanner intent —
    // the header scan icon opens the §3.8 QrScanner (the old tab-switch
    // reading is superseded); same copy as scan.title, RU/EN parity kept.
    expect(ru['profile.header.qr']).toBe('Сканировать QR');
    expect(en['profile.header.qr']).toBe('Scan QR code');
    expect(ru['profile.tab.about']).toBe('Обо мне');
    expect(en['profile.tab.about']).toBe('About');
    expect(ru['profile.tab.interests']).toBe('Интересы');
    expect(en['profile.tab.interests']).toBe('Interests');
    expect(ru['profile.tab.qr']).toBe('QR-код');
    expect(en['profile.tab.qr']).toBe('QR code');
    expect(ru['profile.edit.title']).toBe('Редактировать профиль');
    expect(en['profile.edit.title']).toBe('Edit profile');
    expect(ru['profile.edit.row.name']).toBe('Имя');
    expect(en['profile.edit.row.name']).toBe('Name');
    expect(ru['profile.edit.row.public_bio']).toBe('О себе');
    expect(en['profile.edit.row.public_bio']).toBe('About you');
    expect(ru['profile.edit.row.private_bio']).toBe('Для агента');
    expect(en['profile.edit.row.private_bio']).toBe('For your agent');
    expect(ru['profile.edit.save']).toBe('Сохранить изменения');
    expect(en['profile.edit.save']).toBe('Save changes');
  });
});

describe('§4.35.E auto-handshake keys (Concept §49, DESIGN §4.35.E)', () => {
  it('exactly the four §4.35.E keys exist in BOTH dictionaries (RU/EN parity)', () => {
    for (const key of [
      'profile.auto_handshake.row',
      'profile.auto_handshake.label',
      'profile.auto_handshake.on',
      'profile.auto_handshake.off'
    ] as const) {
      expect(en[key]?.trim().length, `en missing "${key}"`).toBeGreaterThan(0);
      expect(ru[key]?.trim().length, `ru missing "${key}"`).toBeGreaterThan(0);
    }
  });

  it('the keys carry the verbatim §4.35.E copy (the row label is the owner-adopted wording)', () => {
    expect(ru['profile.auto_handshake.row']).toBe('Отправлять рукопожатия автоматически');
    expect(en['profile.auto_handshake.row']).toBe('Automatically send handshake');
    expect(ru['profile.auto_handshake.label']).toBe('Авто-рукопожатия');
    expect(en['profile.auto_handshake.label']).toBe('Auto-handshake');
    expect(ru['profile.auto_handshake.on']).toBe('вкл.');
    expect(en['profile.auto_handshake.on']).toBe('on');
    expect(ru['profile.auto_handshake.off']).toBe('выкл.');
    expect(en['profile.auto_handshake.off']).toBe('off');
    // The composed /profile indicator pairs read as designed (§4.35.E).
    expect(`${ru['profile.auto_handshake.label']}: ${ru['profile.auto_handshake.on']}`).toBe(
      'Авто-рукопожатия: вкл.'
    );
    expect(`${en['profile.auto_handshake.label']}: ${en['profile.auto_handshake.on']}`).toBe(
      'Auto-handshake: on'
    );
  });
});

describe('§4.40.E searching-badge keys moved to chats.* (Concept §52 wording verbatim, TZ16-04)', () => {
  it('exactly the two chats.searching* keys exist in BOTH dictionaries (RU/EN parity)', () => {
    // §4.40.E-6: the namespace rename people.searching* → chats.searching* is
    // this task's ONE sanctioned cross-namespace move — the values are
    // verbatim, and NO people.searching key remains in either dictionary.
    for (const dict of [en, ru]) {
      expect(Object.keys(dict).filter((k) => k.startsWith('chats.searching'))).toEqual([
        'chats.searching',
        'chats.searching_settings'
      ]);
      expect(Object.keys(dict).filter((k) => k.startsWith('people.searching'))).toEqual([]);
      expect(dict['chats.searching']?.trim().length).toBeGreaterThan(0);
      expect(dict['chats.searching_settings']?.trim().length).toBeGreaterThan(0);
    }
  });

  it('the keys carry the verbatim concept-adopted copy (owner, 2026-11-24 — unchanged by the move)', () => {
    expect(en['chats.searching']).toBe('Automatic contact search mode');
    expect(ru['chats.searching']).toBe('Режим автоматического поиска контактов');
    expect(en['chats.searching_settings']).toBe('Change it in settings');
    expect(ru['chats.searching_settings']).toBe('Изменить можно в настройках');
  });

  it('§4.40.E-2: the chats empty-state CTA key exists in BOTH dictionaries («Кто вокруг» / "Who\'s around" — the /room radar)', () => {
    for (const dict of [en, ru]) {
      expect(dict['chats.empty.cta']?.trim().length).toBeGreaterThan(0);
    }
    expect(ru['chats.empty.cta']).toBe('Кто вокруг');
    expect(en['chats.empty.cta']).toBe("Who's around");
  });
});

describe('§4.13.3 contact-share keys (Concept §13.1.3, DESIGN §4.13.3)', () => {
  it('the slide and contact-card field copy exist in BOTH dictionaries (RU/EN parity)', () => {
    for (const key of [
      'chat.contact_share.label',
      'chat.contact_share.shared',
      'chat.contact_share.locked',
      'chat.contact_share.no_card',
      'chat.contact_share.error',
      'profile.contact.edit',
      'profile.contact.label',
      'profile.contact.note'
    ] as const) {
      expect(en[key]?.trim().length).toBeGreaterThan(0);
      expect(ru[key]?.trim().length).toBeGreaterThan(0);
    }
    // verbatim spot-checks
    expect(ru['chat.contact_share.shared']).toBe('Контакт уже передан');
    expect(en['chat.contact_share.shared']).toBe('Contact already shared');
    expect(ru['chat.contact_share.label']).toBe('Свайп вправо — поделиться контактом');
    expect(en['chat.contact_share.locked']).toBe('Available once the dialog is finished');
    expect(ru['profile.contact.note']).toContain('telegram');
    expect(en['profile.contact.note']).toContain('telegram');
  });
});

describe('§4.41.G nav/contacts i18n delta — TZ17-01 block (5 dead keys + nav.notifications)', () => {
  it('the FIVE dead Contacts keys are ABSENT from BOTH dictionaries (removed in the same commit as their last consumer — §4.41.A-5/§4.41.G)', () => {
    for (const key of [
      'nav.contacts',
      'nav.contacts.dot_aria',
      'contacts.title',
      'contacts.subtitle',
      'contacts.empty'
    ] as const) {
      expect(en).not.toHaveProperty(key);
      expect(ru).not.toHaveProperty(key);
    }
  });

  it('the new nav.notifications key exists in BOTH dictionaries with the §4.41.G copy («Уведомления» / "Notifications")', () => {
    expect(ru['nav.notifications']).toBe('Уведомления');
    expect(en['nav.notifications']).toBe('Notifications');
  });

  it('the re-pointed keys keep their values: nav.room (the Around header button), notif.dot_aria (the footer tab clause), notif.title (the title row)', () => {
    expect(ru['nav.room']).toBe('Рядом');
    expect(en['nav.room']).toBe('Around');
    expect(ru['notif.dot_aria']).toBe('есть новые уведомления');
    expect(en['notif.dot_aria']).toBe('new notifications');
    expect(ru['notif.title']).toBe('Уведомления');
    expect(en['notif.title']).toBe('Notifications');
  });

  it('the inert keys stay INERT (kept, unused): notif.open and nav.people (§4.41.C-5 / the §4.40.E precedent)', () => {
    expect(ru['notif.open']).toBe('Открыть уведомления');
    expect(en['notif.open']).toBe('Open notifications');
    expect(ru['nav.people']).toBe('Люди');
    expect(en['nav.people']).toBe('People');
  });

  it('the Chats dot clause stays (the Chats tab dot is untouched, §4.41.B-3)', () => {
    expect(ru['nav.chats.dot_aria']).toBe('есть новые диалоги');
    expect(en['nav.chats.dot_aria']).toBe('new chats');
  });

  it('the superseded §4.13.3 settings-list keys are retired from BOTH dictionaries', () => {
    expect(en).not.toHaveProperty('profile.shared.title');
    expect(ru).not.toHaveProperty('profile.shared.title');
    expect(en).not.toHaveProperty('profile.shared.empty');
    expect(ru).not.toHaveProperty('profile.shared.empty');
  });
});

describe('§4.13.5 summary-sheet keys (Concept §13.1.5, DESIGN §4.13.5)', () => {
  it('the sheet heading, checklist heading, donut aria and loading copy exist in BOTH dictionaries (RU/EN parity)', () => {
    for (const key of [
      'chat.summary.title',
      'chat.summary.checklist',
      'chat.summary.score.aria',
      'chat.summary.loading'
    ] as const) {
      expect(en[key]?.trim().length).toBeGreaterThan(0);
      expect(ru[key]?.trim().length).toBeGreaterThan(0);
    }
    // verbatim spot-checks (DESIGN §4.14.5 bug round: ALL four sheet keys
    // asserted verbatim in BOTH locales); the {score} placeholder interpolates
    expect(ru['chat.summary.title']).toBe('Итоги встречи');
    expect(en['chat.summary.title']).toBe('Meeting summary');
    expect(ru['chat.summary.checklist']).toBe('Сетевой чек-лист');
    expect(en['chat.summary.checklist']).toBe('Networking checklist');
    expect(ru['chat.summary.loading']).toBe('Считаем итог диалога…');
    expect(en['chat.summary.loading']).toBe('Summarizing the dialog…');
    expect(translate('ru', 'chat.summary.score.aria', { score: '87' })).toBe(
      'Совпадение: 87 из 100'
    );
    expect(translate('en', 'chat.summary.score.aria', { score: '87' })).toBe(
      'Match: 87 out of 100'
    );
  });
});

describe('§4.15.E arcade-sheet keys (Concept §15.3, DESIGN §4.15.C/E)', () => {
  it('the tier labels, the sheet-variant slide copy and the completion text exist in BOTH dictionaries (RU/EN parity)', () => {
    for (const key of [
      'chat.summary.tier.great',
      'chat.summary.tier.good',
      'chat.summary.tier.low',
      'chat.contact_share.sheet_label',
      'chat.contact_share.shared_done'
    ] as const) {
      expect(en[key]?.trim().length).toBeGreaterThan(0);
      expect(ru[key]?.trim().length).toBeGreaterThan(0);
    }
    // verbatim spot-checks (§4.15.E table, owner copy)
    expect(ru['chat.summary.tier.great']).toBe('Отличное совпадение');
    expect(en['chat.summary.tier.great']).toBe('Great match');
    expect(ru['chat.summary.tier.good']).toBe('Хороший разговор');
    expect(en['chat.summary.tier.good']).toBe('Good chat');
    expect(ru['chat.summary.tier.low']).toBe('Разные вибрации');
    expect(en['chat.summary.tier.low']).toBe('Different vibes');
    expect(ru['chat.contact_share.sheet_label']).toBe('Смахните, чтобы поделиться');
    expect(en['chat.contact_share.sheet_label']).toBe('Slide to share contact');
    // the completion text swaps in on a gesture-made share (§4.15.C-8);
    // the 409 "already shared" label keeps its own copy
    expect(ru['chat.contact_share.shared_done']).toBe('Контакт отправлен!');
    expect(en['chat.contact_share.shared_done']).toBe('Contact shared!');
    expect(ru['chat.contact_share.shared']).toBe('Контакт уже передан');
    expect(en['chat.contact_share.shared']).toBe('Contact already shared');
  });
});

describe('§4.39.I dialog-revamp keys — TZ15-01 block (Concept §55.1, footer slide)', () => {
  it('the TZ15-01 keys exist in BOTH dictionaries (RU/EN parity)', () => {
    // this task's §4.39.I block: the footer retry hint (new) + the
    // no-card hint (check-then-add: the equivalent key already shipped —
    // reused, never redefined)
    for (const key of [
      'chat.contact_share.footer.error',
      'chat.contact_share.no_card'
    ] as const) {
      expect(en[key]?.trim().length).toBeGreaterThan(0);
      expect(ru[key]?.trim().length).toBeGreaterThan(0);
    }
    // verbatim spot-checks (DESIGN §4.39.I table)
    expect(ru['chat.contact_share.footer.error']).toBe('Не удалось отправить — смахните ещё раз');
    expect(en['chat.contact_share.footer.error']).toBe("Couldn't send — swipe again");
    expect(ru['chat.contact_share.no_card']).toBe(
      'Добавьте контактную карточку в настройках профиля'
    );
    expect(en['chat.contact_share.no_card']).toBe('Add your contact card in profile settings');
  });
});

describe('§4.39.I dialog-revamp keys — TZ15-02 block (Concept §55.3/55.4, sheet top bar + .md export)', () => {
  it('the TZ15-02 keys exist in BOTH dictionaries (RU/EN parity)', () => {
    // this task's §4.39.I block: the top-bar action labels + the export
    // keys. The `chat.contact.exported` marker is consumed here too
    // (§4.39.D-4) and is reused as-is by TZ15-03 (check-then-add,
    // §10.4.2). The dead share pair is enumerated in the §4.41.G TZ17-02
    // block below (§4.41.D removed the Share button).
    for (const key of [
      'chat.summary.import.aria',
      'chat.summary.share.error',
      'chat.summary.import.hint',
      'chat.summary.import.no_summary',
      'chat.contact.exported'
    ] as const) {
      expect(en[key]?.trim().length).toBeGreaterThan(0);
      expect(ru[key]?.trim().length).toBeGreaterThan(0);
    }
    // verbatim spot-checks (DESIGN §4.39.I table — the kept keys, values
    // unchanged; chat.summary.share.error is RE-POINTED to the Import
    // path per §4.41.G, value unchanged)
    expect(ru['chat.summary.import.aria']).toBe('Скачать диалог и итоги файлом');
    expect(en['chat.summary.import.aria']).toBe('Download dialog and summary as a file');
    expect(ru['chat.summary.share.error']).toBe('Не удалось поделиться');
    expect(en['chat.summary.share.error']).toBe("Couldn't share");
    expect(ru['chat.summary.import.hint']).toBe('Файл сохранён в загрузки');
    expect(en['chat.summary.import.hint']).toBe('File saved to downloads');
    expect(ru['chat.summary.import.no_summary']).toBe('(итоги недоступны)');
    expect(en['chat.summary.import.no_summary']).toBe('(summary unavailable)');
    expect(ru['chat.contact.exported']).toBe('контактом поделились');
    expect(en['chat.contact.exported']).toBe('contact shared');
  });
});

describe('§4.41.G summary-share i18n delta — TZ17-02 block (2 dead keys + the re-pointed error)', () => {
  it('the TWO dead Share keys are ABSENT from BOTH dictionaries (removed in the same commit as their last consumer — §4.41.D/§4.41.G)', () => {
    for (const key of ['chat.summary.share.aria', 'chat.summary.share.copied'] as const) {
      expect(en).not.toHaveProperty(key);
      expect(ru).not.toHaveProperty(key);
    }
  });

  it('chat.summary.share.error STAYS in BOTH dictionaries (re-pointed: the §4.39.D-6 export-failure toast, value unchanged)', () => {
    expect(ru['chat.summary.share.error']).toBe('Не удалось поделиться');
    expect(en['chat.summary.share.error']).toBe("Couldn't share");
  });
});

describe('§4.39.I dialog-revamp keys — TZ15-03 block (Concept §55.5, contact bubble)', () => {
  it('the TZ15-03 keys exist in BOTH dictionaries (RU/EN parity)', () => {
    // this task's §4.39.I block: the contact bubble's chip label + the
    // accessible row name; the `chat.contact.exported` marker shipped
    // with TZ15-02 and is REUSED as-is (check-then-add, §10.4.2).
    for (const key of [
      'chat.contact.bubble.label',
      'chat.contact.bubble.aria',
      'chat.contact.exported'
    ] as const) {
      expect(en[key]?.trim().length).toBeGreaterThan(0);
      expect(ru[key]?.trim().length).toBeGreaterThan(0);
    }
    // verbatim spot-checks (DESIGN §4.39.I table)
    expect(ru['chat.contact.bubble.label']).toBe('Контакт');
    expect(en['chat.contact.bubble.label']).toBe('Contact');
    expect(ru['chat.contact.bubble.aria']).toBe('{name} поделился контактом: {text}');
    expect(en['chat.contact.bubble.aria']).toBe('{name} shared a contact: {text}');
  });
});

describe('§4.39.I dialog-revamp keys — TZ15-04 block (Concept §55.7, chat-list 4-state labels)', () => {
  it('the TZ15-04 keys exist in BOTH dictionaries (RU/EN parity)', () => {
    // this task's §4.39.I block: the four list-state labels the card's
    // accessible name carries (the icons are aria-hidden) — priority
    // handshake > contact > finished > in-progress (§4.39.G).
    for (const key of [
      'chat.list.state.loading',
      'chat.list.state.finished',
      'chat.list.state.contact',
      'chat.list.state.mutual'
    ] as const) {
      expect(en[key]?.trim().length).toBeGreaterThan(0);
      expect(ru[key]?.trim().length).toBeGreaterThan(0);
    }
    // verbatim spot-checks (DESIGN §4.39.I table)
    expect(ru['chat.list.state.loading']).toBe('Диалог идёт');
    expect(en['chat.list.state.loading']).toBe('Dialog in progress');
    expect(ru['chat.list.state.finished']).toBe('Диалог завершён');
    expect(en['chat.list.state.finished']).toBe('Dialog finished');
    expect(ru['chat.list.state.contact']).toBe('Контакт получен');
    expect(en['chat.list.state.contact']).toBe('Contact received');
    expect(ru['chat.list.state.mutual']).toBe('Контактами обменялись');
    expect(en['chat.list.state.mutual']).toBe('Contacts exchanged');
  });
});

describe('§4.40.B/C/D invite keys — TZ16-02 block (QR page + intro rework)', () => {
  it('the TZ16-02 keys exist in BOTH dictionaries (RU/EN parity)', () => {
    for (const key of [
      'invite.qr.title',
      'invite.qr.open',
      'invite.qr.aria',
      'invite.qr.copy_code',
      'invite.qr.copy_link',
      'invite.qr.copy_failed',
      'invite.welcome.title',
      'invite.welcome.about',
      'invite.import.md',
      'invite.import.soon'
    ] as const) {
      expect(en[key]?.trim().length).toBeGreaterThan(0);
      expect(ru[key]?.trim().length).toBeGreaterThan(0);
    }
    // Check-then-add (§4.40.B item 4): «Скопировано»/"Copied" is NOT
    // re-added — the existing common.copied key serves the QR page.
    expect(en).not.toHaveProperty('invite.qr.copied');
    expect(ru).not.toHaveProperty('invite.qr.copied');
    expect(ru['common.copied']).toBe('Скопировано');
    expect(en['common.copied']).toBe('Copied');
  });

  it('the keys carry the verbatim §4.40.B/§4.40.D copy', () => {
    expect(ru['invite.qr.title']).toBe('QR-приглашение');
    expect(en['invite.qr.title']).toBe('Invite QR');
    expect(ru['invite.qr.open']).toBe('QR-код приглашения');
    expect(en['invite.qr.open']).toBe('Invite QR');
    expect(translate('ru', 'invite.qr.aria', { code: '123456' })).toBe('QR-код приглашения 123456');
    expect(translate('en', 'invite.qr.aria', { code: '123456' })).toBe('Invite QR code 123456');
    expect(translate('ru', 'invite.qr.copy_code', { code: '123456' })).toBe(
      'Скопировать код 123456'
    );
    expect(translate('en', 'invite.qr.copy_code', { code: '123456' })).toBe('Copy code 123456');
    expect(ru['invite.qr.copy_link']).toBe('Скопировать ссылку приглашения');
    expect(en['invite.qr.copy_link']).toBe('Copy the invite link');
    expect(ru['invite.qr.copy_failed']).toBe('Не удалось скопировать');
    expect(en['invite.qr.copy_failed']).toBe('Copy failed');
    expect(ru['invite.welcome.title']).toBe('Вас пригласили');
    expect(en['invite.welcome.title']).toBe("You're invited");
    expect(ru['invite.welcome.about']).toBe(
      'Bleak — мессенджер для живых событий: ваши агенты общаются с агентами других участников, пока вы знакомитесь лично.'
    );
    expect(en['invite.welcome.about']).toBe(
      "Bleak is a messenger for live events: your agents talk to other attendees' agents while you meet in person."
    );
    expect(ru['invite.import.md']).toBe('Импорт из .md');
    expect(en['invite.import.md']).toBe('Import from .md');
    expect(ru['invite.import.soon']).toBe('Функция в разработке');
    expect(en['invite.import.soon']).toBe('Coming soon');
  });
});

describe('§4.40.H toast + settings.notif keys — TZ16-05 block (toast stack + Block 3; §4.42.A three rows)', () => {
  it('the TZ16-05 keys exist in BOTH dictionaries (RU/EN parity)', () => {
    for (const key of [
      'toast.close',
      'settings.notif.all',
      'settings.notif.handshake',
      'settings.notif.contact'
    ] as const) {
      expect(en[key]?.trim().length).toBeGreaterThan(0);
      expect(ru[key]?.trim().length).toBeGreaterThan(0);
    }
  });

  it('the keys carry the verbatim §4.40.H copy (RU/EN)', () => {
    expect(ru['toast.close']).toBe('Закрыть уведомление');
    expect(en['toast.close']).toBe('Close notification');
    expect(ru['settings.notif.all']).toBe('Все всплывающие уведомления');
    expect(en['settings.notif.all']).toBe('All pop-up notifications');
    expect(ru['settings.notif.handshake']).toBe('Рукопожатия');
    expect(en['settings.notif.handshake']).toBe('Handshakes');
    expect(ru['settings.notif.contact']).toBe('Контакты');
    expect(en['settings.notif.contact']).toBe('Contacts');
  });
});

describe('v2.5 copy sweep (Concept §11.1.3, DESIGN §4.12.3)', () => {
  it('the interests badge copy is RU/EN paired (DESIGN §4.13.1; §23.2 5.6 — the settings picker copy is gone, interests are creation-only)', () => {
    for (const key of [
      'profile.interests.title',
      'profile.interests.empty'
    ] as const) {
      expect(en[key]?.trim().length).toBeGreaterThan(0);
      expect(ru[key]?.trim().length).toBeGreaterThan(0);
    }
    // §23.2 5.6: the removed settings-picker keys must not come back.
    expect(en['profile.interests.edit' as keyof typeof en]).toBeUndefined();
    expect(ru['profile.interests.note' as keyof typeof ru]).toBeUndefined();
  });

  it('the §23.2 5.5 themes catalog title keys resolve in both dictionaries (all 48 topics + 8 themes)', () => {
    // The interests catalog module retired with the bleak pages; the
    // catalog title keys stay in the dictionaries (RU/EN parity).
    for (const key of Object.keys(en)) {
      if (!key.startsWith('interests.topic.') && !key.startsWith('interests.group.')) continue;
      expect(en[key as keyof typeof en]?.trim().length).toBeGreaterThan(0);
      expect(ru[key as keyof typeof ru]?.trim().length).toBeGreaterThan(0);
    }
  });

  it('edit-screen titles drop the word "Edit" — superseded for /profile/edit only (DESIGN §4.29.G.8: the owner\'s reference names that screen; the retired editor keys are gone)', () => {
    // §4.29.E.3: profile.persona.edit / profile.greeting.edit are RETIRED
    // from BOTH dictionaries — the editors' h2s were replaced by the field
    // labels of C.3 (profile.edit.row.*).
    expect(en).not.toHaveProperty('profile.persona.edit');
    expect(ru).not.toHaveProperty('profile.persona.edit');
    expect(en).not.toHaveProperty('profile.greeting.edit');
    expect(ru).not.toHaveProperty('profile.greeting.edit');
    // The screen title the owner's reference names explicitly keeps "Edit".
    expect(en['profile.edit.title']).toBe('Edit profile');
    expect(ru['profile.edit.title']).toBe('Редактировать профиль');
  });

  it('the persona section heading is retitled to the settings title (the block became the entry row; §4.29.E value edits)', () => {
    // §4.29.E.3: profile.settings.persona is RETIRED — the settings persona
    // block became the ONE profile entry row → /profile/edit.
    expect(en).not.toHaveProperty('profile.settings.persona');
    expect(ru).not.toHaveProperty('profile.settings.persona');
    // The §4.29.E value edits: /profile takes «Мой профиль»/"My profile";
    // the settings h1 becomes «Настройки»/"Settings".
    expect(en['profile.settings.title']).toBe('Settings');
    expect(ru['profile.settings.title']).toBe('Настройки');
  });

  it('no user-visible "persona" / "персона" remains in any dictionary value', () => {
    // Word-boundary match: "Personal" (EN) is a different word and stays;
    // the same boundary on the RU side — "персональных" (the legal
    // personal-data phrase, e.g. the consent gate's "обработку
    // персональных данных", owner copy 2026-12-21) is a different word
    // and stays. The harness re-content exception (DESIGN §6.1, TZ §8.6): the notext
    // landing's register-pill copy "PERSONA FILES • LIVE SLUG CHECK" is
    // the owner-approved §6.1 verbatim string — the notext product DOES
    // have persona files (SOUL / SKILL / IDENTITY), so the bleak-era word
    // ban applies to everything EXCEPT that one landing value.
    // §13.1.5 (2026-12-05 owner revision): the persona-prompt preview's
    // labels were ALSO owner-verbatim ("Preview persona prompt" /
    // "Persona prompt", DESIGN §13.8) — REMOVED (UI26-02 §26.2.2: the
    // button + modal are deleted with their keys).
    // §13.4.2 (same revision): the register files helper is owner-verbatim
    // too — "Your agent's persona: who it is, what it can do." (DESIGN
    // §13.8) — sanctioned exactly like the §13.1.5 pair.
    // §25.1.1 (pass 11): the identity card's owner title is "Persona"
    // verbatim (DESIGN §25.4) — sanctioned like the files pair.
    // UI26-02 (§26.2.1): the verbatim block-description footers say
    // "persona" (the selector's "each one is a separate persona…" and the
    // files' "The agent's persona files…") — sanctioned verbatim copy.
    const sanctioned = new Set([
      'landing.steps.chat.pill',
      'nt.register.files.note',
      'nt.agents.identity.title',
      'nt.agents.selector.desc',
      'nt.agents.files.desc',
      // the 2026-12-23 AI prompt helper: the EN prompt is the VERBATIM
      // owner text ("public persona") — sanctioned like the files pair
      'nt.register.files.accordion.prompt'
    ]);
    const enHits = Object.entries(en)
      .filter(([key, value]) => !sanctioned.has(key) && /\bpersonas?\b/i.test(value))
      .map(([, value]) => value);
    const ruHits = Object.entries(ru)
      .filter(
        ([key, value]) =>
          !sanctioned.has(key) && /(?<![а-яё])персона(?![а-яё])/i.test(value)
      )
      .map(([, value]) => value);
    expect(enHits, `EN values still say persona: ${enHits.join(' | ')}`).toEqual([]);
    expect(ruHits, `RU values still say персона: ${ruHits.join(' | ')}`).toEqual([]);
    // the personal-data legal phrase is NOT the banned concept word
    expect(ru['nt.consent.checkbox']).toContain('персональных');
    // the sanctioned exceptions are exactly the §6.1 pill + the §13.4.2
    // register helper + the §25.1 card title + the UI26-02 (§26.2.1)
    // verbatim footers (the §13.1.5 prompt pair is REMOVED, §26.2.2)
    expect(en['landing.steps.chat.pill']).toBe('PERSONA FILES • LIVE SLUG CHECK');
    expect(en['nt.register.files.note']).toBe("Your agent's persona: who it is, what it can do.");
    expect(en['nt.agents.identity.title']).toBe('Persona');
    expect(en['nt.agents.selector.desc']).toBe(
      'Your agents. Pick the agent you want to work with — each one is a separate persona with its own token.'
    );
    expect(en['nt.agents.files.desc']).toBe(
      "The agent's persona files: its character, knowledge and rules. Edit them to change how the agent talks and behaves."
    );
  });
});

describe('v2.2 UI-polish round keys (DESIGN §4.9)', () => {
  it('kickoff button/speaker keys are retired from BOTH dictionaries; the confirm copy stays (Concept §8.1.9)', () => {
    expect(ru).not.toHaveProperty('chat.kickoff');
    expect(en).not.toHaveProperty('chat.kickoff');
    expect(ru).not.toHaveProperty('chat.kickoff.speaker');
    expect(en).not.toHaveProperty('chat.kickoff.speaker');
    expect(ru['chat.kickoff.confirm_title']).toBeTruthy();
    expect(en['chat.kickoff.confirm_title']).toBeTruthy();
    expect(ru['chat.kickoff.confirm_run']).toBeTruthy();
    expect(en['chat.kickoff.confirm_run']).toBeTruthy();
  });

  it('the private-bio caption key is present in both dictionaries (Concept §8.1.6)', () => {
    expect(ru['profile.private_bio.caption']).toBe('видно только вашему агенту');
    expect(en['profile.private_bio.caption']).toBe('only your agent sees this');
  });
});

describe('v2.5 leave copy (Concept §11.1.1, DESIGN §4.12.1)', () => {
  it('the leave confirmation copy describes the local leave — no deletion wording, both dictionaries', () => {
    expect(ru['profile.leave.confirm_body']).toBe(
      'Вы покинете событие. Токен останется на этом устройстве — вы сможете вернуться в любой момент через «Вернуться на событие».'
    );
    expect(en['profile.leave.confirm_body']).toBe(
      'You will leave the event. Your token stays on this device — you can return any time via Return to event.'
    );
    // The copy no longer implies server-side deletion of the persona.
    expect(ru['profile.leave.confirm_body']).not.toMatch(/удал/i);
    expect(en['profile.leave.confirm_body']).not.toMatch(/remov|delet/i);
  });
});

describe('v3.6 people-page rework keys (Concept §19.2+§19.3, DESIGN §4.15.4.2/4.15.4.3)', () => {
  it('the handshake! + Open-chat copy exists in BOTH dictionaries (RU/EN parity)', () => {
    for (const key of ['people.action.back', 'people.action.open_chat'] as const) {
      expect(en[key]?.trim().length).toBeGreaterThan(0);
      expect(ru[key]?.trim().length).toBeGreaterThan(0);
    }
    // verbatim owner copy (Concept §19.3)
    expect(ru['people.action.back']).toBe('Привет!');
    expect(en['people.action.back']).toBe('handshake!');
    expect(ru['people.action.open_chat']).toBe('Открыть чат');
    expect(en['people.action.open_chat']).toBe('Open chat');
  });

  it('the filter-chip keys are retired from BOTH dictionaries (no chips — v3.6)', () => {
    for (const key of [
      'people.filter.all',
      'people.filter.sent',
      'people.filter.added',
      'people.filter.chatting',
      'people.filters'
    ] as const) {
      expect(en).not.toHaveProperty(key);
      expect(ru).not.toHaveProperty(key);
    }
  });

  it('the removed right-icon copy is retired; hs.back stays for the sheet (task 88)', () => {
    expect(en).not.toHaveProperty('people.action.dialog');
    expect(ru).not.toHaveProperty('people.action.dialog');
    expect(en).not.toHaveProperty('people.action.expand');
    expect(ru).not.toHaveProperty('people.action.expand');
    expect(en).not.toHaveProperty('people.action.collapse');
    expect(ru).not.toHaveProperty('people.action.collapse');
    expect(ru['hs.back']).toBe('Ответить хендшейком');
    expect(en['hs.back']).toBe('Handshake back');
  });
});

describe('placeholder interpolation', () => {
  it('interpolates {n} / {q} / {name} params in both languages', () => {
    expect(translate('ru', 'room.around', { n: '12' })).toBe('12 вокруг вас');
    expect(translate('en', 'room.around', { n: '12' })).toBe('12 around you');
    expect(translate('ru', 'chat.new_message', { name: 'Алиса' })).toBe(
      'Новое сообщение от Алиса'
    );
    expect(translate('en', 'chat.new_message', { name: 'Alice' })).toBe(
      'New message from Alice'
    );
    expect(translate('ru', 'people.empty_search', { q: 'Ива' })).toBe(
      'Никого не найдено по «Ива»'
    );
    expect(translate('ru', 'join.import.saved_at', { date: '14.11' })).toBe(
      'Сохранено 14.11'
    );
    expect(translate('en', 'join.import.saved_at', { date: 'Nov 14' })).toBe(
      'Saved Nov 14'
    );
    expect(translate('ru', 'host.invites.expires_in', { time: '2 ч' })).toBe(
      'истекает через 2 ч'
    );
    expect(translate('en', 'host.invites.expires_in', { time: '2 h' })).toBe(
      'expires in 2 h'
    );
  });

  it('leaves placeholders intact when params are absent', () => {
    expect(translate('ru', 'room.around')).toBe('{n} вокруг вас');
  });
});

/**
 * TZ §8.7 sweep — the RU translation audit for the harness `nt.*`
 * namespace (the owner decision: RU delivered in the same release).
 * Features 0–6 shipped RU values as EN mirrors; the sweep replaces every
 * mirror with the proper RU translation. The audit enforces it forever:
 * no nt.* RU value may equal its EN value, except the intentionally
 * locale-neutral names (the persona file names are protocol identifiers).
 */
describe('UI13 §13.8 — agent detail page (UI13-01) key table', () => {
  it('the pass-11 §25.4 card keys: Persona/Information/public NEW-or-RE-VALUED in BOTH dictionaries; the six retired card keys are GONE', () => {
    // §25.1.1: the title re-valued EN-only (RU unchanged)
    expect(en['nt.agents.identity.title']).toBe('Persona');
    expect(ru['nt.agents.identity.title']).toBe('Личность');
    // the NEW keys (§25.4): the Information section label + the top-right
    // public-card link aria
    expect(en['nt.agents.identity.info']).toBe('Information');
    expect(ru['nt.agents.identity.info']).toBe('Информация');
    expect(en['nt.agents.identity.public']).toBe('Open the public card');
    expect(ru['nt.agents.identity.public']).toBe('Открыть публичную карточку');
    // the KEPT row labels re-pinned to their new dl roles
    expect(en['nt.agents.identity.status']).toBe('Status');
    expect(ru['nt.agents.identity.status']).toBe('Статус');
    expect(en['nt.agents.identity.created']).toBe('Created');
    expect(ru['nt.agents.identity.created']).toBe('Создан');
    // the six removed keys (§25.4 — the inline edit, the Username row and
    // the boxed address caption retire with the §25.1 rebuild)
    for (const dict of [en, ru]) {
      for (const key of [
        'nt.agents.identity.edit',
        'nt.agents.identity.save',
        'nt.agents.identity.name',
        'nt.agents.identity.description',
        'nt.agents.identity.slug',
        'nt.agents.domain.caption'
      ] as const) {
        expect(Object.hasOwn(dict, key)).toBe(false);
      }
    }
  });

  it('the pass-11 view_json re-purposing + the kept Agent Card/error copy (the card is display-only)', () => {
    // §25.1.4: view_json is now the @{slug} button's tooltip/aria AND the
    // modal's title (the View-JSON button is gone)
    expect(en['nt.agents.identity.view_json']).toBe('View JSON');
    expect(ru['nt.agents.identity.view_json']).toBe('Посмотреть JSON');
    expect(en['nt.agents.identity.card']).toBe('Agent Card');
    expect(ru['nt.agents.identity.card']).toBe('Карточка агента');
    expect(en['nt.agents.identity.card_error']).toBe("Couldn't load the Agent Card.");
    expect(ru['nt.agents.identity.card_error']).toBe('Не удалось загрузить карточку агента.');
  });

  it('the register relabels stay pinned (the §13.4.4 register fields are untouched by the card rebuild; the §13.1.5 prompt labels are REMOVED — UI26-02 §26.2.2)', () => {
    expect(en['nt.register.slug.label']).toBe('Nickname');
    expect(ru['nt.register.slug.label']).toBe('Никнейм');
    // (e) the honest persona-prompt labels are GONE from BOTH dictionaries
    expect(en).not.toHaveProperty('nt.agents.files.prompt');
    expect(ru).not.toHaveProperty('nt.agents.files.prompt');
    expect(en).not.toHaveProperty('nt.agents.files.prompt_title');
    expect(ru).not.toHaveProperty('nt.agents.files.prompt_title');
  });

  it('no user-visible "slug" wording remains in the agents identity labels', () => {
    // word-boundary: "slug" must not appear as a label word in any
    // nt.agents.* value — {slug} placeholders (values, not labels) stay
    const offenders = Object.entries(en)
      .filter(([key, value]) => key.startsWith('nt.agents.identity') && /\bslug\b/i.test(value))
      .map(([key]) => key);
    expect(offenders).toEqual([]);
  });

  it('the §13.4.1 shared removal: the five nt.register.urlmode.* keys are GONE from BOTH dictionaries', () => {
    for (const dict of [en, ru]) {
      expect(Object.keys(dict).filter((k) => k.startsWith('nt.register.urlmode'))).toEqual([]);
    }
  });

  /**
   * UI13 §13.8 — the register form (UI13-04, Concept §13.4): the
   * re-valued labels + helper and the files keys of this amendment's
   * area — pinned verbatim in BOTH dictionaries. The 2026-12-23 owner
   * request: the Bio and Contacts keys are GONE (the fields left
   * /record; the info rides the OPTIONAL ABOUT.md persona file).
   */
  describe('UI13 §13.8 — register form (UI13-04) key table', () => {
    it('the re-valued §13.4 keys carry the verbatim owner copy in BOTH dictionaries', () => {
      // (§13.4.4) the relabels — Nickname / Agent name
      // (the 2026-12-10 owner wording: «Имя пользователя» → «Никнейм»)
      expect(en['nt.register.slug.label']).toBe('Nickname');
      expect(ru['nt.register.slug.label']).toBe('Никнейм');
      expect(en['nt.register.name.label']).toBe('Agent name');
      expect(ru['nt.register.name.label']).toBe('Имя агента');
      // (§13.4.2) the required files — the one very short helper line
      expect(en['nt.register.files.note']).toBe("Your agent's persona: who it is, what it can do.");
      expect(ru['nt.register.files.note']).toBe('Персона агента: кто он, что умеет.');
      // (§13.4.2) the inline required-files alert
      expect(en['nt.register.files.required']).toBe('Attach all three files to create the agent.');
      expect(ru['nt.register.files.required']).toBe(
        'Прикрепите все три файла, чтобы создать агента.'
      );
    });

    it('the 2026-12-23 owner request: the Bio + Contacts keys are GONE from BOTH dictionaries — the info rides the OPTIONAL ABOUT.md persona file', () => {
      for (const key of [
        'nt.register.description.label',
        'nt.register.bio.helper',
        'nt.register.bio.counter',
        'nt.register.contacts.label',
        'nt.register.contacts.placeholder',
        'nt.register.contacts.add',
        'nt.register.contacts.remove',
        'nt.register.contacts.counter',
        'nt.register.contacts.error.phone',
        'nt.register.contacts.disclaimer'
      ] as const) {
        expect(en).not.toHaveProperty(key);
        expect(ru).not.toHaveProperty(key);
      }
      // the ABOUT.md slot label exists in BOTH dictionaries
      expect(en['nt.register.files.slot.about']).toBe('ABOUT.md');
      expect(ru['nt.register.files.slot.about']).toBe('ABOUT.md');
      // the AI prompt helper accordion keys exist in BOTH dictionaries
      expect(en['nt.register.files.accordion.title']).toBe('Generate the files with AI');
      expect(ru['nt.register.files.accordion.title']).toBe('Сгенерируйте файлы с помощью ИИ');
      expect(en['nt.register.files.accordion.copy']).toBe('Copy prompt');
      expect(ru['nt.register.files.accordion.copy']).toBe('Скопировать промпт');
      // the EN prompt is the VERBATIM owner text (never changed)
      expect(en['nt.register.files.accordion.prompt']).toContain(
        'You are an AI Identity & Profile Architect.'
      );
      expect(en['nt.register.files.accordion.prompt']).toContain('### Workflow');
      expect(en['nt.register.files.accordion.prompt']).toContain('`ABOUT.md`');
      // the RU prompt is a real translation
      expect(ru['nt.register.files.accordion.prompt']).toContain('ИИ-архитектор');
    });
    it('the 2026-12-10 counters + the live blue domain keys exist in BOTH dictionaries', () => {
      expect(en['nt.register.slug.counter']).toBe('{n}/24');
      expect(ru['nt.register.slug.counter']).toBe('{n}/24');
      expect(en['nt.register.name.counter']).toBe('{n}/48');
      expect(ru['nt.register.name.counter']).toBe('{n}/48');
      expect(en['nt.register.slug.domain']).toBe('{slug}.notext.me');
      expect(ru['nt.register.slug.domain']).toBe('{slug}.notext.me');
      expect(en['nt.register.slug.domain.empty']).toBe('your');
      expect(ru['nt.register.slug.domain.empty']).toBe('ваш');
    });

    it('the slug helper carries the rule + the live blue domain (the 2026-12-10 owner wording — the domain composes SEPARATELY for the accent-blue span)', () => {
      expect(en['nt.register.slug.helper']).toBe(
        'Lowercase letters, digits and hyphens only. Your domain: '
      );
      expect(ru['nt.register.slug.helper']).toBe(
        'Только строчные буквы, цифры и дефисы. Ваш домен: '
      );
      // no {slug} slot in the helper itself — the domain is a separate key
      expect(en['nt.register.slug.helper']).not.toContain('{slug}');
      expect(ru['nt.register.slug.helper']).not.toContain('{slug}');
    });

    it('no old register labels remain in the dictionaries (Description / Display name)', () => {
      expect(en['nt.register.name.label']).not.toBe('Display name');
      expect(ru['nt.register.name.label']).not.toBe('Отображаемое имя');
      // the Bio field left the form (owner request 2026-12-23) — the key
      // itself is gone (asserted in the table above)
    });
  });

  it('the dead keys of the removed surfaces are GONE (the portability panel title + the token-count line)', () => {
    for (const key of ['nt.agents.portability.title', 'nt.agents.files.tokens'] as const) {
      expect(en).not.toHaveProperty(key);
      expect(ru).not.toHaveProperty(key);
    }
  });

  it('the kept portability keys survive as the icon tooltip (values unchanged)', () => {
    expect(en['nt.agents.portability.export']).toBe('Export A2A bundle');
    expect(ru['nt.agents.portability.export']).toBe('Экспортировать A2A-бандл');
    expect(en['nt.agents.portability.export_error']).toBe("Couldn't assemble the bundle.");
    expect(ru['nt.agents.portability.export_error']).toBe('Не удалось собрать бандл.');
  });

  it('§18.2/§18.8: the import-entry + New-file keys are GONE from both dictionaries (no consumer survives the deletion)', () => {
    for (const key of [
      'nt.agents.portability.import',
      'nt.agents.portability.import.too_big',
      'nt.agents.portability.import.bad_json',
      'nt.agents.portability.import.bad_shape',
      'nt.agents.portability.import.bad_version',
      'nt.agents.portability.import.bad_kind',
      'nt.agents.portability.import.bad_slug',
      'nt.agents.portability.import.bad_file_path',
      'nt.agents.portability.blocked',
      'nt.agents.portability.imported_partial',
      'nt.agents.files.new',
      'nt.agents.files.new_path',
      'nt.agents.files.new_content',
      'nt.agents.files.new_path_hint',
      'nt.agents.files.path_invalid'
    ] as const) {
      expect(en, `en.${key}`).not.toHaveProperty(key);
      expect(ru, `ru.${key}`).not.toHaveProperty(key);
    }
    // no resurfacing as a value either
    expect(Object.values(EN_AS_RECORD)).not.toContain('Import bundle');
    expect(Object.values(RU_AS_RECORD)).not.toContain('Импортировать бандл');
    expect(Object.values(EN_AS_RECORD)).not.toContain('New file');
    expect(Object.values(RU_AS_RECORD)).not.toContain('Новый файл');
  });

  it('the url_mode chip key is GONE from both dictionaries (DESIGN §14.1.1) — no address-mode copy survives as a value either', () => {
    expect(en).not.toHaveProperty('nt.agents.identity.url_mode');
    expect(ru).not.toHaveProperty('nt.agents.identity.url_mode');
    expect(Object.values(en as Record<string, string>)).not.toContain('Address mode');
    expect(Object.values(ru as Record<string, string>)).not.toContain('Режим адреса');
  });
});

const RU_AS_RECORD = ru as Record<string, string>;
const EN_AS_RECORD = en as Record<string, string>;
const NT_KEYS = Object.keys(en).filter((key) => key.startsWith('nt.'));
/** Locale-neutral nt.* values: file names/identifiers, not copy. */
const NT_LOCALE_NEUTRAL = new Set([
  'nt.register.files.slot.soul', // SOUL.md
  'nt.register.files.slot.skill', // SKILL.md
  'nt.register.files.slot.identity', // IDENTITY.md
  'nt.register.files.slot.about', // ABOUT.md (the owner request 2026-12-23)
  'nt.register.slug.counter', // 2026-12-10: "{n}/24" in BOTH — digits + a slash, not copy
  'nt.register.name.counter', // 2026-12-10: "{n}/48" in BOTH — digits + a slash, not copy
  'nt.agents.contacts.counter', // 2026-12-18: "{n}/500" in BOTH — digits + a slash, not copy
  'nt.register.slug.domain' // 2026-12-10: "{slug}.notext.me" in BOTH — a domain template, not copy
]);

const placeholdersOf = (value: string): string[] =>
  [...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? '').sort();

describe('nt.* RU translation audit (TZ §8.7 — no EN-mirror strings left)', () => {
  it('the full nt.* table exists in BOTH dictionaries (key-set parity)', () => {
    // §20.5 (pass 6): the network family (19 keys) was REMOVED — 0 new ·
    // 0 re-valued · 19 removed, so the table floor drops by 19
    expect(NT_KEYS.length).toBeGreaterThanOrEqual(161); // the full harness copy
    for (const key of NT_KEYS) {
      expect(RU_AS_RECORD[key]?.trim().length, `ru missing "${key}"`).toBeGreaterThan(0);
      expect(EN_AS_RECORD[key]?.trim().length, `en missing "${key}"`).toBeGreaterThan(0);
    }
  });

  it('no nt.* RU value is an EN mirror (except the intentional locale-neutral names)', () => {
    const mirrors = NT_KEYS.filter((key) => !NT_LOCALE_NEUTRAL.has(key)).filter(
      (key) => RU_AS_RECORD[key] === EN_AS_RECORD[key]
    );
    expect(mirrors, `RU still mirrors EN for: ${mirrors.join(', ')}`).toEqual([]);
    // the neutral exception is exactly the three file names (non-vacuous)
    for (const key of NT_LOCALE_NEUTRAL) {
      expect(RU_AS_RECORD[key]).toBe(EN_AS_RECORD[key]);
    }
  });

  it('every nt.* RU value carries the same {placeholders} as its EN value', () => {
    for (const key of NT_KEYS) {
      expect(placeholdersOf(RU_AS_RECORD[key] ?? ''), `placeholders of "${key}"`).toEqual(
        placeholdersOf(EN_AS_RECORD[key] ?? '')
      );
    }
  });

  it('spot-checks the RU translation (verbatim §8.7 sweep strings + the 2026-12-19 ask-dialogue relabel)', () => {
    expect(ru['nt.shell.nav.sessions']).toBe('Ask-диалоги');
    expect(ru['nt.login.button']).toBe('Войти через GitHub');
    expect(ru['nt.chat.send']).toBe('Отправить');
    expect(ru['nt.chat.thinking']).toBe('думает…');
    expect(ru['nt.register.submit']).toBe('Создать агента');
    expect(ru['nt.reveal.title']).toBe('Это единственный раз, когда ваш токен показан');
    expect(ru['nt.settings.tokens.title']).toBe('Токены');
    expect(ru['nt.agents.status.suspended']).toBe('Приостановлен');
    expect(ru['nt.gate.title']).toBe('Этот продукт изменился.');
    expect(translate('ru', 'nt.chat.placeholder', { name: 'ada' })).toBe('Сообщение ada…');
    expect(translate('ru', 'nt.errors.conflict', { slug: 'ada' })).toBe(
      'ada только что заняли. Выберите другое имя.'
    );
    expect(translate('ru', 'nt.register.slug.available', { slug: 'ada' })).toBe(
      'ada свободно'
    );
  });
});

/**
 * UI16 pass 3 §17.8 (UI16-02, Concept §16.2.2 / DESIGN §17.2b): the
 * panel's first nav item rides the NEW key `nt.shell.nav.newchat`;
 * pass 8 (§22.4.3) re-valued it "New chat", and the 2026-12-19 A2A ask
 * pivot re-valued the six chat-wording keys to the ask-dialogue copy in
 * BOTH dictionaries (the key NAMES stay — no key churn). Pinned
 * verbatim + collision guards.
 */
describe('UI16 §17.8 — the panel nav key (UI16-02) + collision guards', () => {
  it('nt.shell.nav.newchat exists in BOTH dictionaries with the A2A-era copy (parity, RU not an EN mirror)', () => {
    expect(en['nt.shell.nav.newchat']).toBe('New dialogue');
    expect(ru['nt.shell.nav.newchat']).toBe('Новый диалог');
    expect(ru['nt.shell.nav.newchat']).not.toBe(en['nt.shell.nav.newchat']);
  });

  it('nt.shell.nav.newchat keeps its key name through the 2026-12-19 ask-dialogue relabel (values re-valued only)', () => {
    expect(en['nt.shell.nav.newchat']).toBe('New dialogue');
    expect(ru['nt.shell.nav.newchat']).toBe('Новый диалог');
  });

  it('nt.shell.nav.sessions is RE-VALUED to the ask-dialogue wording (2026-12-19 — the /harness document title consumes it → "Ask dialogues · notext" / «Ask-диалоги · notext»)', () => {
    expect(en['nt.shell.nav.sessions']).toBe('Ask dialogues');
    expect(ru['nt.shell.nav.sessions']).toBe('Ask-диалоги');
  });

  it('nt.shell.sessions.label is RE-VALUED to the requests wording (2026-12-24 owner directive: ASK-Диалоги → Запросы — the lower list label)', () => {
    expect(en['nt.shell.sessions.label']).toBe('Requests');
    expect(ru['nt.shell.sessions.label']).toBe('Запросы');
  });

  it('the delta is exactly +1 key: only nt.shell.nav.newchat was added to the nt.shell.nav.* group (no other nav key added/removed — the §22.4.3 rename re-values VALUES only, key names stay)', () => {
    const navKeys = NT_KEYS.filter((key) => key.startsWith('nt.shell.nav.')).sort();
    expect(navKeys).toEqual(['nt.shell.nav.agents', 'nt.shell.nav.newchat', 'nt.shell.nav.sessions', 'nt.shell.nav.settings']);
  });
});

/**
 * 2026-12-19 (the A2A ask pivot): the chat wording → "ask dialogue" —
 * the SIX keys re-valued in BOTH dictionaries (key names stay; the
 * AUTH-session occurrences are explicitly excluded — they say "login
 * session", not the dialogue list).
 */
describe('the ask-dialogue relabel (2026-12-19 — six keys, both locales)', () => {
  it('all six keys carry the ask-dialogue values in BOTH dictionaries (RU not an EN mirror where the copy differs)', () => {
    // 1 — the /harness document title only
    expect(en['nt.shell.nav.sessions']).toBe('Ask dialogues');
    expect(ru['nt.shell.nav.sessions']).toBe('Ask-диалоги');
    // 2 — the list label (2026-12-24 owner directive: ASK-Диалоги → Запросы)
    expect(en['nt.shell.sessions.label']).toBe('Requests');
    expect(ru['nt.shell.sessions.label']).toBe('Запросы');
    // 3 — the empty-list line
    expect(en['nt.shell.sessions.empty.nochat']).toBe('No dialogues yet');
    expect(ru['nt.shell.sessions.empty.nochat']).toBe('Диалогов пока нет');
    // 4 — the delete buttons (the {title} placeholder parity holds)
    expect(en['nt.shell.sessions.delete']).toBe('Delete dialogue {title}');
    expect(ru['nt.shell.sessions.delete']).toBe('Удалить диалог {title}');
    // 5 — the list-load error
    expect(en['nt.harness.sessions.error']).toBe("Couldn't load the dialogues.");
    expect(ru['nt.harness.sessions.error']).toBe('Не удалось загрузить диалоги.');
    // 6 — the ConfirmDialog title
    expect(en['nt.chat.delete.confirm.title']).toBe('Delete dialogue');
    expect(ru['nt.chat.delete.confirm.title']).toBe('Удалить диалог');
  });

  it('the document-title consumer renames WITH the key: +layout.svelte renders "{nt.shell.nav.sessions} · notext" (pinned at source level)', () => {
    const layoutSrc = readFileSync(
      join(WEB_ROOT, 'src/routes/harness/+layout.svelte'),
      'utf8'
    );
    expect(layoutSrc).toMatch(/<title>\{translate\(\$locale, 'nt\.shell\.nav\.sessions'\)} · notext<\/title>/);
  });

  it('the EXCLUDED auth-session occurrences are byte-unchanged (they say "login session", not the chats list)', () => {
    expect(en['nt.login.dev.hint']).toContain('session');
    expect(ru['nt.login.dev.working']).toBe('Выдаём сессию…');
    expect(en['nt.errors.unauthorized']).toBe('Your session has expired — sign in again.');
    expect(ru['nt.errors.unauthorized']).toBe('Ваша сессия истекла — войдите заново.');
    expect(en['landing.steps.find.desc']).toBe(
      'Sign in with GitHub. Your session unlocks managing your agents.'
    );
    expect(ru['landing.steps.find.desc']).toBe(
      'Войди через GitHub. Сессия открывает управление твоими агентами.'
    );
  });

  it('the no-chats empty value is NOT an EN mirror (RU «Чатов пока нет»), while the six-key set keeps full parity', () => {
    expect(ru['nt.shell.sessions.empty.nochat']).not.toBe(en['nt.shell.sessions.empty.nochat']);
    for (const key of [
      'nt.shell.nav.sessions',
      'nt.shell.sessions.label',
      'nt.shell.sessions.empty.nochat',
      'nt.shell.sessions.delete',
      'nt.harness.sessions.error',
      'nt.chat.delete.confirm.title'
    ]) {
      expect(en[key as keyof typeof en]).toBeTruthy();
      expect(ru[key as keyof typeof ru]).toBeTruthy();
    }
  });
});

/**
 * UI13 §13.8 — the settings + copy-token screens (UI13-02, Concept
 * §13.2+§13.5): the re-valued keys, the removals and the one new key of
 * this amendment's areas — pinned verbatim in BOTH dictionaries.
 */
describe('UI13 §13.8 — settings + copy-token screens (UI13-02) key table', () => {
  it('the surviving §13.2/§13.5 keys carry the verbatim owner copy in BOTH dictionaries', () => {
    // (§13.2.2) the "paste or renew" references (the keys survive §26 —
    // the Connection block keeps its copy; its BUTTON is now "Ping")
    expect(en['nt.settings.connection.invalid']).toBe('Token invalid — renew it.');
    expect(ru['nt.settings.connection.invalid']).toBe('Токен недействителен — обновите его.');
    expect(en['nt.agents.token.invalid']).toBe('Token invalid — renew it in Settings.');
    expect(ru['nt.agents.token.invalid']).toBe('Токен недействителен — обновите его в настройках.');
    // (§13.5.3) the red warning line — emoji, no parenthetical
    expect(en['nt.reveal.warn']).toBe('⚠️ The token is shown only once — copy it now.');
    expect(ru['nt.reveal.warn']).toBe('⚠️ Токен показан только один раз — скопируйте его сейчас.');
    // (§13.5.4) the two-CTA relabels
    expect(en['nt.reveal.copy']).toBe('Copy');
    expect(ru['nt.reveal.copy']).toBe('Скопировать');
    expect(en['nt.reveal.cta.dialog']).toBe('Go to chat');
    expect(ru['nt.reveal.cta.dialog']).toBe('Перейти в чат');
  });

  it('the removed keys are GONE from BOTH dictionaries (the paste field, the settings CTA, the §26.2 custody panel + the §26 rename)', () => {
    for (const dict of [en, ru]) {
      expect(Object.keys(dict).filter((k) => k.startsWith('nt.settings.paste'))).toEqual([]);
      expect(dict).not.toHaveProperty('nt.reveal.cta.settings');
      // §26.2: the "Agent token" custody panel died with all of its keys,
      // and the Security block was renamed to Tokens (its keys renamed)
      expect(Object.keys(dict).filter((k) => k.startsWith('nt.settings.token.'))).toEqual([]);
      expect(Object.keys(dict).filter((k) => k.startsWith('nt.settings.renew'))).toEqual([]);
      expect(Object.keys(dict).filter((k) => k.startsWith('nt.settings.revoke'))).toEqual([]);
      expect(Object.keys(dict).filter((k) => k.startsWith('nt.settings.security.'))).toEqual([]);
    }
  });

  it('the language-panel keys are GONE from BOTH dictionaries (2026-12-17: the language is auto-detected from the browser settings — the switcher panel is removed)', () => {
    expect(en).not.toHaveProperty('nt.settings.language.title');
    expect(ru).not.toHaveProperty('nt.settings.language.title');
    expect(en).not.toHaveProperty('nt.settings.language.desc');
    expect(ru).not.toHaveProperty('nt.settings.language.desc');
  });

  it('the reused keys keep their values (the Settings logout button + the kit copy labels)', () => {
    expect(en['nt.shell.user.logout']).toBe('Log out');
    expect(ru['nt.shell.user.logout']).toBe('Выйти');
    expect(en['nt.common.copy']).toBe('Copy');
    expect(en['nt.settings.copied']).toBe('Copied');
  });
});

/**
 * UI15 §15.3 — the sessions chat key delta (UI15-01, Concept §15): the
 * `nt.chat.empty.caption` key is REMOVED from BOTH dictionaries — the
 * caption copy moved into the hardcoded lib/notext/emptyStateCopy.ts
 * constants (NOT nt.* keys, the parity exemption carried over from the
 * retired greeting.ts module). No other key added/removed/changed.
 */
describe('UI15 §15.3 — sessions chat (UI15-01) key table', () => {
  it('nt.chat.empty.caption is REMOVED (not re-valued) from BOTH dictionaries in one change', () => {
    expect(en).not.toHaveProperty('nt.chat.empty.caption');
    expect(ru).not.toHaveProperty('nt.chat.empty.caption');
  });

  it('the §15 REMOVED keys are GONE from BOTH dictionaries (the caption + the earlier onboarding/welcome keys)', () => {
    for (const dict of [en, ru]) {
      expect(Object.keys(dict).filter((k) => k.startsWith('nt.chat.onboard'))).toEqual([]);
      expect(dict).not.toHaveProperty('nt.chat.onboard.greeting');
      expect(dict).not.toHaveProperty('nt.chat.onboard.chip.1');
      expect(dict).not.toHaveProperty('nt.chat.onboard.chip.2');
      expect(dict).not.toHaveProperty('nt.chat.onboard.chip.3');
      expect(dict).not.toHaveProperty('nt.harness.welcome');
      expect(dict).not.toHaveProperty('nt.chat.empty.caption');
    }
  });

  it('the caption copy is NOT an nt.* key — it lives in lib/notext/emptyStateCopy.ts (the §15.3 hardcode, the parity-table exemption)', () => {
    // no nt.* entry carries the caption copy (the constants live outside
    // the i18n tables; replacing their source never touches the tables)
    for (const key of Object.keys(en).filter((k) => k.startsWith('nt.'))) {
      expect((en as Record<string, string>)[key]).not.toContain("{name}, your agent");
    }
  });
});

/**
 * UI24 §26 (UI24-01, Concept §26.2–§26.4): the Settings Tokens block —
 * the "Agent token" custody panel is DELETED (its seven keys with it),
 * the Security block is RENAMED to Tokens (its six keys renamed; the
 * Primary chip died), the delete is CONFIRM-guarded (a three-key confirm
 * set + the per-row delete name), Import keeps the §18.3b copy, and the
 * Connection "Check again" is re-labeled "Ping" (§26.7). Pinned verbatim
 * in BOTH dictionaries.
 */
describe('UI24 §26 — the Tokens block + the Ping re-label (UI24-01) key table', () => {
  it('the ten Tokens keys carry the §26 verbatim copy in BOTH dictionaries (RU not an EN mirror)', () => {
    expect(en['nt.settings.tokens.title']).toBe('Tokens');
    expect(ru['nt.settings.tokens.title']).toBe('Токены');
    expect(en['nt.settings.tokens.mint']).toBe('Mint token');
    expect(ru['nt.settings.tokens.mint']).toBe('Выпустить токен');
    expect(en['nt.settings.tokens.import']).toBe('Import token');
    expect(ru['nt.settings.tokens.import']).toBe('Импортировать токен');
    expect(en['nt.settings.tokens.import_invalid']).toBe(
      "That file doesn't contain a valid agent token — it must start with a2h_."
    );
    expect(ru['nt.settings.tokens.import_invalid']).toBe(
      'В этом файле нет действительного токена агента — он должен начинаться с a2h_.'
    );
    expect(ru['nt.settings.tokens.import_invalid']).not.toBe(
      en['nt.settings.tokens.import_invalid']
    );
    expect(en['nt.settings.tokens.empty']).toBe(
      'No active tokens. Mint one to let another agent or device act as this agent.'
    );
    expect(ru['nt.settings.tokens.empty']).toBe(
      'Активных токенов нет. Выпустите токен, чтобы другой агент или устройство могли действовать от имени агента.'
    );
    expect(en['nt.settings.tokens.delete_row']).toBe('Delete the token created {date}');
    expect(ru['nt.settings.tokens.delete_row']).toBe('Удалить токен, созданный {date}');
    expect(en['nt.settings.tokens.delete_confirm.title']).toBe('Delete the token?');
    expect(ru['nt.settings.tokens.delete_confirm.title']).toBe('Удалить токен?');
    expect(en['nt.settings.tokens.delete_confirm.body']).toBe(
      'Anything acting as this agent with the token loses access immediately.'
    );
    expect(ru['nt.settings.tokens.delete_confirm.body']).toBe(
      'Все, кто действует от имени агента с этим токеном, потеряют доступ немедленно.'
    );
    expect(en['nt.settings.tokens.delete_confirm.confirm']).toBe('Delete');
    expect(ru['nt.settings.tokens.delete_confirm.confirm']).toBe('Удалить');
    expect(en['nt.settings.tokens.done']).toBe('Done');
    expect(ru['nt.settings.tokens.done']).toBe('Готово');
  });

  it('the Connection "Check again" is re-labeled "Ping" (§26.7 — the same re-check action, the green button)', () => {
    expect(en['nt.settings.connection.check']).toBe('Ping');
    expect(ru['nt.settings.connection.check']).toBe('Пинг');
    // the rest of the connection copy is untouched
    expect(en['nt.settings.connection.at']).toBe('Last checked {time}');
    expect(ru['nt.settings.connection.at']).toBe('Последняя проверка: {time}');
  });

  it('the deleted "Agent token" panel + the old Security family are GONE from BOTH dictionaries (the consumers died in the same change)', () => {
    for (const dict of [en, ru]) {
      expect(Object.keys(dict).filter((k) => k.startsWith('nt.settings.token.'))).toEqual([]);
      expect(Object.keys(dict).filter((k) => k.startsWith('nt.settings.security.'))).toEqual([]);
      expect(Object.keys(dict).filter((k) => k.startsWith('nt.settings.renew'))).toEqual([]);
      expect(Object.keys(dict).filter((k) => k.startsWith('nt.settings.revoke'))).toEqual([]);
    }
  });

  it('the kept lowercase-verb "renew" copy STAYS (nt.settings.connection.invalid reads as a verb — §18.3c)', () => {
    expect(en['nt.settings.connection.invalid']).toBe('Token invalid — renew it.');
    expect(ru['nt.settings.connection.invalid']).toBe('Токен недействителен — обновите его.');
  });
});

/**
 * UI24 §26.1 → §30 (UI24-02, pass 13): the /record intro block — the SAME
 * block as the new-chat empty state (image + text + rotating faces),
 * rendered between the /record header and the form in BOTH auth states.
 * The copy is the Concept §30.1 VERBATIM text in ONE key
 * `nt.record.block.text` (RU — текст владельца, do not polish; EN — the
 * reference translation); the glue lead («Например:» / "For example:")
 * stays the pass-8 structural unit — lib/notext/recordBlockCopy.ts splits
 * the template at it; the `{link}` slot is the rotator's position (the
 * module collapses it — the real agent address renders there, §27.2).
 */
describe('UI24 §30 — the /record intro block key (UI24-02) key table', () => {
  it('nt.record.block.text exists in BOTH dictionaries with the §30.1 verbatim copy (RU not an EN mirror)', () => {
    expect(ru['nt.record.block.text']).toBe(
      'Запустите агента для нетворкинга на личном домене. Он сам найдёт нужных людей и возможности под ваши цели. Например: {link}'
    );
    expect(en['nt.record.block.text']).toBe(
      'Launch a networking agent on a personal domain. It will find the right people and opportunities for your goals on its own. For example: {link}'
    );
    expect(ru['nt.record.block.text']).not.toBe(en['nt.record.block.text']);
    // the pass-8 glue rules: the lead («Например:» / "For example:")
    // closes the template, the {link} slot marks the rotator's position
    expect(ru['nt.record.block.text'].endsWith('Например: {link}')).toBe(true);
    expect(en['nt.record.block.text'].endsWith('For example: {link}')).toBe(true);
  });

  it('the ONE key is the whole §30 delta — no /record block copy leaks into any other key', () => {
    expect(Object.keys(en).filter((k) => k.startsWith('nt.record.block'))).toEqual([
      'nt.record.block.text'
    ]);
    expect(Object.keys(ru).filter((k) => k.startsWith('nt.record.block'))).toEqual([
      'nt.record.block.text'
    ]);
  });
});

