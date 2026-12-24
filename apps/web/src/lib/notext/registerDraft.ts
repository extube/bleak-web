/**
 * The /record form draft custody (DESIGN §18.6b — owner §17.6.2): the
 * registration form's state survives the GitHub sign-in round-trip AND any
 * navigation away. One localStorage key: `notext.registerDraft`, the shape
 * `{ slug, name, files }` where each persona-file slot persists its
 * `content` STRING (PickedPersonaFile is fully serializable).
 *
 * The owner request 2026-12-23: the Contacts and Bio fields left the
 * /record form — the draft carries neither `contacts` nor `description`
 * any more (old drafts that still hold those keys are read LENIENTLY: the
 * extra keys are ignored). The contact info rides the OPTIONAL ABOUT.md
 * persona file slot instead (4 known slots now).
 *
 * Custody: this module is the ONLY writer of the key (the storage-inventory
 * rule — the sweep test's writer set includes it). Best-effort: a quota /
 * write failure drops the update silently and never blocks the form. Reads
 * validate minimally (strings / known slot keys); a malformed payload is
 * ignored (→ null).
 */
import type { PersonaSlotPath } from './registration';

export const REGISTER_DRAFT_KEY = 'notext.registerDraft';

/** The known persona slots (the FILE_SLOTS paths — the slot key IS the
 * path; restoring derives `kind` from FILE_SLOTS, the page's authority). */
const DRAFT_SLOTS: readonly PersonaSlotPath[] = [
  'SOUL.md',
  'SKILL.md',
  'IDENTITY.md',
  'ABOUT.md'
];

/** One picked persona-file slot's persisted slice (the content string
 * rides along — that is the whole point of the draft, §18.6b). */
export interface RegisterDraftFile {
  content: string;
  fileName: string;
  size: number;
}

/** The draft shape (DESIGN §18.6b — the page's serializable form state;
 * the Contacts/Bio keys left with the removed fields, owner 2026-12-23). */
export interface RegisterDraft {
  slug: string;
  name: string;
  files: Record<PersonaSlotPath, RegisterDraftFile | null>;
}

/** Persist the draft (EVERY form change — the page's $effect feeds it).
 * Best-effort: storage failures are swallowed, the form is never blocked. */
export function saveRegisterDraft(draft: RegisterDraft): void {
  try {
    localStorage.setItem(REGISTER_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    /* quota / storage unavailable — the form keeps its in-memory state */
  }
}

/** Read the draft back; `null` when absent or malformed (validated
 * minimally: strings at the top level, only known slot keys, file objects
 * shaped `{ content: string, fileName: string, size: number }` or null). */
export function readRegisterDraft(): RegisterDraft | null {
  try {
    const raw = localStorage.getItem(REGISTER_DRAFT_KEY);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const object = parsed as Record<string, unknown>;
    if (
      typeof object.slug !== 'string' ||
      typeof object.name !== 'string' ||
      object.files === null ||
      typeof object.files !== 'object' ||
      Array.isArray(object.files)
    ) {
      return null;
    }
    const files: Record<PersonaSlotPath, RegisterDraftFile | null> = {
      'SOUL.md': null,
      'SKILL.md': null,
      'IDENTITY.md': null,
      'ABOUT.md': null
    };
    for (const [key, value] of Object.entries(object.files as Record<string, unknown>)) {
      if (!DRAFT_SLOTS.includes(key as PersonaSlotPath)) return null; // unknown slot → malformed
      if (value === null) {
        files[key as PersonaSlotPath] = null;
        continue;
      }
      if (typeof value !== 'object' || Array.isArray(value)) return null;
      const file = value as Record<string, unknown>;
      if (
        typeof file.content !== 'string' ||
        typeof file.fileName !== 'string' ||
        typeof file.size !== 'number'
      ) {
        return null;
      }
      files[key as PersonaSlotPath] = {
        content: file.content,
        fileName: file.fileName,
        size: file.size
      };
    }
    return {
      slug: object.slug,
      name: object.name,
      files
    };
  } catch {
    return null; // unreadable / unparseable / storage unavailable
  }
}

/** Clear the draft — ONLY after a successful agent creation (§18.6b:
 * success is the clearing event; no "abandon" control exists). */
export function clearRegisterDraft(): void {
  try {
    localStorage.removeItem(REGISTER_DRAFT_KEY);
  } catch {
    /* storage unavailable — nothing to forget */
  }
}
