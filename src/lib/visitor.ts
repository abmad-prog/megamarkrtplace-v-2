const VISITOR_KEY_STORAGE = "mega-visitor-id";

function isValidKey(value: string): boolean {
  return /^[A-Za-z0-9-]{8,64}$/u.test(value);
}

/**
 * Stable id for a visitor who is not signed in. It lets the view counter
 * count each visitor once without counting the same person twice.
 *
 * @returns The stored visitor id, or a new one when none exists.
 */
export function getVisitorKey(): string {
  if (typeof window === "undefined") {
    return "";
  }
  const saved = window.localStorage.getItem(VISITOR_KEY_STORAGE);
  if (saved !== null && isValidKey(saved)) {
    return saved;
  }
  const next = crypto.randomUUID();
  const safe = isValidKey(next) ? next : `v-${Date.now().toString(36)}`;
  window.localStorage.setItem(VISITOR_KEY_STORAGE, safe);
  return safe;
}
