// ══════════════════════════════════════════
// RouteMe Content Script v0.5.1 — ORCHESTRATOR
// ══════════════════════════════════════════

const currentSite = detectSite();
let badge = null;
let lastClassification = null;
let isNewConversation = true;
let conversationUrl = window.location.href;
let dismissedModels = new Set();
let currentPromptText = '';
let conversationDepth = 0; // number of exchange pairs (user+assistant)

function detectSite() {
  const host = window.location.hostname;
  if (host.includes('claude.ai')) return 'claude';
  if (host.includes('chatgpt.com') || host.includes('chat.openai.com')) return 'chatgpt';
  if (host.includes('gemini.google.com')) return 'gemini';
  if (host.includes('groq.com')) return 'groq';
  if (host.includes('chat.deepseek.com')) return 'deepseek';
  if (host.includes('grok.com')) return 'grok';
  if (host.includes('chat.mistral.ai')) return 'mistral';
  if (host.includes('perplexity.ai')) return 'perplexity';
  return null;
}

// ── Input Monitoring ──

function setupInputMonitor() {
  const selectors = {
    claude: '[contenteditable="true"]',
    chatgpt: '#prompt-textarea, [contenteditable="true"]',
    gemini: '[contenteditable="true"], .ql-editor',
    groq: 'textarea, [contenteditable="true"]',
    deepseek: 'textarea, [contenteditable="true"]',
    grok: 'textarea, [contenteditable="true"]',
    mistral: 'textarea, [contenteditable="true"]',
    perplexity: 'textarea, [contenteditable="true"]',
  };
  const selector = selectors[currentSite];
  if (!selector) return;

  let debounceTimer = null;

  function monitorInput(inputEl) {
    if (inputEl.dataset.byokMonitored === 'true') return;
    inputEl.dataset.byokMonitored = 'true';

    const DEBOUNCE_MS = 1200;
    const MIN_CHARS = 3;

    const handler = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        const text = inputEl.textContent || inputEl.innerText || inputEl.value || '';
        if (text.trim().length >= MIN_CHARS) {
          classifyAndSuggest(text.trim());
        } else {
          hideBadge();
        }
      }, DEBOUNCE_MS);
    };

    inputEl.addEventListener('input', handler);
    inputEl.addEventListener('keyup', handler);
    new MutationObserver(handler).observe(inputEl, { childList: true, subtree: true, characterData: true });

    log(' Monitoring input field');
  }

  new MutationObserver(() => {
    const el = document.querySelector(selector);
    if (el) monitorInput(el);
  }).observe(document.body, { childList: true, subtree: true });

  const el = document.querySelector(selector);
  if (el) monitorInput(el);
}

// ── Classify & Suggest ──

async function classifyAndSuggest(text) {
  try {
    // Check if paused
    const { byok_paused } = await chrome.storage.local.get('byok_paused');
    if (byok_paused) return;

    currentPromptText = text;
    const result = await chrome.storage.local.get('byok');
    const data = result.byok || {};
    const keyModels = Object.keys(data.keys || {});
    // Include reroute-only models (no keys needed) as available targets
    const rerouteModels = Object.keys(MODEL_INFO).filter(m => MODEL_INFO[m].rerouteOnly);
    const configuredModels = [...new Set([...keyModels, ...rerouteModels])];

    if (configuredModels.length < 2) {
      log(' Need 2+ models available');
      return;
    }

    if (isShortFollowup(text) && lastClassification && !isNewConversation) {
      log(` Short follow-up "${text}" → staying on current model`);
      hideBadge();
      return;
    }

    let classification;
    if (hasPastedCode(text)) {
      classification = { taskType: 'code', complexity: 'complex', confidence: 0.95 };
      log(' Pasted code detected → code/complex');
    } else {
      classification = classify(text);
    }

    const currentModel = SITE_TO_MODEL[currentSite];
    const routing = await pickModel(classification, configuredModels, currentModel);

    if (routing.shouldSwitch && dismissedModels.has(routing.model)) {
      log(` ${routing.model} was dismissed this session — suppressing`);
      hideBadge();
      return;
    }

    if (routing.reason?.includes('file') && !isNewConversation) {
      log(' File routing suppressed (mid-conversation)');
      hideBadge();
      return;
    }

    // Update conversation depth
    conversationDepth = getConversationDepth();

    // Deep conversations (5+ exchanges) — never suggest switching regardless of prompt
    if (conversationDepth >= 5 && routing.shouldSwitch) {
      log(` Deep conversation (${conversationDepth} exchanges) — staying on ${SITE_TO_MODEL[currentSite]}`);
      hideBadge();
      return;
    }

    if (!isNewConversation && classification.complexity === 'simple' && routing.shouldSwitch) {
      const relevance = analyzeQueryRelevance(text);
      if (relevance.related) {
        log(` Simple but related mid-conversation (overlap: ${relevance.overlapTerms.join(', ')}) — staying`);
        hideBadge();
        return;
      }
      log(` Unrelated simple query mid-conversation (score: ${relevance.score}) → offering free route`);
      showInlineRoutePrompt(routing, text, classification);
      return;
    }

    log(` ${classification.complexity}/${classification.taskType} (${classification.confidence}) → ${routing.model} | ${routing.reason}`);

    showSuggestion(routing);
  } catch (err) {
    console.error('[RouteMe] Error:', err);
  }
}

