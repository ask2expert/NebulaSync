import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { UserCredits, PaymentRecord } from '@/types';
import { getCreditsBalance, getPaymentHistory, listenToCredits } from '@/api/firebase/creditsService';
import { FREE_CREDITS_SECONDS } from '@/constants/creditPackages';

interface CreditsState {
  credits: UserCredits;
  paymentHistory: PaymentRecord[];
  isLoading: boolean;
  isLoadingHistory: boolean;
  unsubscribe: (() => void) | null;

  loadCredits: (userId: string) => Promise<void>;
  subscribeToCredits: (userId: string) => void;
  unsubscribeCredits: () => void;
  loadPaymentHistory: (userId: string) => Promise<void>;
  setCredits: (credits: UserCredits) => void;
}

const DEFAULT_CREDITS: UserCredits = {
  balanceSeconds: FREE_CREDITS_SECONDS,
  totalPurchasedSeconds: 0,
  totalUsedSeconds: 0,
  freeCreditsGranted: false,
};

export const useCreditsStore = create<CreditsState>()(
  immer((set, get) => ({
    credits: DEFAULT_CREDITS,
    paymentHistory: [],
    isLoading: false,
    isLoadingHistory: false,
    unsubscribe: null,

    loadCredits: async (userId) => {
      set(s => { s.isLoading = true; });
      try {
        const credits = await getCreditsBalance(userId);
        set(s => { s.credits = credits; s.isLoading = false; });
      } catch {
        set(s => { s.isLoading = false; });
      }
    },

    subscribeToCredits: (userId) => {
      get().unsubscribe?.();
      const unsub = listenToCredits(userId, (credits) => {
        set(s => { s.credits = credits; });
      });
      set(s => { s.unsubscribe = unsub; });
    },

    unsubscribeCredits: () => {
      get().unsubscribe?.();
      set(s => { s.unsubscribe = null; });
    },

    loadPaymentHistory: async (userId) => {
      set(s => { s.isLoadingHistory = true; });
      try {
        const history = await getPaymentHistory(userId);
        set(s => { s.paymentHistory = history; s.isLoadingHistory = false; });
      } catch {
        set(s => { s.isLoadingHistory = false; });
      }
    },

    setCredits: (credits) => {
      set(s => { s.credits = credits; });
    },
  })),
);
