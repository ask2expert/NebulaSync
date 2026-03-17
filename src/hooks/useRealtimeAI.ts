import { useRef, useCallback, useEffect } from 'react';
import { Platform } from 'react-native';
import AudioRecorderPlayer from 'react-native-audio-recorder-player';
import RNFS from 'react-native-fs';
import { OpenAIRealtimeClient } from '@/api/openai/realtimeClient';
import { useCallStore } from '@/stores/callStore';
import { useSessionStore } from '@/stores/sessionStore';
import { CallSettings } from '@/types';
import ENV from '@/config/env';
import { logger } from '@/utils/logger';

// ─── Audio Directories ────────────────────────────────────────────────────────
const TEMP_DIR =
  Platform.OS === 'ios' ? RNFS.TemporaryDirectoryPath : RNFS.ExternalCachesDirectoryPath;
const AI_AUDIO_PATH = `${TEMP_DIR}/ai_response.wav`;

// ─── PCM16 → WAV header builder ───────────────────────────────────────────────
// OpenAI sends raw PCM16 at 24kHz mono. We prepend a WAV header so
// react-native-audio-recorder-player can play it directly.
function pcm16ToWavBase64(pcm16Base64: string): string {
  // Decode base64 to byte array
  const binary = atob(pcm16Base64);
  const pcmBytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    pcmBytes[i] = binary.charCodeAt(i);
  }

  const sampleRate = 24000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBytes.length;
  const headerSize = 44;

  const buffer = new ArrayBuffer(headerSize + dataSize);
  const view = new DataView(buffer);

  // RIFF chunk
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);          // subchunk1 size
  view.setUint16(20, 1, true);           // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  // Write PCM data
  const wavBytes = new Uint8Array(buffer);
  wavBytes.set(pcmBytes, headerSize);

  // Re-encode to base64
  let wavBinary = '';
  for (let i = 0; i < wavBytes.length; i++) {
    wavBinary += String.fromCharCode(wavBytes[i]);
  }
  return btoa(wavBinary);
}

export function useRealtimeAI(settings: CallSettings) {
  const clientRef = useRef<OpenAIRealtimeClient | null>(null);
  const playerRef = useRef<AudioRecorderPlayer>(new AudioRecorderPlayer());
  const audioBufferRef = useRef<string[]>([]);        // Incoming PCM16 chunks
  const isPlayingRef = useRef(false);
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { setAISpeaking, setUserSpeaking, setStatus } = useCallStore();
  const { appendTranscript } = useSessionStore();

  // ─── Flush buffered audio chunks → play ──────────────────────────────────
  const flushAndPlay = useCallback(async () => {
    if (isPlayingRef.current || audioBufferRef.current.length === 0) return;
    isPlayingRef.current = true;
    setAISpeaking(true);

    try {
      // Combine all buffered PCM16 base64 chunks into one
      const combined = audioBufferRef.current.join('');
      audioBufferRef.current = [];

      const wavBase64 = pcm16ToWavBase64(combined);
      await RNFS.writeFile(AI_AUDIO_PATH, wavBase64, 'base64');
      await playerRef.current.startPlayer(AI_AUDIO_PATH);
      playerRef.current.addPlayBackListener((e) => {
        if (e.currentPosition >= e.duration - 50 && e.duration > 0) {
          playerRef.current.stopPlayer().catch(() => {});
          playerRef.current.removePlayBackListener();
          isPlayingRef.current = false;
          setAISpeaking(false);

          // If more chunks arrived while playing, flush again
          if (audioBufferRef.current.length > 0) {
            flushAndPlay();
          }
        }
      });
    } catch (err) {
      logger.warn('[RealtimeAI] playback error:', err);
      isPlayingRef.current = false;
      setAISpeaking(false);
    }
  }, [setAISpeaking]);

  // ─── Queue an incoming PCM16 chunk ────────────────────────────────────────
  const queueAudioChunk = useCallback((base64: string) => {
    audioBufferRef.current.push(base64);

    // Debounce flush: wait 200ms of silence before playing
    if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
    flushTimerRef.current = setTimeout(() => {
      flushAndPlay();
    }, 200);
  }, [flushAndPlay]);

  // ─── Stop AI playback (e.g. user interrupts) ─────────────────────────────
  const stopAIAudio = useCallback(async () => {
    if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
    audioBufferRef.current = [];
    if (isPlayingRef.current) {
      await playerRef.current.stopPlayer().catch(() => {});
      playerRef.current.removePlayBackListener();
      isPlayingRef.current = false;
      setAISpeaking(false);
    }
  }, [setAISpeaking]);

  // ─── Connect to OpenAI Realtime ───────────────────────────────────────────
  // Accepts an optional `activeSettings` override — used when the caller has
  // enriched the settings with previousContext just before connecting.
  const connect = useCallback((activeSettings?: CallSettings): OpenAIRealtimeClient => {
    const resolvedSettings = activeSettings ?? settings;
    const client = new OpenAIRealtimeClient(ENV.OPENAI_API_KEY, resolvedSettings, (event) => {
      switch (event.type) {
        case 'connected':
          setStatus('active');
          break;

        case 'disconnected':
          // Let call screen handle reconnect UI
          break;

        case 'speech_started':
          setUserSpeaking(true);
          // User interrupted — stop AI audio
          stopAIAudio();
          clientRef.current?.interruptAI();
          break;

        case 'speech_ended':
          setUserSpeaking(false);
          break;

        case 'audio_chunk':
          // Buffer and play AI audio
          queueAudioChunk(event.base64);
          break;

        case 'transcript':
          appendTranscript(event.entry);
          break;

        case 'error':
          logger.error('[RealtimeAI]', event.message);
          break;
      }
    });

    clientRef.current = client;
    client.connect();
    return client;
  }, [settings, setStatus, setUserSpeaking, queueAudioChunk, appendTranscript, stopAIAudio]);

  const sendAudio = useCallback((base64PCM: string) => {
    clientRef.current?.sendAudioChunk(base64PCM);
  }, []);

  const sendText = useCallback((text: string) => {
    clientRef.current?.sendTextMessage(text);
  }, []);

  const interrupt = useCallback(() => {
    stopAIAudio();
    clientRef.current?.interruptAI();
  }, [stopAIAudio]);

  const disconnect = useCallback(() => {
    stopAIAudio();
    clientRef.current?.disconnect();
    clientRef.current = null;
  }, [stopAIAudio]);

  useEffect(() => {
    return () => {
      if (flushTimerRef.current) clearTimeout(flushTimerRef.current);
      playerRef.current.stopPlayer().catch(() => {});
      clientRef.current?.disconnect();
    };
  }, []);

  return { connect, sendAudio, sendText, interrupt, disconnect, stopAIAudio };
}
