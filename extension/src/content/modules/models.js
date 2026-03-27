// ══════════════════════════════════════════
// MODEL ROUTING
// ══════════════════════════════════════════

// Model info keyed by RouteMe storage key
const MODEL_INFO = {
  'claude':       { name: 'Claude', url: 'https://claude.ai/new', tier: 'premium', vision: true, files: true },
  'gpt4o':        { name: 'GPT-4o', url: 'https://chatgpt.com', tier: 'premium', vision: true, files: true },
  'gpt4o-mini':   { name: 'GPT-4o Mini', url: 'https://chatgpt.com', tier: 'free', vision: true, files: false, dailyLimit: 999, resetMinutes: 180, loginRequired: false },
  'gemini-pro':   { name: 'Gemini Pro', url: 'https://gemini.google.com/app', tier: 'premium', vision: true, files: true, loginRequired: true },
  'gemini-flash': { name: 'Gemini Flash', url: 'https://gemini.google.com/app', tier: 'free', vision: true, files: true, dailyLimit: 1500, resetMinutes: 1440, loginRequired: true },
  'groq':         { name: 'Groq (Llama)', url: 'https://chat.groq.com', tier: 'free', vision: false, files: false, dailyLimit: 1800, resetMinutes: 1440, loginRequired: false },
  'mistral':      { name: 'Mistral', url: 'https://chat.mistral.ai', tier: 'free', vision: false, files: false, dailyLimit: 999, resetMinutes: 1440, loginRequired: false },
  'deepseek':     { name: 'DeepSeek', url: 'https://chat.deepseek.com', tier: 'free', vision: false, files: false, dailyLimit: 999, resetMinutes: 1440, loginRequired: true },
  'grok':         { name: 'Grok', url: 'https://grok.com', tier: 'free', vision: true, files: true, dailyLimit: 999, resetMinutes: 120, loginRequired: false },
  'perplexity':   { name: 'Perplexity', url: 'https://www.perplexity.ai', tier: 'free', vision: false, files: false, dailyLimit: 999, resetMinutes: 240, loginRequired: false },
  // Reroute-only models (no content script needed, no compaction API)
  'huggingchat':  { name: 'HuggingChat', url: 'https://huggingface.co/chat', tier: 'free', vision: false, files: false, dailyLimit: 999, resetMinutes: 1440, compaction: true, loginRequired: false },
  'meta-ai':      { name: 'Meta AI', url: 'https://meta.ai', tier: 'free', vision: true, files: false, dailyLimit: 999, resetMinutes: 1440, rerouteOnly: true, loginRequired: false },
  'copilot':      { name: 'Copilot', url: 'https://copilot.microsoft.com', tier: 'free', vision: true, files: true, dailyLimit: 999, resetMinutes: 1440, rerouteOnly: true, loginRequired: false },
  'duckai':       { name: 'Duck.ai', url: 'https://duck.ai', tier: 'free', vision: false, files: false, dailyLimit: 999, resetMinutes: 1440, rerouteOnly: true, loginRequired: false },
};

const SITE_TO_MODEL = {
  claude: 'claude', chatgpt: 'gpt4o', gemini: 'gemini-pro',
  groq: 'groq', deepseek: 'deepseek', grok: 'grok', mistral: 'mistral',
  perplexity: 'perplexity',
  // New models don't need SITE_TO_MODEL (no content script on their sites)
};

// Strength rankings by task type (1 = best)
// Rankings balance quality + frictionless access (no-login models preferred when quality is close)
const TASK_RANKINGS = {
  code:        ['claude', 'gpt4o', 'deepseek', 'gemini-pro', 'gpt4o-mini', 'copilot', 'huggingchat', 'groq', 'gemini-flash', 'mistral'],
  writing:     ['claude', 'gpt4o', 'gemini-pro', 'gpt4o-mini', 'copilot', 'meta-ai', 'mistral', 'groq', 'gemini-flash', 'huggingchat'],
  analysis:    ['claude', 'gpt4o', 'gemini-pro', 'deepseek', 'gpt4o-mini', 'copilot', 'huggingchat', 'groq'],
  math:        ['deepseek', 'claude', 'gemini-pro', 'gpt4o', 'copilot', 'huggingchat', 'groq', 'gemini-flash'],
  translation: ['gemini-pro', 'gpt4o', 'copilot', 'meta-ai', 'gemini-flash', 'mistral', 'claude', 'groq'],
  image:       ['gpt4o', 'gemini-pro', 'claude', 'copilot', 'meta-ai', 'grok', 'gemini-flash'],
  factual:     ['perplexity', 'copilot', 'duckai', 'gpt4o-mini', 'gemini-flash', 'groq', 'gpt4o', 'claude'],
  casual:      ['gpt4o-mini', 'meta-ai', 'duckai', 'copilot', 'perplexity', 'grok', 'gemini-flash', 'groq', 'gpt4o'],
  general:     ['claude', 'gpt4o', 'gemini-pro', 'copilot', 'gpt4o-mini', 'meta-ai', 'deepseek', 'huggingchat', 'groq', 'gemini-flash'],
};

