/**
 * RouteMe Storage — manages API keys and preferences in chrome.storage.local.
 * Keys are encrypted before storage. Never leaves the device.
 */

// Simple XOR encryption with a device-derived key.
// Not military-grade, but prevents casual snooping of stored data.
// For v2: use Web Crypto API with AES-256-GCM.
function deriveKey() {
  // Use a combination of extension ID + fixed salt as encryption key
  const extensionId = chrome?.runtime?.id || 'byok-dev-mode';
  const salt = 'byok-local-encrypt-v1';
  let key = '';
  for (let i = 0; i < salt.length; i++) {
    key += String.fromCharCode(
      salt.charCodeAt(i) ^ extensionId.charCodeAt(i % extensionId.length)
    );
  }
  return key;
}

function xorEncrypt(text, key) {
  let result = '';
  for (let i = 0; i < text.length; i++) {
    result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return btoa(result);
}

function xorDecrypt(encoded, key) {
  const text = atob(encoded);
  let result = '';
  for (let i = 0; i < text.length; i++) {
    result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return result;
}

/**
 * Model definitions with metadata
 */
export const MODELS = {
  // ── Free Models ──
  'gemini-flash': {
    id: 'gemini-flash',
    name: 'Gemini Flash',
    provider: 'Google',
    tier: 'free',
    tierLabel: '1,500 free req/day',
    tagline: 'Best free model · fast · handles images',
    url: 'https://aistudio.google.com',
    signupUrl: 'https://aistudio.google.com/apikey',
    keyPrefix: 'AI',
    strengths: ['factual', 'translation', 'general', 'multimodal'],
    group: 'free',
    sortOrder: 1,
  },
  'groq': {
    id: 'groq',
    name: 'Groq (Llama 3.3)',
    provider: 'Groq',
    tier: 'free',
    tierLabel: '30 req/min free',
    tagline: 'Blazing fast inference · open source',
    url: 'https://console.groq.com',
    signupUrl: 'https://console.groq.com/keys',
    keyPrefix: 'gsk_',
    strengths: ['factual', 'general', 'code'],
    group: 'free',
    sortOrder: 2,
  },
  'gpt4o-mini': {
    id: 'gpt4o-mini',
    name: 'GPT-4o Mini',
    provider: 'OpenAI',
    tier: 'free',
    tierLabel: 'Free tier available',
    tagline: 'Good for simple tasks · 128K context',
    url: 'https://chatgpt.com',
    signupUrl: 'https://platform.openai.com/api-keys',
    keyPrefix: 'sk-',
    strengths: ['factual', 'general', 'translation'],
    group: 'free',
    sortOrder: 3,
  },
  'mistral': {
    id: 'mistral',
    name: 'Mistral',
    provider: 'Mistral AI',
    tier: 'free',
    tierLabel: 'Free API tier',
    tagline: 'Strong multilingual · European languages',
    url: 'https://chat.mistral.ai',
    signupUrl: 'https://console.mistral.ai/api-keys',
    keyPrefix: '',
    strengths: ['factual', 'writing', 'general', 'multilingual'],
    group: 'free',
    sortOrder: 4,
  },
  'perplexity': {
    id: 'perplexity',
    name: 'Perplexity',
    provider: 'Perplexity AI',
    tier: 'free',
    tierLabel: 'Free search tier',
    tagline: 'Best for research & factual lookups',
    url: 'https://www.perplexity.ai',
    signupUrl: 'https://www.perplexity.ai/settings/api',
    keyPrefix: 'pplx-',
    strengths: ['factual', 'research'],
    group: 'free',
    sortOrder: 5,
  },
  'cohere': {
    id: 'cohere',
    name: 'Cohere Command R+',
    provider: 'Cohere',
    tier: 'free',
    tierLabel: '1,000 req/mo free',
    tagline: 'RAG & enterprise · good summarizer',
    url: 'https://coral.cohere.com',
    signupUrl: 'https://dashboard.cohere.com/api-keys',
    keyPrefix: '',
    strengths: ['factual', 'writing', 'general'],
    group: 'free',
    sortOrder: 6,
  },

  // ── Premium Models ──
  'claude': {
    id: 'claude',
    name: 'Claude',
    provider: 'Anthropic',
    tier: 'paid',
    tierLabel: 'Paid subscription',
    tagline: 'Best for code, writing & deep analysis',
    url: 'https://claude.ai',
    signupUrl: 'https://console.anthropic.com/settings/keys',
    keyPrefix: 'sk-ant-',
    strengths: ['code', 'writing', 'analysis', 'math', 'long-context'],
    group: 'premium',
    sortOrder: 1,
  },
  'gpt4o': {
    id: 'gpt4o',
    name: 'ChatGPT',
    provider: 'OpenAI',
    tier: 'paid',
    tierLabel: 'Paid subscription',
    tagline: 'Best multimodal · vision & audio',
    url: 'https://chatgpt.com',
    signupUrl: 'https://platform.openai.com/api-keys',
    keyPrefix: 'sk-',
    strengths: ['image', 'multimodal', 'general', 'code', 'writing'],
    group: 'premium',
    sortOrder: 2,
  },
  'gemini-pro': {
    id: 'gemini-pro',
    name: 'Gemini',
    provider: 'Google',
    tier: 'paid',
    tierLabel: 'Paid subscription',
    tagline: 'Top benchmarks · 1M context window',
    url: 'https://gemini.google.com',
    signupUrl: 'https://aistudio.google.com/apikey',
    keyPrefix: 'AI',
    strengths: ['code', 'math', 'multimodal', 'long-context', 'general'],
    group: 'premium',
    sortOrder: 3,
  },
  'deepseek': {
    id: 'deepseek',
    name: 'DeepSeek',
    provider: 'DeepSeek',
    tier: 'budget',
    tierLabel: 'Pay-per-use',
    tagline: 'Math beast · IMO gold medal · 37x cheaper than Claude',
    url: 'https://chat.deepseek.com',
    signupUrl: 'https://platform.deepseek.com/api_keys',
    keyPrefix: 'sk-',
    strengths: ['math', 'code', 'analysis'],
    group: 'premium',
    sortOrder: 4,
  },
  'grok': {
    id: 'grok',
    name: 'Grok',
    provider: 'xAI',
    tier: 'budget',
    tierLabel: 'Free + paid tiers',
    tagline: 'Fast · real-time info · vision',
    url: 'https://grok.com',
    signupUrl: 'https://console.x.ai/',
    keyPrefix: 'xai-',
    strengths: ['general', 'factual', 'multimodal'],
    group: 'premium',
    sortOrder: 5,
  },

  // ── OpenRouter (long tail) ──
  'openrouter': {
    id: 'openrouter',
    name: 'OpenRouter',
    provider: 'OpenRouter',
    tier: 'varies',
    tierLabel: '200+ models · one API key',
    tagline: 'Access every model through one key',
    url: 'https://openrouter.ai',
    signupUrl: 'https://openrouter.ai/keys',
    keyPrefix: 'sk-or-',
    strengths: ['general'],
    group: 'openrouter',
    sortOrder: 1,
  },
};

/**
 * Save a model's API key (encrypted)
 */
export async function saveKey(modelId, apiKey) {
  const key = deriveKey();
  const encrypted = xorEncrypt(apiKey, key);
  const data = await getAll();
  if (!data.keys) data.keys = {};
  data.keys[modelId] = encrypted;
  await chrome.storage.local.set({ byok: data });
}

/**
 * Get a model's API key (decrypted)
 */
export async function getKey(modelId) {
  const data = await getAll();
  if (!data.keys || !data.keys[modelId]) return null;
  const key = deriveKey();
  return xorDecrypt(data.keys[modelId], key);
}

/**
 * Remove a model's API key
 */
export async function removeKey(modelId) {
  const data = await getAll();
  if (data.keys) {
    delete data.keys[modelId];
    await chrome.storage.local.set({ byok: data });
  }
}

/**
 * Get list of configured model IDs
 */
export async function getConfiguredModels() {
  const data = await getAll();
  return Object.keys(data.keys || {});
}

/**
 * Save user preferences
 */
export async function savePrefs(prefs) {
  const data = await getAll();
  data.prefs = { ...data.prefs, ...prefs };
  await chrome.storage.local.set({ byok: data });
}

/**
 * Get user preferences
 */
export async function getPrefs() {
  const data = await getAll();
  return data.prefs || {};
}

/**
 * Log a routing event for usage tracking
 */
export async function logUsage(event) {
  const data = await getAll();
  if (!data.usage) data.usage = [];
  
  data.usage.push({
    timestamp: Date.now(),
    taskType: event.taskType,
    complexity: event.complexity,
    modelUsed: event.modelUsed,
    modelSaved: event.modelSaved, // which premium model was NOT used
    tokensSaved: event.tokensSaved || 0
  });
  
  // Keep only last 30 days of usage
  const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
  data.usage = data.usage.filter(u => u.timestamp > thirtyDaysAgo);
  
  await chrome.storage.local.set({ byok: data });
}

/**
 * Get usage stats
 */
export async function getUsageStats() {
  const data = await getAll();
  const usage = data.usage || [];
  
  const today = new Date().setHours(0, 0, 0, 0);
  const todayUsage = usage.filter(u => u.timestamp >= today);
  
  const totalRouted = usage.length;
  const todayRouted = todayUsage.length;
  const savedToday = todayUsage.filter(u => u.complexity === 'simple').length;
  const savedTotal = usage.filter(u => u.complexity === 'simple').length;
  
  // Count by model
  const byModel = {};
  for (const u of usage) {
    byModel[u.modelUsed] = (byModel[u.modelUsed] || 0) + 1;
  }
  
  return {
    totalRouted,
    todayRouted,
    savedToday,
    savedTotal,
    byModel
  };
}

/**
 * Get all stored data
 */
async function getAll() {
  const result = await chrome.storage.local.get('byok');
  return result.byok || {};
}
