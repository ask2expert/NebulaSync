import { Platform } from 'react-native';
import AudioRecorderPlayer from 'react-native-audio-recorder-player';

let _recorder: AudioRecorderPlayer | null = null;

export function getRecorder(): AudioRecorderPlayer {
  if (!_recorder) _recorder = new AudioRecorderPlayer();
  return _recorder;
}

// Convert base64 PCM16 chunks to playable audio
export function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const len = binary.length;
  const buffer = new ArrayBuffer(len);
  const view = new Uint8Array(buffer);
  for (let i = 0; i < len; i++) {
    view[i] = binary.charCodeAt(i);
  }
  return buffer;
}

export function getAudioRecordingPath(): string {
  return Platform.OS === 'ios'
    ? `${require('react-native').NativeModules.RNFetchBlob?.fs?.dirs?.CacheDir ?? ''}/call_recording.m4a`
    : '/sdcard/call_recording.mp4';
}

export function calculateAudioLevel(samples: number[]): number {
  if (samples.length === 0) return 0;
  const rms = Math.sqrt(samples.reduce((sum, s) => sum + s * s, 0) / samples.length);
  return Math.min(rms / 32768, 1);
}
