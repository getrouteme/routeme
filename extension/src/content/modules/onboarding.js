// ══════════════════════════════════════════
// GRADUATED ONBOARDING — Nudge users toward compaction setup
// ══════════════════════════════════════════

// Tracks reroute count. After 2-3 clipboard reroutes, nudge for API key setup.
// Never blocks. Never forces. Just a gentle "want this to be automatic?"

const NUDGE_THRESHOLD = 3; // reroutes before first nudge
const NUDGE_COOLDOWN_MS = 24 * 60 * 60 * 1000; // don't nudge more than once per day

async function getOnboardingState() {
  try {
    const result = await chrome.storage.local.get('byok_onboarding');
    return result.byok_onboarding || {
      clipboardReroutes: 0,
      keySetUp: false,
      lastNudge: 0,
      dismissed: false,
    };
  } catch { return { clipboardReroutes: 0, keySetUp: false, lastNudge: 0, dismissed: false }; }
}

async function saveOnboardingState(state) {
  try { await chrome.storage.local.set({ byok_onboarding: state }); } catch {}
}

async function trackClipboardReroute() {
  const state = await getOnboardingState();
  state.clipboardReroutes++;
  await saveOnboardingState(state);
  log(` 📊 Clipboard reroutes: ${state.clipboardReroutes}`);
}

async function hasCompactionKey() {
  try {
    const result = await chrome.storage.local.get('byok');
    const keys = result.byok?.keys || {};
    // Check if any compaction-capable model has a key
    const compactionModels = ['gemini-flash', 'groq', 'deepseek', 'huggingchat', 'mistral'];
    return compactionModels.some(m => keys[m]);
  } catch { return false; }
}

async function shouldShowNudge() {
  const state = await getOnboardingState();

  // User already set up a key
  if (await hasCompactionKey()) return false;

  // User dismissed permanently
  if (state.dismissed) return false;

  // Not enough reroutes yet
  if (state.clipboardReroutes < NUDGE_THRESHOLD) return false;

  // Don't nudge more than once per day
  if (Date.now() - state.lastNudge < NUDGE_COOLDOWN_MS) return false;

  return true;
}