// ── Usage tracking (per-day per-model) ──
// ── Rate limit cooldown tracking ──
async function markRateLimited(modelId) {
  try {
    const result = await chrome.storage.local.get('byok_ratelimits');
    const limits = result.byok_ratelimits || {};
    const resetMin = MODEL_INFO[modelId]?.resetMinutes || 1440;
    limits[modelId] = { hitAt: Date.now(), resetsAt: Date.now() + resetMin * 60 * 1000 };
    await chrome.storage.local.set({ byok_ratelimits: limits });
    log(` 📋 ${modelId} marked rate-limited, resets in ${resetMin}m`);
  } catch {}
}

async function isModelAvailable(modelId) {
  try {
    const result = await chrome.storage.local.get('byok_ratelimits');
    const limits = result.byok_ratelimits || {};
    const entry = limits[modelId];
    if (!entry) return true;
    if (Date.now() >= entry.resetsAt) {
      // Expired — clean up
      delete limits[modelId];
      await chrome.storage.local.set({ byok_ratelimits: limits });
      return true;
    }
    return false;
  } catch { return true; }
}

async function getRateLimitStatus() {
  try {
    const result = await chrome.storage.local.get('byok_ratelimits');
    const limits = result.byok_ratelimits || {};
    const status = {};
    const now = Date.now();
    for (const [modelId, entry] of Object.entries(limits)) {
      if (now >= entry.resetsAt) continue;
      const minsLeft = Math.ceil((entry.resetsAt - now) / 60000);
      status[modelId] = { minsLeft, resetsAt: entry.resetsAt };
    }
    return status;
  } catch { return {}; }
}

async function getUsageToday(modelId) {
  try {
    const result = await chrome.storage.local.get('byok_usage');
    const usage = result.byok_usage || {};
    const today = new Date().toISOString().slice(0, 10);
    return usage[`${modelId}_${today}`] || 0;
  } catch { return 0; }
}

// Estimated cost per message at API rates (input + output tokens)
const MODEL_COST_PER_MSG = {
  'claude':       0.0195,
  'gpt4o':        0.0105,
  'gpt4o-mini':   0.00048,
  'gemini-pro':   0.00725,
  'gemini-flash': 0,
  'groq':         0,
  'deepseek':     0.00139,
  'grok':         0.006,
  'mistral':      0.002,
  'perplexity':   0,
  'huggingchat':  0,
  'meta-ai':      0,
  'copilot':      0,
  'duckai':       0,
};

async function incrementUsage(modelId) {
  try {
    const result = await chrome.storage.local.get('byok_usage');
    const usage = result.byok_usage || {};
    const today = new Date().toISOString().slice(0, 10);
    const key = `${modelId}_${today}`;
    usage[key] = (usage[key] || 0) + 1;
    // Clean old days
    for (const k of Object.keys(usage)) {
      if (!k.endsWith(today)) delete usage[k];
    }
    await chrome.storage.local.set({ byok_usage: usage });
  } catch {}
}

async function trackSavings(fromModel, toModel, queryText) {
  try {
    const fromCost = MODEL_COST_PER_MSG[fromModel] || 0;
    const toCost = MODEL_COST_PER_MSG[toModel] || 0;
    const saved = fromCost - toCost;
    if (saved <= 0) return;

    const wordCount = queryText.split(/\s+/).length;
    const lengthMultiplier = Math.max(1, wordCount / 20);
    const adjustedSaved = saved * lengthMultiplier;

    const result = await chrome.storage.local.get('byok_savings');
    const savings = result.byok_savings || { total: 0, count: 0, daily: {}, history: [] };
    const today = new Date().toISOString().slice(0, 10);

    savings.total += adjustedSaved;
    savings.count += 1;
    savings.daily[today] = (savings.daily[today] || 0) + adjustedSaved;

    savings.history.push({
      from: fromModel,
      to: toModel,
      saved: adjustedSaved,
      ts: Date.now(),
    });
    if (savings.history.length > 50) savings.history = savings.history.slice(-50);

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30);
    const cutoffStr = cutoff.toISOString().slice(0, 10);
    for (const day of Object.keys(savings.daily)) {
      if (day < cutoffStr) delete savings.daily[day];
    }

    await chrome.storage.local.set({ byok_savings: savings });
    log(` 💰 Saved ~$${adjustedSaved.toFixed(4)} (${fromModel} → ${toModel})`);
  } catch (e) {
    console.error('[RouteMe] Savings tracking error:', e);
  }
}
