/**
 * Clipboard write helpers — the iOS/insecure-context fix (owner bug
 * report 2026-12-08: the copy button did nothing on iPad/iPhone over the
 * LAN smoke URL).
 *
 * The reason: `navigator.clipboard` exists ONLY in a secure context
 * (HTTPS or localhost). Over plain HTTP — e.g. the device smoke at
 * `http://192.168.1.x` — the API is undefined, so a bare
 * `navigator.clipboard.writeText` throws (or cannot even be reached)
 * and a copy button that only knows the API silently does nothing.
 *
 * `execCommandCopy` is the `document.execCommand('copy')` fallback,
 * iOS-hardened. It must run SYNCHRONOUSLY inside the user gesture — the
 * callers invoke it in the no-API branch of their click handler, with NO
 * await before it (an awaited detour drops the gesture context on iOS
 * and the copy silently no-ops). Callers keep their original await
 * structure on the API path — the wrapper-free shape keeps the existing
 * microtask timing pinned by the component tests.
 */

/** The `document.execCommand('copy')` fallback. Returns whether it worked. */
export function execCommandCopy(text: string): boolean {
  if (typeof document === 'undefined' || typeof document.execCommand !== 'function') {
    return false;
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  // A fixed off-screen box that stays RENDERABLE: iOS Safari ignores
  // fully hidden (display:none / opacity:0) fields when copying.
  const style = textarea.style;
  style.position = 'fixed';
  style.top = '0';
  style.left = '0';
  style.width = '1px';
  style.height = '1px';
  style.padding = '0';
  style.border = 'none';
  style.outline = 'none';
  style.boxShadow = 'none';
  style.background = 'transparent';
  style.opacity = '0.01';
  // 16px+: iOS may zoom the page when a focused field's font is smaller.
  style.fontSize = '16px';
  document.body.appendChild(textarea);
  let ok = false;
  try {
    textarea.focus();
    textarea.select();
    // `select()` alone is unreliable on iOS — the range selection is the
    // part iOS honors.
    textarea.setSelectionRange(0, text.length);
    ok = document.execCommand('copy');
  } catch {
    // treat any failure as a no-op — the caller's silent-fail rule
  } finally {
    textarea.remove();
  }
  return ok;
}

/** True when the async Clipboard API is usable in the current context. */
export function hasClipboardApi(): boolean {
  const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
  return clipboard !== undefined && typeof clipboard.writeText === 'function';
}
