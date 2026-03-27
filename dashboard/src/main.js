const API = '';  // proxy via vite dev server, or same origin in production

// ─── Tab navigation ───
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(`tab-${tab.dataset.tab}`).classList.add('active');

    if (tab.dataset.tab === 'overview') loadStats();
    if (tab.dataset.tab === 'stack') loadStack();
    if (tab.dataset.tab === 'models') loadModels();
    if (tab.dataset.tab === 'settings') loadSettings();
  });
});

// ─── Period selector ───
document.querySelectorAll('.period').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.period').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    loadStats(btn.dataset.period);
  });
});

// ─── Overview: Stats ───
async function loadStats(period = 'all') {
  try {
    const res = await fetch(`${API}/byok/stats?period=${period}`);
    const data = await res.json();
    const s = data.summary || {};

    document.getElementById('total-saved').textContent = `$${(s.total_saved || 0).toFixed(2)}`;
    document.getElementById('total-requests').textContent = (s.total_requests || 0).toLocaleString();
    document.getElementById('total-tokens').textContent = formatTokens(s.total_tokens || 0);
    document.getElementById('actual-cost').textContent = `$${(s.total_cost || 0).toFixed(2)}`;

    // Routing bar chart
    const simple = s.simple_count || 0;
    const complex = s.complex_count || 0;
    const total = simple + complex || 1;
    const chart = document.getElementById('routing-chart');
    chart.innerHTML = total > 0 ? `
      <div class="bar-segment bar-simple" style="flex:${simple}" title="${simple} simple">
        ${simple > 0 ? `${Math.round(simple/total*100)}% simple` : ''}
      </div>
      <div class="bar-segment bar-complex" style="flex:${complex}" title="${complex} complex">
        ${complex > 0 ? `${Math.round(complex/total*100)}% complex` : ''}
      </div>
    ` : '<div style="color:var(--text-muted);padding:8px">No data yet. Start using the proxy!</div>';

    // Provider table
    const ptBody = document.querySelector('#provider-table tbody');
    ptBody.innerHTML = (data.byProvider || []).map(p => `
      <tr><td>${p.provider}</td><td>${p.model}</td><td>${p.count}</td><td>$${p.cost}</td></tr>
    `).join('') || '<tr><td colspan="4" style="color:var(--text-muted)">No data</td></tr>';

    // Task table
    const ttBody = document.querySelector('#task-table tbody');
    ttBody.innerHTML = (data.byTaskType || []).map(t => `
      <tr><td>${t.task_type}</td><td>${t.count}</td></tr>
    `).join('') || '<tr><td colspan="2" style="color:var(--text-muted)">No data</td></tr>';

  } catch (e) {
    console.error('Stats error:', e);
  }
}

function formatTokens(n) {
  if (!n) return '0';
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return n.toString();
}

// ─── Stack ───
async function loadStack() {
  try {
    const res = await fetch(`${API}/byok/models`);
    const data = await res.json();
    const stackIds = new Set(data.stack || []);
    const inStack = (data.models || []).filter(m => stackIds.has(m.byokId));

    const container = document.getElementById('stack-list');
    if (inStack.length === 0) {
      container.innerHTML = '<p style="color:var(--text-muted)">No models configured. Add a provider below.</p>';
      return;
    }

    // Group by tier
    const tiers = ['free', 'ultra-cheap', 'budget', 'mid', 'premium', 'ultra-premium'];
    let html = '';
    for (const tier of tiers) {
      const models = inStack.filter(m => m.tier === tier);
      if (models.length === 0) continue;

      html += `<div style="margin-bottom:12px"><div style="font-size:11px;text-transform:uppercase;color:var(--text-muted);margin-bottom:8px;letter-spacing:0.5px">${tier}</div>`;
      for (const m of models) {
        const cost = m.cost.output_per_1M === 0 ? 'FREE' : `$${m.cost.output_per_1M}/M`;
        const topStrengths = Object.entries(m.strengths)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([k, v]) => `<span style="color:var(--text-muted)">${k}</span>:${v}`)
          .join('  ');

        html += `
          <div class="stack-item">
            <div>
              <div class="stack-name">${m.byokId}</div>
              <div class="stack-meta">${m.provider} · ${cost} · ${topStrengths}</div>
            </div>
            <span class="stack-tier tier-${tier}">${tier}</span>
          </div>`;
      }
      html += '</div>';
    }
    container.innerHTML = html;
  } catch (e) {
    console.error('Stack error:', e);
  }
}

