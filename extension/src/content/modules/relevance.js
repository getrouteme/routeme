// ══════════════════════════════════════════
// TOPIC RELEVANCE ANALYSIS
// ══════════════════════════════════════════
// Note: stem() is defined in disambiguation.js (loaded before this module)

const DEICTIC_PATTERNS = [
  /^(what|how|why|can you|could you|would you)\s+(does|do|did|is|are|was|were|about)?\s*(that|this|it|these|those)\b/i,
  /^(explain|elaborate|clarify|expand on)\s+(that|this|it)\b/i,
  /\b(can you|could you|would you|please)\s+(explain|elaborate|clarify|expand on)\s+(that|this|it)\b/i,
  /\b(what does that mean|what do you mean|what did you mean)\b/i,
  /\b(why (doesn't|does|didn't|did|isn't|is|won't|would) (it|that|this))\b/i,
  /\b(is (that|this|it) (correct|right|wrong|better|worse|possible|necessary|true|false))\b/i,
  /\b(can you (show|give|provide|explain|clarify) (me )?(an? )?(example|more detail|more info))/i,
  /\b(what about (the|that|this|those|these|its?))\b/i,
  /\b(how (does|do|did|would|should|could) (that|this|it) (work|compare|help|affect|change))\b/i,
  /\b(is there a (better|faster|simpler|cleaner|easier|different) (way|approach|method|solution))\b/i,
  /\b(what('s| is| are) the (difference|issue|problem|error|alternative|tradeoff))\b/i,
  /\b(why not|what if|how about) (we|i|you)?\s*(just|instead|also|try)/i,
  /^(this|that|it) (is|was|isn't|wasn't|doesn't|didn't|works|worked|broke|failed|crashed|seems|looks)\b/i,
  /^(it|that|this) (should|shouldn't|needs|doesn't need|won't|can't|might)\b/i,
];

const CONTINUATION_PATTERNS = [
  /^(also|additionally|and also|one more thing|another thing|btw|by the way|oh and|plus)\b/i,
  /^(can you also|could you also|please also|also can you|also could you)\b/i,
  /^(what about|how about|and what about|and how about)\b/i,
  /^(going back to|back to|returning to|regarding|about the|on the topic of)\b/i,
  /^(follow.?up|following up|to follow up|related to that|on that note|speaking of)\b/i,
  /^(and|but|so|then|now)\s+(how|what|why|can|could|should|would|do|does|is|are)\b/i,
];

const TOPIC_SWITCH_PATTERNS = [
  /\b(unrelated|off.?topic|random question|completely different|change of topic|switching gears)\b/i,
  /\b(anyway|anyhow),?\s+(unrelated|different|random|quick question|can you|what|how|who|where)\b/i,
  /\b(enough about|forget about|never mind the|moving on|on another note)\b/i,
  /\b(totally different|separate question|different topic|new question|quick aside)\b/i,
];

function extractTopicKeywords(text) {
  return [...new Set(
    text.toLowerCase()
      .replace(/[^a-z0-9\s\-_.]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 3 && !STOP_WORDS.has(w))
  )];
}

function detectDomain(text) {
  const domains = [];
  for (const [domain, pattern] of Object.entries(DOMAIN_SIGNALS)) {
    const matches = text.match(pattern);
    if (matches) {
      let hasRealMatch = false;
      for (const match of matches) {
        const word = match.trim().toLowerCase();
        const resolved = disambiguateTerm(word, text);
        if (!resolved || resolved === domain) { hasRealMatch = true; break; }
      }
      if (hasRealMatch) domains.push(domain);
    }
  }
  for (const [domain, pattern] of Object.entries(UNRELATED_DOMAINS)) {
    if (pattern.test(text)) domains.push(domain);
  }
  return domains;
}

function analyzeQueryRelevance(queryText) {
  const conversation = scrapeConversation();
  if (conversation.length === 0) {
    return { related: false, score: 0, overlapTerms: [], reason: 'no conversation context' };
  }

  const normalizedQuery = normalize(queryText);

  // Topic switch checked FIRST — explicit intent overrides everything
  if (TOPIC_SWITCH_PATTERNS.some(p => p.test(normalizedQuery.trim()))) {
    log(' Relevance: explicit topic switch');
    return { related: false, score: 0, overlapTerms: [], reason: 'explicit topic switch' };
  }
  if (DEICTIC_PATTERNS.some(p => p.test(normalizedQuery.trim()))) {
    log(' Relevance: deictic reference detected');
    return { related: true, score: 0.9, overlapTerms: [], reason: 'deictic reference' };
  }
  if (CONTINUATION_PATTERNS.some(p => p.test(normalizedQuery.trim()))) {
    log(' Relevance: continuation signal detected');
    return { related: true, score: 0.85, overlapTerms: [], reason: 'continuation signal' };
  }
  // Short follow-ups ("why?", "no", "and?") are contextual by nature
  if (isShortFollowup(normalizedQuery)) {
    log(' Relevance: short followup');
    return { related: true, score: 0.8, overlapTerms: [], reason: 'short followup' };
  }

  const recentMessages = conversation.slice(-4);
  const convoText = recentMessages.map(m => m.text).join(' ');
  const convoKeywords = extractTopicKeywords(convoText);
  const queryKeywords = extractTopicKeywords(normalizedQuery);

  const convoStems = new Map();
  for (const kw of convoKeywords) {
    const s = stem(kw);
    if (!convoStems.has(s)) convoStems.set(s, kw);
  }
  const convoSet = new Set(convoKeywords);
  const trueOverlapTerms = queryKeywords.filter(w => {
    const exactMatch = convoSet.has(w);
    const stemmedMatch = !exactMatch && convoStems.has(stem(w));
    if (!exactMatch && !stemmedMatch) return false;
    const convoWord = exactMatch ? w : convoStems.get(stem(w));
    const queryDomain = disambiguateTerm(w, normalizedQuery);
    const convoDomain = disambiguateTerm(convoWord, convoText);
    if (queryDomain && convoDomain && queryDomain !== convoDomain) {
      log(` Disambiguated "${w}": ${queryDomain} vs ${convoDomain} → false overlap`);
      return false;
    }
    return true;
  });

  const convoDomains = detectDomain(convoText);
  const queryDomains = detectDomain(normalizedQuery);
  const domainOverlap = queryDomains.filter(d => convoDomains.includes(d));

  const queryUnrelatedDomains = queryDomains.filter(d => UNRELATED_DOMAINS[d]);
  const convoHasUnrelatedDomain = convoDomains.some(d => UNRELATED_DOMAINS[d]);
  const isQueryInUnrelatedDomain = queryUnrelatedDomains.length > 0 && !convoHasUnrelatedDomain;

  let score = 0;
  if (queryKeywords.length > 0) {
    score += (trueOverlapTerms.length / queryKeywords.length) * 0.5;
  }
  if (queryDomains.length > 0 && domainOverlap.length > 0) {
    score += 0.3;
  }
  if (isQueryInUnrelatedDomain && trueOverlapTerms.length === 0) {
    score -= 0.4;
  } else if (isQueryInUnrelatedDomain) {
    score -= 0.2;
  }
  if (domainOverlap.includes('code') || domainOverlap.includes('math')) {
    score += 0.15;
  }
  if (domainOverlap.length === 0 && trueOverlapTerms.length === 0 && queryDomains.length > 0) {
    score -= 0.1;
  }
  score = Math.max(0, Math.min(1, score));

  const RELATED_THRESHOLD = 0.15;
  const related = score >= RELATED_THRESHOLD;

  log(` Relevance: score=${score.toFixed(2)}, overlap=[${trueOverlapTerms.slice(0, 5).join(',')}], convoDomains=[${convoDomains}], queryDomains=[${queryDomains}]`);

  return { related, score, overlapTerms: trueOverlapTerms, convoDomains, queryDomains, domainOverlap };
}
