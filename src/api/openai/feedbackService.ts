import axios from 'axios';
import { CallFeedback, TranscriptEntry, CallGoal } from '@/types';
import { FEEDBACK_PROMPT } from '@/constants/prompts';

export async function generateFeedback(
  apiKey: string,
  transcript: TranscriptEntry[],
  goals: CallGoal[],
): Promise<CallFeedback> {
  const transcriptText = transcript
    .map(e => `${e.role === 'user' ? 'User' : 'AI'}: ${e.text}`)
    .join('\n');

  const prompt = FEEDBACK_PROMPT(transcriptText, goals);

  const response = await axios.post(
    'https://api.openai.com/v1/chat/completions',
    {
      model: 'gpt-4o',
      messages: [{ role: 'user', content: prompt }],
      response_format: { type: 'json_object' },
      temperature: 0.3,
      max_tokens: 1200,
    },
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    },
  );

  const raw = response.data.choices[0].message.content;
  const parsed = JSON.parse(raw) as CallFeedback;
  return { ...parsed, generatedAt: Date.now() };
}
