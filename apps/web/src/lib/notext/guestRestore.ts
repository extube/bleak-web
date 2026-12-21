/**
 * The guest passkey restore (owner directive 2026-12-21): the
 * /login/restore page's helper. A returning guest logs in EITHER with
 * one typed passkey (the hub's POST /api/auth/passkey) OR by SCANNING
 * the QR they saved at creation — the camera decodes the code and its
 * first valid passkey line is the credential (no typing). No passkey
 * is ever persisted — the decoded value rides the one login request
 * and is dropped.
 */

/** The `xxxx-xxxx-xxxx-xxxx` hex shape (normalized comparison). */
const PASSKEY_RE = /^[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}$/;

/** Extract the FIRST valid passkey line from a decoded QR text (the
 * show-once QR joins the four passkeys with newlines). Accepts the
 * dashed form as-is and the dashless 16-hex form. */
export function firstPasskeyFromQr(text: string): string | null {
  for (const line of text.split(/[\r\n]+/)) {
    const candidate = line.trim().toLowerCase();
    if (PASSKEY_RE.test(candidate)) return candidate;
    const bare = candidate.replace(/[\s-]+/g, '');
    if (/^[0-9a-f]{16}$/.test(bare)) {
      return `${bare.slice(0, 4)}-${bare.slice(4, 8)}-${bare.slice(8, 12)}-${bare.slice(12, 16)}`;
    }
  }
  return null;
}
