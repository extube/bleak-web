/**
 * Shared modal behavior for the notext kit (DESIGN §7): focus moves in on
 * open, Tab cycles inside the dialog, Escape signals close, and focus
 * returns to the opener on close. Pure DOM helpers — no fetch, no storage
 * (TZ §I3: no component calls fetch).
 */

const FOCUSABLE = 'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/** Focusable elements inside a container, in DOM order. */
export function focusables(container: ParentNode): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => !el.hasAttribute('disabled')
  );
}

/** Move focus to the first focusable element (after `tick()` on open). */
export function focusFirst(container: ParentNode): void {
  focusables(container)[0]?.focus();
}

/**
 * Tab cycling (the focus trap): wraps Shift+Tab from the first focusable to
 * the last and Tab from the last back to the first. Escape is NOT handled
 * here — each modal wires its own close semantics. Returns true when the
 * event was consumed (preventDefault already applied).
 */
export function cycleTab(event: KeyboardEvent, container: ParentNode): boolean {
  if (event.key !== 'Tab') return false;
  const items = focusables(container);
  if (items.length === 0) return false;
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  if (event.shiftKey && (active === first || !container.contains(active))) {
    event.preventDefault();
    last?.focus();
    return true;
  }
  if (!event.shiftKey && (active === last || !container.contains(active))) {
    event.preventDefault();
    first?.focus();
    return true;
  }
  return false;
}
