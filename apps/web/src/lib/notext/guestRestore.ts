/**
 * The guest passkey restore (owner directive 2026-12-21): the
 * /login/restore page's helpers. A returning guest logs in EITHER with
 * one typed passkey (the hub's POST /api/auth/passkey) OR by decoding
 * the QR screenshot they saved at creation — the QR carries all four
 * passkeys newline-joined, and ANY single passkey logs in, so the
 * decoded text's first valid line is the credential. No passkey is
 * ever persisted — the decoded value rides the one login request and
 * is dropped.
 */
import jsQR from 'jsqr';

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

/** Decode ONE QR code from an image file (the user's screenshot): the
 * browser-only path — the file is drawn into an offscreen canvas and
 * jsQR scans the pixels. Returns the decoded text or null (not a QR /
 * unreadable). */
export async function decodeQrFile(file: File): Promise<string | null> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (ctx === null) return null;
  ctx.drawImage(bitmap, 0, 0);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const code = jsQR(image.data, image.width, image.height);
  return code?.data ?? null;
}
