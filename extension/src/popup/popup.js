import { MODELS, saveKey, getKey, removeKey, getConfiguredModels, getUsageStats, savePrefs, getPrefs } from '../lib/storage.js';

// Tab switching
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');
  });
});

// Initialize
async function init() {
  await renderDashboard();
  await renderModelList();
  await renderRules();
  await loadPrefs();
}

// Dashboard
async function renderDashboard() {
  const stats = await getUsageStats();

  // Read savings data
  const savingsResult = await chrome.storage.local.get('byok_savings');
  const savings = savingsResult.byok_savings || { total: 0, count: 0, daily: {}, history: [] };
  const today = new Date().toISOString().slice(0, 10);
  const todaySaved = savings.daily?.[today] || 0;

  // Format dollar amounts
  const fmtDollars = (n) => n < 0.01 ? `$${n.toFixed(4)}` : `$${n.toFixed(2)}`;

  document.getElementById('statSavedDollars').textContent = fmtDollars(savings.total);
  document.getElementById('statSavedToday').textContent = fmtDollars(todaySaved);
  document.getElementById('statRoutedCount').textContent = savings.count || 0;
  document.getElementById('savedToday').textContent = `${fmtDollars(todaySaved)} saved today`;

  // Recent activity from savings history
  const activityContainer = document.getElementById('recentActivity');
  if (savings.history && savings.history.length > 0) {
    const recent = savings.history.slice(-10).reverse();
    activityContainer.innerHTML = recent.map(ev => {
      const fromName = MODELS[ev.from]?.name || ev.from;
      const toName = MODELS[ev.to]?.name || ev.to;
      const timeAgo = formatTimeAgo(ev.ts);
      return `
        <div class="activity-item">
          <span class="activity-route">${fromName} → ${toName}</span>
          <span class="activity-saved">saved ${fmtDollars(ev.saved)}</span>
          <span class="activity-time">${timeAgo}</span>
        </div>
      `;
    }).join('');
  }

  // Model usage bars
  const usageContainer = document.getElementById('modelUsage');
  if (Object.keys(stats.byModel).length > 0) {
    const maxCount = Math.max(...Object.values(stats.byModel));
    usageContainer.innerHTML = Object.entries(stats.byModel)
      .sort((a, b) => b[1] - a[1])
      .map(([model, count]) => {
        const pct = (count / maxCount) * 100;
        const name = MODELS[model]?.name || model;
        return `
          <div class="usage-bar-row">
            <div class="usage-bar-label">${name}</div>
            <div class="usage-bar-track">
              <div class="usage-bar-fill" style="width:${pct}%"></div>
            </div>
            <div class="usage-bar-count">${count}</div>
          </div>
        `;
      }).join('');
  }
}

