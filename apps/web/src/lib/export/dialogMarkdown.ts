/**
 * Dialog Markdown export (DESIGN §4.39.D, TZ15-02) — the PURE string
 * builder behind the summary sheet's Import action: the `.md` skeleton,
 * the filename slug, the 24-hour hh:mm formatter, the transcript MERGE
 * (messages + `Contact` records ordered by `created_at` in one frontend
 * pass — the §10.4.5 contract TZ15-03's bubble work consumes read-only)
 * and the summary-share text (§4.39.C-3).
 *
 * No DOM, no i18n here: structural labels (tier label, the contact-shared
 * marker, the summary-unavailable placeholder) arrive PRE-LOCALIZED by the
 * caller — owner ruling 4 says they follow the CURRENT UI locale, while
 * names, handles and message text stay verbatim data (§4.39.D-5).
 * The Blob/objectURL download mechanics live in the sheet component
 * (§4.39.D-1); this module stays unit-testable without a DOM.
 */
import type { Contact, Message, Summary } from '@bleak/api-client';
import { summaryScoreDisplay } from '#lib/chats/summary';

/** The two chat participants, resolved for the export (§4.39.D-4). */
export interface TranscriptSpeakers {
  /** My address — its lines resolve to `myName`. */
  myAddress: string;
  myName: string;
  counterpartAddress: string;
  counterpartName: string;
}

/**
 * The sheet's Import payload (§4.39.D, TZ15-02) — the transcript snapshot
 * the hosting page owns and passes down as `exportData` (the counterpart
 * side resolves from the sheet's own `user` prop). `contacts` carries the
 * chat's contact shares (today the outgoing pair mark; TZ15-03's incoming
 * poll joins the same array later).
 */
export interface SummarySheetExportData {
  /** The header's `Room:` line (room name, address fallback allowed). */
  roomName: string;
  myAddress: string;
  myName: string;
  /** The header's date line — the chat's `created_at`. */
  chatCreatedAt: string;
  /** Agent messages (oldest-first client contract). */
  messages: readonly Message[];
  /** The chat's contact shares (each its own marked line). */
  contacts: readonly Contact[];
}

export interface DialogMarkdownInput {
  /** The header's `Room:` line (room name, address fallback allowed). */
  roomName: string;
  /** The header's date line — the chat's `created_at` (local YYYY-MM-DD). */
  chatCreatedAt: string;
  /** The participants + transcript speaker resolution. */
  speakers: TranscriptSpeakers;
  /** The held Summary (null → the summary-unavailable placeholder file). */
  summary: Summary | null;
  /** Pre-localized structural labels (§4.39.D-5 — the current UI locale). */
  tierLabel: string;
  noSummaryLabel: string;
  contactSharedLabel: string;
  /** The transcript: agent messages (oldest-first client contract). */
  messages: readonly Message[];
  /** The chat's contact shares (§4.39.D-4: each its own marked line). */
  contacts: readonly Contact[];
}

