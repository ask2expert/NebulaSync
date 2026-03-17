/**
 * buildSessionMemory
 *
 * Converts a list of past CallSessions (same scenario, same user) into a
 * compact natural-language "memory" string that gets injected into the AI's
 * system prompt before the call starts.
 *
 * Design goals:
 *  - Stay concise — this is injected into a voice-call prompt; too much text
 *    makes the AI verbose or confused.
 *  - Surface only facts the AI can actually use: prior scores, topics covered,
 *    weak spots identified, and the user's preferred name.
 *  - Never expose full transcripts — just a 2–3 sentence digest per session.
 */

import { CallSession, TranscriptEntry } from '@/types';

// How many transcript lines to pull as "highlights" per session
const HIGHLIGHT_LINES = 4;

// ─── Public API ───────────────────────────────────────────────────────────────

export function buildSessionMemory(
  sessions: CallSession[],
  userDisplayName?: string,
): string {
  if (sessions.length === 0) return '';

  const userName = userDisplayName?.trim() || 'the user';

  const sessionBlocks = sessions
    .map((s, idx) => buildSessionBlock(s, idx, sessions.length))
    .filter(Boolean)
    .join('\n\n');

  const progressNote = buildProgressNote(sessions);

  return `
══════════════════════════════════════════
MEMORY OF PREVIOUS SESSIONS WITH ${userName.toUpperCase()}
══════════════════════════════════════════
You have spoken with ${userName} before in this scenario. Use this memory to:
- Greet them as a returning practitioner (mention it's good to speak again).
- Reference their previous performance if relevant.
- Continue developing areas they struggled with last time.
- Acknowledge any clear improvements since their last session.
Do NOT read out this memory verbatim — weave it naturally into conversation.

${sessionBlocks}
${progressNote}
══════════════════════════════════════════`.trim();
}

// ─── Per-session block ────────────────────────────────────────────────────────

function buildSessionBlock(
  session: CallSession,
  idx: number,
  total: number,
): string {
  const label = idx === 0 ? 'Most recent session' : `Session ${total - idx} ago`;
  const date  = formatDate(session.startedAt ?? session.endedAt);
  const score = session.feedback?.overallScore;
  const summary = session.feedback?.summary ?? '';
  const strengths    = session.feedback?.strengths?.slice(0, 2) ?? [];
  const improvements = session.feedback?.improvements?.slice(0, 2) ?? [];
  const highlights   = buildTranscriptHighlights(session.transcript ?? []);

  const lines: string[] = [];
  lines.push(`[${label}${date ? ` — ${date}` : ''}${score != null ? ` — Score: ${score}/100` : ''}]`);

  if (summary) {
    lines.push(`Summary: ${summary}`);
  }

  if (strengths.length > 0) {
    lines.push(`Strengths shown: ${strengths.join('; ')}`);
  }

  if (improvements.length > 0) {
    lines.push(`Areas to improve: ${improvements.join('; ')}`);
  }

  if (highlights) {
    lines.push(`Notable exchanges:\n${highlights}`);
  }

  return lines.join('\n');
}

// ─── Transcript highlights ────────────────────────────────────────────────────
// Pick the most informative lines: a few from the opening and a few from the
// close of the conversation, which tend to capture introductions and endings.

function buildTranscriptHighlights(transcript: TranscriptEntry[]): string {
  if (transcript.length === 0) return '';

  const half = Math.floor(HIGHLIGHT_LINES / 2);
  const head = transcript.slice(0, half);
  const tail = transcript.slice(-half);

  // Deduplicate if transcript is very short
  const picks = transcript.length <= HIGHLIGHT_LINES
    ? transcript
    : [...head, ...tail];

  return picks
    .map(e => `  ${e.role === 'user' ? 'User' : 'You'}: "${truncate(e.text, 120)}"`)
    .join('\n');
}

// ─── Progress note ─────────────────────────────────────────────────────────────
// If we have ≥2 sessions, compute the score delta and phrase it as a note.

function buildProgressNote(sessions: CallSession[]): string {
  if (sessions.length < 2) return '';

  const latestScore = sessions[0].feedback?.overallScore;
  const earliestScore = sessions[sessions.length - 1].feedback?.overallScore;

  if (latestScore == null || earliestScore == null) return '';

  const delta = latestScore - earliestScore;
  if (Math.abs(delta) < 3) {
    return 'Progress note: Performance has been consistent across sessions.';
  }
  if (delta > 0) {
    return `Progress note: ${sessions[0].settings.userDisplayName ?? 'The user'} has improved by ${delta} points since their first session here — acknowledge this growth.`;
  }
  return `Progress note: Score has dipped by ${Math.abs(delta)} points recently — this might be a harder difficulty or off day. Be encouraging.`;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(ts?: number): string {
  if (!ts) return '';
  return new Date(ts).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function truncate(text: string, maxLen: number): string {
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen - 1) + '…';
}
