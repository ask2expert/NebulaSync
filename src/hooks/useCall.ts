import { useCallback, useRef, useEffect } from 'react';
import { Alert, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AudioRecorderPlayer, {
  AudioEncoderAndroidType,
  AudioSourceAndroidType,
  AVEncoderAudioQualityIOSType,
  AVLinearPCMBitDepthKeyIOSType,
  AVEncodingOption,
} from 'react-native-audio-recorder-player';
import RNFS from 'react-native-fs';
import { useCallStore } from '@/stores/callStore';
import { useSessionStore } from '@/stores/sessionStore';
import { useAuthStore } from '@/stores/authStore';
import { useRealtimeAI } from './useRealtimeAI';
import { usePermissions } from './usePermissions';
import { CallSettings } from '@/types';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MainStackParamList } from '@/types';
import ENV from '@/config/env';
import { getPreviousSessionsForScenario } from '@/api/firebase/sessionService';
import { buildSessionMemory } from '@/utils/buildSessionMemory';
import { getCreditsBalance } from '@/api/firebase/creditsService';
import { LOW_BALANCE_THRESHOLD_SECONDS } from '@/constants/creditPackages';
import { logger } from '@/utils/logger';

type Nav = NativeStackNavigationProp<MainStackParamList>;

// ─── Recording config ─────────────────────────────────────────────────────────
const TEMP_DIR =
  Platform.OS === 'ios' ? RNFS.TemporaryDirectoryPath : RNFS.ExternalCachesDirectoryPath;
const CHUNK_PATH = `${TEMP_DIR}/mic_chunk.wav`;
const CHUNK_DURATION_MS = 500; // Record 500ms chunks, send to OpenAI

// ─── Speech detection thresholds ─────────────────────────────────────────────
const SPEECH_DB_THRESHOLD = -30;   // dB above this = speaking
const SILENCE_CHUNKS_BEFORE_SEND = 2; // Send after 2 silent chunks