async function showCompactionNudge() {
  if (!(await shouldShowNudge())) return;

  const state = await getOnboardingState();
  state.lastNudge = Date.now();
  await saveOnboardingState(state);

  const nudge = document.createElement('div');
  nudge.id = 'byok-compaction-nudge';
  nudge.innerHTML = `
    <div class="byok-nudge-inner">
      <div class="byok-nudge-header">
        <span class="byok-nudge-icon">✨</span>
        <span class="byok-nudge-title">Want your conversations to follow you automatically?</span>
        <button class="byok-nudge-close" title="Close">✕</button>
      </div>
      <p class="byok-nudge-body">
        Right now, RouteMe copies your message when switching AIs. But it can also bring your <strong>entire conversation</strong> with you — so you never have to repeat yourself.
      </p>
      <p class="byok-nudge-body" style="margin-top: 8px;">
        It takes 30 seconds. You just need a free Gemini account (you probably already have one).
      </p>
      <div class="byok-nudge-steps">
        <div class="byok-nudge-step">
          <span class="byok-nudge-step-num">1</span>
          <span>Open <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener" class="byok-nudge-link">Google AI Studio</a> (uses your Google account)</span>
        </div>
        <div class="byok-nudge-step">
          <span class="byok-nudge-step-num">2</span>
          <span>Click <strong>"Create API Key"</strong> and copy it</span>
        </div>
        <div class="byok-nudge-step">
          <span class="byok-nudge-step-num">3</span>
          <span>Paste it here:</span>
        </div>
        <div class="byok-nudge-input-row">
          <input type="password" id="byok-nudge-key-input" placeholder="Paste your Gemini key here" class="byok-nudge-input" autocomplete="off" />
          <button id="byok-nudge-save-btn" class="byok-nudge-save">Save</button>
        </div>
        <div id="byok-nudge-status" class="byok-nudge-status"></div>
      </div>
      <div class="byok-nudge-footer">
        <button class="byok-nudge-later">Maybe later</button>
        <button class="byok-nudge-never">Don't ask again</button>
      </div>
    </div>
  `;

  // Styles
  Object.assign(nudge.style, {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    zIndex: '10001',
    background: '#111118',
    border: '1px solid #2a2540',
    borderRadius: '16px',
    padding: '20px 24px',
    maxWidth: '400px',
    boxShadow: '0 8px 40px rgba(0,0,0,0.6)',
    fontFamily: '-apple-system, BlinkMacSystemFont, sans-serif',
    fontSize: '13px',
    color: '#e0e0e0',
    lineHeight: '1.5',
  });

  document.body.appendChild(nudge);

  // Style child elements
  const styleEl = document.createElement('style');
  styleEl.textContent = `
    .byok-nudge-header { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; }
    .byok-nudge-icon { font-size: 1.2rem; }
    .byok-nudge-title { font-weight: 600; font-size: 14px; color: #fff; flex: 1; }
    .byok-nudge-close { background: none; border: none; color: #666; font-size: 16px; cursor: pointer; padding: 0; }
    .byok-nudge-close:hover { color: #fff; }
    .byok-nudge-body { color: #999; font-size: 13px; margin: 0; }
    .byok-nudge-steps { margin-top: 16px; }
    .byok-nudge-step { display: flex; align-items: center; gap: 10px; margin-bottom: 8px; color: #ccc; font-size: 13px; }
    .byok-nudge-step-num { width: 22px; height: 22px; border-radius: 50%; background: #1a1a2e; border: 1px solid #4ade80; color: #4ade80; display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 700; flex-shrink: 0; }
    .byok-nudge-link { color: #60a5fa; text-decoration: none; }
    .byok-nudge-link:hover { text-decoration: underline; }
    .byok-nudge-input-row { display: flex; gap: 8px; margin-top: 8px; }
    .byok-nudge-input { flex: 1; background: #1a1a2e; border: 1px solid #333; border-radius: 8px; padding: 8px 12px; color: #e0e0e0; font-size: 13px; outline: none; }
    .byok-nudge-input:focus { border-color: #4ade80; }
    .byok-nudge-save { background: #4ade80; color: #000; border: none; border-radius: 8px; padding: 8px 16px; font-weight: 600; font-size: 13px; cursor: pointer; }
    .byok-nudge-save:hover { background: #22c55e; }
    .byok-nudge-status { margin-top: 8px; font-size: 12px; min-height: 18px; }
    .byok-nudge-footer { display: flex; gap: 12px; margin-top: 16px; padding-top: 12px; border-top: 1px solid #222; }
    .byok-nudge-later, .byok-nudge-never { background: none; border: none; color: #666; font-size: 12px; cursor: pointer; padding: 0; }
    .byok-nudge-later:hover, .byok-nudge-never:hover { color: #999; }
  `;
  nudge.appendChild(styleEl);

  // Event handlers
  nudge.querySelector('.byok-nudge-close').addEventListener('click', () => nudge.remove());
  nudge.querySelector('.byok-nudge-later').addEventListener('click', () => nudge.remove());
  nudge.querySelector('.byok-nudge-never').addEventListener('click', async () => {
    const s = await getOnboardingState();
    s.dismissed = true;
    await saveOnboardingState(s);
    nudge.remove();
  });

  const saveBtn = nudge.querySelector('#byok-nudge-save-btn');
  const keyInput = nudge.querySelector('#byok-nudge-key-input');
  const statusEl = nudge.querySelector('#byok-nudge-status');

  saveBtn.addEventListener('click', async () => {
    const key = keyInput.value.trim();
    if (!key) {
      statusEl.textContent = 'Paste your key first';
      statusEl.style.color = '#f87171';
      return;
    }

    statusEl.textContent = 'Testing...';
    statusEl.style.color = '#999';

    // Quick validation — try a simple API call
    try {
      const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: 'Say "ok"' }] }] }),
      });

      if (resp.ok) {
        // Save the key
        const result = await chrome.storage.local.get('byok');
        const data = result.byok || {};
        if (!data.keys) data.keys = {};
        data.keys['gemini-flash'] = key;
        await chrome.storage.local.set({ byok: data });

        const s = await getOnboardingState();
        s.keySetUp = true;
        await saveOnboardingState(s);

        statusEl.textContent = '✅ Connected! Your conversations will now follow you automatically.';
        statusEl.style.color = '#4ade80';
        keyInput.value = '';
        keyInput.disabled = true;
        saveBtn.disabled = true;
        saveBtn.textContent = 'Done!';

        // Remove nudge after a moment
        setTimeout(() => nudge.remove(), 3000);
      } else {
        const err = await resp.text();
        if (err.includes('API_KEY_INVALID')) {
          statusEl.textContent = 'That key doesn\'t work. Double-check and try again.';
        } else {
          statusEl.textContent = 'Something went wrong. Try again?';
        }
        statusEl.style.color = '#f87171';
      }
    } catch (e) {
      statusEl.textContent = 'Couldn\'t connect. Check your internet and try again.';
      statusEl.style.color = '#f87171';
    }
  });

  // Also allow Enter key in input
  keyInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') saveBtn.click();
  });
}
