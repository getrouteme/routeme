/**
 * BYOK Model Registry — canonical model data with pricing, strengths, and rankings.
 * This is the source of truth for routing decisions.
 * Updated: Feb 2026 (verified via OpenRouter live data)
 */

// Cost per 1M tokens [input, output]
export const MODELS = {
  // ─── Anthropic ───
  'claude-opus-4.6': {
    provider: 'anthropic', id: 'claude-opus-4-6-20260204', family: 'claude',
    cost: [5.00, 25.00], context: 1_000_000, tier: 'ultra-premium',
    strengths: { code: 98, writing: 97, analysis: 99, math: 95, translation: 80, image: 85, factual: 90, casual: 85 },
    notes: 'Best for long workflows, deep reasoning, complex refactors',
  },
  'claude-sonnet-4.6': {
    provider: 'anthropic', id: 'claude-sonnet-4-6-20260217', family: 'claude',
    cost: [3.00, 15.00], context: 1_000_000, tier: 'premium',
    strengths: { code: 96, writing: 95, analysis: 94, math: 90, translation: 82, image: 87, factual: 88, casual: 85 },
    notes: 'Best all-rounder premium model',
  },
  'claude-sonnet-4.5': {
    provider: 'anthropic', id: 'claude-sonnet-4-5-20250929', family: 'claude',
    cost: [3.00, 15.00], context: 1_000_000, tier: 'premium',
    strengths: { code: 94, writing: 93, analysis: 92, math: 88, translation: 80, image: 85, factual: 87, casual: 85 },
    notes: 'Previous gen Sonnet, still strong',
  },
  'claude-haiku-3.5': {
    provider: 'anthropic', id: 'claude-3-5-haiku-20241022', family: 'claude',
    cost: [0.80, 4.00], context: 200_000, tier: 'budget',
    strengths: { code: 75, writing: 78, analysis: 72, math: 70, translation: 70, image: 70, factual: 80, casual: 82 },
    notes: 'Fast and cheap, good for simple tasks',
  },

  // ─── Google ───
  'gemini-3-flash': {
    provider: 'google', id: 'gemini-3-flash-preview', family: 'gemini',
    cost: [0.50, 3.00], context: 1_050_000, tier: 'mid',
    strengths: { code: 88, writing: 85, analysis: 88, math: 87, translation: 90, image: 85, factual: 92, casual: 88 },
    notes: '#1 ranked in multiple categories on OpenRouter. Near-Pro reasoning at Flash price.',
  },
  'gemini-2.0-flash': {
    provider: 'google', id: 'gemini-2.0-flash', family: 'gemini',
    cost: [0.10, 0.40], context: 1_000_000, tier: 'free',
    strengths: { code: 70, writing: 65, analysis: 68, math: 72, translation: 82, image: 72, factual: 85, casual: 80 },
    notes: 'Best free option. 1500 req/day free tier. Good for simple tasks.',
  },
  'gemini-2.5-pro': {
    provider: 'google', id: 'gemini-2.5-pro-preview', family: 'gemini',
    cost: [1.25, 10.00], context: 1_000_000, tier: 'premium',
    strengths: { code: 90, writing: 85, analysis: 90, math: 92, translation: 93, image: 88, factual: 90, casual: 82 },
    notes: 'Best for translation, long context, math',
  },

  // ─── OpenAI ───
  'gpt-4o': {
    provider: 'openai', id: 'gpt-4o', family: 'gpt',
    cost: [2.50, 10.00], context: 128_000, tier: 'premium',
    strengths: { code: 88, writing: 90, analysis: 87, math: 82, translation: 85, image: 95, factual: 88, casual: 88 },
    notes: 'Best vision/image understanding',
  },
  'gpt-4o-mini': {
    provider: 'openai', id: 'gpt-4o-mini', family: 'gpt',
    cost: [0.15, 0.60], context: 128_000, tier: 'budget',
    strengths: { code: 72, writing: 78, analysis: 70, math: 68, translation: 75, image: 75, factual: 80, casual: 82 },
    notes: 'Best value mid-tier',
  },
  'gpt-4.1': {
    provider: 'openai', id: 'gpt-4.1', family: 'gpt',
    cost: [2.00, 8.00], context: 1_000_000, tier: 'premium',
    strengths: { code: 92, writing: 88, analysis: 90, math: 85, translation: 86, image: 90, factual: 90, casual: 85 },
    notes: 'Latest GPT flagship, 1M context',
  },
  'gpt-4.1-nano': {
    provider: 'openai', id: 'gpt-4.1-nano', family: 'gpt',
    cost: [0.10, 0.40], context: 1_000_000, tier: 'ultra-cheap',
    strengths: { code: 55, writing: 60, analysis: 50, math: 55, translation: 60, image: 0, factual: 75, casual: 78 },
    notes: 'Ultra-cheap, good for trivial tasks',
  },
  'o3': {
    provider: 'openai', id: 'o3', family: 'gpt',
    cost: [10.00, 40.00], context: 200_000, tier: 'ultra-premium',
    strengths: { code: 92, writing: 80, analysis: 95, math: 99, translation: 75, image: 80, factual: 85, casual: 70 },
    notes: 'Best reasoning/math model, expensive',
  },
  'o4-mini': {
    provider: 'openai', id: 'o4-mini', family: 'gpt',
    cost: [1.10, 4.40], context: 200_000, tier: 'mid',
    strengths: { code: 88, writing: 75, analysis: 90, math: 95, translation: 72, image: 75, factual: 82, casual: 72 },
    notes: 'Budget reasoning model, great math',
  },

  // ─── xAI ───
  'grok-4.1-fast': {
    provider: 'xai', id: 'grok-4.1-fast', family: 'grok',
    cost: [0.20, 0.50], context: 2_000_000, tier: 'budget',
    strengths: { code: 85, writing: 82, analysis: 85, math: 80, translation: 78, image: 75, factual: 88, casual: 85 },
    notes: 'Incredible value. 2M context. Top weekly on OpenRouter.',
  },

  // ─── DeepSeek ───
  'deepseek-v3.2': {
    provider: 'deepseek', id: 'deepseek-v3.2', family: 'deepseek',
    cost: [0.25, 0.40], context: 164_000, tier: 'budget',
    strengths: { code: 90, writing: 82, analysis: 88, math: 96, translation: 78, image: 0, factual: 85, casual: 80 },
    notes: 'GPT-5 class. IMO/IOI gold medals. Absurd value at $0.40/M output.',
  },

  // ─── MiniMax ───
  'minimax-m2.5': {
    provider: 'minimax', id: 'minimax-m2.5', family: 'minimax',
    cost: [0.295, 1.20], context: 197_000, tier: 'budget',
    strengths: { code: 92, writing: 80, analysis: 82, math: 78, translation: 72, image: 0, factual: 78, casual: 75 },
    notes: 'SWE-bench 80.2%. #1 weekly on OpenRouter. Great coder.',
  },

  // ─── Groq (free inference) ───
  'llama-3.3-70b': {
    provider: 'groq', id: 'llama-3.3-70b-versatile', family: 'llama',
    cost: [0, 0], context: 128_000, tier: 'free',
    strengths: { code: 72, writing: 70, analysis: 65, math: 60, translation: 65, image: 0, factual: 75, casual: 78 },
    notes: 'Free via Groq. Fast inference. 30 req/min limit.',
  },

  // ─── Mistral ───
  'mistral-large': {
    provider: 'mistral', id: 'mistral-large-latest', family: 'mistral',
    cost: [2.00, 6.00], context: 128_000, tier: 'mid',
    strengths: { code: 82, writing: 85, analysis: 80, math: 75, translation: 92, image: 0, factual: 82, casual: 80 },
    notes: 'Best European language support',
  },

  // ─── Free open models ───
  'arcee-trinity': {
    provider: 'openrouter', id: 'arcee-ai/trinity-large-preview:free', family: 'arcee',
    cost: [0, 0], context: 131_000, tier: 'free',
    strengths: { code: 70, writing: 82, analysis: 65, math: 55, translation: 60, image: 0, factual: 70, casual: 80 },
    notes: 'Free. Great for creative writing and roleplay.',
  },
};

