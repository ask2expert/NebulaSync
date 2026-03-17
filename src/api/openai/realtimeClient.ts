import { CallSettings } from '@/types';
import { buildSystemPrompt } from '@/constants/prompts';
import { generateId } from '@/utils/generateId';
import { logger } from '@/utils/logger';

export type RealtimeEvent =
  | { type: 'transcript'; entry: { id: string; role: 'user' | 'assistant'; text: string; timestamp: number } }
  | { type: 'audio_chunk'; base64: string }
  | { type: 'speech_started' }
  | { type: 'speech_ended' }
  | { type: 'error'; message: string }
  | { type: 'connected' }
  | { type: 'disconnected' };

export type RealtimeEventHandler = (event: RealtimeEvent) => void;

const OPENAI_REALTIME_URL =
  'wss://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview-2024-10-01';

export class OpenAIRealtimeClient {
  private ws: WebSocket | null = null;
  private apiKey: string;
  private settings: CallSettings;
  private handler: RealtimeEventHandler;
  private reconnectAttempts = 0;
  private readonly maxReconnects = 3;
  private isConnected = false;
  private currentAssistantText = '';

  constructor(
    apiKey: string,
    settings: CallSettings,
    handler: RealtimeEventHandler,
  ) {
    this.apiKey = apiKey;
    this.settings = settings;
    this.handler = handler;
  }

  // ─── Connect ────────────────────────────────────────────────────────────────
  connect(): void {
    try {
      // React Native WebSocket supports custom headers via the 3rd argument
      this.ws = new WebSocket(
        OPENAI_REALTIME_URL,
        [], // protocols
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            'OpenAI-Beta': 'realtime=v1',
          },
        },
      );

      this.ws.onopen = () => {
        this.isConnected = true;
        this.reconnectAttempts = 0;
        this.handler({ type: 'connected' });
        this.sendSessionConfig();
      };

      this.ws.onmessage = (event: WebSocketMessageEvent) => {
        try {
          if (event.data == null) return;
          this.handleServerEvent(JSON.parse(event.data as string));
        } catch (e) {
          logger.warn('[RealtimeClient] JSON parse error', e);
        }
      };

      this.ws.onerror = (err: Event) => {
        this.handler({ type: 'error', message: String(err) });
      };

      this.ws.onclose = () => {
        this.isConnected = false;
        this.handler({ type: 'disconnected' });
        this.maybeReconnect();
      };
    } catch (err) {
      this.handler({ type: 'error', message: String(err) });
    }
  }

  // ─── Session Config ──────────────────────────────────────────────────────────
  private sendSessionConfig(): void {
    const voiceMap: Record<string, string> = {
      alloy: 'alloy', echo: 'echo', fable: 'fable',
      onyx: 'onyx', nova: 'nova', shimmer: 'shimmer',
    };
    const voice = voiceMap[this.settings.voiceId ?? 'alloy'] ?? 'alloy';

    this.send({
      type: 'session.update',
      session: {
        modalities: ['text', 'audio'],
        instructions: buildSystemPrompt(this.settings),
        voice,
        input_audio_format: 'pcm16',
        output_audio_format: 'pcm16',
        input_audio_transcription: { model: 'whisper-1' },
        turn_detection: {
          type: 'server_vad',
          threshold: 0.5,
          prefix_padding_ms: 300,
          silence_duration_ms: 800,
        },
        temperature: 0.8,
        max_response_output_tokens: 512,
      },
    });
  }

  // ─── Handle Server Events ────────────────────────────────────────────────────
  private handleServerEvent(event: Record<string, unknown>): void {
    switch (event.type) {
      case 'session.created':
      case 'session.updated':
        // Session ready
        break;

      case 'input_audio_buffer.speech_started':
        this.handler({ type: 'speech_started' });
        break;

      case 'input_audio_buffer.speech_stopped':
        this.handler({ type: 'speech_ended' });
        break;

      case 'input_audio_buffer.committed':
        // Audio committed, AI will respond
        break;

      case 'response.audio.delta': {
        const delta = event.delta as string;
        if (delta) {
          this.handler({ type: 'audio_chunk', base64: delta });
        }
        break;
      }

      case 'response.audio_transcript.delta': {
        this.currentAssistantText += (event.delta as string) ?? '';
        break;
      }

      case 'response.audio_transcript.done': {
        const text = (event.transcript as string) || this.currentAssistantText;
        if (text.trim()) {
          this.handler({
            type: 'transcript',
            entry: {
              id: generateId('msg'),
              role: 'assistant',
              text: text.trim(),
              timestamp: Date.now(),
            },
          });
        }
        this.currentAssistantText = '';
        break;
      }

      case 'conversation.item.input_audio_transcription.completed': {
        const transcript = event.transcript as string;
        if (transcript?.trim()) {
          this.handler({
            type: 'transcript',
            entry: {
              id: generateId('msg'),
              role: 'user',
              text: transcript.trim(),
              timestamp: Date.now(),
            },
          });
        }
        break;
      }

      case 'error': {
        const err = event.error as { message?: string; code?: string } | undefined;
        this.handler({
          type: 'error',
          message: err?.message ?? 'OpenAI Realtime error',
        });
        break;
      }
    }
  }

  // ─── Send Audio Chunk ────────────────────────────────────────────────────────
  sendAudioChunk(base64Audio: string): void {
    if (!this.isConnected) return;
    // Append to buffer
    this.send({ type: 'input_audio_buffer.append', audio: base64Audio });
  }

  // Commit accumulated audio (trigger AI to respond)
  commitAudio(): void {
    if (this.isConnected) {
      this.send({ type: 'input_audio_buffer.commit' });
    }
  }

  // ─── Send Text Message ────────────────────────────────────────────────────────
  sendTextMessage(text: string): void {
    this.send({
      type: 'conversation.item.create',
      item: {
        type: 'message',
        role: 'user',
        content: [{ type: 'input_text', text }],
      },
    });
    this.send({ type: 'response.create' });
  }

  // ─── Interrupt AI response ────────────────────────────────────────────────────
  interruptAI(): void {
    if (this.isConnected) {
      this.send({ type: 'response.cancel' });
    }
  }

  // ─── Disconnect ───────────────────────────────────────────────────────────────
  disconnect(): void {
    this.reconnectAttempts = this.maxReconnects; // prevent reconnect
    this.ws?.close();
    this.ws = null;
    this.isConnected = false;
  }

  // ─── Helpers ──────────────────────────────────────────────────────────────────
  private send(payload: Record<string, unknown>): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  private maybeReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnects) {
      this.reconnectAttempts++;
      const delay = this.reconnectAttempts * 1500;
      setTimeout(() => this.connect(), delay);
    }
  }

  getIsConnected(): boolean {
    return this.isConnected;
  }
}
