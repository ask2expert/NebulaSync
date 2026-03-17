import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import {
  signInWithEmail,
  signUpWithEmail,
  signOut,
  sendPasswordReset,
  onAuthStateChanged,
  getUserProfile,
  AuthUser,
} from '@/api/firebase/authService';
import { registerFCMToken } from '@/api/firebase/schedulingService';
import { useCreditsStore } from '@/stores/creditsStore';
import { User } from '@/types';

interface AuthState {
  firebaseUser: AuthUser | null;
  profile: User | null;
  isLoading: boolean;
  isInitialized: boolean;
  error: string | null;

  // Actions
  initialize: () => () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  clearError: () => void;
  refreshProfile: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  immer((set, get) => ({
    firebaseUser: null,
    profile: null,
    isLoading: false,
    isInitialized: false,
    error: null,

    initialize: () => {
      const unsubscribe = onAuthStateChanged(async user => {
        if (user) {
          const profile = await getUserProfile(user.uid);
          await registerFCMToken(user.uid).catch(() => {});
          set(state => {
            state.firebaseUser = user;
            state.profile = profile;
            state.isInitialized = true;
          });
          // Start real-time credits listener so balance chip stays current
          useCreditsStore.getState().subscribeToCredits(user.uid);
        } else {
          // Unsubscribe credits listener on sign-out
          useCreditsStore.getState().unsubscribeCredits();
          set(state => {
            state.firebaseUser = null;
            state.profile = null;
            state.isInitialized = true;
          });
        }
      });
      return unsubscribe;
    },

    signIn: async (email, password) => {
      set(state => { state.isLoading = true; state.error = null; });
      try {
        const user = await signInWithEmail(email, password);
        const profile = await getUserProfile(user.uid);
        set(state => {
          state.firebaseUser = user;
          state.profile = profile;
          state.isLoading = false;
        });
      } catch (err: any) {
        set(state => {
          state.isLoading = false;
          state.error = mapFirebaseError(err.code);
        });
        throw err;
      }
    },

    signUp: async (email, password, displayName) => {
      set(state => { state.isLoading = true; state.error = null; });
      try {
        const user = await signUpWithEmail(email, password, displayName);
        const profile = await getUserProfile(user.uid);
        set(state => {
          state.firebaseUser = user;
          state.profile = profile;
          state.isLoading = false;
        });
      } catch (err: any) {
        set(state => {
          state.isLoading = false;
          state.error = mapFirebaseError(err.code);
        });
        throw err;
      }
    },

    signOut: async () => {
      await signOut();
      set(state => {
        state.firebaseUser = null;
        state.profile = null;
      });
    },

    resetPassword: async (email) => {
      set(state => { state.isLoading = true; state.error = null; });
      try {
        await sendPasswordReset(email);
        set(state => { state.isLoading = false; });
      } catch (err: any) {
        set(state => {
          state.isLoading = false;
          state.error = mapFirebaseError(err.code);
        });
        throw err;
      }
    },

    clearError: () => set(state => { state.error = null; }),

    refreshProfile: async () => {
      const uid = get().firebaseUser?.uid;
      if (!uid) return;
      const profile = await getUserProfile(uid);
      set(state => { state.profile = profile; });
    },
  })),
);

function mapFirebaseError(code: string): string {
  const map: Record<string, string> = {
    'auth/user-not-found': 'No account found with this email.',
    'auth/wrong-password': 'Incorrect password. Please try again.',
    'auth/email-already-in-use': 'An account with this email already exists.',
    'auth/weak-password': 'Password must be at least 6 characters.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/network-request-failed': 'Network error. Check your connection.',
    'auth/too-many-requests': 'Too many attempts. Please try again later.',
  };
  return map[code] ?? 'Something went wrong. Please try again.';
}
