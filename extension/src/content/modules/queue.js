// ══════════════════════════════════════════
// QUEUE SYSTEM
// ══════════════════════════════════════════

let queueRetryTimer = null;
let queueResetTime = null;

async function showRateLimitUI(resetMs) {
  queueResetTime = resetMs;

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
  const inputEl = document.querySelector(selectors[currentSite]);
  const pendingText = inputEl ? (inputEl.textContent || inputEl.innerText || inputEl.value || '').trim() : '';

  const altModel = await findAlternativeFreeModel();
  const showMigration = !!altModel;
  const conversation = scrapeConversation();
  const hasContext = conversation.length > 0;

  let migrateTargetId = null;
  let migrateTargetName = '';
  if (showMigration && hasContext) {
    const redirectableModels = ['gemini-flash', 'groq', 'gpt4o-mini', 'gpt4o', 'grok', 'perplexity', 'mistral'];
    for (const m of redirectableModels) {
      if (m === SITE_TO_MODEL[currentSite]) continue;
      if (REDIRECT_CONFIG[m]) {
        migrateTargetId = m;
        migrateTargetName = MODEL_INFO[m]?.name || m;
        break;
      }
    }
  }

  let overlay = document.getElementById('byok-ratelimit');
  if (overlay) overlay.remove();

  overlay = document.createElement('div');
  overlay.id = 'byok-ratelimit';

  const resetLabel = resetMs
    ? formatTimeUntil(resetMs)
    : 'unknown (will retry automatically)';

  const migrateButtonHtml = (migrateTargetId && hasContext)
    ? `<button class="byok-rl-btn byok-rl-migrate" id="byok-rl-migrate">
         🔄 Continue on ${migrateTargetName} (with context)
       </button>`
    : '';

  overlay.innerHTML = `
    <div class="byok-rl-inner">
      <div class="byok-rl-header">
        <span class="byok-rl-icon">⏳</span>
        <span class="byok-rl-title">Usage limit reached</span>
      </div>
      <div class="byok-rl-reset">Resets in: <strong id="byok-rl-countdown">${resetLabel}</strong></div>
      <div class="byok-rl-options">
        <button class="byok-rl-btn byok-rl-queue" id="byok-rl-queue">
          ⏳ Queue & auto-send when ready
        </button>
        ${migrateButtonHtml}
        <button class="byok-rl-btn byok-rl-switch" id="byok-rl-switch">
          ↗ Switch to another model (fresh start)
        </button>
        <button class="byok-rl-btn byok-rl-dismiss" id="byok-rl-dismiss">
          ✕ Dismiss
        </button>
      </div>
      <div class="byok-rl-status" id="byok-rl-status" style="display:none;"></div>
    </div>
  `;
  document.body.appendChild(overlay);

  Object.assign(overlay.style, {
    position: 'fixed', bottom: '80px', right: '20px', zIndex: '999999',
    background: '#1a1a1a', border: '1px solid #333', borderRadius: '12px',
    padding: '16px', width: '340px', fontFamily: '-apple-system, sans-serif',
    boxShadow: '0 8px 32px rgba(0,0,0,0.5)', color: '#e0e0e0', fontSize: '13px',
  });

  overlay.querySelectorAll('.byok-rl-btn').forEach(btn => {
    Object.assign(btn.style, {
      display: 'block', width: '100%', padding: '10px', marginTop: '8px',
      border: 'none', borderRadius: '8px', cursor: 'pointer',
      fontSize: '12px', fontWeight: '600', textAlign: 'left',
    });
  });
  const queueBtn = overlay.querySelector('.byok-rl-queue');
  Object.assign(queueBtn.style, { background: '#1a3d2a', color: '#4ade80' });
  const migrateBtn = overlay.querySelector('.byok-rl-migrate');
  if (migrateBtn) Object.assign(migrateBtn.style, { background: '#2a1a4a', color: '#c084fc' });
  const switchBtn = overlay.querySelector('.byok-rl-switch');
  Object.assign(switchBtn.style, { background: '#1a2a4a', color: '#60a5fa' });
  const dismissBtn = overlay.querySelector('.byok-rl-dismiss');
  Object.assign(dismissBtn.style, { background: '#2a1a1a', color: '#999', marginTop: '4px', textAlign: 'center' });

  const header = overlay.querySelector('.byok-rl-header');
  Object.assign(header.style, { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' });
  overlay.querySelector('.byok-rl-icon').style.fontSize = '20px';
  overlay.querySelector('.byok-rl-title').style.cssText = 'font-size:15px;font-weight:700;color:#fff;';
  overlay.querySelector('.byok-rl-reset').style.cssText = 'color:#999;margin-bottom:12px;font-size:12px;';

  queueBtn.addEventListener('click', () => {
    if (pendingText) {
      queuePrompt(pendingText, resetMs);
    } else {
      const status = overlay.querySelector('#byok-rl-status');
      status.textContent = 'Type your message first, then queue it.';
      status.style.cssText = 'display:block;color:#f59e0b;margin-top:8px;font-size:11px;';
    }
  });

  if (migrateBtn && migrateTargetId) {
    migrateBtn.addEventListener('click', () => {
      compactAndMigrate(migrateTargetId, pendingText);
    });
  }

  switchBtn.addEventListener('click', () => {
    overlay.remove();
    showModelPicker();
  });

  dismissBtn.addEventListener('click', () => {
    overlay.remove();
    rateLimitDetected = false;
  });

  if (resetMs) {
    startCountdown(resetMs);
  }
}

function formatTimeUntil(resetMs) {
  const diff = Math.max(0, resetMs - Date.now());
  const hours = Math.floor(diff / (60 * 60 * 1000));
  const mins = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return `${mins}m`;
  return 'any moment now';
}

function startCountdown(resetMs) {
  const countdownEl = document.getElementById('byok-rl-countdown');
  if (!countdownEl) return;

  const interval = setInterval(() => {
    const BUFFER_MS = 60000; // 1min breathing room after reset
    const remaining = (resetMs + BUFFER_MS) - Date.now();
    if (remaining <= 0) {
      clearInterval(interval);
      countdownEl.textContent = 'Ready!';
      countdownEl.style.color = '#4ade80';
      if (queuedPrompt) {
        submitQueuedPrompt();
      }
      return;
    }
    countdownEl.textContent = formatTimeUntil(resetMs);
  }, 10000);
}

async function queuePrompt(text, resetMs) {
  queuedPrompt = { text, resetMs, queuedAt: Date.now(), site: currentSite };

  await chrome.storage.local.set({ byok_queue: queuedPrompt });

  const status = document.getElementById('byok-rl-status');
  if (status) {
    status.style.cssText = 'display:block;color:#4ade80;margin-top:8px;font-size:11px;';
    status.textContent = `✓ Queued: "${text.slice(0, 50)}${text.length > 50 ? '...' : ''}"`;
  }

  const queueBtn = document.getElementById('byok-rl-queue');
  if (queueBtn) {
    queueBtn.textContent = '✓ Queued — will auto-send when ready';
    queueBtn.style.opacity = '0.6';
    queueBtn.style.cursor = 'default';
    queueBtn.disabled = true;
  }

  log(` Prompt queued (${text.length} chars). Reset at: ${resetMs ? new Date(resetMs).toLocaleTimeString() : 'unknown'}`);

  if (!resetMs) {
    startRetryPolling();
  }
}

function startRetryPolling() {
  const intervals = [60000, 120000, 300000, 600000];
  let attempt = 0;

  function trySubmit() {
    if (!queuedPrompt) return;

    log(` Retry attempt ${attempt + 1}...`);
    submitQueuedPrompt();

    const delay = intervals[Math.min(attempt, intervals.length - 1)];
    attempt++;
    queueRetryTimer = setTimeout(trySubmit, delay);
  }

  queueRetryTimer = setTimeout(trySubmit, intervals[0]);
}

function submitQueuedPrompt() {
  if (!queuedPrompt) return;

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

  const inputEl = document.querySelector(selectors[currentSite]);
  if (!inputEl) {
    log(' Cannot submit — input field not found');
    return;
  }

  const text = queuedPrompt.text;

  inputEl.focus();
  if (inputEl.contentEditable === 'true') {
    inputEl.textContent = '';
    document.execCommand('insertText', false, text);
    inputEl.dispatchEvent(new Event('input', { bubbles: true }));
  } else {
    inputEl.value = text;
    inputEl.dispatchEvent(new Event('input', { bubbles: true }));
  }

  const submitSelectors = {
    claude: 'button[aria-label="Send message"], button:has(svg[class*="send"])',
    chatgpt: 'button[data-testid="send-button"], button[aria-label="Send prompt"]',
    gemini: 'button[aria-label="Send message"], button.send-button',
    groq: 'button[type="submit"], button[aria-label="Send"]',
    deepseek: 'button[type="submit"], button[aria-label="Send"]',
    grok: 'button[type="submit"], button[aria-label="Send"]',
    mistral: 'button[type="submit"], button[aria-label="Send"]',
    perplexity: 'button[aria-label="Submit"]',
  };

  setTimeout(() => {
    const submitBtn = document.querySelector(submitSelectors[currentSite]);
    if (submitBtn && !submitBtn.disabled) {
      submitBtn.click();
      log(` ✓ Queued prompt submitted (${text.length} chars)`);

      queuedPrompt = null;
      chrome.storage.local.remove('byok_queue');
      if (queueRetryTimer) clearTimeout(queueRetryTimer);
      rateLimitDetected = false;

      const overlay = document.getElementById('byok-ratelimit');
      if (overlay) overlay.remove();

      showQueueSuccess();
    } else {
      log(' Submit button not found or disabled — will retry');
    }
  }, 500);
}

function showQueueSuccess() {
  if (!badge) badge = createBadge();
  const el = badge.querySelector('.byok-badge-suggestion');
  el.textContent = '✓ Queued message sent!';
  el.style.color = '#4ade80';
  el.style.cursor = 'default';
  el.onclick = null;
  badge.style.display = 'block';

  setTimeout(() => {
    if (el.textContent.includes('Queued message')) badge.style.display = 'none';
  }, 5000);
}

async function checkExistingQueue() {
  try {
    const result = await chrome.storage.local.get('byok_queue');
    const queued = result.byok_queue;
    if (!queued || queued.site !== currentSite) return;

    const BUFFER_MS = 60000;
    if (queued.resetMs && Date.now() >= (queued.resetMs + BUFFER_MS)) {
      queuedPrompt = queued;
      log(' Found expired queue — submitting now');
      setTimeout(submitQueuedPrompt, 2000);
      return;
    }

    if (queued.resetMs && Date.now() < queued.resetMs) {
      queuedPrompt = queued;
      log(` Restoring queue — reset at ${new Date(queued.resetMs).toLocaleTimeString()}`);
      showRateLimitUI(queued.resetMs);
      return;
    }

    queuedPrompt = queued;
    log(' Found queue with no reset time — trying to submit');
    setTimeout(submitQueuedPrompt, 2000);
  } catch (e) {
    console.error('[RouteMe] Queue check error:', e);
  }
}
