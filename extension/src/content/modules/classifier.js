// ══════════════════════════════════════════
// CLASSIFIER (synced from proxy classifier.js)
// ══════════════════════════════════════════

const GREETINGS = ['yes','no','thanks','thank you','ok','okay','hi','hello','hey','sup','yo','sure','nah','yep','nope','cool','nice','great','good','bye','goodbye'];

const SIMPLE_STARTERS = [
  'what is','what are','what was','what does','what do',
  "what's ",'what the',
  'who is','who was','who are',"who's ",
  'when is','when was','when did',"when's ",
  'where is','where was','where are',"where's ",
  'how many','how much','how old','how tall','how far',
  'how do i','how do you','how does','how can i','how is',"how's ",
  'why is','why are','why does','why do',"why's ",
  'define ','meaning of','capital of','is there','tell me',
  'can i ','can you ','do i ','does ','is it ','are there',
  'summarize','explain simply',
];

const CODE_SYNTAX = /(?:function\s*\(|const\s+\w|let\s+\w|var\s+\w|=>\s*\{|import\s+|from\s+['"]|class\s+\w|def\s+\w|return\s+|console\.\w|print\(|\.map\(|\.filter\(|\.reduce\(|if\s*\(.*\)\s*\{|for\s*\(|while\s*\(|```)/i;

const CODE_KEYWORDS = [
  'error message','bug in','debug this','debug why','debug my',
  'fix this code','fix my code','fix the bug','refactor','implement','optimize my',
  'write a function','write a script','write a program',
  'write a full stack','write a web app','write an app',
  'write a type','write a compiler','write a parser',
  'build a web','build an app','build a full','build me a',
  'build a video','build a chat','build a game','build a dashboard',
  'build a distributed','build a service','build a tool','build a system',
  'create a web app','create an api','create a database',
  'create a custom','create a distributed','create a data',
  'create a service','create a pipeline','create a tool',
  'api endpoint','rest api','graphql','database schema','sql query',
  'regex for','algorithm','data structure','compile','runtime error',
  'stack trace','exception','syntax error','deploy',
  'authentication system','jwt','oauth',
  'pagination','rate limiting','middleware','backend','frontend',
  'full stack','fullstack','microservice','docker','kubernetes',
  'ci/cd','orm','migrations','indexing','caching',
  'websocket','api is slow','rendering slow','memory leak',
  'acid guarantees','distributed lock','object storage',
  'react app','node.js','express','fastify','django','flask',
  'build me a','build an api','rest api',
];

const COMPLEX_KEYWORDS = [
  'in detail','step by step','comprehensive','in-depth','thorough',
  'detailed analysis','with examples','deep dive',
  'analyze','compare and contrast','pros and cons','compare different',
  'evaluate the','assess the','research the','find data on','investigate',
  'write an essay','write a story','write a paper','write an academic',
  'write a report','write a proposal','write a thesis',
  'write a comprehensive','write a detailed',
  'design a system','design a','architecture for',
  'business plan','marketing strategy',
  'review this code','code review',
  'explain how','explain why','break down',
  'explain the theory','explain the concept',
  'evolution of','history of','impact of','implications of',
  'explain consciousness','explain blockchain','explain quantum',
  'philosophy','ethical implications',
];

// Multi-part query splitter — synced from proxy classifier
function splitMultiPart(text) {
  const separators = /(?:\?\s+(?:also|and |additionally|plus |can you|could you|write|build|create|explain|what|how|why|who|where|when))|(?:\.\s+(?:also|additionally|can you|could you|please also))|(?:\n\s*(?:\d+[\.\)]\s|[-•]\s))|(?:\s+btw\s+)|(?:;\s+(?:write|build|create|now|then|also))|(?:\s+(?:—|--|⇒|⟹|→)\s+(?:now|then|write|build|create|code|make))|(?:\s+then\s+(?:write|build|create|code|make))|(?:\bi+\)\s|\bii+\)\s)/gi;
  if (text.length < 40) return [text];
  const parts = [];
  let lastIdx = 0;
  let match;
  separators.lastIndex = 0;
  while ((match = separators.exec(text)) !== null) {
    const splitPoint = match.index + 1;
    const before = text.slice(lastIdx, splitPoint).trim();
    if (before.length > 10) parts.push(before);
    lastIdx = match.index + match[0].length;
  }
  const remainder = text.slice(lastIdx).trim();
  if (remainder.length > 5) parts.push(remainder);
  return parts.length > 1 ? parts : [text];
}

/**
 * Complexity Gate — runs BEFORE task type classification.
 * Default is COMPLEX. A prompt must earn "simple" by passing ALL checks.
 */
function complexityGate(prompt) {
  if (!prompt || typeof prompt !== 'string') return 'complex';

  const text = normalize(prompt.trim());
  const lower = text.toLowerCase();
  const words = text.split(/\s+/);
  const wordCount = words.length;

  // ── FORCE COMPLEX ──
  const GENERATIVE_VERBS = /\b(write|create|build|develop|generate|compose|draft|design|implement|code|program|construct|produce|craft|make|devise|formulate|prepare|compile|assemble)\b/i;
  if (GENERATIVE_VERBS.test(lower) && wordCount > 6) {
    const trivialMake = /^(make|give) me (a |an )?(laugh|smile|joke|list of \d|name|example)\b/i;
    if (!trivialMake.test(lower)) return 'complex';
  }

  if (/(?:function\s*\(|const\s+\w|let\s+\w|var\s+\w|=>\s*\{|import\s+|from\s+['"]|class\s+\w+\s*\{|def\s+\w|return\s+|console\.\w|print\(|\.map\(|\.filter\(|\.reduce\(|if\s*\(.*\)\s*\{|for\s*\(|while\s*\(|```)/i.test(text)) return 'complex';

  if (/\n\s*(?:\d+[\.\)]\s|[-•]\s)/.test(text)) return 'complex';
  if ((text.match(/\?/g) || []).length >= 2) return 'complex';

  if (/\b(step by step|in detail|in-depth|comprehensive|thorough|detailed|with examples|deep dive|elaborate)\b/i.test(lower)) return 'complex';

  if (wordCount > 30) return 'complex';

  if (/\d/.test(text) && wordCount > 10 && /\b(solve|find|calculate|how many|how much|what is the value|determine|compute|if .+ then)\b/i.test(lower)) return 'complex';

  if (/\b(fix|debug|refactor|optimize|deploy|implement|configure|integrate|migrate)\b/i.test(lower) &&
      /\b(code|bug|error|function|app|script|program|server|api|database|system|service|module|component)\b/i.test(lower)) return 'complex';

  if (/\b(diagnosis|symptom|prescription|treatment|medication|patient)\b/i.test(lower) && wordCount > 8) return 'complex';

  if (/\b(analyze|evaluate|assess|compare|contrast|investigate|examine|research)\b/i.test(lower) && wordCount >= 7) return 'complex';

  if (/\b(explain|describe) (how|why|the (theory|concept|process|mechanism|difference|relationship|impact|evolution))\b/i.test(lower) && wordCount > 10) return 'complex';

  // ── ALLOW SIMPLE ──
  if (wordCount <= 5) return 'simple';

  const QUESTION_STARTERS = /^(what|who|when|where|which|how much|how many|how old|how tall|how far|how long|is |are |was |were |do |does |did |can |could |will |would |should )/i;
  if (QUESTION_STARTERS.test(lower) && wordCount <= 20) {
    if (!GENERATIVE_VERBS.test(lower)) return 'simple';
  }

  if (/\b(translate|translation)\b/i.test(lower) || /\bhow do you say\b/i.test(lower)) return 'simple';

  if (/^\d+\s*[\+\-\*\/\^]\s*\d+/.test(text)) return 'simple';

  if (wordCount <= 15 && !GENERATIVE_VERBS.test(lower) && !CODE_SYNTAX.test(text)) return 'simple';

  return 'complex';
}

function classify(prompt) {
  if (!prompt || typeof prompt !== 'string') {
    return { taskType: 'unknown', complexity: 'complex', confidence: 0 };
  }

  // Run gate first — authoritative binary decision
  const gatedComplexity = complexityGate(prompt);

  // Run internal classifier for task type
  const result = _classifyInternal(prompt);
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

  // Multi-part detection — split and classify hardest part
  const parts = splitMultiPart(text);
  if (parts.length > 1) {
    const classifications = parts.map(p => classify(p));
    const complex = classifications.filter(c => c.complexity === 'complex');
    if (complex.length > 0) {
      complex.sort((a, b) => b.confidence - a.confidence);
      return { ...complex[0], multiPart: true, partCount: parts.length };
    }
    classifications.sort((a, b) => b.confidence - a.confidence);
    return { ...classifications[0], multiPart: true, partCount: parts.length };
  }

  // Greetings
  if (wordCount <= 3 && GREETINGS.some(g => lower === g || lower.startsWith(g + ' '))) {
    return { taskType: 'casual', complexity: 'simple', confidence: 0.95 };
  }
  // Complex math keywords early
  if (/\b(prove|proof|theorem|irrational|induction)\b/i.test(lower)) {
    return { taskType: 'math', complexity: 'complex', confidence: 0.85 };
  }
  // Definitional guard
  const isDefinitional = /^(what is|what are|what does|define |meaning of|explain |tell me about |what's )/i.test(lower);
  // Code keywords (skip if definitional)
  if (!isDefinitional) {
    for (const kw of CODE_KEYWORDS) {
      if (lower.includes(kw)) return { taskType: 'code', complexity: 'complex', confidence: 0.85 };
    }
  }
  // Complex keywords (skip if definitional)
  if (!isDefinitional) {
    for (const kw of COMPLEX_KEYWORDS) {
      if (lower.includes(kw)) {
        if (/write|draft|essay|story|paper/i.test(lower)) return { taskType: 'writing', complexity: 'complex', confidence: 0.8 };
        return { taskType: 'analysis', complexity: 'complex', confidence: 0.8 };
      }
    }
  }
  // "my code/app doesn't work" patterns
  if (/\b(code|app|site|server|api|script|program|page|build|project)\b/i.test(lower) && /\b(don't work|doesn't work|broke|broken|crash|fail|error|won't|not working|keeps? crashing|keeps? failing)\b/i.test(lower)) {
    return { taskType: 'code', complexity: 'complex', confidence: 0.85 };
  }
  // Code synonyms
  if (/\b(architect|craft|wire up|hook up|spin up|set up|stand up|scaffold|bootstrap|prototype)\b/i.test(lower) && /\b(api|app|server|service|system|solution|database|endpoint|component|module|pipeline)\b/i.test(lower)) {
    return { taskType: 'code', complexity: 'complex', confidence: 0.85 };
  }
  // "I need"/"help me" + code nouns
  if (/^(i need|help me|can you help|please help|help with)\b/i.test(lower) && /\b(code|script|function|app|api|server|database|query|bug|error|crash|deploy|migrate|schema|endpoint)\b/i.test(lower)) {
    return { taskType: 'code', complexity: 'complex', confidence: 0.85 };
  }
  // Typo-tolerant code detection
  if (/\b(functi[oa]n|databas[ea]|optimis[ea]|validat[ei]|creat[ea]\s+a?\s*(web|app|api|server|data)|debu[gq]|refact[oe]r|compil[ea]r)\b/i.test(lower)) {
    return { taskType: 'code', complexity: 'complex', confidence: 0.8 };
  }
  // Short queries → simple
  if (wordCount <= 30 && !CODE_SYNTAX.test(text)) {
    if (/translate\s/i.test(lower) || /in\s+(spanish|french|german|japanese|chinese|korean|arabic|hindi|portuguese|italian|russian)/i.test(lower) || /how do you say/i.test(lower)) {
      return { taskType: 'translation', complexity: 'simple', confidence: 0.9 };
    }
    for (const starter of SIMPLE_STARTERS) {
      if (lower.startsWith(starter)) return { taskType: 'factual', complexity: 'simple', confidence: 0.95 };
    }
    if (/^\d+\s*[\+\-\*\/\^]\s*\d+/.test(text) || (wordCount <= 10 && /calculate|what is \d/i.test(lower))) {
      return { taskType: 'math', complexity: 'simple', confidence: 0.9 };
    }
    if (wordCount <= 5) return { taskType: 'casual', complexity: 'simple', confidence: 0.85 };
    if (/\b(write me|give me|list|name ideas|short bio|one.?liner)\b/i.test(lower) && wordCount <= 15) {
      return { taskType: 'writing', complexity: 'simple', confidence: 0.8 };
    }
    if (wordCount <= 15) return { taskType: 'factual', complexity: 'simple', confidence: 0.7 };
  }
  // Code syntax
  if (CODE_SYNTAX.test(text)) return { taskType: 'code', complexity: 'complex', confidence: 0.9 };
  // Code keywords for longer queries (>15 words, after short-query block)
  if (wordCount > 15) {
    for (const kw of CODE_KEYWORDS) {
      if (lower.includes(kw)) return { taskType: 'code', complexity: 'complex', confidence: 0.85 };
    }
  }
  // Complex keywords (second pass for longer queries)
  for (const kw of COMPLEX_KEYWORDS) {
    if (lower.includes(kw)) return { taskType: 'analysis', complexity: 'complex', confidence: 0.8 };
  }
  // Complex math (advanced)
  if (/proof|theorem|integral|derivative|matrix|eigen|differential equation/i.test(lower)) {
    return { taskType: 'math', complexity: 'complex', confidence: 0.85 };
  }
  // Image tasks
  if (/\.(png|jpg|jpeg|gif|webp|svg)/i.test(lower) || /\b(generate|create|draw|make)\s+(an?\s+)?(image|photo|picture|illustration|diagram)\b/i.test(lower)) {
    return { taskType: 'image', complexity: 'complex', confidence: 0.7 };
  }
  // Length fallback
  if (wordCount > 100) return { taskType: 'general', complexity: 'complex', confidence: 0.6 };
  if (wordCount <= 30) return { taskType: 'general', complexity: 'simple', confidence: 0.6 };
  return { taskType: 'general', complexity: 'complex', confidence: 0.5 };
}