function timestampAt(iso: string): number {
  const at = Date.parse(iso);
  return Number.isFinite(at) ? at : 0;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** 24-hour local `hh:mm` (§4.39.D-4 — zero-padded, locale-independent). */
export function hhmm(iso: string): string {
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return '00:00';
  return `${pad2(at.getHours())}:${pad2(at.getMinutes())}`;
}

/** Local calendar date as `YYYY-MM-DD` (the header's `Date:` line). */
export function localDateOnly(iso: string): string {
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return '1970-01-01';
  return `${at.getFullYear()}-${pad2(at.getMonth() + 1)}-${pad2(at.getDate())}`;
}

/**
 * §4.39.D-2 slug: lowercase; whitespace runs → `-`; anything outside
 * `a–z0–9-` dropped. An EMPTY result (e.g. a Cyrillic name) falls back to
 * the caller's address fallback.
 */
export function slugifyCounterpart(name: string): string {
  return name
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

/** The export day, local date, as `yyyymmdd` (the filename's tail). */
export function localYyyymmdd(date: Date): string {
  return `${date.getFullYear()}${pad2(date.getMonth() + 1)}${pad2(date.getDate())}`;
}

/**
 * §4.39.D-2: `bleak-dialog-<counterpart-name-or-address>-<yyyymmdd>.md` —
 * the name slugified (address fallback when it slugifies empty), the
 * export day's LOCAL date. `now` injectable for deterministic tests.
 */
export function dialogFilename(
  counterpartName: string,
  fallbackAddress: string,
  now: Date = new Date()
): string {
  const slug = slugifyCounterpart(counterpartName) || fallbackAddress;
  return `bleak-dialog-${slug}-${localYyyymmdd(now)}.md`;
}

/** Speaker resolution via the participants map; unknown → raw address. */
function speakerOf(from: string, speakers: TranscriptSpeakers): string {
  if (from === speakers.myAddress) return speakers.myName;
  if (from === speakers.counterpartAddress) return speakers.counterpartName;
  return from;
}

/**
 * §4.39.D-4 MERGE + ORDER: messages and contact shares become transcript
 * lines (`**speaker** hh:mm — text`; contact lines carry the trailing
 * localized `*(contact shared)*` marker), then sort by `created_at` in ONE
 * pass — a contact bubble slots BETWEEN messages at its timestamp. TZ15-03
 * consumes this same contract read-only (§10.4.5).
 */
export function mergeTranscript(
  messages: readonly Message[],
  contacts: readonly Contact[],
  speakers: TranscriptSpeakers,
  contactSharedLabel: string
): string[] {
  const lines: Array<{ at: number; text: string }> = [];
  for (const message of messages) {
    lines.push({
      at: timestampAt(message.created_at),
      text: `**${speakerOf(message.from, speakers)}** ${hhmm(message.created_at)} — ${message.content}`
    });
  }
  for (const contact of contacts) {
    lines.push({
      at: timestampAt(contact.created_at),
      text: `**${speakerOf(contact.from, speakers)}** ${hhmm(contact.created_at)} — ${contact.content} *(${contactSharedLabel})*`
    });
  }
  return lines.sort((a, b) => a.at - b.at).map((line) => line.text);
}

/**
 * §4.39.C-3 Share text: the summary RESULT (NOT the contact) — the
 * description + the checklist in its `- [x]/[ ]` shape.
 */
export function buildShareText(summary: Pick<Summary, 'description' | 'checkpoints'>): string {
  const lines = [summary.description];
  for (const checkpoint of summary.checkpoints) {
    lines.push(`- [${checkpoint.closed ? 'x' : ' '}] ${checkpoint.label}`);
  }
  return lines.join('\n');
}

/**
 * §4.39.D-3 skeleton, exact order. With NO Summary held the file still
 * downloads: the `Match score:` header line and the Checklist section are
 * summary-dependent (omitted), the Summary section carries the
 * pre-localized unavailable placeholder, and the transcript exports in
 * full (§4.39.K-2).
 */
export function buildDialogMarkdown(input: DialogMarkdownInput): string {
  const { speakers, summary } = input;
  const header: string[] = [
    `# Bleak dialog — ${speakers.counterpartName}`,
    '',
    `- Room: ${input.roomName}`,
    `- Participants: ${speakers.myName} (me), ${speakers.counterpartName}`,
    `- Date: ${localDateOnly(input.chatCreatedAt)}`
  ];
  if (summary !== null) {
    header.push(
      `- Match score: ${summaryScoreDisplay(summary.score)}/100 — ${input.tierLabel}`
    );
  }

  const summarySection: string[] = ['## Summary', '', summary?.description || input.noSummaryLabel];

  const checklistSection: string[] = [];
  if (summary !== null) {
    checklistSection.push('', '## Checklist');
    for (const checkpoint of summary.checkpoints) {
      checklistSection.push(`- [${checkpoint.closed ? 'x' : ' '}] ${checkpoint.label}`);
    }
  }

  const transcript = mergeTranscript(
    input.messages,
    input.contacts,
    speakers,
    input.contactSharedLabel
  );
  const transcriptSection = ['', '## Transcript', '', ...(transcript.length > 0 ? transcript : [''])];

  return [...header, '', ...summarySection, ...checklistSection, ...transcriptSection].join('\n');
}
