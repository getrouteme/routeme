// ══════════════════════════════════════════
// DOM CONVERSATION SCRAPER
// ══════════════════════════════════════════

function scrapeConversation() {
  const messages = [];

  if (currentSite === 'claude') {
    document.querySelectorAll('[class*="message"], [data-testid*="message"]').forEach(el => {
      const isUser = el.querySelector('[data-testid="user-message"]') || el.classList.toString().includes('user');
      const isAssistant = el.querySelector('.font-claude-message') || el.classList.toString().includes('assistant');
      const text = el.textContent?.trim();
      if (text && (isUser || isAssistant)) {
        messages.push({ role: isUser ? 'user' : 'assistant', text: text.slice(0, 5000) });
      }
    });
  }

  if (currentSite === 'chatgpt') {
    document.querySelectorAll('[data-message-author-role]').forEach(el => {
      const role = el.getAttribute('data-message-author-role');
      const text = el.textContent?.trim();
      if (text && (role === 'user' || role === 'assistant')) {
        messages.push({ role, text: text.slice(0, 5000) });
      }
    });
  }

  if (currentSite === 'gemini') {
    document.querySelectorAll('.conversation-container > div, [class*="turn"]').forEach(el => {
      const text = el.textContent?.trim();
      const isUser = el.querySelector('[class*="query"], [class*="user"]') !== null;
      if (text) {
        messages.push({ role: isUser ? 'user' : 'assistant', text: text.slice(0, 5000) });
      }
    });
  }

  // Generic fallback for other sites
  if (messages.length === 0) {
    document.querySelectorAll('[class*="message"], [class*="chat-turn"]').forEach(el => {
      const text = el.textContent?.trim();
      if (text && text.length > 5) {
        const isUser = el.classList.toString().match(/user|human|query/i);
        messages.push({ role: isUser ? 'user' : 'assistant', text: text.slice(0, 5000) });
      }
    });
  }

  log(` Scraped ${messages.length} messages from ${currentSite}`);
  return messages;
}

function buildCompactedContext(messages, keepVerbatim = 3) {
  if (messages.length <= keepVerbatim) {
    return messages.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`).join('\n\n');
  }

  // For very long conversations (20+), only use last 10 messages to keep compaction cheap
  let workingMessages = messages;
  if (messages.length > 20) {
    log(` Long conversation (${messages.length} msgs) — trimming to last 10 for compaction`);
    workingMessages = messages.slice(-10);
  }

  const older = workingMessages.slice(0, -keepVerbatim);
  const recent = workingMessages.slice(-keepVerbatim);

  const topics = new Set();
  for (const msg of older) {
    const words = msg.text.split(/\s+/).filter(w => w.length > 5);
    const uniqueish = words.filter((w, i) => words.indexOf(w) === i).slice(0, 10);
    uniqueish.forEach(w => topics.add(w.toLowerCase()));
  }

  const topicStr = [...topics].slice(0, 20).join(', ');
  const totalMsgs = messages.length;
  const summary = totalMsgs > 20
    ? `[This is a long conversation (${totalMsgs} messages total). Here are the most recent topics: ${topicStr}]`
    : `[Earlier in this conversation (${older.length} messages), topics discussed: ${topicStr}]`;

  const verbatim = recent.map(m =>
    `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`
  ).join('\n\n');

  return `${summary}\n\n--- Recent messages ---\n\n${verbatim}`;
}
