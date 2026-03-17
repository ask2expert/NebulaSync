import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import {
  createSession,
  updateSessionStatus,
  appendTranscriptEntry,
  saveFeedback,
  getSession,
  getUserHistory,
  listenToSession,
} from '@/api/firebase/sessionService';
import { generateFeedback } from '@/api/openai/feedbackService';
import {
  CallSession,
  CallSettings,
  TranscriptEntry,
  CallFeedback,
  CallStatus,
} from '@/types';
import { generateId } from '@/utils/generateId';

interface SessionState {
  activeSession: CallSession | null;
  history: CallSession[];
  isLoadingHistory: boolean;
  isSavingFeedback: boolean;
  unsubscribeListener: (() => void) | null;

  // Actions
  startSession: (userId: string, settings: CallSettings) => Promise<string>;
  endSession: (sessionId: string, userId: string, durationSeconds: number) => Promise<void>;
  appendTranscript: (entry: TranscriptEntry) => Promise<void>;
  generateAndSaveFeedback: (apiKey: string) => Promise<CallFeedback | null>;
  loadHistory: (userId: string) => Promise<void>;
  loadSession: (sessionId: string) => Promise<void>;
  subscribeToSession: (sessionId: string) => void;
  unsubscribeSession: () => void;
  clearActive: () => void;
}

export const useSessionStore = create<SessionState>()(
  immer((set, get) => ({
    activeSession: null,
    history: [],
    isLoadingHistory: false,
    isSavingFeedback: false,
    unsubscribeListener: null,

    startSession: async (userId, settings) => {
      const sessionId = generateId('session');
      const session: Omit<CallSession, 'transcript' | 'feedback'> = {
        id: sessionId,
        userId,
        settings,
        status: 'connecting',
        startedAt: Date.now(),
      };
      await createSession(session);
      set(state => {
        state.activeSession = { ...session, transcript: [], feedback: undefined };
      });
      return sessionId;
    },

    endSession: async (sessionId, userId, durationSeconds) => {
      const updates: Partial<CallSession> = {
        status: 'ended',
        endedAt: Date.now(),
        durationSeconds,
      };
      await updateSessionStatus(sessionId, userId, updates);
      set(state => {
        if (state.activeSession?.id === sessionId) {
          Object.assign(state.activeSession, updates);
        }
      });
    },

    appendTranscript: async (entry) => {
      const session = get().activeSession;
      if (!session) return;
      // Optimistic update
      set(state => {
        state.activeSession?.transcript.push(entry);
      });
      await appendTranscriptEntry(session.id, session.userId, entry);
    },

    generateAndSaveFeedback: async (apiKey) => {
      const session = get().activeSession;
      if (!session || session.transcript.length === 0) return null;
      set(state => { state.isSavingFeedback = true; });
      try {
        const feedback = await generateFeedback(
          apiKey,
          session.transcript,
          session.settings.goals,
        );
        await saveFeedback(session.id, session.userId, feedback);
        set(state => {
          if (state.activeSession) state.activeSession.feedback = feedback;
          state.isSavingFeedback = false;
        });
        return feedback;
      } catch (err) {
        set(state => { state.isSavingFeedback = false; });
        return null;
      }
    },

    loadHistory: async (userId) => {
      set(state => { state.isLoadingHistory = true; });
      const history = await getUserHistory(userId);
      set(state => {
        state.history = history;
        state.isLoadingHistory = false;
      });
    },

    loadSession: async (sessionId) => {
      const session = await getSession(sessionId);
      if (session) {
        set(state => { state.activeSession = session; });
      }
    },

    subscribeToSession: (sessionId) => {
      const unsub = listenToSession(sessionId, (session) => {
        set(state => { state.activeSession = session; });
      });
      set(state => { state.unsubscribeListener = unsub; });
    },

    unsubscribeSession: () => {
      get().unsubscribeListener?.();
      set(state => { state.unsubscribeListener = null; });
    },

    clearActive: () => {
      get().unsubscribeListener?.();
      set(state => {
        state.activeSession = null;
        state.unsubscribeListener = null;
      });
    },
  })),
);
