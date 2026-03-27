// ══════════════════════════════════════════
// UI: Badge + Inline Route Prompt
// ══════════════════════════════════════════

function createBadge() {
  badge = document.createElement('div');
  badge.id = 'byok-badge';
  badge.innerHTML = `
    <div class="byok-badge-inner">
      <span class="byok-badge-icon">⚡</span>
      <span class="byok-badge-text">RouteMe</span>
      <span class="byok-badge-suggestion"></span>
      <button class="byok-badge-override" title="Override routing">↗</button>
      <button class="byok-badge-dismiss" title="Dismiss (won't suggest this model again this session)">✕</button>
    </div>
  `;
  badge.style.display = 'none';
  document.body.appendChild(badge);
  badge.querySelector('.byok-badge-override').addEventListener('click', (e) => {
    e.stopPropagation();
    showModelPicker();
  });
  badge.querySelector('.byok-badge-dismiss').addEventListener('click', (e) => {
    e.stopPropagation();
    if (lastClassification?.model) {
      dismissedModels.add(lastClassification.model);
      log(` Dismissed ${lastClassification.model} for this session`);
    }
    hideBadge();
  });
  return badge;
}

function showSuggestion(routing) {
  if (!badge) badge = createBadge();
  const el = badge.querySelector('.byok-badge-suggestion');
  const info = MODEL_INFO[routing.model];
  const name = info?.name || routing.model;

  if (routing.shouldSwitch) {
    const tier = info?.tier;
    if (tier === 'free') {
      el.textContent = `💰 Use ${name} (FREE)`;
      el.style.color = '#4ade80';
    } else if (tier === 'budget') {
      el.textContent = `💰 Use ${name} (cheaper)`;
      el.style.color = '#4ade80';
    } else {
      el.textContent = `→ ${name} (better for this)`;
      el.style.color = '#818cf8';
    }

    el.style.cursor = 'pointer';
    el.onclick = () => navigateToModel(routing.model, currentPromptText);

    badge.style.display = 'block';
  } else {
    badge.style.display = 'none';
  }
  lastClassification = routing;
}

const REDIRECT_CONFIG = {
  'claude':       { base: 'https://claude.ai/new',          method: 'url',    param: 'q' },
  'gpt4o':        { base: 'https://chatgpt.com/',           method: 'url',    param: 'q' },
  'gpt4o-mini':   { base: 'https://chatgpt.com/',           method: 'url',    param: 'q' },
  'gemini-pro':   { base: 'https://gemini.google.com/app',  method: 'inject' },
  'gemini-flash': { base: 'https://gemini.google.com/app',  method: 'inject' },
  'groq':         { base: 'https://chat.groq.com/',         method: 'inject' },
  'deepseek':     { base: 'https://chat.deepseek.com/',     method: 'inject' },
  'grok':         { base: 'https://grok.com/',               method: 'url',    param: 'q' },
  'mistral':      { base: 'https://chat.mistral.ai/',       method: 'inject' },
  'perplexity':   { base: 'https://www.perplexity.ai/',    method: 'url',    param: 'q' },
  'huggingchat':  { base: 'https://huggingface.co/chat/',  method: 'clipboard' },
  'meta-ai':      { base: 'https://meta.ai/',              method: 'clipboard' },
  'copilot':      { base: 'https://copilot.microsoft.com/',method: 'url',    param: 'q' },
  'duckai':       { base: 'https://duck.ai/',              method: 'clipboard' },
};

function navigateToModel(modelId, promptText) {
  const info = MODEL_INFO[modelId];
  const redirect = REDIRECT_CONFIG[modelId];
  if (!info || !redirect) return;

  const fromModel = SITE_TO_MODEL[currentSite];
  if (fromModel && fromModel !== modelId) {
    trackSavings(fromModel, modelId, promptText);
  }

  incrementUsage(modelId);

  if (redirect.method === 'url') {
    const url = `${redirect.base}?${redirect.param}=${encodeURIComponent(promptText)}`;
    log(` URL redirect to ${modelId} (${promptText.length} chars)`);
    window.open(url, '_blank');
  } else if (redirect.method === 'clipboard') {
    navigator.clipboard.writeText(promptText).then(() => {
      log(` Clipboard redirect to ${modelId} (${promptText.length} chars)`);
      trackClipboardReroute();
      window.open(redirect.base, '_blank');
      // After a clipboard reroute, check if we should nudge for compaction setup
      setTimeout(() => showCompactionNudge(), 2000);
    }).catch(() => {
      log(` Clipboard write failed, opening ${modelId} without paste`);
      window.open(redirect.base, '_blank');
    });
  } else {
    const url = `${redirect.base}?byok=1&t=${Date.now()}`;
    chrome.storage.local.set({ byok_transfer: promptText }).then(() => {
      log(` Storage transfer redirect to ${modelId} (${promptText.length} chars)`);
      trackClipboardReroute();
      window.open(url, '_blank');
      setTimeout(() => showCompactionNudge(), 2000);
    }).catch(() => {
      log(` Storage write failed, opening ${modelId} without paste`);
      window.open(url, '_blank');
    });
  }
}