// ── Message Count Tracker ──

const FREE_PLAN_LIMITS = {
  chatgpt:  { messages: 15, windowHours: 3, label: '~15 msgs / 3 hrs' },
  gemini:   { messages: 50, windowHours: 24, label: '~50 msgs / day' },
  groq:     { messages: 30, windowHours: 1, label: '30 msgs / min' },
  grok:     { messages: 10, windowHours: 2, label: '~10 msgs / 2 hrs' },
};

async function trackMessageSent() {
  try {
    const result = await chrome.storage.local.get('byok_msg_log');
    const log = result.byok_msg_log || {};
    const siteKey = currentSite;
    if (!log[siteKey]) log[siteKey] = [];

    log[siteKey].push(Date.now());

    const cutoff = Date.now() - (24 * 60 * 60 * 1000);
    log[siteKey] = log[siteKey].filter(ts => ts > cutoff);

    await chrome.storage.local.set({ byok_msg_log: log });

    const limit = FREE_PLAN_LIMITS[siteKey];
    if (limit) {
      const windowMs = limit.windowHours * 60 * 60 * 1000;
      const windowStart = Date.now() - windowMs;
      const recentCount = log[siteKey].filter(ts => ts > windowStart).length;
      const remaining = Math.max(0, limit.messages - recentCount);

      if (remaining <= 3 && remaining > 0) {
        log(` ⚠️ ~${remaining} messages remaining on ${siteKey}`);
        showLimitWarning(remaining, siteKey);
      }
    }
  } catch (e) {
    console.error('[RouteMe] Message tracking error:', e);
  }
}

function showLimitWarning(remaining, site) {
  if (!badge) badge = createBadge();
  const el = badge.querySelector('.byok-badge-suggestion');
  el.textContent = `⚠️ ~${remaining} messages left on ${MODEL_INFO[SITE_TO_MODEL[site]]?.name || site}`;
  el.style.color = '#f59e0b';
  el.style.cursor = 'default';
  el.onclick = null;
  badge.style.display = 'block';

  setTimeout(() => {
    if (el.textContent.includes('messages left')) badge.style.display = 'none';
  }, 5000);
}

function setupSubmitDetector() {
  const chatSelectors = {
    claude: '[class*="response"], [data-testid*="message"], .font-claude-message',
    chatgpt: '[data-message-author-role="assistant"]',
    gemini: '.model-response-text, [class*="response-container"]',
    groq: '[class*="assistant"], [class*="response"]',
    deepseek: '[class*="assistant"], [class*="response"]',
    grok: '[class*="assistant"], [class*="response"]',
    mistral: '[class*="assistant"], [class*="response"]',
    perplexity: '[class*="answer"], [class*="response"]',
  };
  const selector = chatSelectors[currentSite];
  if (!selector) return;

  let lastResponseCount = document.querySelectorAll(selector).length;

  new MutationObserver(() => {
    const currentCount = document.querySelectorAll(selector).length;
    if (currentCount > lastResponseCount) {
      lastResponseCount = currentCount;
      trackMessageSent();
      log(` Message detected (${currentCount} responses on page)`);
    }
  }).observe(document.body, { childList: true, subtree: true });
}

// ── Navigation ──

function getConversationDepth() {
  const responseSelectors = {
    claude: '[data-testid="chat-message-assistant"]',
    chatgpt: '[data-message-author-role="assistant"]',
    gemini: '.model-response-text, [class*="response-container"]',
    groq: '[class*="assistant"]',
    deepseek: '[class*="assistant"]',
    grok: '[class*="assistant"]',
    mistral: '[class*="assistant"]',
    perplexity: '[class*="answer"]',
  };
  const sel = responseSelectors[currentSite];
  if (!sel) return 0;
  return document.querySelectorAll(sel).length;
}

function detectNewConversation() {
  const newConvoPatterns = {
    claude: /claude\.ai\/(new|$|\?)/,
    chatgpt: /chatgpt\.com\/($|\?)/,
    gemini: /gemini\.google\.com\/app($|\?)/,
    groq: /chat\.groq\.com\/($|\?)/,
    deepseek: /chat\.deepseek\.com\/($|\?)/,
    grok: /grok\.com\/($|\?)/,
    mistral: /chat\.mistral\.ai\/(chat)?($|\?)/,
    perplexity: /perplexity\.ai\/($|\?|search\/new)/,
  };
  const pattern = newConvoPatterns[currentSite];
  if (pattern && pattern.test(window.location.href)) return true;

  const responseSelectors = {
    claude: '[data-testid="chat-message-assistant"]',
    chatgpt: '[data-message-author-role="assistant"]',
    gemini: '.model-response-text, [class*="response-container"]',
    groq: '[class*="assistant"], [class*="response"]',
    deepseek: '[class*="assistant"], [class*="response"]',
    grok: '[class*="assistant"], [class*="response"]',
    mistral: '[class*="assistant"], [class*="response"]',
    perplexity: '[class*="answer"], [class*="response"]',
  };
  const sel = responseSelectors[currentSite];
  if (sel && document.querySelectorAll(sel).length === 0) return true;

  return false;
}

