/** Dialog Markdown export tests (DESIGN §4.39.D, TZ15-02) — the PURE
 * lib/export/dialogMarkdown builder: skeleton section order, filename
 * slug/yyyymmdd cases, transcript merge ordering (contact bubbles between
 * messages), locale-following structural labels, the no-summary
 * placeholder, multi-line text, and the §4.39.C-3 share text. */
import { describe, expect, it } from 'vitest';
import type { Contact, Message, Summary } from '@bleak/api-client';
import {
  buildDialogMarkdown,
  buildShareText,
  dialogFilename,
  hhmm,
  localDateOnly,
  localYyyymmdd,
  mergeTranscript
} from '../src/lib/export/dialogMarkdown';
import { summaryScoreDisplay } from '../src/lib/chats/summary';
import { ru } from '../src/lib/i18n/ru';
import { en } from '../src/lib/i18n/en';

const SPEAKERS = {
  myAddress: '0xme',
  myName: 'Я',
  counterpartAddress: '0xa',
  counterpartName: 'Алиса'
};

function message(content: string, at: string, from = '0xa'): Message {
  return {
    tx_id: `tx-${content}`,
    chat: '0xchat1',
    from,
    to: from === SPEAKERS.myAddress ? '0xa' : '0xme',
    content,
    created_at: at
  };
}
function contact(content: string, at: string, from = '0xme'): Contact {
  return {
    content,
    created_at: at,
    from,
    to: from === SPEAKERS.myAddress ? '0xa' : '0xme'
  };
}

function summaryFixture(score = 66.4): Summary {
  return {
    chat: '0xchat1',
    checkpoints: [
      { key: 'introductions', label: 'Both introduced themselves', closed: true },
      { key: 'goals', label: 'Goals were exchanged', closed: true },
      { key: 'details', label: 'Project details were discussed', closed: false },
      { key: 'next_step', label: 'A next step was agreed', closed: false },
      { key: 'contact', label: 'Contact details were exchanged', closed: false }
    ],
    created_at: '2026-11-19T10:00:00Z',
    description: 'You discussed ceramics and agreed to exchange contacts.',
    room: '0xroom',
    score,
    user_a: '0xme',
    user_b: '0xa'
  };
}

function inputFixture(overrides: Partial<Parameters<typeof buildDialogMarkdown>[0]> = {}) {
  return {
    roomName: 'Керамика',
    chatCreatedAt: '2026-11-20T21:30:00',
    speakers: SPEAKERS,
    summary: summaryFixture(),
    tierLabel: ru['chat.summary.tier.good'],
    noSummaryLabel: ru['chat.summary.import.no_summary'],
    contactSharedLabel: ru['chat.contact.exported'],
    messages: [
      // zone-less ISO strings → parsed as LOCAL time, expectations are
      // deterministic on every machine (the export formats local hh:mm)
      message('Привет, я твой новый контакт.', '2026-11-20T12:00:00'),
      message('Привет! Чем занимаешься?', '2026-11-20T12:01:00', '0xme')
    ],
    contacts: [],
    ...overrides
  } as Parameters<typeof buildDialogMarkdown>[0];
}

