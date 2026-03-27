/**
 * RouteMe Background Service Worker
 * Handles extension lifecycle and messaging between popup/content scripts.
 */

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'CLASSIFY') {
    // Content script is asking for a routing decision
    handleClassify(message.payload).then(sendResponse);
    return true; // Keep message channel open for async response
  }
  
  if (message.type === 'LOG_USAGE') {
    handleLogUsage(message.payload);
  }
  
  if (message.type === 'GET_STATS') {
    handleGetStats().then(sendResponse);
    return true;
  }

  if (message.type === 'COMPACT_API') {
    handleCompactAPI(message.payload).then(sendResponse);
    return true;
  }
});

async function handleClassify(payload) {
  // Import classifier dynamically
  const { classify, route } = await import('./lib/classifier.js');
  const { getConfiguredModels, getPrefs } = await import('./lib/storage.js');
  
  const models = await getConfiguredModels();
  if (models.length === 0) {
    return { error: 'No models configured', model: null };
  }
  
  const classification = classify(payload.query, payload.meta);
  const prefs = await getPrefs();
  const routing = route(classification, models, prefs);
  
  return {
    ...classification,
    ...routing
  };
}

async function handleLogUsage(payload) {
  const { logUsage } = await import('./lib/storage.js');
  await logUsage(payload);
  
  // Update badge
  const { getUsageStats } = await import('./lib/storage.js');
  const stats = await getUsageStats();
  if (stats.savedToday > 0) {
    chrome.action.setBadgeText({ text: `${stats.savedToday}` });
    chrome.action.setBadgeBackgroundColor({ color: '#4ade80' });
  }
}

async function handleGetStats() {
  const { getUsageStats } = await import('./lib/storage.js');
  return await getUsageStats();
}

/**
 * Handle compaction API calls from content scripts.
 * Service worker has no CORS restrictions, so we proxy the fetch here.
 */
async function handleCompactAPI(payload) {
  const { url, headers, body } = payload;
  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(headers || {}) },
      body: JSON.stringify(body),
    });

    if (!resp.ok) {
      const errText = await resp.text().catch(() => '');
      return { error: `API error ${resp.status}: ${errText.slice(0, 200)}`, status: resp.status };
    }

    const data = await resp.json();
    return { ok: true, data };
  } catch (e) {
    return { error: `Fetch failed: ${e.message}` };
  }
}

// Set initial badge + first-run onboarding
chrome.runtime.onInstalled.addListener((details) => {
  chrome.action.setBadgeText({ text: '' });
  if (details.reason === 'install') {
    chrome.tabs.create({ url: 'src/onboarding/welcome.html' });
  }
});