function setupNavigationWatcher() {
  let lastUrl = window.location.href;
  new MutationObserver(() => {
    if (window.location.href !== lastUrl) {
      const oldUrl = lastUrl;
      lastUrl = window.location.href;
      conversationUrl = lastUrl;
      const wasNew = isNewConversation;
      isNewConversation = detectNewConversation();
      if (isNewConversation && !wasNew) {
        dismissedModels.clear();
        lastClassification = null;
        log(` New conversation detected (${oldUrl} → ${lastUrl})`);
      }
    }
  }).observe(document.body, { childList: true, subtree: true });

  window.addEventListener('popstate', () => {
    conversationUrl = window.location.href;
    isNewConversation = detectNewConversation();
    if (isNewConversation) {
      dismissedModels.clear();
      lastClassification = null;
    }
  });
}

// ── Auto-Paste ──

async function checkAutoPaste() {
  try {
    const check = await chrome.storage.local.get('byok_transfer');
    if (!check.byok_transfer) return;
  } catch (e) {
    return;
  }

  const url = new URL(window.location.href);
  if (url.searchParams.has('byok') || url.searchParams.has('t')) {
    url.searchParams.delete('byok');
    url.searchParams.delete('t');
    window.history.replaceState({}, '', url.toString());
  }

  log(' Auto-paste: found transfer data, waiting for input field...');

  const selectors = {
    claude: '[contenteditable="true"]',
    chatgpt: '#prompt-textarea, [contenteditable="true"]',
    gemini: '[contenteditable="true"], .ql-editor',
    groq: 'textarea, [contenteditable="true"]',
    deepseek: 'textarea, [contenteditable="true"]',
    grok: 'textarea, [contenteditable="true"]',
    mistral: 'textarea, [contenteditable="true"]',
    perplexity: 'textarea, [contenteditable="true"]',
  };
  const selector = selectors[currentSite];
  if (!selector) return;

  let attempts = 0;
  const interval = setInterval(async () => {
    attempts++;
    const inputEl = document.querySelector(selector);
    if (!inputEl && attempts < 50) return;
    clearInterval(interval);

    if (!inputEl) {
      log(' Auto-paste: input field not found');
      return;
    }

    let text = null;
    try {
      const result = await chrome.storage.local.get('byok_transfer');
      if (result.byok_transfer) {
        text = result.byok_transfer;
        await chrome.storage.local.remove('byok_transfer');
        log(` Auto-paste: read ${text.length} chars from storage transfer`);
      }
    } catch (e) {
      log(' Auto-paste: storage read failed', e);
    }

    if (!text) {
      log(' Auto-paste: no transfer text found');
      return;
    }

    inputEl.focus();
    if (inputEl.contentEditable === 'true') {
      document.execCommand('selectAll', false, null);
      document.execCommand('insertText', false, text);
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));
      inputEl.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      inputEl.value = text;
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    }

    log(` Auto-paste: inserted ${text.length} chars`);
  }, 200);
}

// ══════════════════════════════════════════
// INIT
// ══════════════════════════════════════════

if (currentSite) {
  const isByokRedirect = new URLSearchParams(window.location.search).has('byok');
  const transferCheck = await chrome.storage.local.get('byok_transfer').catch(() => ({}));
  const hasPendingTransfer = !!transferCheck.byok_transfer;

  if (!isByokRedirect && !hasPendingTransfer) {
    createBadge();
    setupInputMonitor();
  } else {
    log(' Arrived from RouteMe redirect — suppressing badge');
  }
  setupSubmitDetector();
  setupRateLimitDetector();
  setupNavigationWatcher();
  isNewConversation = detectNewConversation();
  checkAutoPaste();
  checkExistingQueue();
  window.__byokTestCompact = async () => {
    log('[TEST] Scraping conversation...');
    const convo = scrapeConversation();
    log(`[TEST] Found ${convo.length} messages`);
    if (convo.length === 0) { log('[TEST] No messages found'); return; }

    const alt = await findAlternativeFreeModel();
    if (!alt) { log('[TEST] No free API key available'); return; }
    log(`[TEST] Using ${alt.name} for compaction`);

    if (convo.length <= 4) {
      log('[TEST] Short convo — would use verbatim (no API call)');
      const text = convo.map(m => `${m.role}: ${m.text.slice(0, 100)}`).join('\n');
      log('[TEST] Content:\n' + text);
      return;
    }

    const summary = await compactViaAPI(alt, convo);
    log('[TEST] Summary:', summary);
  };

  log(` v0.5.1 active on ${currentSite}`);
}
