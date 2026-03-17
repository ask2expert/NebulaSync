export interface UserCredits {
  balanceSeconds: number;
  totalPurchasedSeconds: number;
  totalUsedSeconds: number;
  freeCreditsGranted: boolean;
  lastTopUpAt?: number;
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

export interface PaymentRecord {
  id: string;
  userId: string;
  packageId: string;
  packageLabel: string;
  creditsAdded: number;
  amountUsd: number;
  stripeSessionId: string;
  createdAt: number;
  status: 'pending' | 'completed' | 'failed';
}

export interface CallSession {
  id: string;
  userId: string;
  status: 'idle' | 'connecting' | 'ringing' | 'active' | 'ended' | 'error';
  startedAt?: number;
  endedAt?: number;
  durationSeconds?: number;
  scenarioTitle?: string;
  difficulty?: string;
  transcript?: Array<{ role: 'user' | 'assistant'; text: string; timestamp: number }>;
  feedback?: {
    overallScore: number;
    summary: string;
    strengths: string[];
    improvements: string[];
    metrics: Array<{ label: string; score: number; insight: string }>;
  };
}

export interface AdminStats {
  totalUsers: number;
  totalRevenue: number;
  totalCalls: number;
  callsToday: number;
  activeUsersToday: number;
  newUsersThisWeek: number;
}
