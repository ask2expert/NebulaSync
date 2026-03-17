// ─── Auth ───────────────────────────────────────────────────────────────────
export interface User {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  createdAt: string;
  totalCalls?: number;
  totalMinutes?: number;
  fcmToken?: string;
}

// ─── Scenario ────────────────────────────────────────────────────────────────
export type ScenarioCategory =
  | 'job_interview'
  | 'negotiation'
  | 'dating'
  | 'customer_support'
  | 'custom';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export type CallGoal =
  | 'practice_confidence'
  | 'improve_clarity'
  | 'handle_objections'
  | 'build_rapport'
  | 'free_flow';

export interface ScenarioConfig {
  id: string;
  category: ScenarioCategory;
  title: string;
  description: string;
  icon: string;
  color: string;
  defaultPrompt: string;
  suggestedGoals: CallGoal[];
}

export interface CallSettings {
  scenario: ScenarioConfig;
  customPrompt?: string;
  goals: CallGoal[];
  difficulty: DifficultyLevel;
  aiPersonaName?: string;
  userDisplayName?: string;
  freeFlow: boolean;
  maxDurationMinutes: number;
  voiceId?: string;
  language: string;
  /** Injected before the call starts — a summary of past sessions with this
   *  scenario so the AI can reference prior conversations and track growth. */
  previousContext?: string;
}

// ─── Call / Session ──────────────────────────────────────────────────────────
export type CallStatus =
  | 'idle'
  | 'connecting'
  | 'ringing'
  | 'active'
  | 'ended'
  | 'error';

export interface TranscriptEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  audioUrl?: string;
}

export interface CallSession {
  id: string;
  userId: string;
  settings: CallSettings;
  status: CallStatus;
  startedAt?: number;
  endedAt?: number;
  durationSeconds?: number;
  transcript: TranscriptEntry[];
  feedback?: CallFeedback;
}

// ─── Feedback ────────────────────────────────────────────────────────────────
export interface FeedbackMetric {
  label: string;
  score: number;
  insight: string;
}

export interface CallFeedback {
  overallScore: number;
  summary: string;
  strengths: string[];
  improvements: string[];
  metrics: FeedbackMetric[];
  goalsAchieved: CallGoal[];
  suggestedNextScenario?: string;
  generatedAt: number;
}

// ─── Navigation ───────────────────────────────────────────────────────────────
export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
};

export type AuthStackParamList = {
  Consent: undefined;        // first-launch consent gate
  Onboarding: undefined;
  Login: undefined;
  Signup: undefined;
  PrivacyPolicy: undefined;  // accessible from Consent + Signup
  Terms: undefined;          // accessible from Consent + Signup
};

export type MainTabParamList = {
  Scenarios: undefined;
  History: undefined;
  Profile: undefined;
};

export type MainStackParamList = {
  MainTabs: undefined;
  ScenarioDetail: { scenario: ScenarioConfig };
  CallSetup: { scenario: ScenarioConfig; quickStart?: boolean };
  Call: { sessionId: string; settings: CallSettings };
  CallSummary: { sessionId: string };
  PrivacyPolicy: undefined;  // accessible from Profile
  Terms: undefined;          // accessible from Profile
  Credits: undefined;
  Settings: undefined;
  PaymentSuccess: { sessionId: string };
};

// ─── API ─────────────────────────────────────────────────────────────────────
export interface RealtimeClientEvent {
  type: string;
  [key: string]: unknown;
}

export interface RealtimeServerEvent {
  type: string;
  event_id?: string;
  [key: string]: unknown;
}

export interface AIVoiceConfig {
  provider: 'openai' | 'elevenlabs';
  voiceId: string;
  model?: string;
  speed?: number;
}

// ─── Credits / Minutes ───────────────────────────────────────────────────────
export interface UserCredits {
  balanceSeconds: number;       // remaining call seconds
  totalPurchasedSeconds: number;
  totalUsedSeconds: number;
  freeCreditsGranted: boolean;
  lastTopUpAt?: number;
}

export interface CreditPackage {
  id: string;
  label: string;
  badge?: string;              // e.g. "Most Popular"
  minutes: number;
  seconds: number;
  priceUsd: number;
  stripePriceId: string;       // replace with real Stripe price IDs
  color: string;
}

export interface PaymentRecord {
  id: string;
  userId: string;
  packageId: string;
  packageLabel: string;
  creditsAdded: number;        // seconds
  amountUsd: number;
  stripeSessionId: string;
  createdAt: number;
  status: 'pending' | 'completed' | 'failed';
}

export interface ScheduledCall {
  id: string;
  userId: string;
  settings: CallSettings;
  scheduledAt: number;        // Unix timestamp ms
  notifyBefore: number;       // minutes before
  status: 'pending' | 'notified' | 'completed' | 'cancelled';
  createdAt: number;
  fcmToken?: string;
}

export interface AdminUser {
  uid: string;
  email: string;
  displayName: string;
  credits: UserCredits;
  totalCalls: number;
  totalMinutesUsed: number;
  joinedAt: number;
  lastActiveAt?: number;
  isSuspended?: boolean;
  isAdmin?: boolean;
}
