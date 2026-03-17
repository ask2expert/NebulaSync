import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { CallStatus, CallSettings } from '@/types';
import { ScheduledCall } from '@/api/firebase/schedulingService';

type CallView = 'phone' | 'conversation';

interface CallState {
  // Active call
  status: CallStatus;
  currentView: CallView;
  isMuted: boolean;
  isSpeakerOn: boolean;
  isAISpeaking: boolean;
  isUserSpeaking: boolean;
  callStartTime: number | null;
  elapsedSeconds: number;

  // Scheduled calls
  scheduledCalls: ScheduledCall[];

  // Pending call (triggered by FCM background notification)
  pendingCall: { settings: CallSettings; scheduledCallId: string } | null;

  // Actions
  setStatus: (status: CallStatus) => void;
  setView: (view: CallView) => void;
  toggleMute: () => void;
  toggleSpeaker: () => void;
  setAISpeaking: (speaking: boolean) => void;
  setUserSpeaking: (speaking: boolean) => void;
  startTimer: () => void;
  stopTimer: () => void;
  tickTimer: () => void;
  resetCall: () => void;
  setScheduledCalls: (calls: ScheduledCall[]) => void;
  addScheduledCall: (call: ScheduledCall) => void;
  removeScheduledCall: (id: string) => void;
  setPendingCall: (call: { settings: CallSettings; scheduledCallId: string } | null) => void;
}

let timerInterval: ReturnType<typeof setInterval> | null = null;

export const useCallStore = create<CallState>()(
  immer((set, get) => ({
    status: 'idle',
    currentView: 'phone',
    isMuted: false,
    isSpeakerOn: true,
    isAISpeaking: false,
    isUserSpeaking: false,
    callStartTime: null,
    elapsedSeconds: 0,
    scheduledCalls: [],
    pendingCall: null,

    setStatus: (status) => set(state => { state.status = status; }),

    setView: (view) => set(state => { state.currentView = view; }),

    toggleMute: () => set(state => { state.isMuted = !state.isMuted; }),

    toggleSpeaker: () => set(state => { state.isSpeakerOn = !state.isSpeakerOn; }),

    setAISpeaking: (speaking) => set(state => { state.isAISpeaking = speaking; }),

    setUserSpeaking: (speaking) => set(state => { state.isUserSpeaking = speaking; }),

    startTimer: () => {
      set(state => {
        state.callStartTime = Date.now();
        state.elapsedSeconds = 0;
      });
      if (timerInterval) clearInterval(timerInterval);
      timerInterval = setInterval(() => get().tickTimer(), 1000);
    },

    stopTimer: () => {
      if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
      }
    },

    tickTimer: () => set(state => { state.elapsedSeconds += 1; }),

    resetCall: () => {
      if (timerInterval) clearInterval(timerInterval);
      timerInterval = null;
      set(state => {
        state.status = 'idle';
        state.currentView = 'phone';
        state.isMuted = false;
        state.isSpeakerOn = true;
        state.isAISpeaking = false;
        state.isUserSpeaking = false;
        state.callStartTime = null;
        state.elapsedSeconds = 0;
        state.pendingCall = null;
      });
    },

    setScheduledCalls: (calls) => set(state => { state.scheduledCalls = calls; }),

    addScheduledCall: (call) => set(state => { state.scheduledCalls.unshift(call); }),

    removeScheduledCall: (id) => set(state => {
      state.scheduledCalls = state.scheduledCalls.filter(c => c.id !== id);
    }),

    setPendingCall: (call) => set(state => { state.pendingCall = call; }),
  })),
);
