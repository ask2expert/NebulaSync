/**
 * Generates a unique ID.
 * Uses crypto.randomUUID() if available (RN 0.70+ with polyfill),
 * otherwise falls back to a timestamp + random string.
 */
export function generateId(prefix = ''): string {
  try {
    // Works after react-native-get-random-values polyfill
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return prefix ? `${prefix}_${crypto.randomUUID()}` : crypto.randomUUID();
    }
  } catch {}
  // Fallback: timestamp + random
  const rand = Math.random().toString(36).substring(2, 11);
  const ts = Date.now().toString(36);
  const id = `${ts}-${rand}`;
  return prefix ? `${prefix}_${id}` : id;
}
