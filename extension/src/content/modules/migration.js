// ══════════════════════════════════════════
// CONTEXT MIGRATION (Compact + Switch)
// ══════════════════════════════════════════

const FREE_MODEL_APIS = {
  'gemini-flash': {
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
    buildRequest: (apiKey, prompt) => ({
      url: `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      body: { contents: [{ parts: [{ text: prompt }] }] },
      extractResponse: (data) => data?.candidates?.[0]?.content?.parts?.[0]?.text || null,
    }),
  },
  'groq': {
    endpoint: 'https://api.groq.com/openai/v1/chat/completions',
    buildRequest: (apiKey, prompt) => ({
      url: 'https://api.groq.com/openai/v1/chat/completions',
      headers: { 'Authorization': `Bearer ${apiKey}` },
      body: { model: 'llama-3.3-70b-versatile', messages: [{ role: 'user', content: prompt }], max_tokens: 1000 },
      extractResponse: (data) => data?.choices?.[0]?.message?.content || null,
    }),
  },
  'gpt4o-mini': {
    endpoint: 'https://api.openai.com/v1/chat/completions',
    buildRequest: (apiKey, prompt) => ({
      url: 'https://api.openai.com/v1/chat/completions',
      headers: { 'Authorization': `Bearer ${apiKey}` },
      body: { model: 'gpt-4o-mini', messages: [{ role: 'user', content: prompt }], max_tokens: 1000 },
      extractResponse: (data) => data?.choices?.[0]?.message?.content || null,
    }),
  },
  'mistral': {
    endpoint: 'https://api.mistral.ai/v1/chat/completions',
    buildRequest: (apiKey, prompt) => ({
      url: 'https://api.mistral.ai/v1/chat/completions',
      headers: { 'Authorization': `Bearer ${apiKey}` },
      body: { model: 'mistral-large-latest', messages: [{ role: 'user', content: prompt }], max_tokens: 1000 },
      extractResponse: (data) => data?.choices?.[0]?.message?.content || null,
    }),
  },
  'cohere': {
    endpoint: 'https://api.cohere.com/v2/chat',
    buildRequest: (apiKey, prompt) => ({
      url: 'https://api.cohere.com/v2/chat',
      headers: { 'Authorization': `Bearer ${apiKey}` },
      body: { model: 'command-r-plus', messages: [{ role: 'user', content: prompt }] },
      extractResponse: (data) => data?.message?.content?.[0]?.text || null,
    }),
  },
  'huggingchat': {
    endpoint: 'https://api-inference.huggingface.co/models/meta-llama/Llama-3.3-70B-Instruct/v1/chat/completions',
    buildRequest: (apiKey, prompt) => ({
      url: 'https://api-inference.huggingface.co/models/meta-llama/Llama-3.3-70B-Instruct/v1/chat/completions',
      headers: { 'Authorization': `Bearer ${apiKey}` },
      body: { model: 'meta-llama/Llama-3.3-70B-Instruct', messages: [{ role: 'user', content: prompt }], max_tokens: 1000 },
      extractResponse: (data) => data?.choices?.[0]?.message?.content || null,
    }),
  },
  'deepseek': {
    endpoint: 'https://api.deepseek.com/v1/chat/completions',
    buildRequest: (apiKey, prompt) => ({
      url: 'https://api.deepseek.com/v1/chat/completions',
      headers: { 'Authorization': `Bearer ${apiKey}` },
      body: { model: 'deepseek-chat', messages: [{ role: 'user', content: prompt }], max_tokens: 1000 },
      extractResponse: (data) => data?.choices?.[0]?.message?.content || null,
    }),
  },
};

async function findAlternativeFreeModel() {
  try {
    const result = await chrome.storage.local.get('byok');
    const data = result.byok || {};
    const keys = data.keys || {};
    const currentModelId = SITE_TO_MODEL[currentSite];

    const priority = ['gemini-flash', 'groq', 'deepseek', 'huggingchat', 'gpt4o-mini', 'mistral', 'cohere'];

    for (const modelId of priority) {
      if (modelId === currentModelId) continue;
      if (!keys[modelId]) continue;
      if (!FREE_MODEL_APIS[modelId]) continue;

      const key = deriveKeyForStorage();
      const apiKey = xorDecryptForStorage(keys[modelId], key);
      if (!apiKey) continue;

      return {
        modelId,
        name: MODEL_INFO[modelId]?.name || modelId,
        apiKey,
        apiConfig: FREE_MODEL_APIS[modelId],
      };
    }
  } catch (e) {
    console.error('[RouteMe] Error finding alternative model:', e);
  }
  return null;
}

function deriveKeyForStorage() {
  const extensionId = chrome?.runtime?.id || 'byok-dev-mode';
  const salt = 'byok-local-encrypt-v1';
  let key = '';
  for (let i = 0; i < salt.length; i++) {
    key += String.fromCharCode(salt.charCodeAt(i) ^ extensionId.charCodeAt(i % extensionId.length));
  }
  return key;
}

function xorDecryptForStorage(encoded, key) {
  try {
    const text = atob(encoded);
    let result = '';
    for (let i = 0; i < text.length; i++) {
      result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
    }
    return result;
  } catch (e) {
    return null;
  }
}

async function compactViaAPI(altModel, conversation) {
  const compactionPrompt = `You are a conversation compactor. Summarize the following conversation concisely, preserving:
- Key topics and decisions made
- Specific technical details (variable names, error messages, file paths, etc.)
- The user's current goal/question

Keep it under 500 words. Be factual, not conversational.

CONVERSATION:
${conversation.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`).join('\n\n')}

SUMMARY:`;

  const { url, headers, body, extractResponse } = altModel.apiConfig.buildRequest(altModel.apiKey, compactionPrompt);

  try {
    log(` Compacting via ${altModel.name} (routed through service worker)...`);

    const result = await chrome.runtime.sendMessage({
      type: 'COMPACT_API',
      payload: { url, headers, body },
    });

    if (!result || result.error) {
      console.error(`[RouteMe] Compaction API error: ${result?.error || 'no response'}`);
      return null;
    }

    const summary = extractResponse(result.data);
    if (summary) {
      log(` Compaction done (${summary.length} chars)`);
    }
    return summary;
  } catch (e) {
    console.error('[RouteMe] Compaction error:', e);
    return null;
  }
}

async function compactAndMigrate(targetModelId, pendingQuery) {
  const statusEl = document.getElementById('byok-rl-status');
  const migrateBtn = document.getElementById('byok-rl-migrate');

  if (migrateBtn) {
    migrateBtn.textContent = '🔄 Compacting conversation...';
    migrateBtn.style.opacity = '0.6';
    migrateBtn.disabled = true;
  }
  if (statusEl) {
    statusEl.style.cssText = 'display:block;color:#60a5fa;margin-top:8px;font-size:11px;';
    statusEl.textContent = 'Scraping conversation...';
  }

  const conversation = scrapeConversation();
  const validConvo = conversation.filter(m => m.text && m.text.length > 0);
  log(` Migration: ${conversation.length} scraped, ${validConvo.length} with content`);
  validConvo.forEach((m, i) => log(`   [${i}] ${m.role}: ${m.text.slice(0, 80)}...`));

  if (validConvo.length === 0) {
    if (statusEl) {
      statusEl.textContent = '⚠️ No conversation found to compact. Try switching model instead.';
      statusEl.style.color = '#f59e0b';
    }
    if (migrateBtn) { migrateBtn.style.opacity = '1'; migrateBtn.disabled = false; migrateBtn.textContent = '🔄 Continue on ' + (MODEL_INFO[targetModelId]?.name || targetModelId) + ' (with context)'; }
    return;
  }
  const conversationToUse = validConvo;

  const altModel = await findAlternativeFreeModel();
  if (!altModel) {
    if (statusEl) {
      statusEl.textContent = '⚠️ No free API key available for compaction. Add a free model key in RouteMe settings.';
      statusEl.style.color = '#f59e0b';
    }
    if (migrateBtn) { migrateBtn.style.opacity = '1'; migrateBtn.disabled = false; }
    return;
  }

  if (statusEl) statusEl.textContent = `Compacting via ${altModel.name}...`;

  let contextText;
  if (conversationToUse.length <= 4) {
    contextText = conversationToUse.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`).join('\n\n');
    log(` Short conversation (${conversationToUse.length} msgs) — using verbatim (no API call)`);
    log(` Context text length: ${contextText.length} chars`);
  } else {
    const summary = await compactViaAPI(altModel, conversationToUse.slice(0, -2));
    if (!summary) {
      if (statusEl) statusEl.textContent = 'API compaction failed — using local summary...';
      contextText = buildCompactedContext(conversationToUse);
    } else {
      const recent = conversationToUse.slice(-2);
      const verbatim = recent.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`).join('\n\n');
      contextText = `[Conversation summary]: ${summary}\n\n[Recent messages]:\n${verbatim}`;
    }
  }

  const prefill = pendingQuery
    ? `I'm continuing a conversation from another AI. Here's the context:\n\n${contextText}\n\nMy new question: ${pendingQuery}`
    : `I'm continuing a conversation from another AI. Here's the context:\n\n${contextText}\n\nPlease acknowledge you have this context and ask how you can help.`;

  if (statusEl) statusEl.textContent = 'Redirecting...';

  const redirect = REDIRECT_CONFIG[targetModelId];
  if (redirect && redirect.method === 'url') {
    const url = `${redirect.base}?${redirect.param}=${encodeURIComponent(prefill)}`;
    window.open(url, '_blank');
  } else if (redirect) {
    await chrome.storage.local.set({ byok_transfer: prefill });
    window.open(`${redirect.base}?byok=1&t=${Date.now()}`, '_blank');
  } else {
    try {
      await navigator.clipboard.writeText(prefill);
      if (statusEl) {
        statusEl.textContent = '✓ Context copied to clipboard. Open your model and paste.';
        statusEl.style.color = '#4ade80';
      }
    } catch (e) {
      if (statusEl) {
        statusEl.textContent = '⚠️ Could not copy. Please copy manually.';
        statusEl.style.color = '#f59e0b';
      }
    }
    return;
  }

  const overlay = document.getElementById('byok-ratelimit');
  if (overlay) setTimeout(() => overlay.remove(), 1000);
  log(` ✓ Context migration to ${targetModelId} complete`);
}
