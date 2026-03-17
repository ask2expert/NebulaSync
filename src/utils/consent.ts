/**
 * consent.ts
 *
 * Persists the user's consent decision in AsyncStorage.
 * Both App Store (Apple) and Google Play require that users explicitly consent
 * to data collection and microphone use before it happens.
 *
 * Schema stored at CONSENT_KEY:
 *   { accepted: boolean, version: string, timestamp: number }
 *
 * Bump CONSENT_VERSION whenever the Privacy Policy or data practices change
 * significantly — this forces the consent screen to re-appear.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const CONSENT_KEY    = '@roleplayai_consent_v1';
const CONSENT_VERSION = '1.0';   // bump when policy changes

export interface ConsentRecord {
  accepted: boolean;
  version: string;
  timestamp: number;
}

/** Returns true only when the user has explicitly accepted the current version. */
export async function hasValidConsent(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(CONSENT_KEY);
    if (!raw) return false;
    const record: ConsentRecord = JSON.parse(raw);
    return record.accepted && record.version === CONSENT_VERSION;
  } catch {
    return false;
  }
}

/** Call this when the user taps "Accept" on the consent screen. */
export async function saveConsent(accepted: boolean): Promise<void> {
  const record: ConsentRecord = {
    accepted,
    version: CONSENT_VERSION,
    timestamp: Date.now(),
  };
  await AsyncStorage.setItem(CONSENT_KEY, JSON.stringify(record));
}

/** Clears consent — used when the user deletes their account or revokes consent. */
export async function clearConsent(): Promise<void> {
  await AsyncStorage.removeItem(CONSENT_KEY);
}

/** Returns the stored record (or null) — useful for debugging / data requests. */
export async function getConsentRecord(): Promise<ConsentRecord | null> {
  try {
    const raw = await AsyncStorage.getItem(CONSENT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