// ─── Models ───
async function loadModels() {
  try {
    const res = await fetch(`${API}/byok/models`);
    const data = await res.json();
    const stackIds = new Set(data.stack || []);

    const container = document.getElementById('models-list');
    const tiers = ['free', 'ultra-cheap', 'budget', 'mid', 'premium', 'ultra-premium'];
    let html = '';

    for (const tier of tiers) {
      const models = (data.models || []).filter(m => m.tier === tier);
      if (models.length === 0) continue;

      html += `<div style="font-size:11px;text-transform:uppercase;color:var(--text-muted);margin:16px 0 8px;letter-spacing:0.5px">${tier}</div>`;
      for (const m of models) {
        const inStack = stackIds.has(m.byokId);
        const cost = m.cost.output_per_1M === 0 ? 'FREE' : `$${m.cost.output_per_1M}/M`;
        html += `
          <div class="model-item">
            <span class="model-check">${inStack ? '✅' : ''}</span>
            <span class="model-name">${m.byokId}</span>
            <span class="model-provider">${m.provider}</span>
            <span class="model-cost">${cost}</span>
          </div>`;
      }
    }
    container.innerHTML = html;
  } catch (e) {
    console.error('Models error:', e);
  }
}

// ─── Test classifier ───
document.getElementById('test-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const prompt = document.getElementById('test-prompt').value.trim();
  if (!prompt) return;

  try {
    const res = await fetch(`${API}/byok/classify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt }),
    });
    const data = await res.json();
    const c = data.classification || {};
    const r = data.routing || {};

    const result = document.getElementById('test-result');
    result.classList.remove('hidden');

    const cost = r.cost ? (r.cost.output_per_1M === 0 ? 'FREE' : `$${r.cost.output_per_1M}/M output`) : '?';
    const confColor = c.confidence >= 0.85 ? 'var(--green)' : c.confidence >= 0.8 ? 'var(--orange)' : 'var(--red)';

    result.innerHTML = `
      <div><span class="label">Task type:</span> <span class="value">${c.taskType || '?'}</span></div>
      <div><span class="label">Complexity:</span> <span class="value">${c.complexity || '?'}</span></div>
      <div><span class="label">Confidence:</span> <span class="value" style="color:${confColor}">${((c.confidence || 0) * 100).toFixed(0)}%</span></div>
      ${c.multiPart ? `<div><span class="label">Multi-part:</span> <span class="value">${c.partCount} parts detected</span></div>` : ''}
      ${r.byokId ? `
        <div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--border)">
          <div><span class="label">Routed to:</span> <span class="value">${r.byokId}</span> (${r.provider})</div>
          <div><span class="label">Cost:</span> <span class="value">${cost}</span></div>
          <div><span class="label">Reason:</span> ${r.reason}</div>
          ${r.uncertain ? '<div style="color:var(--orange)">⚠️ Low confidence — conservative fallback to premium</div>' : ''}
        </div>
      ` : '<div style="color:var(--text-muted)">No models configured — can\'t show routing</div>'}
    `;
  } catch (e) {
    const result = document.getElementById('test-result');
    result.classList.remove('hidden');
    result.innerHTML = `<div style="color:var(--red)">Error: ${e.message}. Is the proxy running? (byok start)</div>`;
  }
});

// ─── Add provider ───
document.getElementById('add-provider-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const provider = document.getElementById('add-provider').value;
  const apiKey = document.getElementById('add-key').value.trim();

  if (!provider || !apiKey) return alert('Select a provider and enter an API key.');

  try {
    const res = await fetch(`${API}/byok/config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider, apiKey }),
    });
    const data = await res.json();
    if (data.ok) {
      document.getElementById('add-key').value = '';
      loadStack();
      alert(`✅ ${provider} added!`);
    } else {
      alert(`Error: ${data.error}`);
    }
  } catch (e) {
    alert(`Error: ${e.message}`);
  }
});

// ─── Settings ───
async function loadSettings() {
  try {
    const res = await fetch(`${API}/byok/config`);
    const config = await res.json();
    const prefs = config.preferences || {};

    document.getElementById('pref-conservative').checked = prefs.conservative_routing !== false;
    document.getElementById('pref-fallback').checked = prefs.fallback_on_error !== false;
    document.getElementById('pref-strategy').value = prefs.default_strategy || 'cost-optimize';
  } catch (e) {
    console.error('Settings error:', e);
  }

  // Proxy health
  try {
    const res = await fetch(`${API}/byok/health`);
    const data = await res.json();
    document.getElementById('proxy-status').innerHTML = `
      <span style="color:var(--green)">● Online</span> — v${data.version}
    `;
  } catch {
    document.getElementById('proxy-status').innerHTML = `
      <span style="color:var(--red)">● Offline</span> — Run <code>byok start</code>
    `;
  }
}

document.getElementById('save-settings').addEventListener('click', async () => {
  try {
    const res = await fetch(`${API}/byok/config`);
    const config = await res.json();

    // Un-redact keys (we need to POST full config)
    // For now, just update preferences via a new endpoint
    const prefs = {
      conservative_routing: document.getElementById('pref-conservative').checked,
      fallback_on_error: document.getElementById('pref-fallback').checked,
      default_strategy: document.getElementById('pref-strategy').value,
    };

    await fetch(`${API}/byok/config/full`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...config, preferences: prefs }),
    });

    alert('✅ Settings saved!');
  } catch (e) {
    alert(`Error: ${e.message}`);
  }
});

// ─── Init ───
loadStats();