/**
 * Get the best model for a given task type from user's available stack.
 * Returns models sorted by strength score for that task.
 */
export function rankModelsForTask(taskType, availableModelIds) {
  return availableModelIds
    .map(byokId => ({ byokId, ...MODELS[byokId] }))
    .filter(m => m.strengths && m.strengths[taskType] !== undefined)
    .sort((a, b) => b.strengths[taskType] - a.strengths[taskType]);
}

/**
 * Get the cheapest model that scores above a minimum threshold for a task.
 */
export function cheapestAdequateModel(taskType, availableModelIds, minScore = 70) {
  return availableModelIds
    .map(byokId => ({ byokId, ...MODELS[byokId] }))
    .filter(m => m.strengths && (m.strengths[taskType] || 0) >= minScore)
    .sort((a, b) => a.cost[1] - b.cost[1])[0] || null;
}

/**
 * Calculate cost for a request.
 */
export function estimateCost(modelId, inputTokens, outputTokens) {
  const model = MODELS[modelId];
  if (!model) return { input: 0, output: 0, total: 0 };
  const input = (inputTokens / 1_000_000) * model.cost[0];
  const output = (outputTokens / 1_000_000) * model.cost[1];
  return { input, output, total: input + output };
}

/**
 * Calculate savings vs using a specific premium model.
 */
export function calculateSavings(actualModelId, baselineModelId, inputTokens, outputTokens) {
  const actual = estimateCost(actualModelId, inputTokens, outputTokens);
  const baseline = estimateCost(baselineModelId, inputTokens, outputTokens);
  return {
    actual: actual.total,
    baseline: baseline.total,
    saved: Math.max(0, baseline.total - actual.total),
  };
}
