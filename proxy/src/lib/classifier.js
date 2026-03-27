/**
 * BYOK Classifier — shared logic between extension and proxy.
 * Determines task type and complexity from a user prompt.
 */

import { normalize } from './normalizer.js';

const GREETINGS = ['yes', 'no', 'thanks', 'thank you', 'ok', 'okay', 'hi', 'hello', 'hey', 'sup', 'yo', 'sure', 'nah', 'yep', 'nope', 'cool', 'nice', 'great', 'good', 'bye', 'goodbye'];

const SIMPLE_STARTERS = [
  'what is', 'what are', 'what was', 'what does', 'what do',
  "what's ", 'what the',
  'who is', 'who was', 'who are', "who's ",
  'when is', 'when was', 'when did', "when's ",
  'where is', 'where was', 'where are', "where's ",
  'how many', 'how much', 'how old', 'how tall', 'how far',
  'how do i', 'how do you', 'how does', 'how can i', 'how is', "how's ",
  'why is', 'why are', 'why does', 'why do', "why's ",
  'define ', 'meaning of',
  'capital of', 'is there', 'tell me',
  'can i ', 'can you ', 'do i ', 'does ', 'is it ', 'are there',
  'summarize', 'explain simply',
];

const CODE_SYNTAX = /(?:function\s*\(|const\s+\w|let\s+\w|var\s+\w|=>\s*\{|import\s+|from\s+['"]|class\s+\w|def\s+\w|return\s+|console\.\w|print\(|\.map\(|\.filter\(|\.reduce\(|if\s*\(.*\)\s*\{|for\s*\(|while\s*\(|```)/i;

const CODE_KEYWORDS = [
  // Action + code patterns
  'error message', 'bug in', 'debug this', 'debug why', 'debug my',
  'fix this code', 'fix my code', 'fix the bug',
  'refactor', 'implement', 'optimize my',
  'write a function', 'write a script', 'write a program',
  'write a full stack', 'write a web app', 'write an app',
  'write a type', 'write a compiler', 'write a parser',
  'build a web', 'build an app', 'build a full', 'build me a',
  'build a video', 'build a chat', 'build a game', 'build a dashboard',
  'build a distributed', 'build a service', 'build a tool', 'build a system',
  'create a web app', 'create an api', 'create a database',
  'create a custom', 'create a distributed', 'create a data',
  'create a service', 'create a pipeline', 'create a tool',
  // Technical nouns (if present, likely code)
  'api endpoint', 'rest api', 'graphql', 'database schema', 'sql query',
  'regex for', 'algorithm', 'data structure', 'compile', 'runtime error',
  'stack trace', 'exception', 'syntax error', 'deploy',
  'authentication system', 'jwt', 'oauth',
  'pagination', 'rate limiting', 'middleware', 'backend', 'frontend',
  'full stack', 'fullstack', 'microservice', 'docker', 'kubernetes',
  'ci/cd', 'orm', 'migrations', 'indexing', 'caching',
  'websocket', 'api is slow', 'rendering slow', 'memory leak',
  'acid guarantees', 'distributed lock', 'object storage',
  'react app', 'node.js', 'express', 'fastify', 'django', 'flask',
];

const COMPLEX_KEYWORDS = [
  // Depth markers
  'in detail', 'step by step', 'comprehensive', 'in-depth', 'thorough',
  'detailed analysis', 'with examples', 'deep dive',
  // Analysis
  'analyze', 'compare and contrast', 'pros and cons', 'compare different',
  'compare eastern', 'compare western', 'evaluate the', 'assess the',
  'research the', 'find data on', 'investigate',
  // Writing
  'write an essay', 'write a story', 'write a paper', 'write an academic',
  'write a report', 'write a proposal', 'write a thesis',
  'write a comprehensive', 'write a detailed',
  // System design
  'design a system', 'design a', 'architecture for',
  'business plan', 'marketing strategy',
  // Code review
  'review this code', 'code review',
  // Explanation (complex)
  'explain how', 'explain why', 'break down',
  'explain the theory', 'explain the concept',
  'evolution of', 'history of', 'impact of', 'implications of',
  // Philosophy / deep thinking
  'explain consciousness', 'explain blockchain', 'explain quantum',
  'philosophy', 'ethical implications',
];

const TASK_TYPES = {
  code: { keywords: CODE_KEYWORDS, syntax: CODE_SYNTAX },
  factual: { starters: SIMPLE_STARTERS },
  translation: { patterns: [/translate\s/i, /in\s+(spanish|french|german|japanese|chinese|korean|arabic|hindi|portuguese|italian|russian)/i, /how do you say/i] },
  math: { patterns: [/\d+\s*[\+\-\*\/\^]\s*\d+/, /calculate/i, /solve/i, /equation/i, /integral/i, /derivative/i, /probability/i] },
  image: { patterns: [/\.(png|jpg|jpeg|gif|webp|svg)/i, /image|photo|picture|screenshot/i] },
};

/**
 * Split a prompt into multiple parts if it contains distinct questions/requests.
 * Returns array of strings. Single-part prompts return [original].
 */
function splitMultiPart(text) {
  // Split on common multi-part separators
  // "? " followed by a new sentence, "also,", "and also", "additionally", numbered lists
  const separators = /(?:\?\s+(?:also|and |additionally|plus |can you|could you|write|build|create|explain|what|how|why|who|where|when))|(?:\.\s+(?:also|additionally|can you|could you|please also))|(?:\n\s*(?:\d+[\.\)]\s|[-•]\s))|(?:\s+btw\s+)|(?:;\s+(?:write|build|create|now|then|also))|(?:\s+(?:—|--|⇒|⟹|→)\s+(?:now|then|write|build|create|code|make))|(?:\s+then\s+(?:write|build|create|code|make))|(?:\bi+\)\s|\bii+\)\s)/gi;

  // Only split if prompt is long enough to plausibly be multi-part
  if (text.length < 40) return [text];

  const parts = [];
  let lastIdx = 0;
  let match;

  separators.lastIndex = 0;

  while ((match = separators.exec(text)) !== null) {
    // Include the ? or . in the first part
    const splitPoint = match.index + 1;
    const before = text.slice(lastIdx, splitPoint).trim();
    if (before.length > 10) parts.push(before);
    // Skip the separator itself — the rest starts after the matched separator
    lastIdx = match.index + match[0].length;
  }

  const remainder = text.slice(lastIdx).trim();
  if (remainder.length > 5) parts.push(remainder);

  return parts.length > 1 ? parts : [text];
}

/**
 * Complexity Gate — runs BEFORE task type classification.
 * Default is COMPLEX. A prompt must earn "simple" by passing ALL checks.
 * This is the high-stakes binary routing decision.
 *
 * @param {string} prompt - The user's raw message
 * @returns {'simple'|'complex'}
 */
export function complexityGate(prompt) {
  if (!prompt || typeof prompt !== 'string') return 'complex';

  const text = normalize(prompt.trim());
  const lower = text.toLowerCase();
  const words = text.split(/\s+/);
  const wordCount = words.length;

  // ── FORCE COMPLEX: any of these → complex, no exceptions ──

  // 1. Generative verbs + substantial request (>5 words)
  //    "write me a poem" (4w) might be simple, "write me a poem about the fall of rome" (9w) is complex
  const GENERATIVE_VERBS = /\b(write|create|build|develop|generate|compose|draft|design|implement|code|program|construct|produce|craft|make|devise|formulate|prepare|compile|assemble)\b/i;
  if (GENERATIVE_VERBS.test(lower) && wordCount > 6) {
    // Exception: "make" in casual context ("make me laugh", "make a list of 3 things")
    // Only exception: very short "make/give/list" requests for trivial output
    const trivialMake = /^(make|give) me (a |an )?(laugh|smile|joke|list of \d|name|example)\b/i;
    if (!trivialMake.test(lower)) return 'complex';
  }

  // 2. Code syntax present
  if (/(?:function\s*\(|const\s+\w|let\s+\w|var\s+\w|=>\s*\{|import\s+|from\s+['"]|class\s+\w+\s*\{|def\s+\w|return\s+|console\.\w|print\(|\.map\(|\.filter\(|\.reduce\(|if\s*\(.*\)\s*\{|for\s*\(|while\s*\(|```)/i.test(text)) {
    return 'complex';
  }

  // 3. Multi-part requests (numbered lists, multiple questions)
  if (/\n\s*(?:\d+[\.\)]\s|[-•]\s)/.test(text)) return 'complex';
  if ((text.match(/\?/g) || []).length >= 2) return 'complex';

  // 4. Depth/thoroughness markers
  if (/\b(step by step|in detail|in-depth|comprehensive|thorough|detailed|with examples|deep dive|elaborate)\b/i.test(lower)) return 'complex';

  // 5. Long prompts (>30 words)
  if (wordCount > 30) return 'complex';

  // 6. Math word problems (has numbers + solving language)
  if (/\d/.test(text) && wordCount > 10 && /\b(solve|find|calculate|how many|how much|what is the value|determine|compute|if .+ then)\b/i.test(lower)) {
    return 'complex';
  }

  // 7. Code-adjacent requests (even without code syntax)
  if (/\b(fix|debug|refactor|optimize|deploy|implement|configure|integrate|migrate)\b/i.test(lower) &&
      /\b(code|bug|error|function|app|script|program|server|api|database|system|service|module|component)\b/i.test(lower)) {
    return 'complex';
  }

  // 8. Medical/professional advice patterns
  if (/\b(diagnosis|symptom|prescription|treatment|medication|patient)\b/i.test(lower) && wordCount > 8) {
    return 'complex';
  }

  // 9. Analysis/comparison requests
  if (/\b(analyze|evaluate|assess|compare|contrast|investigate|examine|research)\b/i.test(lower) && wordCount >= 7) {
    return 'complex';
  }

  // 10. "Explain" + technical/academic subject (not "explain simply")
  if (/\b(explain|describe) (how|why|the (theory|concept|process|mechanism|difference|relationship|impact|evolution))\b/i.test(lower) && wordCount > 10) {
    return 'complex';
  }

  // ── ALLOW SIMPLE: must be one of these positive patterns ──

  // Short greetings/acks (≤5 words)
  if (wordCount <= 5) return 'simple';

  // Pure question starters with reasonable length (≤20 words)
  const QUESTION_STARTERS = /^(what|who|when|where|which|how much|how many|how old|how tall|how far|how long|is |are |was |were |do |does |did |can |could |will |would |should )/i;
  if (QUESTION_STARTERS.test(lower) && wordCount <= 20) {
    // But not if it's asking for generation within the question
    if (!GENERATIVE_VERBS.test(lower)) return 'simple';
  }

  // Translation requests
  if (/\b(translate|translation)\b/i.test(lower) || /\bhow do you say\b/i.test(lower)) return 'simple';

  // Simple math expressions
  if (/^\d+\s*[\+\-\*\/\^]\s*\d+/.test(text)) return 'simple';

  // Short factual with no complexity markers (6-15 words)
  if (wordCount <= 15 && !GENERATIVE_VERBS.test(lower) && !CODE_SYNTAX.test(text)) {
    return 'simple';
  }

  // ── DEFAULT: COMPLEX ──
  // If nothing above positively identified it as simple, it's complex.
  // This is the key architectural decision: uncertain = complex = safe.
  return 'complex';
}

/**
 * Classify a prompt into task type and complexity.
 * Complexity is now determined by complexityGate() — the internal complexity
 * from this function is overridden by the gate.
 * @param {string} prompt - The user's message
 * @returns {{ taskType: string, complexity: 'simple'|'complex', confidence: number }}
 */
export function classify(prompt) {
  if (!prompt || typeof prompt !== 'string') {
    return { taskType: 'unknown', complexity: 'complex', confidence: 0 };
  }

  // Run the complexity gate — this is the authoritative binary decision
  const gatedComplexity = complexityGate(prompt);

  // Run the internal classifier for task type detection
  const result = _classifyInternal(prompt);

  // Override complexity with the gate's decision
  result.complexity = gatedComplexity;
  result.gated = true;

  return result;
}

function _classifyInternal(prompt) {
  if (!prompt || typeof prompt !== 'string') {
    return { taskType: 'unknown', complexity: 'complex', confidence: 0 };
  }

  const raw = prompt.trim();
  const text = normalize(raw);
  const lower = text.toLowerCase();
  const wordCount = text.split(/\s+/).length;

  // ── Multi-part detection ──
  // If prompt contains multiple questions/requests, split and classify the hardest part
  const parts = splitMultiPart(text);
  if (parts.length > 1) {
    const classifications = parts.map(p => classify(p));
    // Pick the most complex classification — complex beats simple
    const complex = classifications.filter(c => c.complexity === 'complex');
    if (complex.length > 0) {
      // Among complex parts, pick the one with highest confidence
      complex.sort((a, b) => b.confidence - a.confidence);
      return { ...complex[0], multiPart: true, partCount: parts.length };
    }
    // All simple — pick highest confidence
    classifications.sort((a, b) => b.confidence - a.confidence);
    return { ...classifications[0], multiPart: true, partCount: parts.length };
  }

  // 0. Greetings / one-word responses → always casual/simple
  if (wordCount <= 3 && GREETINGS.some(g => lower === g || lower.startsWith(g + ' '))) {
    return { taskType: 'casual', complexity: 'simple', confidence: 0.95 };
  }

  // 0b. Check for complex math keywords early (before short-query simple check)
  if (/\b(prove|proof|theorem|irrational|induction)\b/i.test(lower)) {
    return { taskType: 'math', complexity: 'complex', confidence: 0.85 };
  }

  // 0c. Check for code keywords early (even in short queries)
  // BUT: skip if it's a definitional question ("what is X", "define X", "what does X mean")
  const isDefinitional = /^(what is|what are|what does|define |meaning of|explain |tell me about |what\'s )/i.test(lower);
  if (!isDefinitional) {
    for (const kw of CODE_KEYWORDS) {
      if (lower.includes(kw)) {
        return { taskType: 'code', complexity: 'complex', confidence: 0.85 };
      }
    }
  }

  // 0d. Check for complex keywords early (same definitional guard)
  if (!isDefinitional) {
    for (const kw of COMPLEX_KEYWORDS) {
      if (lower.includes(kw)) {
        if (/write|draft|essay|story|paper/i.test(lower)) {
          return { taskType: 'writing', complexity: 'complex', confidence: 0.8 };
        }
        return { taskType: 'analysis', complexity: 'complex', confidence: 0.8 };
      }
    }
  }

  // 0e. Code synonym detection (catches "architect", "craft", "wire up", "hook up", "spin up", typos)
  if (/\b(architect|craft|wire up|hook up|spin up|set up|stand up|scaffold|bootstrap|prototype)\b/i.test(lower) && /\b(api|app|server|service|system|solution|database|endpoint|component|module|pipeline)\b/i.test(lower)) {
    return { taskType: 'code', complexity: 'complex', confidence: 0.85 };
  }

  // 0f. "my code/app/site doesn't work" patterns
  if (/\b(code|app|site|server|api|script|program|page|build|project)\b/i.test(lower) && /\b(don't work|doesn't work|broke|broken|crash|fail|error|won't|not working|keeps? crashing|keeps? failing)\b/i.test(lower)) {
    return { taskType: 'code', complexity: 'complex', confidence: 0.85 };
  }

  // 0g. "I need" / "help me" + code-adjacent nouns
  if (/^(i need|help me|can you help|please help|help with)\b/i.test(lower) && /\b(code|script|function|app|api|server|database|query|bug|error|crash|deploy|migrate|schema|endpoint)\b/i.test(lower)) {
    return { taskType: 'code', complexity: 'complex', confidence: 0.85 };
  }

  // 0g. Typo-tolerant code detection (common misspellings)
  if (/\b(functi[oa]n|databas[ea]|optimis[ea]|validat[ei]|creat[ea]\s+a?\s*(web|app|api|server|data)|debu[gq]|refact[oe]r|compil[ea]r)\b/i.test(lower)) {
    return { taskType: 'code', complexity: 'complex', confidence: 0.8 };
  }

  // 1. Short queries without code syntax → simple
  if (wordCount <= 30 && !CODE_SYNTAX.test(text)) {
    // Check translation first (before factual starters)
    for (const pat of TASK_TYPES.translation.patterns) {
      if (pat.test(lower)) {
        return { taskType: 'translation', complexity: 'simple', confidence: 0.9 };
      }
    }

    // Check simple starters
    for (const starter of SIMPLE_STARTERS) {
      if (lower.startsWith(starter)) {
        return { taskType: 'factual', complexity: 'simple', confidence: 0.95 };
      }
    }

    // Check simple math
    if (/^\d+\s*[\+\-\*\/\^]\s*\d+\s*=?\s*$/.test(text) || (wordCount <= 10 && /calculate|what is \d/i.test(lower))) {
      return { taskType: 'math', complexity: 'simple', confidence: 0.9 };
    }

    // Short casual
    if (wordCount <= 5) {
      return { taskType: 'casual', complexity: 'simple', confidence: 0.85 };
    }

    // Short writing requests
    if (/\b(write me|give me|list|name ideas|short bio|one.?liner)\b/i.test(lower) && wordCount <= 15) {
      return { taskType: 'writing', complexity: 'simple', confidence: 0.8 };
    }

    // Short but not matching any specific pattern — still likely simple
    if (wordCount <= 15) {
      return { taskType: 'factual', complexity: 'simple', confidence: 0.7 };
    }
  }

  // 2. Code detection (requires syntax or strong keywords + length)
  if (CODE_SYNTAX.test(text)) {
    return { taskType: 'code', complexity: 'complex', confidence: 0.9 };
  }

  if (wordCount > 15) {
    for (const kw of CODE_KEYWORDS) {
      if (lower.includes(kw)) {
        return { taskType: 'code', complexity: 'complex', confidence: 0.85 };
      }
    }
  }

  // 3. Complex keyword detection
  for (const kw of COMPLEX_KEYWORDS) {
    if (lower.includes(kw)) {
      return { taskType: 'analysis', complexity: 'complex', confidence: 0.8 };
    }
  }

  // 4. Complex math
  if (/proof|theorem|integral|derivative|matrix|eigen|differential equation/i.test(lower)) {
    return { taskType: 'math', complexity: 'complex', confidence: 0.85 };
  }

  // 5. Image tasks
  for (const pat of TASK_TYPES.image.patterns) {
    if (pat.test(lower)) {
      return { taskType: 'image', complexity: 'complex', confidence: 0.7 };
    }
  }

  // 6. Length-based fallback
  if (wordCount > 100) {
    return { taskType: 'general', complexity: 'complex', confidence: 0.6 };
  }

  if (wordCount <= 30) {
    return { taskType: 'general', complexity: 'simple', confidence: 0.6 };
  }

  // Default: conservative → complex
  return { taskType: 'general', complexity: 'complex', confidence: 0.5 };
}

import { MODELS, rankModelsForTask, cheapestAdequateModel, estimateCost } from './model-registry.js';

/**
 * Pick the best model from user's stack based on classification.
 * Uses the model registry's strength scores for intelligent routing.
 *
 * @param {{ taskType: string, complexity: string, confidence: number }} classification
 * @param {Array} stack - User's configured model stack (each has { byokId, provider, model, tier })
 * @param {{ conservative: boolean, baseline_model: string }} preferences
 * @returns {{ provider: string, model: string, byokId: string, reason: string }}
 */
export function pickModel(classification, stack, preferences = {}) {
  const { taskType, complexity, confidence } = classification;
  const availableIds = stack.map(m => m.byokId).filter(id => MODELS[id]);

  // Normalize task type — map 'general'/'casual'/'unknown' to closest ranked type
  const normalizedTask = ({ general: 'factual', casual: 'factual', unknown: 'factual' })[taskType] || taskType;

  if (availableIds.length === 0) {
    // No recognized models — fall back to first in stack
    return { ...stack[0], reason: 'No models in registry, using first available' };
  }

  // ── Low confidence (0.7) = classifier guessing. Need second opinion or conservative fallback ──
  // Calibration data: 0.7 confidence is only 20% accurate on 2358-prompt dataset.
  // Everything ≥0.80 is 85%+ accurate.
  const UNCERTAIN_THRESHOLD = 0.80;

  if (confidence < UNCERTAIN_THRESHOLD) {
    // Try to get a second opinion from a free model in the stack
    // For MVP: just fall back to premium (conservative)
    const premium = availableIds
      .filter(id => MODELS[id].tier === 'premium' || MODELS[id].tier === 'ultra-premium')
      .map(id => ({ byokId: id, ...MODELS[id] }));
    if (premium.length > 0) {
      const best = premium.sort((a, b) => (b.strengths[normalizedTask] || 80) - (a.strengths[normalizedTask] || 80))[0];
      const entry = stack.find(m => m.byokId === best.byokId);
      return {
        ...entry,
        reason: `Uncertain (conf: ${(confidence * 100).toFixed(0)}%) → conservative fallback to ${best.byokId}`,
        uncertain: true,
      };
    }
    // No premium model — use best available
    const ranked = rankModelsForTask(normalizedTask, availableIds);
    if (ranked.length > 0) {
      const entry = stack.find(m => m.byokId === ranked[0].byokId);
      return { ...entry, reason: `Uncertain, no premium available → best ranked: ${ranked[0].byokId}`, uncertain: true };
    }
  }

  // Conservative mode: low-ish confidence → use premium
  if (preferences.conservative && confidence < 0.7) {
    const premiums = availableIds.filter(id => MODELS[id].tier === 'premium' || MODELS[id].tier === 'ultra-premium');
    if (premiums.length > 0) {
      const best = rankModelsForTask(normalizedTask, premiums)[0];
      const entry = stack.find(m => m.byokId === best.byokId);
      return { ...entry, reason: `Low confidence (${(confidence * 100).toFixed(0)}%), conservative → ${best.byokId}` };
    }
  }

  // ─── SIMPLE tasks → cheapest model that's adequate for the task type ───
  if (complexity === 'simple') {
    // For simple tasks, any model scoring ≥65 is fine
    const cheap = cheapestAdequateModel(normalizedTask, availableIds, 65);
    if (cheap) {
      const entry = stack.find(m => m.byokId === cheap.byokId);
      const cost = MODELS[cheap.byokId].cost;
      return {
        ...entry,
        reason: `Simple ${taskType} → ${cheap.byokId} (score: ${cheap.strengths[normalizedTask]}, $${cost[1]}/M out)`,
      };
    }
  }

  // ─── COMPLEX tasks → best model for this specific task type ───
  const ranked = rankModelsForTask(normalizedTask, availableIds);

  if (ranked.length > 0) {
    // For complex tasks, pick the highest-scoring model
    // But apply budget awareness: if two models are within 5 points, prefer cheaper
    const best = ranked[0];
    const nearBest = ranked.filter(m => best.strengths[normalizedTask] - m.strengths[taskType] <= 5);

    if (nearBest.length > 1) {
      // Multiple models within 5 points — pick cheapest among them
      nearBest.sort((a, b) => a.cost[1] - b.cost[1]);
      const pick = nearBest[0];
      const entry = stack.find(m => m.byokId === pick.byokId);
      return {
        ...entry,
        reason: `Complex ${taskType} → ${pick.byokId} (score: ${pick.strengths[normalizedTask]}, best value in top tier, $${pick.cost[1]}/M out)`,
      };
    }

    const entry = stack.find(m => m.byokId === best.byokId);
    return {
      ...entry,
      reason: `Complex ${taskType} → ${best.byokId} (score: ${best.strengths[normalizedTask]}, top ranked, $${best.cost[1]}/M out)`,
    };
  }

  // Fallback
  return { ...stack[0], reason: 'Fallback — no ranking data for task type' };
}