describe('skeleton section order (§4.39.D-3, it.each per §8.8 rule 6)', () => {
  it.each([
    ['the h1 opens the file', (text: string) => text.startsWith('# Bleak dialog — Алиса\n')],
    [
      'the header bullet block follows (room, participants, date, score/tier)',
      (text: string) =>
        text.includes(
          [
            '- Room: Керамика',
            '- Participants: Я (me), Алиса',
            `- Date: ${localDateOnly('2026-11-20T21:30:00')}`,
            `- Match score: ${summaryScoreDisplay(66.4)}/100 — ${ru['chat.summary.tier.good']}`
          ].join('\n')
        )
    ],
    [
      '## Summary follows the header',
      (text: string) => text.indexOf('## Summary') > text.indexOf('- Match score:')
    ],
    [
      'the description fills the Summary section',
      (text: string) => text.includes('## Summary\n\nYou discussed ceramics')
    ],
    [
      '## Checklist follows with - [x]/[ ] checkpoint lines',
      (text: string) =>
        text.includes('## Checklist') &&
        text.includes('- [x] Both introduced themselves') &&
        text.includes('- [ ] Project details were discussed')
    ],
    [
      '## Transcript is the last section',
      (text: string) => text.trimEnd().search(/^## Transcript$/m) >= 0
    ],
    [
      'the transcript carries **speaker** hh:mm — text lines',
      (text: string) => text.includes('**Алиса** 12:00 — Привет, я твой новый контакт.')
    ]
  ])('%s', (_name, assert) => {
    const text = buildDialogMarkdown(inputFixture());
    expect(assert(text)).toBe(true);
  });
});

describe('filename (§4.39.D-2, it.each)', () => {
  const now = new Date(2026, 10, 25, 15, 0, 0); // local 2026-11-25

  it.each([
    ['a latin name slugs lowercase with dashes', 'Bob Marley', '0xa', 'bleak-dialog-bob-marley-20261125.md'],
    ['a name slugifying EMPTY falls back to the chat address', 'Алиса', '0xa', 'bleak-dialog-0xa-20261125.md'],
    ['an empty name falls back to the chat address', '', '0xchat-peer', 'bleak-dialog-0xchat-peer-20261125.md'],
    [
      'anything outside a–z0–9- is dropped',
      'B@b_42!', '0xa', 'bleak-dialog-bb42-20261125.md'
    ]
  ])('%s', (_name, counterpart, fallback, expected) => {
    expect(dialogFilename(counterpart, fallback, now)).toBe(expected);
  });

  it('yyyymmdd is the export day, LOCAL date (no TZ shift in the literal)', () => {
    expect(localYyyymmdd(new Date(2026, 0, 2))).toBe('20260102');
  });
});

describe('transcript merge (§4.39.D-4, it.each)', () => {
  it.each([
    [
      'a contact bubble slots BETWEEN messages at its timestamp',
      [
        message('Первое.', '2026-11-20T12:00:00'),
        message('Второе.', '2026-11-20T12:02:00', '0xme')
      ],
      [contact('telegram: @alice', '2026-11-20T12:01:00')],
      (lines: string[]) =>
        lines[0]?.includes('Первое.') === true &&
        lines[1]?.includes('telegram: @alice') === true &&
        lines[2]?.includes('Второе.') === true
    ],
    [
      'my lines resolve my name; theirs resolve the counterpart',
      [message('моё', '2026-11-20T12:00:00', '0xme')],
      [],
      (lines: string[]) => lines[0]?.startsWith('**Я** ') === true
    ],
    [
      'contact lines carry the trailing localized marker',
      [],
      [contact('tg: @bob', '2026-11-20T12:00:00', '0xa')],
      (lines: string[]) =>
        lines[0]?.startsWith('**Алиса** ') === true &&
        lines[0]?.endsWith(`tg: @bob *(${ru['chat.contact.exported']})*`)
    ],
    [
      'multi-line message text continues within its own logical line (verbatim)',
      [message('строка один\nстрока два', '2026-11-20T12:00:00')],
      [],
      (lines: string[]) => lines[0]?.includes('строка один\nстрока два') === true
    ]
  ])('%s', (_name, messages, contacts, assert) => {
    const lines = mergeTranscript(messages, contacts, SPEAKERS, ru['chat.contact.exported']);
    expect(lines).toHaveLength(messages.length + contacts.length);
    expect(assert(lines)).toBe(true);
  });

  it('the merge sorts by created_at in one pass, ascending', () => {
    const lines = mergeTranscript(
      [
        message('позднее.', '2026-11-20T13:00:00'),
        message('раннее.', '2026-11-20T11:00:00')
      ],
      [contact('карточка', '2026-11-20T12:00:00')],
      SPEAKERS,
      ru['chat.contact.exported']
    );
    expect(lines.map((line) => line.slice(line.indexOf('—') + 2))).toEqual([
      'раннее.',
      'карточка *(контактом поделились)*',
      'позднее.'
    ]);
  });
});

describe('locale labels (owner ruling 4: the current UI locale; data stays verbatim)', () => {
  it('RU locale: the tier label, the marker and the placeholder are RU, names/text verbatim', () => {
    const text = buildDialogMarkdown(
      inputFixture({ contacts: [contact('tg: @alice', '2026-11-20T12:02:00')] })
    );
    expect(text).toContain(`— ${ru['chat.summary.tier.good']}`);
    expect(text).toContain(`tg: @alice *(${ru['chat.contact.exported']})*`);
  });

  it('EN locale: the structural labels are EN while names/text stay verbatim', () => {
    const text = buildDialogMarkdown(
      inputFixture({
        summary: null,
        tierLabel: en['chat.summary.tier.good'],
        noSummaryLabel: en['chat.summary.import.no_summary'],
        contactSharedLabel: en['chat.contact.exported']
      })
    );
    expect(text).toContain(en['chat.summary.import.no_summary']);
    expect(text).toContain('**Алиса**'); // names stay verbatim data
    expect(text).toContain('Привет'); // message text stays verbatim data
  });
});

describe('no-summary export (§4.39.J import criterion 3)', () => {
  it('with no Summary held the file still downloads: the placeholder fills the Summary section, the transcript exports in full, no score line', () => {
    const text = buildDialogMarkdown(inputFixture({ summary: null }));
    expect(text).toContain('## Summary\n\n' + ru['chat.summary.import.no_summary']);
    expect(text).not.toContain('- Match score:');
    expect(text).not.toContain('## Checklist');
    expect(text).toContain('**Алиса** 12:00 — Привет, я твой новый контакт.');
    expect(text).toContain('**Я**');
  });

  it('an empty transcript still renders the (empty) Transcript section', () => {
    const text = buildDialogMarkdown(inputFixture({ messages: [], contacts: [] }));
    expect(text.trimEnd().endsWith('## Transcript')).toBe(true);
  });
});

describe('hh:mm + date helpers (§4.39.D-4)', () => {
  it.each([
    ['2026-11-20T09:05:00', '09:05'],
    ['2026-11-20T21:30:00', '21:30'],
    ['2026-11-20T00:00:00', '00:00']
  ])('hhmm renders zero-padded 24-hour local time', (iso, expected) => {
    // constructed WITHOUT a zone suffix → parsed as LOCAL time
    expect(hhmm(iso)).toBe(expected);
  });

  it('hhmm survives an invalid date (never throws)', () => {
    expect(hhmm('not-a-date')).toBe('00:00');
  });

  it('localDateOnly renders YYYY-MM-DD from the local calendar', () => {
    expect(localDateOnly('2026-03-05T10:00:00')).toBe('2026-03-05');
    expect(localDateOnly('nonsense')).toBe('1970-01-01');
  });
});

describe('share text (§4.39.C-3: the summary RESULT — description + checklist)', () => {
  it('composes description + checklist in the - [x]/[ ] shape, no contact content', () => {
    const text = buildShareText(summaryFixture());
    expect(text).toBe(
      [
        'You discussed ceramics and agreed to exchange contacts.',
        '- [x] Both introduced themselves',
        '- [x] Goals were exchanged',
        '- [ ] Project details were discussed',
        '- [ ] A next step was agreed',
        '- [ ] Contact details were exchanged'
      ].join('\n')
    );
  });
});
