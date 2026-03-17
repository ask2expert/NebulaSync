import { ScenarioConfig } from '@/types';

export const SCENARIOS: ScenarioConfig[] = [
  {
    id: 'job_interview',
    category: 'job_interview',
    title: 'Job Interview',
    description: 'Practice for any type of job interview with a realistic hiring manager.',
    icon: 'briefcase',
    color: '#6C63FF',
    defaultPrompt: `You are a professional hiring manager conducting a job interview. 
Be realistic, occasionally challenging, and ask follow-up questions based on the candidate's answers. 
Ask about experience, problem-solving, and behavioral questions (STAR format). 
Be encouraging but realistic. The interview is for a mid-level software engineering role unless specified otherwise.`,
    suggestedGoals: ['practice_confidence', 'improve_clarity', 'handle_objections'],
  },
  {
    id: 'salary_negotiation',
    category: 'negotiation',
    title: 'Salary Negotiation',
    description: 'Negotiate your salary like a pro with a tough but fair HR manager.',
    icon: 'trending-up',
    color: '#FF6B6B',
    defaultPrompt: `You are an HR manager in a salary negotiation discussion. 
You start with a lower offer and the user must negotiate. Be firm but open to persuasion with good arguments. 
React naturally to the user's negotiation tactics. Don't give in too easily.
Initial budget: $95,000. Target you'd accept: $115,000.`,
    suggestedGoals: ['handle_objections', 'build_rapport', 'practice_confidence'],
  },
  {
    id: 'first_date',
    category: 'dating',
    title: 'First Date',
    description: 'Practice first date conversation skills and making great impressions.',
    icon: 'heart',
    color: '#FF4081',
    defaultPrompt: `You are on a first date with the user at a cozy restaurant. 
Be warm, curious, and engaging. Ask interesting questions, share a bit about yourself, and create natural conversation flow. 
Be realistic — sometimes the conversation clicks, sometimes there are brief pauses. 
You have an interesting personality (you love travel, cooking, and indie films).`,
    suggestedGoals: ['build_rapport', 'practice_confidence', 'free_flow'],
  },
  {
    id: 'customer_support',
    category: 'customer_support',
    title: 'Difficult Customer',
    description: 'Handle an upset customer with empathy and professionalism.',
    icon: 'headphones',
    color: '#FF9800',
    defaultPrompt: `You are a frustrated customer who received a defective product and waited 3 weeks for a refund.
You are upset but not abusive. You expect the support agent to solve your problem efficiently. 
React positively if the agent shows empathy and provides solutions. Escalate if they are dismissive. 
Your issue: Order #98234, laptop delivered with broken screen, refund still pending.`,
    suggestedGoals: ['handle_objections', 'build_rapport', 'improve_clarity'],
  },
  {
    id: 'business_pitch',
    category: 'negotiation',
    title: 'Investor Pitch',
    description: 'Pitch your startup idea to a skeptical but interested investor.',
    icon: 'bar-chart-2',
    color: '#4CAF50',
    defaultPrompt: `You are an experienced venture capitalist evaluating a startup pitch. 
Be analytical and ask tough questions about market size, revenue model, competition, and team. 
Express genuine interest mixed with healthy skepticism. You have seen hundreds of pitches. 
Push back on unrealistic projections. Be direct but respectful.`,
    suggestedGoals: ['handle_objections', 'improve_clarity', 'practice_confidence'],
  },
  {
    id: 'conflict_resolution',
    category: 'negotiation',
    title: 'Workplace Conflict',
    description: 'Navigate a difficult conversation with a colleague or manager.',
    icon: 'users',
    color: '#00BCD4',
    defaultPrompt: `You are a colleague who disagrees with the user about a project direction. 
You feel strongly that your approach is better but are open to discussion. 
Be professional but firm. React to the user's communication style — respond well to empathy, 
poorly to aggression. Goal: find a mutually acceptable solution.`,
    suggestedGoals: ['build_rapport', 'handle_objections', 'improve_clarity'],
  },
];

export const CUSTOM_SCENARIO_TEMPLATE: Omit<ScenarioConfig, 'id' | 'defaultPrompt'> = {
  category: 'custom',
  title: 'Custom Scenario',
  description: 'Create your own role-play scenario.',
  icon: 'edit-3',
  color: '#9C27B0',
  suggestedGoals: ['free_flow', 'practice_confidence'],
};

export const CALL_GOAL_LABELS: Record<string, string> = {
  practice_confidence: '💪 Build Confidence',
  improve_clarity: '🎯 Improve Clarity',
  handle_objections: '🛡️ Handle Objections',
  build_rapport: '🤝 Build Rapport',
  free_flow: '🌊 Free Flow',
};

export const DIFFICULTY_LABELS = {
  beginner: 'Beginner — Supportive & Slow',
  intermediate: 'Intermediate — Realistic',
  advanced: 'Advanced — Challenging',
};

export const AI_VOICES = [
  { id: 'alloy', label: 'Alloy', gender: 'neutral', provider: 'openai' },
  { id: 'echo', label: 'Echo', gender: 'male', provider: 'openai' },
  { id: 'fable', label: 'Fable', gender: 'neutral', provider: 'openai' },
  { id: 'onyx', label: 'Onyx', gender: 'male', provider: 'openai' },
  { id: 'nova', label: 'Nova', gender: 'female', provider: 'openai' },
  { id: 'shimmer', label: 'Shimmer', gender: 'female', provider: 'openai' },
];