function hideBadge() {
  if (badge) badge.style.display = 'none';
}

function showModelPicker() {
  let picker = document.getElementById('byok-picker');
  if (picker) { picker.remove(); return; }

  picker = document.createElement('div');
  picker.id = 'byok-picker';
  let html = '<div class="byok-picker-title">Route to:</div>';
  for (const [id, info] of Object.entries(MODEL_INFO)) {
    html += `<button class="byok-picker-option" data-model="${id}">${info.name}</button>`;
  }
  picker.innerHTML = html;
  document.body.appendChild(picker);

  picker.querySelectorAll('.byok-picker-option').forEach(btn => {
    btn.addEventListener('click', () => {
      const inputEl = document.querySelector('[contenteditable="true"], #prompt-textarea');
      const text = inputEl?.textContent || inputEl?.innerText || inputEl?.value || '';
      navigateToModel(btn.dataset.model, text || currentPromptText);
      picker.remove();
    });
  });

  setTimeout(() => {
    document.addEventListener('click', function close(e) {
      if (!picker.contains(e.target)) { picker.remove(); document.removeEventListener('click', close); }
    });
  }, 100);
}

// ══════════════════════════════════════════
// INLINE ROUTE PROMPT (for unrelated mid-conversation queries)
// ══════════════════════════════════════════

let inlinePromptEl = null;

function showInlineRoutePrompt(routing, queryText, classification) {
  hideInlineRoutePrompt();

  const modelName = MODEL_INFO[routing.model]?.name || routing.model;
  const tierLabel = MODEL_INFO[routing.model]?.tier === 'free' ? '🆓 FREE' : '💰 cheaper';

  inlinePromptEl = document.createElement('div');
  inlinePromptEl.id = 'byok-inline-prompt';
  inlinePromptEl.innerHTML = `
    <div class="byok-inline-inner">
      <span class="byok-inline-text">This looks unrelated to your conversation — send to <strong>${modelName}</strong> (${tierLabel})?</span>
      <div class="byok-inline-actions">
        <button class="byok-inline-btn byok-inline-yes">↗ Send to ${modelName}</button>
        <button class="byok-inline-btn byok-inline-no">Keep here</button>
      </div>
    </div>
  `;

  Object.assign(inlinePromptEl.style, {
    position: 'fixed',
    bottom: '80px',
    right: '20px',
    zIndex: '10000',
    background: '#1a1a2e',
    border: '1px solid #333',
    borderRadius: '12px',
    padding: '12px 16px',
    maxWidth: '380px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
    fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
    fontSize: '13px',
    color: '#e0e0e0',
    animation: 'byok-slide-up 0.2s ease-out',
  });

  const yesBtn = inlinePromptEl.querySelector('.byok-inline-yes');
  const noBtn = inlinePromptEl.querySelector('.byok-inline-no');

  Object.assign(yesBtn.style, {
    background: '#2d1b69',
    color: '#a78bfa',
    border: '1px solid #4c1d95',
    borderRadius: '8px',
    padding: '6px 12px',
    cursor: 'pointer',
    fontSize: '12px',
    marginRight: '8px',
  });

  Object.assign(noBtn.style, {
    background: '#222',
    color: '#999',
    border: '1px solid #444',
    borderRadius: '8px',
    padding: '6px 12px',
    cursor: 'pointer',
    fontSize: '12px',
  });

  yesBtn.addEventListener('click', () => {
    navigateToModel(routing.model, queryText);
    hideInlineRoutePrompt();
  });

  noBtn.addEventListener('click', () => {
    hideInlineRoutePrompt();
  });

  setTimeout(() => hideInlineRoutePrompt(), 10000);

  document.body.appendChild(inlinePromptEl);
}

function hideInlineRoutePrompt() {
  if (inlinePromptEl) {
    inlinePromptEl.remove();
    inlinePromptEl = null;
  }
}
