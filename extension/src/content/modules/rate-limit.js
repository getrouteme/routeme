// ══════════════════════════════════════════
// RATE LIMIT DETECTOR
// ══════════════════════════════════════════

const RATE_LIMIT_PATTERNS = {
  claude: {
    detect: /you['']ve reached your usage limit/i,
    parseReset: /in (\d+)\s*hours?\s*and\s*(\d+)\s*minutes?/i,
    parseResetAlt: /in (\d+)\s*minutes?/i,
  },
  chatgpt: {
    detect: /you['']ve reached your usage limit|rate limit|too many requests/i,
    parseReset: null,
  },
  gemini: {
    detect: /you['']ve reached your (?:usage )?limit|try again later/i,
    parseReset: /at (\d{1,2}:\d{2})/i,
  },
  grok: {
    detect: /you['']ve reached your (?:usage )?limit|rate limit/i,
    parseReset: null,
  },
  groq: {
    detect: /rate limit|too many requests|usage limit/i,
    parseReset: null,
  },
};

let rateLimitDetected = false;
let queuedPrompt = null;

function setupRateLimitDetector() {
  const patterns = RATE_LIMIT_PATTERNS[currentSite];
  if (!patterns) return;

  new MutationObserver((mutations) => {
    if (rateLimitDetected) return;

    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        const text = node.textContent || '';
        if (text.length > 500) continue;

        if (patterns.detect.test(text)) {
          rateLimitDetected = true;
          const currentModelId = SITE_TO_MODEL[currentSite];
          if (currentModelId) markRateLimited(currentModelId);
          log(` 🚫 Rate limit detected on ${currentSite}: "${text.trim().slice(0, 100)}"`);

          let resetMs = null;
          if (patterns.parseReset) {
            const match = text.match(patterns.parseReset);
            if (match) {
              if (patterns.parseReset === RATE_LIMIT_PATTERNS.claude?.parseReset) {
                const hours = parseInt(match[1], 10);
                const mins = parseInt(match[2], 10);
                resetMs = Date.now() + (hours * 60 + mins) * 60 * 1000;
                log(` Reset in ${hours}h ${mins}m`);
              } else if (patterns.parseReset === RATE_LIMIT_PATTERNS.gemini?.parseReset) {
                const [h, m] = match[1].split(':').map(Number);
                const now = new Date();
                const reset = new Date();
                reset.setHours(h, m, 0, 0);
                if (reset <= now) reset.setDate(reset.getDate() + 1);
                resetMs = reset.getTime();
                log(` Reset at ${match[1]}`);
              }
            }

            if (!resetMs && patterns.parseResetAlt) {
              const altMatch = text.match(patterns.parseResetAlt);
              if (altMatch) {
                const mins = parseInt(altMatch[1], 10);
                resetMs = Date.now() + mins * 60 * 1000;
                log(` Reset in ${mins}m`);
              }
            }
          }

          showRateLimitUI(resetMs);
          return;
        }
      }
    }
  }).observe(document.body, { childList: true, subtree: true });
}
