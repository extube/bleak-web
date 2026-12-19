/**
 * The /record form draft custody (DESIGN §18.6b — owner §17.6.2): the
 * registration form's state survives the GitHub sign-in round-trip AND any
 * navigation away. One localStorage key: `notext.registerDraft`, the shape
 * `{ slug, name, description, contacts?, files }` where each persona-file
 * slot persists its `content` STRING (PickedPersonaFile is fully serializable;
 * the TZ §8.3 "files die with the page" constraint is SUPERSEDED by owner
 * §17.6.2 — recorded in registration.ts's header).
 *
 * Custody: this module is the ONLY writer of the key (the storage-inventory
 * rule — the sweep test's writer set includes it). Best-effort: a quota /
 * write failure drops the update silently and never blocks the form. Reads
 * validate minimally (strings / known slot keys); a malformed payload is
 * ignored (→ null).
 */
import type { PersonaSlotPath } from './registration';
import { CONTACT_MAX_CHARS, CONTACT_MAX_ITEMS } from './registration';

export const REGISTER_DRAFT_KEY = 'notext.registerDraft';

/** The known persona slots (the FILE_SLOTS paths — the slot key IS the
 * path; restoring derives `kind` from FILE_SLOTS, the page's authority). */
const DRAFT_SLOTS: readonly PersonaSlotPath[] = ['SOUL.md', 'SKILL.md', 'IDENTITY.md'];

/** One picked persona-file slot's persisted slice (the content string
 * rides along — that is the whole point of the draft, §18.6b). */
export interface RegisterDraftFile {
  content: string;
  fileName: string;
  size: number;
}

/** The draft shape (DESIGN §18.6b, §25.2 — the page's serializable form
 * state). `contacts` is the §25.2 addition: optional, ≤10 strings of ≤64
 * chars, LENIENT read (a malformed field is ignored — the other fields
 * still restore). */
export interface RegisterDraft {
  slug: string;
  name: string;
  description: string;
  /** §25.2: the contacts rows (raw UI rows, blanks included). */
  contacts?: string[];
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

/** §25.2: the contacts rows — LENIENT read: absent → undefined; present but
 * malformed (non-array / non-string entries) → the string entries kept, the
 * rest dropped; capped at 10 rows × 64 chars. */
function readContacts(value: unknown): string[] | undefined {
  if (value === undefined || value === null) return undefined;
  if (!Array.isArray(value)) return undefined;
  return value
    .filter((row): row is string => typeof row === 'string')
    .map((row) => row.slice(0, CONTACT_MAX_CHARS))
    .slice(0, CONTACT_MAX_ITEMS);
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
      typeof object.description !== 'string' ||
      object.files === null ||
      typeof object.files !== 'object' ||
      Array.isArray(object.files)
    ) {
      return null;
    }
    const files: Record<PersonaSlotPath, RegisterDraftFile | null> = {
      'SOUL.md': null,
      'SKILL.md': null,
      'IDENTITY.md': null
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
      description: object.description,
      contacts: readContacts(object.contacts),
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