function formatTimeAgo(ts) {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

// ── Model Card HTML ──
function renderModelCard(model, isConfigured) {
  const tierClass = model.tier === 'paid' ? 'paid' : model.tier === 'budget' ? 'budget' : 'free';
  const tierColor = tierClass === 'free' ? '#4ade80' : tierClass === 'budget' ? '#60a5fa' : '#f59e0b';
  
  return `
    <div class="model-card ${isConfigured ? 'configured' : ''}" data-model="${model.id}">
      <div class="model-info">
        <div class="model-name-row">
          <span class="model-name">${model.name}</span>
          <span class="model-provider">${model.provider}</span>
        </div>
        <div class="model-tagline">${model.tagline}</div>
        <div class="model-meta">
          <span style="color:${tierColor}">${model.tierLabel}</span>
        </div>
      </div>
      <div class="model-actions">
        ${isConfigured 
          ? `<span class="status-badge connected">✓ Active</span>
             <button class="btn btn-secondary btn-small btn-remove" data-model="${model.id}" title="Remove key">✕</button>`
          : `<div class="model-action-stack">
               <button class="btn btn-primary btn-small btn-add" data-model="${model.id}">Add Key</button>
               <a href="${model.signupUrl}" target="_blank" class="get-key-link">Get API key ↗</a>
             </div>`
        }
      </div>
    </div>
    <div class="key-input-row" id="input-${model.id}" style="display:none;">
      <input type="password" class="key-input" placeholder="${model.keyPrefix ? `Starts with ${model.keyPrefix}...` : 'Paste your API key'}" id="key-${model.id}">
      <button class="btn btn-primary btn-small btn-save-key" data-model="${model.id}">Save</button>
      <button class="btn btn-secondary btn-small btn-cancel-key" data-model="${model.id}">Cancel</button>
    </div>
  `;
}

// Model List (Stack tab) — tiered
async function renderModelList() {
  const configured = await getConfiguredModels();
  
  const groups = { free: [], premium: [], openrouter: [] };
  for (const model of Object.values(MODELS)) {
    const group = model.group || 'premium';
    if (!groups[group]) groups[group] = [];
    groups[group].push(model);
  }
  
  // Sort within each group
  for (const g of Object.keys(groups)) {
    groups[g].sort((a, b) => (a.sortOrder || 99) - (b.sortOrder || 99));
  }
  
  // Render each group (premium excluded — no use case for premium API keys in extension)
  const freeContainer = document.getElementById('freeModelList');
  const openrouterContainer = document.getElementById('openrouterModelList');
  
  freeContainer.innerHTML = groups.free.map(m => renderModelCard(m, configured.includes(m.id))).join('');
  openrouterContainer.innerHTML = groups.openrouter.map(m => renderModelCard(m, configured.includes(m.id))).join('');
  
  // Attach event handlers to all containers
  [freeContainer, openrouterContainer].forEach(attachModelHandlers);
  
  checkRecommendations();
}

function attachModelHandlers(container) {
  // Add key button
  container.querySelectorAll('.btn-add').forEach(btn => {
    btn.addEventListener('click', () => {
      const modelId = btn.dataset.model;
      document.getElementById(`input-${modelId}`).style.display = 'flex';
      document.getElementById(`key-${modelId}`).focus();
    });
  });
  
  // Save key
  container.querySelectorAll('.btn-save-key').forEach(btn => {
    btn.addEventListener('click', async () => {
      const modelId = btn.dataset.model;
      const keyInput = document.getElementById(`key-${modelId}`);
      const key = keyInput.value.trim();
      if (!key) return;
      await saveKey(modelId, key);
      await renderModelList();
      await renderRules();
    });
  });
  
  // Cancel
  container.querySelectorAll('.btn-cancel-key').forEach(btn => {
    btn.addEventListener('click', () => {
      const modelId = btn.dataset.model;
      document.getElementById(`input-${modelId}`).style.display = 'none';
      document.getElementById(`key-${modelId}`).value = '';
    });
  });
  
  // Remove key
  container.querySelectorAll('.btn-remove').forEach(btn => {
    btn.addEventListener('click', async () => {
      const modelId = btn.dataset.model;
      await removeKey(modelId);
      await renderModelList();
      await renderRules();
    });
  });
}

// Recommendations
async function checkRecommendations() {
  const configured = await getConfiguredModels();
  const recs = [];
  
  const hasFreeModel = configured.some(id => MODELS[id]?.tier === 'free');
  if (!hasFreeModel && configured.length > 0) {
    recs.push({
      text: 'Add a free model to save premium tokens',
      suggestion: 'Gemini Flash — 1,500 free requests/day',
      url: MODELS['gemini-flash']?.signupUrl || 'https://aistudio.google.com/apikey'
    });
  }
  
  // Only 1 model configured
  if (configured.length === 1) {
    recs.push({
      text: 'RouteMe works best with 2+ models',
      suggestion: 'Add a free model so we can route simple tasks away from your paid model',
      url: null
    });
  }
  
  const recContainer = document.getElementById('recommendations');
  const recList = document.getElementById('recList');
  
  if (recs.length > 0) {
    recContainer.style.display = 'block';
    recList.innerHTML = recs.map(r => `
      <div class="rec-item">
        <div>
          <div class="rec-text">${r.text}</div>
          <div class="rec-text" style="color:#4ade80; margin-top:2px;">${r.suggestion}</div>
        </div>
        ${r.url ? `<a href="${r.url}" target="_blank" class="rec-link">Set up →</a>` : ''}
      </div>
    `).join('');
  } else {
    recContainer.style.display = 'none';
  }
}

// Routing Rules
async function renderRules() {
  const configured = await getConfiguredModels();
  const selects = document.querySelectorAll('.rule-select');
  
  selects.forEach(select => {
    const currentValue = select.value;
    select.innerHTML = '<option value="auto">Auto (best available)</option>';
    configured.forEach(modelId => {
      const model = MODELS[modelId];
      if (model) {
        const option = document.createElement('option');
        option.value = modelId;
        option.textContent = model.name;
        select.appendChild(option);
      }
    });
    if ([...select.options].some(o => o.value === currentValue)) {
      select.value = currentValue;
    }
  });
  
  selects.forEach(select => {
    select.addEventListener('change', async () => {
      const rules = {};
      document.querySelectorAll('.rule-select').forEach(s => {
        const taskType = s.id.replace('rule-', '');
        if (s.value !== 'auto') rules[taskType] = s.value;
      });
      await savePrefs({ rules });
    });
  });
}

// Preferences
async function loadPrefs() {
  const prefs = await getPrefs();
  
  document.getElementById('prefShowBadge').checked = prefs.showBadge !== false;
  document.getElementById('prefAutoRoute').checked = prefs.autoRoute !== false;
  document.getElementById('prefUnsureFree').checked = prefs.unsureFree === true;
  
  ['prefShowBadge', 'prefAutoRoute', 'prefUnsureFree'].forEach(id => {
    document.getElementById(id).addEventListener('change', async (e) => {
      const key = id.replace('pref', '').replace(/^[A-Z]/, c => c.toLowerCase());
      await savePrefs({ [key]: e.target.checked });
    });
  });
}

// Clear data
document.getElementById('btnClearData').addEventListener('click', async () => {
  if (confirm('This will remove all API keys and usage data. Are you sure?')) {
    await chrome.storage.local.remove('byok');
    await init();
  }
});

// Enter key to save API key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.classList.contains('key-input')) {
    const modelId = e.target.id.replace('key-', '');
    document.querySelector(`.btn-save-key[data-model="${modelId}"]`)?.click();
  }
});

// Pause/resume toggle
const pauseBtn = document.getElementById('pauseBtn');
async function updatePauseBtn() {
  const { byok_paused } = await chrome.storage.local.get('byok_paused');
  pauseBtn.textContent = byok_paused ? '▶' : '⏸';
  pauseBtn.title = byok_paused ? 'Resume RouteMe' : 'Pause RouteMe';
  pauseBtn.classList.toggle('paused', !!byok_paused);
}
pauseBtn.addEventListener('click', async () => {
  const { byok_paused } = await chrome.storage.local.get('byok_paused');
  await chrome.storage.local.set({ byok_paused: !byok_paused });
  await updatePauseBtn();
});

init();
updatePauseBtn();
