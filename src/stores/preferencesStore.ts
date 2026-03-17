/**
 * User preferences store — persisted to AsyncStorage.
 * Controls AI voice, coaching style, notifications, and display options.
 */
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@rolecall_prefs_v1';

// ─── Types ───────────────────────────────────────────────────────────────────
export type AIVoice = 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer';
export type CoachingStyle = 'encouraging' | 'neutral' | 'critical';
export type DefaultDifficulty = 'beginner' | 'intermediate' | 'advanced';
export type SessionLength = 5 | 10 | 15 | 20 | 30;

export interface UserPreferences {
  // AI behaviour
  aiVoice: AIVoice;
  coachingStyle: CoachingStyle;
  defaultDifficulty: DefaultDifficulty;
  defaultSessionLength: SessionLength;       // minutes
  aiSpeechSpeed: number;                     // 0.8 – 1.2
  showTranscriptDuringCall: boolean;

  // Notifications
  practiceRemindersEnabled: boolean;
  reminderTime: string;                      // "HH:MM" 24h
  lowBalanceAlertEnabled: boolean;
  sessionSummaryPushEnabled: boolean;

  // Display
  hapticFeedbackEnabled: boolean;
  showScoreAfterCall: boolean;
  autoSaveTranscripts: boolean;

  // Onboarding / first-use flags
  hasCompletedOnboarding: boolean;
  hasMadeFreeCall: boolean;
}

const DEFAULTS: UserPreferences = {
  aiVoice: 'nova',
  coachingStyle: 'encouraging',
  defaultDifficulty: 'intermediate',
  defaultSessionLength: 10,
  aiSpeechSpeed: 1.0,
  showTranscriptDuringCall: false,

  practiceRemindersEnabled: true,
  reminderTime: '09:00',
  lowBalanceAlertEnabled: true,
  sessionSummaryPushEnabled: true,

  hapticFeedbackEnabled: true,
  showScoreAfterCall: true,
  autoSaveTranscripts: true,

  hasCompletedOnboarding: false,
  hasMadeFreeCall: false,
};

// ─── Store ───────────────────────────────────────────────────────────────────
interface PreferencesState {
  prefs: UserPreferences;
  isLoaded: boolean;

  load: () => Promise<void>;
  update: <K extends keyof UserPreferences>(key: K, value: UserPreferences[K]) => Promise<void>;
  reset: () => Promise<void>;
}

export const usePreferencesStore = create<PreferencesState>()(
  immer((set, get) => ({
    prefs: DEFAULTS,
    isLoaded: false,

    load: async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) {
          const saved = JSON.parse(raw) as Partial<UserPreferences>;
          set(s => {
            s.prefs = { ...DEFAULTS, ...saved };
            s.isLoaded = true;
          });
        } else {
          set(s => { s.isLoaded = true; });
        }
      } catch {
        set(s => { s.isLoaded = true; });
      }
    },

    update: async (key, value) => {
      set(s => { (s.prefs as any)[key] = value; });
      try {
        const updated = get().prefs;
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {}
    },

    reset: async () => {
      set(s => { s.prefs = { ...DEFAULTS }; });
      try {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULTS));
      } catch {}
    },
  })),
);

// ─── Human-readable labels ────────────────────────────────────────────────
export const AI_VOICE_LABELS: Record<AIVoice, string> = {
  alloy:   'Alloy (neutral)',
  echo:    'Echo (deep male)',
  fable:   'Fable (British)',
  onyx:    'Onyx (authoritative)',
  nova:    'Nova (friendly female)',
  shimmer: 'Shimmer (warm female)',
};

export const COACHING_STYLE_LABELS: Record<CoachingStyle, { label: string; description: string }> = {
  encouraging: { label: 'Encouraging', description: 'Celebrates effort, gentle suggestions' },
  neutral:     { label: 'Neutral',     description: 'Balanced and objective feedback' },
  critical:    { label: 'Critical',    description: 'Direct and detailed — for tough love' },
};

export const DIFFICULTY_LABELS: Record<DefaultDifficulty, string> = {
  beginner:     'Beginner',
  intermediate: 'Intermediate',
  advanced:     'Advanced',
};

export const SESSION_LENGTH_OPTIONS: SessionLength[] = [5, 10, 15, 20, 30];