export function useCall(initialSettings: CallSettings) {
  const navigation = useNavigation<Nav>();
  const { firebaseUser } = useAuthStore();
  // settings may be enriched with previousContext just before the call starts
  const settingsRef = useRef<CallSettings>(initialSettings);

  const {
    status,
    isMuted,
    isSpeakerOn,
    elapsedSeconds,
    setStatus,
    toggleMute,
    toggleSpeaker,
    startTimer,
    stopTimer,
    resetCall,
  } = useCallStore();

  const { activeSession, startSession, endSession, generateAndSaveFeedback } = useSessionStore();
  const { requestMicrophone } = usePermissions();
  const { connect, sendAudio, interrupt, disconnect, stopAIAudio } = useRealtimeAI(settingsRef.current);

  const recorderRef = useRef<AudioRecorderPlayer>(new AudioRecorderPlayer());
  const sessionIdRef = useRef<string | null>(null);

  // Recording loop state
  const isLoopRunningRef = useRef(false);
  const isMutedRef = useRef(isMuted);
  const silenceCountRef = useRef(0);
  const pcmBufferRef = useRef<string[]>([]);       // Accumulated PCM chunks

  // Keep isMutedRef in sync
  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  // ─── Record one chunk and return its base64 PCM data ──────────────────────
  const recordChunk = useCallback(async (): Promise<string | null> => {
    try {
      await recorderRef.current.startRecorder(CHUNK_PATH, {
        // iOS: record as LPCM (raw PCM)
        AVFormatIDKeyIOS: AVEncodingOption.lpcm,
        AVSampleRateKeyIOS: 24000,
        AVNumberOfChannelsKeyIOS: 1,
        AVEncoderAudioQualityKeyIOS: AVEncoderAudioQualityIOSType.low,
        AVLinearPCMBitDepthKeyIOS: AVLinearPCMBitDepthKeyIOSType.bit16,
        AVLinearPCMIsBigEndianKeyIOS: false,
        AVLinearPCMIsFloatKeyIOS: false,
        // Android: record as PCM
        AudioEncoderAndroid: AudioEncoderAndroidType.AAC,
        AudioSourceAndroid: AudioSourceAndroidType.MIC,
        OutputFormatAndroid: 2, // MPEG_4
      });

      // Wait for CHUNK_DURATION_MS
      await new Promise<void>(resolve => setTimeout(resolve, CHUNK_DURATION_MS));

      await recorderRef.current.stopRecorder();
      recorderRef.current.removeRecordBackListener();

      // Read file as base64
      const exists = await RNFS.exists(CHUNK_PATH);
      if (!exists) return null;

      const base64 = await RNFS.readFile(CHUNK_PATH, 'base64');
      return base64 || null;
    } catch (err) {
      logger.warn('[useCall] recordChunk error:', err);
      return null;
    }
  }, []);

  // ─── Recording loop ───────────────────────────────────────────────────────
  const runRecordingLoop = useCallback(async () => {
    isLoopRunningRef.current = true;
    silenceCountRef.current = 0;
    pcmBufferRef.current = [];

    while (isLoopRunningRef.current) {
      if (isMutedRef.current) {
        await new Promise<void>(resolve => setTimeout(resolve, 200));
        continue;
      }

      const chunk = await recordChunk();
      if (!chunk || !isLoopRunningRef.current) break;

      // Buffer the chunk
      pcmBufferRef.current.push(chunk);

      // Send buffered chunks to OpenAI every 2 chunks (~1 second)
      if (pcmBufferRef.current.length >= 2) {
        const toSend = pcmBufferRef.current.splice(0, pcmBufferRef.current.length);
        for (const c of toSend) {
          sendAudio(c);
        }
      }
    }

    isLoopRunningRef.current = false;
  }, [recordChunk, sendAudio]);

  // ─── Start Call ─────────────────────────────────────────────────────────────
  const startCall = useCallback(async () => {
    const hasPermission = await requestMicrophone();
    if (!hasPermission) return;

    const userId = firebaseUser?.uid;
    if (!userId) return;

    // ── Credits check ─────────────────────────────────────────────────────────
    try {
      const credits = await getCreditsBalance(userId);
      if (credits.balanceSeconds <= 0) {
        Alert.alert(
          'No Minutes Left',
          'You have no call minutes remaining. Top up to continue practicing.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Top Up',
              onPress: () => navigation.navigate('Credits'),
            },
          ],
        );
        return;
      }
      if (credits.balanceSeconds < LOW_BALANCE_THRESHOLD_SECONDS) {
        // Non-blocking warning — call proceeds regardless
        Alert.alert(
          'Low Balance',
          `You have ${Math.floor(credits.balanceSeconds / 60)} minute(s) left. Consider topping up soon.`,
          [
            { text: 'Continue', style: 'default' },
            {
              text: 'Top Up',
              onPress: () => navigation.navigate('Credits'),
            },
          ],
        );
      }
    } catch {
      // Non-fatal — proceed with call even if balance check fails
    }

    setStatus('connecting');

    try {
      // ── Load previous sessions for this scenario (AI memory) ──────────────
      // Run in parallel with nothing — takes ~200ms, non-blocking on failure.
      let enrichedSettings = initialSettings;
      try {
        const previousSessions = await getPreviousSessionsForScenario(
          userId,
          initialSettings.scenario.id,
          3, // last 3 sessions
        );

        if (previousSessions.length > 0) {
          const previousContext = buildSessionMemory(
            previousSessions,
            initialSettings.userDisplayName,
          );
          enrichedSettings = { ...initialSettings, previousContext };
          settingsRef.current = enrichedSettings;
        }
      } catch (memErr) {
        // Memory load failure is non-fatal — call continues without it
        logger.warn('[useCall] Could not load session memory:', memErr);
      }

      const sessionId = await startSession(userId, enrichedSettings);
      sessionIdRef.current = sessionId;

      // Pass enrichedSettings so the AI gets the memory-injected system prompt
      connect(enrichedSettings);
      startTimer();

      // Start recording loop in background
      runRecordingLoop().catch(err => {
        logger.warn('[useCall] Recording loop error:', err);
      });
    } catch (err) {
      setStatus('error');
      logger.error('[useCall] startCall failed:', err);
    }
  }, [initialSettings, firebaseUser, connect, startSession, startTimer, requestMicrophone, setStatus, runRecordingLoop]);

  // ─── End Call ────────────────────────────────────────────────────────────────
  const endCall = useCallback(async () => {
    // Stop recording loop
    isLoopRunningRef.current = false;

    // Give loop 300ms to exit cleanly
    await new Promise<void>(resolve => setTimeout(resolve, 300));

    stopTimer();
    setStatus('ended');

    // Stop AI audio and disconnect
    await stopAIAudio();
    disconnect();

    // Clean up temp files
    RNFS.unlink(CHUNK_PATH).catch(() => {});

    const sessionId = sessionIdRef.current;
    const userId = firebaseUser?.uid;

    if (sessionId && userId) {
      await endSession(sessionId, userId, elapsedSeconds);
      // Generate feedback async — don't await
      generateAndSaveFeedback(ENV.OPENAI_API_KEY);
      navigation.replace('CallSummary', { sessionId });
    }

    resetCall();
  }, [
    elapsedSeconds, firebaseUser, endSession, disconnect, stopAIAudio,
    stopTimer, resetCall, setStatus, generateAndSaveFeedback, navigation,
  ]);

  // ─── Mute toggle ─────────────────────────────────────────────────────────────
  const handleMute = useCallback(() => {
    toggleMute();
    // isMutedRef is updated via the useEffect above — the loop checks it
  }, [toggleMute]);

  // ─── Cleanup on unmount ───────────────────────────────────────────────────────
  useEffect(() => {
    return () => {
      isLoopRunningRef.current = false;
    };
  }, []);

  return {
    status,
    isMuted,
    isSpeakerOn,
    elapsedSeconds,
    activeSession,
    startCall,
    endCall,
    handleMute,
    toggleSpeaker,
    sendAudio,
    interrupt,
  };
}
