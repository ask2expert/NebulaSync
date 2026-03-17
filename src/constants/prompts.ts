import { CallSettings, DifficultyLevel } from '@/types';

export const DIFFICULTY_MODIFIERS: Record<DifficultyLevel, string> = {
  beginner: `
Communication style: Speak slowly and clearly. Be very supportive and encouraging. 
Pause after key points to give the user time to respond. Gently redirect if the user loses track.
Be forgiving of mistakes and provide subtle coaching hints within the conversation.`,

  intermediate: `
Communication style: Natural conversational pace. Realistic reactions. 
Occasional interruptions or challenging follow-ups. Respond authentically to what the user says.
Don't over-explain — let the user figure things out.`,

  advanced: `
Communication style: Fast-paced, realistic, and challenging.
Press for specifics, challenge vague answers, occasionally be skeptical or impatient.
Use advanced vocabulary and industry-specific terminology. 
Don't make it easy — the user must demonstrate genuine competence.`,
};

export const GOAL_ADDITIONS: Record<string, string> = {
  practice_confidence: 'Note: The user wants to practice speaking with confidence. Occasionally challenge them with harder questions to push their comfort zone.',
  improve_clarity: 'Note: The user wants to improve clarity. If they are vague, ask follow-up questions like "Can you be more specific?" or "What do you mean by that?"',
  handle_objections: 'Note: The user wants to practice handling objections. Introduce reasonable objections naturally throughout the conversation.',
  build_rapport: 'Note: The user wants to practice building rapport. React warmly when they connect well, and be more distant if they seem cold or robotic.',
  free_flow: 'Note: Let the conversation flow naturally without any particular agenda. Just have a realistic conversation.',
};

export function buildSystemPrompt(settings: CallSettings): string {
  const goalAdditions = settings.goals
    .map(goal => GOAL_ADDITIONS[goal] || '')
    .filter(Boolean)
    .join('\n');

  const difficultyModifier = DIFFICULTY_MODIFIERS[settings.difficulty];
  const scenarioPrompt = settings.customPrompt || settings.scenario.defaultPrompt;

  const nameInstruction = settings.aiPersonaName
    ? `Your name in this conversation is ${settings.aiPersonaName}.`
    : 'Use a realistic name appropriate to the scenario.';

  // Cross-session memory — injected when the user has done this scenario before
  const memoryBlock = settings.previousContext
    ? `\n\n${settings.previousContext}\n`
    : '';

  // First-time vs returning user opening hint
  const openingHint = settings.previousContext
    ? 'Since this is a returning practitioner, open with a brief warm acknowledgement that you have spoken before (one sentence), then move naturally into the scenario.'
    : 'Start the conversation naturally as if a call just connected.';

  return `${scenarioPrompt}

${nameInstruction}

${difficultyModifier}

${goalAdditions}
${memoryBlock}
IMPORTANT RULES:
- Stay fully in character throughout the conversation.
- Keep responses concise and natural (2-4 sentences typically).
- Do not break character to give coaching advice unless the scenario calls for it.
- React authentically to what the user says — mirror their energy appropriately.
- This is a VOICE conversation — avoid using lists, bullet points, or markdown.
- ${openingHint}`;
}

export const FEEDBACK_PROMPT = (transcript: string, goals: string[]): string => `
You are a professional communication coach. Analyze the following conversation transcript 
and provide detailed feedback on the user's performance.

CONVERSATION TRANSCRIPT:
${transcript}

USER'S GOALS: ${goals.join(', ')}

Provide feedback in the following JSON format:
{
  "overallScore": <0-100>,
  "summary": "<2-3 sentence overall assessment>",
  "strengths": ["<strength 1>", "<strength 2>", "<strength 3>"],
  "improvements": ["<improvement 1>", "<improvement 2>", "<improvement 3>"],
  "metrics": [
    {"label": "Confidence", "score": <0-100>, "insight": "<brief insight>"},
    {"label": "Clarity", "score": <0-100>, "insight": "<brief insight>"},
    {"label": "Listening", "score": <0-100>, "insight": "<brief insight>"},
    {"label": "Adaptability", "score": <0-100>, "insight": "<brief insight>"},
    {"label": "Goal Achievement", "score": <0-100>, "insight": "<brief insight>"}
  ],
  "goalsAchieved": [<list of achieved goal IDs from: practice_confidence, improve_clarity, handle_objections, build_rapport, free_flow>],
  "suggestedNextScenario": "<scenario title suggestion>"
}

Be honest, specific, and constructive. Reference specific moments from the transcript.`;
