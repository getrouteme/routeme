/**
 * RouteMe Content Script v0.5.1
 * Injected on AI provider websites (claude.ai, chatgpt.com, gemini.google.com).
 * Detects user input, classifies it, shows routing suggestion badge.
 * Classifier synced from proxy (Feb 2026).
 */

(async function() {
  'use strict';

  const currentSite = detectSite();
  let badge = null;
  let lastClassification = null;
  let isNewConversation = true;
  let conversationUrl = window.location.href;
  let dismissedModels = new Set();  // Models dismissed this session

  function detectSite() {
    const host = window.location.hostname;
    if (host.includes('claude.ai')) return 'claude';
    if (host.includes('chatgpt.com') || host.includes('chat.openai.com')) return 'chatgpt';
    if (host.includes('gemini.google.com')) return 'gemini';
    if (host.includes('groq.com')) return 'groq';
    if (host.includes('chat.deepseek.com')) return 'deepseek';
    if (host.includes('grok.com')) return 'grok';
    if (host.includes('chat.mistral.ai')) return 'mistral';
    if (host.includes('perplexity.ai')) return 'perplexity';
    return null;
  }

  // ══════════════════════════════════════════
  // TEXT NORMALIZER (synced from proxy normalizer.js)
  // ══════════════════════════════════════════

  const WORD_MAP = {
    'whats':"what's",'whatss':"what's",'wats':"what's",'wuts':"what's",'wut':'what',
    'thats':"that's",'heres':"here's",'theres':"there's",
    'dont':"don't",'doesnt':"doesn't",'didnt':"didn't",'wont':"won't",
    'cant':"can't",'couldnt':"couldn't",'shouldnt':"shouldn't",'wouldnt':"wouldn't",
    'isnt':"isn't",'arent':"aren't",'wasnt':"wasn't",'werent':"weren't",
    'hasnt':"hasn't",'havent':"haven't",'hadnt':"hadn't",
    'ive':"i've",'youve':"you've",'weve':"we've",'theyve':"they've",
    'youre':"you're",'theyre':"they're",
    'hes':"he's",'shes':"she's",'its':"it's",
    'lets':"let's",'whos':"who's",'wheres':"where's",'whens':"when's",
    'hows':"how's",'whys':"why's",'im':"i'm",'iam':'i am',
    'u':'you','ur':'your','r':'are','pls':'please','plz':'please',
    'thx':'thanks','thnx':'thanks','thanx':'thanks','thks':'thanks',
    'ty':'thank you','tysm':'thank you so much',
    'bc':'because','cuz':'because','coz':'because',
    'b4':'before','w/':'with','w/o':'without',
    'idk':"i don't know",'wdym':'what do you mean',
    'eli5':'explain simply','tldr':'summarize','tl;dr':'summarize',
    'hii':'hi','hiii':'hi','heyy':'hey','heyyy':'hey','hai':'hi',
    'yea':'yes','yah':'yes','ya':'yes','yup':'yes','ye':'yes','yeh':'yes',
    'nah':'no','na':'no','nop':'no','nope':'no',
    'okey':'okay','okie':'okay','oki':'okay','kk':'ok',
    'wat':'what','wen':'when','wer':'where','hw':'how','abt':'about',
    'gonna':'going to','wanna':'want to','gotta':'got to',
    'gimme':'give me','lemme':'let me','kinda':'kind of',
    // Common typos
    'teh':'the','taht':'that','wiht':'with','adn':'and',
    'becuase':'because','becasue':'because',
    'fucntion':'function','funciton':'function','funtion':'function','functin':'function',
    'databse':'database','dataase':'database',
    'algoritm':'algorithm','algorythm':'algorithm',
    'authentcation':'authentication','middlewear':'middleware',
    'refator':'refactor','opitmize':'optimize','optimze':'optimize',
  };

  function normalize(text) {
    if (!text) return text;
    let s = text.trim();
    s = s.replace(/(.)\1{2,}/g, '$1$1');
    const words = s.toLowerCase().split(/\s+/);
    const normalized = words.map(word => {
      const match = word.match(/^([a-z0-9'/;-]+)([^a-z0-9]*)$/);
      if (!match) return word;
      const [, core, punct] = match;
      return (WORD_MAP[core] !== undefined ? WORD_MAP[core] : core) + punct;
    });
    let result = normalized.join(' ');
    result = result.replace(/\b(what|how|who|where|when|why|can)(is|are|do|does|did|was|were|can|could|should|would)\b/g, '$1 $2');
    return result.replace(/\s{2,}/g, ' ').trim();
  }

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

  function classify(prompt) {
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

  // ══════════════════════════════════════════
  // MODEL ROUTING
  // ══════════════════════════════════════════

  // Model info keyed by RouteMe storage key
  const MODEL_INFO = {
    'claude':       { name: 'Claude', url: 'https://claude.ai/new', tier: 'premium', vision: true, files: true },
    'gpt4o':        { name: 'GPT-4o', url: 'https://chatgpt.com', tier: 'premium', vision: true, files: true },
    'gpt4o-mini':   { name: 'GPT-4o Mini', url: 'https://chatgpt.com', tier: 'budget', vision: true, files: false },
    'gemini-pro':   { name: 'Gemini Pro', url: 'https://gemini.google.com/app', tier: 'premium', vision: true, files: true },
    'gemini-flash': { name: 'Gemini Flash', url: 'https://gemini.google.com/app', tier: 'free', vision: true, files: true, dailyLimit: 1500 },
    'groq':         { name: 'Groq (Llama)', url: 'https://groq.com', tier: 'free', vision: false, files: false, dailyLimit: 1800 },
    'mistral':      { name: 'Mistral', url: 'https://chat.mistral.ai', tier: 'budget', vision: false, files: false },
    'deepseek':     { name: 'DeepSeek', url: 'https://chat.deepseek.com', tier: 'budget', vision: false, files: false },
    'grok':         { name: 'Grok', url: 'https://grok.com', tier: 'budget', vision: true, files: true },
    'perplexity':   { name: 'Perplexity', url: 'https://www.perplexity.ai', tier: 'free', vision: false, files: false, dailyLimit: 999 },
  };

  const SITE_TO_MODEL = {
    claude: 'claude', chatgpt: 'gpt4o', gemini: 'gemini-pro',
    groq: 'groq', deepseek: 'deepseek', grok: 'grok', mistral: 'mistral',
    perplexity: 'perplexity',
  };

  // Strength rankings by task type (1 = best)
  const TASK_RANKINGS = {
    code:        ['claude', 'gpt4o', 'deepseek', 'gemini-pro', 'gpt4o-mini', 'groq', 'gemini-flash'],
    writing:     ['claude', 'gpt4o', 'gemini-pro', 'gpt4o-mini', 'mistral', 'groq', 'gemini-flash'],
    analysis:    ['claude', 'gpt4o', 'gemini-pro', 'deepseek', 'gpt4o-mini', 'groq'],
    math:        ['deepseek', 'claude', 'gemini-pro', 'gpt4o', 'groq', 'gemini-flash'],
    translation: ['gemini-pro', 'gemini-flash', 'gpt4o', 'mistral', 'claude', 'groq'],
    image:       ['gpt4o', 'gemini-pro', 'claude', 'gemini-flash'],
    factual:     ['perplexity', 'gemini-flash', 'groq', 'gpt4o-mini', 'gpt4o', 'claude'],
    casual:      ['gemini-flash', 'groq', 'gpt4o-mini', 'perplexity', 'gpt4o'],
    general:     ['claude', 'gpt4o', 'gemini-pro', 'deepseek', 'groq', 'gemini-flash'],
  };

  // ── Usage tracking (per-day per-model) ──
  async function getUsageToday(modelId) {
    try {
      const result = await chrome.storage.local.get('byok_usage');
      const usage = result.byok_usage || {};
      const today = new Date().toISOString().slice(0, 10);
      return usage[`${modelId}_${today}`] || 0;
    } catch { return 0; }
  }

  // Estimated cost per message at API rates (input + output tokens)
  // Used for savings calculation. Conservative: assumes ~500 input + ~800 output tokens per message.
  // Prices from OpenRouter Feb 2026.
  const MODEL_COST_PER_MSG = {
    'claude':       0.0195,   // Sonnet: $3/M in + $15/M out → (500*3 + 800*15) / 1M
    'gpt4o':        0.0105,   // $2.5/M in + $10/M out
    'gpt4o-mini':   0.00048,  // $0.15/M in + $0.60/M out
    'gemini-pro':   0.00725,  // $1.25/M in + $5/M out (Gemini 1.5 Pro)
    'gemini-flash': 0,        // Free
    'groq':         0,        // Free
    'deepseek':     0.00139,  // $0.14/M in + $0.28/M out (V3)
    'grok':         0.006,    // $5/M in + $15/M out (estimate)
    'mistral':      0.002,    // $2/M in + $6/M out (Large, estimate)
    'perplexity':   0,        // Free tier
  };

  async function incrementUsage(modelId) {
    try {
      const result = await chrome.storage.local.get('byok_usage');
      const usage = result.byok_usage || {};
      const today = new Date().toISOString().slice(0, 10);
      const key = `${modelId}_${today}`;
      usage[key] = (usage[key] || 0) + 1;
      // Clean old days
      for (const k of Object.keys(usage)) {
        if (!k.endsWith(today)) delete usage[k];
      }
      await chrome.storage.local.set({ byok_usage: usage });
    } catch {}
  }

  /**
   * Track a savings event: user was routed FROM a premium model TO a free/cheaper one.
   * Stores cumulative savings in chrome.storage.local.
   */
  async function trackSavings(fromModel, toModel, queryText) {
    try {
      const fromCost = MODEL_COST_PER_MSG[fromModel] || 0;
      const toCost = MODEL_COST_PER_MSG[toModel] || 0;
      const saved = fromCost - toCost;
      if (saved <= 0) return;

      const wordCount = queryText.split(/\s+/).length;
      // Scale savings estimate by message length (longer = more tokens)
      const lengthMultiplier = Math.max(1, wordCount / 20);
      const adjustedSaved = saved * lengthMultiplier;

      const result = await chrome.storage.local.get('byok_savings');
      const savings = result.byok_savings || { total: 0, count: 0, daily: {}, history: [] };
      const today = new Date().toISOString().slice(0, 10);

      savings.total += adjustedSaved;
      savings.count += 1;
      savings.daily[today] = (savings.daily[today] || 0) + adjustedSaved;

      // Keep last 50 events for history
      savings.history.push({
        from: fromModel,
        to: toModel,
        saved: adjustedSaved,
        ts: Date.now(),
      });
      if (savings.history.length > 50) savings.history = savings.history.slice(-50);

      // Clean daily entries older than 30 days
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - 30);
      const cutoffStr = cutoff.toISOString().slice(0, 10);
      for (const day of Object.keys(savings.daily)) {
        if (day < cutoffStr) delete savings.daily[day];
      }

      await chrome.storage.local.set({ byok_savings: savings });
      log(` 💰 Saved ~$${adjustedSaved.toFixed(4)} (${fromModel} → ${toModel})`);
    } catch (e) {
      console.error('[RouteMe] Savings tracking error:', e);
    }
  }

  // ══════════════════════════════════════════
  // FILE / ATTACHMENT DETECTION
  // ══════════════════════════════════════════

  // File extension → category mapping
  const FILE_CATEGORIES = {
    code: [
      '.py','.js','.ts','.jsx','.tsx','.java','.cpp','.c','.h','.hpp','.rs','.go',
      '.rb','.php','.swift','.kt','.kts','.cs','.scala','.zig','.lua','.r','.sql',
      '.sh','.bash','.zsh','.ps1','.bat','.cmd',
      '.json','.yaml','.yml','.toml','.xml','.env','.ini','.cfg',
      '.dockerfile','.makefile','.cmake','.gradle','.cargo',
      '.xcodeproj','.xcworkspace','.sln','.csproj','.pom',
      '.gitignore','.eslintrc','.prettierrc','.babelrc',
      '.proto','.graphql','.gql','.wasm','.wat',
    ],
    data: [
      '.csv','.tsv','.xlsx','.xls','.parquet','.sqlite','.db','.ndjson','.jsonl',
    ],
    document: [
      '.pdf','.doc','.docx','.txt','.md','.rtf','.tex','.epub','.odt','.pages',
      '.ppt','.pptx','.key',
    ],
    image: [
      '.jpg','.jpeg','.png','.gif','.webp','.svg','.bmp','.tiff','.tif','.heic','.heif','.ico',
    ],
    video: [
      '.mp4','.mov','.avi','.mkv','.webm','.flv','.wmv','.m4v',
    ],
    audio: [
      '.mp3','.wav','.ogg','.flac','.aac','.m4a','.wma',
    ],
    archive: [
      '.zip','.tar','.gz','.rar','.7z','.bz2','.xz','.tgz',
    ],
  };

  function categorizeFile(filename) {
    if (!filename) return { category: 'unknown', ext: null };
    const lower = filename.toLowerCase();
    const extMatch = lower.match(/(\.[a-z0-9]+)$/);
    const ext = extMatch ? extMatch[1] : null;
    for (const [category, extensions] of Object.entries(FILE_CATEGORIES)) {
      if (ext && extensions.includes(ext)) return { category, ext };
    }
    return { category: 'unknown', ext };
  }

  /**
   * Parse file size string to bytes. Handles "2.3 KB", "1.5 MB", etc.
   */
  function parseSizeStr(str) {
    if (!str) return null;
    const match = str.match(/([\d.]+)\s*(bytes?|kb|mb|gb)/i);
    if (!match) return null;
    const num = parseFloat(match[1]);
    const unit = match[2].toLowerCase();
    if (unit.startsWith('byte')) return num;
    if (unit === 'kb') return num * 1024;
    if (unit === 'mb') return num * 1024 * 1024;
    if (unit === 'gb') return num * 1024 * 1024 * 1024;
    return null;
  }

  /**
   * Scrape attachment info from the current page's DOM.
   * Returns { hasFiles, files: [{ name, category, ext, sizeBytes }] }
   * Site-specific selectors — will need updating if providers change their DOM.
   */
  function detectAttachments() {
    const files = [];

    if (currentSite === 'claude') {
      // Claude shows file pills with name + size
      document.querySelectorAll('[data-testid="file-thumbnail"], .file-pill, [class*="uploaded-file"], [class*="file-preview"], [class*="attachment"]').forEach(el => {
        const text = el.textContent || el.getAttribute('aria-label') || '';
        const nameMatch = text.match(/([\w\-. ]+\.\w{1,10})/);
        const name = nameMatch ? nameMatch[1].trim() : null;
        const sizeMatch = text.match(/([\d.]+\s*(?:bytes?|KB|MB|GB))/i);
        const sizeBytes = sizeMatch ? parseSizeStr(sizeMatch[1]) : null;
        const { category, ext } = categorizeFile(name);
        files.push({ name, category, ext, sizeBytes });
      });
    }

    if (currentSite === 'chatgpt') {
      document.querySelectorAll('[class*="attachment"], [data-testid*="attachment"], [class*="uploaded"]').forEach(el => {
        const text = el.textContent || el.getAttribute('aria-label') || '';
        const nameMatch = text.match(/([\w\-. ]+\.\w{1,10})/);
        const name = nameMatch ? nameMatch[1].trim() : null;
        const sizeMatch = text.match(/([\d.]+\s*(?:bytes?|KB|MB|GB))/i);
        const sizeBytes = sizeMatch ? parseSizeStr(sizeMatch[1]) : null;
        const { category, ext } = categorizeFile(name);
        files.push({ name, category, ext, sizeBytes });
      });
    }

    if (currentSite === 'gemini') {
      document.querySelectorAll('[class*="attachment"], [class*="uploaded"], [class*="chip"]').forEach(el => {
        const text = el.textContent || el.getAttribute('aria-label') || '';
        const nameMatch = text.match(/([\w\-. ]+\.\w{1,10})/);
        const name = nameMatch ? nameMatch[1].trim() : null;
        const { category, ext } = categorizeFile(name);
        files.push({ name, category, ext, sizeBytes: null });
      });
    }

    // Generic fallback for other sites
    if (files.length === 0 && ['deepseek', 'grok', 'mistral', 'groq'].includes(currentSite)) {
      document.querySelectorAll('[class*="file"], [class*="attachment"], [class*="upload"]').forEach(el => {
        const text = el.textContent || '';
        const nameMatch = text.match(/([\w\-. ]+\.\w{1,10})/);
        const name = nameMatch ? nameMatch[1].trim() : null;
        if (name) {
          const { category, ext } = categorizeFile(name);
          files.push({ name, category, ext, sizeBytes: null });
        }
      });
    }

    return { hasFiles: files.length > 0, files };
  }

  /**
   * Determine file-based task type override and model requirements.
   * Returns { fileTaskType, requireVision, requireFiles, sizeTier } or null if no files.
   */
  function analyzeFileContext(attachmentInfo) {
    if (!attachmentInfo.hasFiles) return null;

    const { files } = attachmentInfo;
    const categories = files.map(f => f.category);
    const totalSize = files.reduce((sum, f) => sum + (f.sizeBytes || 0), 0);
    const hasKnownSize = files.some(f => f.sizeBytes !== null);

    // Size tier (only if we have size data)
    let sizeTier = 'unknown';
    if (hasKnownSize) {
      if (totalSize < 500 * 1024) sizeTier = 'small';           // <500KB
      else if (totalSize < 5 * 1024 * 1024) sizeTier = 'medium'; // <5MB
      else sizeTier = 'large';                                     // >5MB
    }

    // Determine dominant file type
    let fileTaskType = 'general';
    let requireVision = false;
    let requireFiles = true;

    if (categories.includes('code')) {
      fileTaskType = 'code';
    } else if (categories.includes('data')) {
      fileTaskType = 'analysis';
    } else if (categories.includes('image')) {
      fileTaskType = 'image';
      requireVision = true;
    } else if (categories.includes('video')) {
      fileTaskType = 'video';
      requireVision = true;
    } else if (categories.includes('document')) {
      fileTaskType = 'document';
    } else if (categories.includes('audio')) {
      fileTaskType = 'audio';
    }

    log(` Files detected: ${files.map(f => f.name || '?').join(', ')} | category=${fileTaskType} | sizeTier=${sizeTier}`);
    return { fileTaskType, requireVision, requireFiles, sizeTier, files };
  }

  // ══════════════════════════════════════════
  // MODEL PICKING (with file awareness)
  // ══════════════════════════════════════════

  // File-type specific model rankings
  const FILE_TASK_RANKINGS = {
    code:     ['claude', 'gpt4o', 'deepseek', 'gemini-pro', 'gpt4o-mini'],
    analysis: ['claude', 'gpt4o', 'deepseek', 'gemini-pro'],
    image:    ['gpt4o', 'gemini-pro', 'claude', 'gemini-flash'],
    video:    ['gemini-pro'],  // Gemini is best for video understanding
    document: ['claude', 'gpt4o', 'gemini-pro', 'gemini-flash'],  // Long context matters
    audio:    ['gemini-pro', 'gpt4o'],
    general:  ['claude', 'gpt4o', 'gemini-pro', 'deepseek'],
  };

  async function pickModel(classification, configuredModels, currentModel) {
    const { taskType, complexity, confidence } = classification;
    const UNCERTAIN_THRESHOLD = 0.60;
    const attachmentInfo = detectAttachments();
    const fileContext = analyzeFileContext(attachmentInfo);

    if (confidence < UNCERTAIN_THRESHOLD && !fileContext) {
      return { model: currentModel, reason: 'Uncertain — staying on current model', shouldSwitch: false };
    }

    // ── File-based routing (takes priority when files are present) ──
    if (fileContext) {
      let eligible = configuredModels;

      // Filter by capability
      if (fileContext.requireVision) {
        eligible = eligible.filter(m => MODEL_INFO[m]?.vision);
      }
      if (fileContext.requireFiles) {
        eligible = eligible.filter(m => MODEL_INFO[m]?.files || MODEL_INFO[m]?.vision);
      }

      if (eligible.length === 0) {
        return { model: currentModel, reason: 'No model supports this file type', shouldSwitch: false };
      }

      // For large files, prefer premium models (better context windows)
      if (fileContext.sizeTier === 'large') {
        eligible = eligible.filter(m => MODEL_INFO[m]?.tier === 'premium' || MODEL_INFO[m]?.tier === 'budget');
        if (eligible.length === 0) eligible = configuredModels; // fallback
      }

      // For small images, free vision models are fine
      if (fileContext.fileTaskType === 'image' && fileContext.sizeTier === 'small') {
        const freeVision = eligible.find(m => MODEL_INFO[m]?.tier === 'free' && MODEL_INFO[m]?.vision);
        if (freeVision && freeVision !== currentModel) {
          return { model: freeVision, reason: `Small image → ${MODEL_INFO[freeVision]?.name} (free vision)`, shouldSwitch: true };
        }
      }

      // Use file-specific rankings
      const fileRanking = FILE_TASK_RANKINGS[fileContext.fileTaskType] || FILE_TASK_RANKINGS.general;
      const bestForFile = fileRanking.find(m => eligible.includes(m));

      if (bestForFile && bestForFile !== currentModel) {
        const fileNames = fileContext.files.map(f => f.ext || '?').join(', ');
        return { model: bestForFile, reason: `${fileContext.fileTaskType} file (${fileNames}) → ${MODEL_INFO[bestForFile]?.name}`, shouldSwitch: true };
      }

      return { model: currentModel, reason: 'Already on best model for this file type', shouldSwitch: false };
    }

    // ── Text-only routing (original logic) ──
    let eligible = configuredModels;

    if (complexity === 'simple') {
      const cheapOrder = ['gemini-flash', 'groq', 'gpt4o-mini', 'perplexity', 'deepseek', 'grok', 'mistral'];
      for (const m of cheapOrder) {
        if (!eligible.includes(m) || m === currentModel) continue;
        const info = MODEL_INFO[m];
        if (info?.dailyLimit) {
          const used = await getUsageToday(m);
          if (used >= info.dailyLimit * 0.9) {
            log(` ${m} near daily limit (${used}/${info.dailyLimit}), skipping`);
            continue;
          }
        }
        return { model: m, reason: `Simple ${taskType} → save premium tokens`, shouldSwitch: true };
      }
      return { model: currentModel, reason: 'No cheaper model available', shouldSwitch: false };
    }

    // Complex → best eligible model for this task type
    const ranking = TASK_RANKINGS[taskType] || TASK_RANKINGS.general;
    const bestAvailable = ranking.find(m => eligible.includes(m));

    if (bestAvailable && bestAvailable !== currentModel) {
      return { model: bestAvailable, reason: `Best for ${taskType}: ${MODEL_INFO[bestAvailable]?.name}`, shouldSwitch: true };
    }

    return { model: currentModel, reason: 'Already on the best model', shouldSwitch: false };
  }

  // ══════════════════════════════════════════
  // UI: Badge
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

      // Click the suggestion text to navigate directly
      el.style.cursor = 'pointer';
      el.onclick = () => navigateToModel(routing.model, currentPromptText);

      badge.style.display = 'block';
    } else {
      badge.style.display = 'none';
    }
    lastClassification = routing;
  }

  /**
   * Site redirect config.
   * method: 'url' = native ?q= param (prefills textarea), 'inject' = clipboard + content script auto-paste
   * Sites verified Feb 2026 — need to re-verify on Lu's browser.
   */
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
  };

  /**
   * Navigate to a model's site with the prompt pre-loaded.
   * Tier 1 (url method): Uses native ?q= URL param — site prefills the textarea.
   * Tier 2 (inject method): Copies to clipboard, opens site with ?byok=1 flag,
   *   content script on target site auto-pastes from clipboard.
   */
  function navigateToModel(modelId, promptText) {
    const info = MODEL_INFO[modelId];
    const redirect = REDIRECT_CONFIG[modelId];
    if (!info || !redirect) return;

    // Track savings: routing FROM current site's model TO the target model
    const fromModel = SITE_TO_MODEL[currentSite];
    if (fromModel && fromModel !== modelId) {
      trackSavings(fromModel, modelId, promptText);
    }

    incrementUsage(modelId);

    if (redirect.method === 'url') {
      // Tier 1: native URL param prefill
      const url = `${redirect.base}?${redirect.param}=${encodeURIComponent(promptText)}`;
      log(` URL redirect to ${modelId} (${promptText.length} chars)`);
      window.open(url, '_blank');
    } else {
      // Tier 2: storage transfer + auto-paste via content script
      const url = `${redirect.base}?byok=1&t=${Date.now()}`;
      chrome.storage.local.set({ byok_transfer: promptText }).then(() => {
        log(` Storage transfer redirect to ${modelId} (${promptText.length} chars)`);
        window.open(url, '_blank');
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
  // INPUT MONITORING
  // ══════════════════════════════════════════

  function setupInputMonitor() {
    const selectors = {
      claude: '[contenteditable="true"]',
      chatgpt: '#prompt-textarea, [contenteditable="true"]',
      gemini: '[contenteditable="true"], .ql-editor',
      groq: 'textarea, [contenteditable="true"]',
      deepseek: 'textarea, [contenteditable="true"]',
      grok: 'textarea, [contenteditable="true"]',
      mistral: 'textarea, [contenteditable="true"]',
      perplexity: 'textarea, [contenteditable="true"]',
    };
    const selector = selectors[currentSite];
    if (!selector) return;

    let debounceTimer = null;

    function monitorInput(inputEl) {
      if (inputEl.dataset.byokMonitored === 'true') return;
      inputEl.dataset.byokMonitored = 'true';

      const DEBOUNCE_MS = 1200;
      const MIN_CHARS = 3;

      const handler = () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          const text = inputEl.textContent || inputEl.innerText || inputEl.value || '';
          if (text.trim().length >= MIN_CHARS) {
            classifyAndSuggest(text.trim());
          } else {
            hideBadge();
          }
        }, DEBOUNCE_MS);
      };

      inputEl.addEventListener('input', handler);
      inputEl.addEventListener('keyup', handler);
      new MutationObserver(handler).observe(inputEl, { childList: true, subtree: true, characterData: true });

      log(' Monitoring input field');
    }

    // Watch for dynamically loaded input fields (SPAs)
    new MutationObserver(() => {
      const el = document.querySelector(selector);
      if (el) monitorInput(el);
    }).observe(document.body, { childList: true, subtree: true });

    const el = document.querySelector(selector);
    if (el) monitorInput(el);
  }

  // Store current prompt text for routing
  let currentPromptText = '';

  // ══════════════════════════════════════════
  // TOPIC RELEVANCE ANALYSIS
  // ══════════════════════════════════════════
  // Extracts topic keywords from recent conversation, compares against new query.
  // Used to detect truly unrelated queries mid-conversation for free-model routing.
  // This same logic maps to the proxy (which gets full messages array).

  // Stop words to exclude from topic extraction
  const STOP_WORDS = new Set([
    'the','a','an','is','are','was','were','be','been','being','have','has','had',
    'do','does','did','will','would','could','should','can','may','might','shall',
    'not','no','yes','and','or','but','if','then','else','when','where','how','what',
    'who','which','that','this','these','those','it','its','i','you','he','she','we',
    'they','me','him','her','us','them','my','your','his','our','their','mine','yours',
    'of','in','to','for','with','on','at','from','by','about','as','into','through',
    'during','before','after','above','below','between','out','off','over','under',
    'again','further','once','here','there','all','each','every','both','few','more',
    'most','other','some','such','than','too','very','just','also','now','so','get',
    'got','like','know','think','want','need','use','make','go','see','look','come',
    'take','give','tell','say','said','try','let','put','still','thing','things',
    'really','actually','basically','pretty','well','much','many','way','even',
    'something','anything','nothing','everything','going','using','want','sure',
    'okay','ok','thanks','thank','please','help','right','good','great','nice',
  ]);

  // Domain-specific term groups that signal topic areas
  const DOMAIN_SIGNALS = {
    code: /\b(function|variable|class|method|api|endpoint|database|server|component|module|import|export|async|await|promise|callback|error|bug|debug|deploy|git|commit|branch|merge|pull|push|npm|package|dependency|build|compile|render|state|props|hook|route|middleware|schema|query|model|controller|docker|container|test|mock|webpack|vite|react|vue|angular|node|express|django|flask|python|javascript|typescript|rust|html|css|sql|regex|algorithm|array|object|string|boolean|interface|type|enum|socket|http|rest|graphql|json|yaml|auth|token|jwt|oauth|session|cookie|header|request|response|console|return|loop|while)\b/i,
    math: /\b(equation|formula|calculate|integral|derivative|matrix|vector|probability|statistics|theorem|proof|algebra|calculus|geometry|trigonometry|logarithm|exponent|polynomial|coefficient|factorial|permutation|combination|sequence|series|limit|convergence|differential|gradient|eigenvalue|determinant)\b/i,
    writing: /\b(essay|article|paragraph|thesis|argument|introduction|conclusion|draft|outline|narrative|dialogue|character|plot|scene|chapter|manuscript|revision|edit|proofread|tone|voice|style|rhetoric|metaphor|analogy|citation|bibliography|abstract|summary)\b/i,
    science: /\b(molecule|atom|cell|gene|protein|enzyme|bacteria|virus|evolution|gravity|energy|force|momentum|velocity|acceleration|photon|electron|quantum|relativity|entropy|thermodynamics|biology|chemistry|physics|geology|ecology|astronomy)\b/i,
  };

  const UNRELATED_DOMAINS = {
    weather: /\b(weather|forecast|temperature|rain|snow|sunny|cloudy|humid|wind|storm)\b/i,
    shopping: /\b(buy|purchase|price|cost|deal|discount|coupon|sale|store|shop|amazon|walmart|ebay|order|shipping|delivery|cart|checkout)\b/i,
    sports: /\b(game|score|team|player|season|championship|league|nba|nfl|mlb|nhl|soccer|football|basketball|baseball|hockey|tennis|golf)\b/i,
    food: /\b(recipe|cook|bake|ingredient|meal|dinner|lunch|breakfast|restaurant|menu|calories|nutrition|diet)\b/i,
    travel: /\b(flight|hotel|booking|vacation|trip|travel|airport|airline|destination|tourist|visa|passport)\b/i,
    entertainment: /\b(movie|film|show|series|episode|season|actor|actress|director|album|song|artist|concert|ticket|netflix|spotify|youtube)\b/i,
    health: /\b(symptom|doctor|medicine|prescription|diagnosis|treatment|therapy|exercise|workout|gym|fitness|vitamin|supplement)\b/i,
    trivia: /\b(capital of|tallest|oldest|longest|fastest|biggest|smallest|who invented|who discovered|when was|where is|how old is|how tall is|how far is)\b/i,
  };

  // Ambiguous terms — words that mean different things in code vs everyday English.
  // Synced from proxy/src/lib/conversation.js
  const AMBIGUOUS_TERMS = {
    'return': {
      code: /\b(value|function|null|void|statement|type|async|promise|await|method|call|undefined|boolean|string|int|array|object|result|output|error|throw|yield|exit)\b/i,
      shopping: /\b(shirt|pants|shoes|item|product|store|amazon|refund|exchange|receipt|package|order|bought|purchased|policy|label|shipping)\b/i,
      general: /\b(home|back|soon|later|trip|visit|favor|investment)\b/i,
    },
    'class': {
      code: /\b(method|constructor|extends|implements|instance|abstract|interface|static|public|private|inherit\w*|object|super|new|prototype|component|model|base|override|encapsulat\w*|polymorphi\w*|subclass|superclass|instantiat\w*|python|java|typescript|react)\b/i,
      education: /\b(semester|school|teacher|professor|grade|schedule|take|course|student|lecture|homework|exam|college|university|enroll|credit|degree|major|minor|gpa)\b/i,
      general: /\b(first|world|upper|middle|lower|working|social|economy|business)\b/i,
    },
    'server': {
      code: /\b(api|node|express|crash|deploy|port|http|https|request|response|database|nginx|apache|docker|host|endpoint|socket|proxy|backend|process|restart|log|error|memory|cpu)\b/i,
      food: /\b(restaurant|waiter|waitress|tip|food|table|order|menu|dish|rude|friendly|service|seated|reservation|bartender)\b/i,
    },
    'object': {
      code: /\b(property|method|key|value|json|prototype|instance|class|constructor|array|type|parse|stringify|entries|assign|freeze|spread|destructure|immutable)\b/i,
      general: /\b(physical|found|heavy|sharp|moving|flying|unidentified|foreign|shiny|round|small|large)\b/i,
    },
    'table': {
      code: /\b(database|sql|schema|column|row|query|join|index|primary|foreign|key|insert|select|drop|create|alter|migrate|relation|normalize)\b/i,
      furniture: /\b(dining|kitchen|coffee|desk|chair|wood|ikea|room|buy|sit|eat|surface|leg|fold|round|square)\b/i,
    },
    'branch': {
      code: /\b(git|merge|checkout|main|master|feature|pull|push|commit|rebase|remote|origin|repository|diff|conflict|pr|review)\b/i,
      general: /\b(tree|bank|office|local|location|manager|open|nearest|drive)\b/i,
    },
    'push': {
      code: /\b(git|remote|origin|commit|force|array|stack|notification|event|deploy|upstream|branch)\b/i,
      general: /\b(button|door|hard|baby|stroller|car|limit|boundary|exercise|ups)\b/i,
    },
    'pull': {
      code: /\b(request|git|merge|origin|remote|branch|upstream|image|docker|fetch)\b/i,
      general: /\b(muscle|door|handle|trigger|weight|over|apart|string|tooth|lever)\b/i,
    },
    'port': {
      code: /\b(number|3000|8080|5000|443|80|listen|forward|open|close|bind|tcp|udp|socket|container|expose|firewall|localhost)\b/i,
      travel: /\b(ship|boat|harbor|dock|cruise|sea|ocean|cargo|authority|wine)\b/i,
    },
    'bug': {
      code: /\b(fix|debug|report|issue|error|crash|reproduce|ticket|tracker|regression|patch|log|stack|trace|test|found)\b/i,
      general: /\b(insect|spider|bite|spray|repellent|garden|house|bed|mosquito|ant|fly|creepy)\b/i,
    },
    'node': {
      code: /\b(javascript|npm|express|module|require|package|runtime|version|install|server|backend|async|event|loop|stream|buffer)\b/i,
      general: /\b(lymph|body|network|graph|tree|linked|list|point|connection)\b/i,
    },
    'key': {
      code: /\b(api|value|object|property|json|pair|primary|foreign|ssh|encryption|decrypt|public|private|secret|token|env|environment|hash|sign)\b/i,
      general: /\b(car|house|door|lock|lost|copy|chain|ring|piano|keyboard|find|spare|master)\b/i,
    },
    'token': {
      code: /\b(api|auth|jwt|oauth|bearer|access|refresh|session|parse|lexer|csrf|authentication|header|expir|secret|sign|verify)\b/i,
      general: /\b(arcade|game|subway|bus|gesture|appreciation|gift|vending|coin|slot)\b/i,
    },
    'thread': {
      code: /\b(process|concurrent|parallel|mutex|lock|safe|pool|worker|async|race|condition|deadlock|synchron|spawn|join|cpu|core)\b/i,
      general: /\b(needle|sew|fabric|cotton|clothing|discussion|forum|conversation|post|reply|count|bed|sheet)\b/i,
    },
    'stack': {
      code: /\b(overflow|trace|error|call|push|pop|data|structure|memory|heap|queue|lifo|tech|full|developer|mean|mern|lamp|framework)\b/i,
      general: /\b(pancake|paper|book|plate|pile|hay|chip|poker|deck)\b/i,
    },
    'cache': {
      code: /\b(redis|memory|clear|invalidat|hit|miss|ttl|expire|store|layer|cdn|browser|http|header|warm|cold|evict|lru|memcached)\b/i,
      general: /\b(hidden|treasure|weapon|secret|stash|supply|food|emergency|geocach)\b/i,
    },
    'log': {
      code: /\b(console|error|debug|info|warn|file|output|print|level|format|rotate|stream|tail|grep|stdout|stderr|logger)\b/i,
      general: /\b(wood|fire|cabin|tree|fell|chop|timber|camp|fireplace)\b/i,
    },
    'host': {
      code: /\b(server|localhost|domain|name|ip|address|port|deploy|virtual|docker|container|web|cloud|provider|ssh|remote)\b/i,
      general: /\b(party|event|dinner|guest|airbnb|show|tv|podcast|ceremony|wedding)\b/i,
    },
    'patch': {
      code: /\b(update|fix|bug|security|version|release|apply|merge|hotfix|software|firmware|deploy|npm|pip)\b/i,
      general: /\b(eye|skin|nicotine|pumpkin|garden|sew|fabric|tire|road|repair)\b/i,
    },
    'pipe': {
      code: /\b(stdin|stdout|unix|linux|command|shell|bash|operator|stream|transform|chain|named|ipc|process)\b/i,
      general: /\b(water|plumb|smoke|tobacco|metal|copper|pvc|drain|leak|burst|fitting|wrench)\b/i,
    },
    'fork': {
      code: /\b(process|git|repository|repo|child|parent|exec|spawn|github|clone|upstream)\b/i,
      general: /\b(road|knife|eat|dinner|tuning|river|path|utensil|spoon)\b/i,
    },
    'pool': {
      code: /\b(connection|thread|worker|database|process|resource|memory|object|buffer|allocation|max|size|limit|reuse)\b/i,
      general: /\b(swimming|water|car|dead|gene|blood|betting|billiard|ball|float|dive|chlorine)\b/i,
    },
    'root': {
      code: /\b(user|admin|sudo|permission|access|directory|path|file|system|linux|ssh|privileges|install)\b/i,
      general: /\b(tree|plant|hair|tooth|canal|beer|vegetable|square|deep|grass)\b/i,
    },
    'deploy': {
      code: /\b(server|production|staging|cloud|aws|vercel|heroku|netlify|docker|ci|cd|pipeline|build|release|rollback|container)\b/i,
      general: /\b(troops|military|army|parachute|airbag|strategy|resources|personnel)\b/i,
    },
  };

  function disambiguateTerm(term, surroundingText) {
    const entry = AMBIGUOUS_TERMS[term.toLowerCase()];
    if (!entry) return null;
    let bestDomain = null;
    let bestScore = 0;
    for (const [domain, pattern] of Object.entries(entry)) {
      const matches = surroundingText.match(pattern);
      const score = matches ? matches.length : 0;
      if (score > bestScore) { bestScore = score; bestDomain = domain; }
    }
    return bestDomain;
  }

  // Minimal stemmer — only strips plural/tense suffixes
  function stem(word) {
    if (word.length <= 4) return word;
    return word
      .replace(/ies$/, 'y').replace(/ying$/, 'y').replace(/ting$/, 't')
      .replace(/ning$/, 'n').replace(/ding$/, 'd').replace(/ging$/, 'g')
      .replace(/king$/, 'k').replace(/ping$/, 'p').replace(/ming$/, 'm')
      .replace(/ring$/, 'r').replace(/sing$/, 's').replace(/ling$/, 'l')
      .replace(/zing$/, 'z').replace(/ving$/, 've').replace(/ating$/, 'ate')
      .replace(/ing$/, '').replace(/ed$/, '').replace(/es$/, '').replace(/s$/, '');
  }

  // Deictic references — pronouns/demonstratives pointing back to conversation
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
  ];

  // Continuation signals
  const CONTINUATION_PATTERNS = [
    /^(also|additionally|and also|one more thing|another thing|btw|by the way|oh and|plus)\b/i,
    /^(can you also|could you also|please also|also can you|also could you)\b/i,
    /^(what about|how about|and what about|and how about)\b/i,
    /^(going back to|back to|returning to|regarding|about the|on the topic of)\b/i,
    /^(follow.?up|following up|to follow up|related to that|on that note|speaking of)\b/i,
    /^(and|but|so|then|now)\s+(how|what|why|can|could|should|would|do|does|is|are)\b/i,
  ];

  // Topic switch signals — user explicitly changing subjects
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

    // Normalize query for pattern matching (handles text speak, typos, missing apostrophes)
    const normalizedQuery = normalize(queryText);

    // Early signal checks (against normalized text)
    if (DEICTIC_PATTERNS.some(p => p.test(normalizedQuery.trim()))) {
      log(' Relevance: deictic reference detected');
      return { related: true, score: 0.9, overlapTerms: [], reason: 'deictic reference' };
    }
    if (CONTINUATION_PATTERNS.some(p => p.test(normalizedQuery.trim()))) {
      log(' Relevance: continuation signal detected');
      return { related: true, score: 0.85, overlapTerms: [], reason: 'continuation signal' };
    }
    if (TOPIC_SWITCH_PATTERNS.some(p => p.test(normalizedQuery.trim()))) {
      log(' Relevance: explicit topic switch');
      return { related: false, score: 0, overlapTerms: [], reason: 'explicit topic switch' };
    }

    const recentMessages = conversation.slice(-4);
    const convoText = recentMessages.map(m => m.text).join(' ');
    const convoKeywords = extractTopicKeywords(convoText);
    const queryKeywords = extractTopicKeywords(normalizedQuery);

    // Stemmed + disambiguated overlap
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

    // Styles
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
      // User chose to keep — don't nag again for this type of query
      hideInlineRoutePrompt();
    });

    // Auto-dismiss after 10 seconds
    setTimeout(() => hideInlineRoutePrompt(), 10000);

    document.body.appendChild(inlinePromptEl);
  }

  function hideInlineRoutePrompt() {
    if (inlinePromptEl) {
      inlinePromptEl.remove();
      inlinePromptEl = null;
    }
  }

  async function classifyAndSuggest(text) {
    try {
      currentPromptText = text;
      const result = await chrome.storage.local.get('byok');
      const data = result.byok || {};
      const configuredModels = Object.keys(data.keys || {});

      if (configuredModels.length < 2) {
        log(' Need 2+ models configured');
        return;
      }

      // Short follow-up: inherit previous classification's model
      if (isShortFollowup(text) && lastClassification && !isNewConversation) {
        log(` Short follow-up "${text}" → staying on current model`);
        hideBadge();
        return;
      }

      // Pasted code override: force code/complex classification
      let classification;
      if (hasPastedCode(text)) {
        classification = { taskType: 'code', complexity: 'complex', confidence: 0.95 };
        log(' Pasted code detected → code/complex');
      } else {
        classification = classify(text);
      }

      const currentModel = SITE_TO_MODEL[currentSite];
      const routing = await pickModel(classification, configuredModels, currentModel);

      // Don't suggest dismissed models (session memory)
      if (routing.shouldSwitch && dismissedModels.has(routing.model)) {
        log(` ${routing.model} was dismissed this session — suppressing`);
        hideBadge();
        return;
      }

      // File routing only on new conversations (mid-conversation = context loss)
      if (routing.reason?.includes('file') && !isNewConversation) {
        log(' File routing suppressed (mid-conversation)');
        hideBadge();
        return;
      }

      // Context-aware mid-conversation routing for paid users
      // Instead of blanket suppression, detect if query is related to conversation
      if (!isNewConversation && classification.complexity === 'simple' && routing.shouldSwitch) {
        const relevance = analyzeQueryRelevance(text);
        if (relevance.related) {
          // Query overlaps with conversation topics — keep on current model
          log(` Simple but related mid-conversation (overlap: ${relevance.overlapTerms.join(', ')}) — staying`);
          hideBadge();
          return;
        }
        // Clearly unrelated — show inline routing prompt instead of auto-badge
        log(` Unrelated simple query mid-conversation (score: ${relevance.score}) → offering free route`);
        showInlineRoutePrompt(routing, text, classification);
        return;
      }

      log(` ${classification.complexity}/${classification.taskType} (${classification.confidence}) → ${routing.model} | ${routing.reason}`);

      showSuggestion(routing);
    } catch (err) {
      console.error('[RouteMe] Error:', err);
    }
  }

  // ══════════════════════════════════════════
  // AUTO-PASTE (when arriving from RouteMe redirect)
  // ══════════════════════════════════════════

  async function checkAutoPaste() {
    // Check if there's a pending transfer in storage (works even if URL params were stripped)
    try {
      const check = await chrome.storage.local.get('byok_transfer');
      if (!check.byok_transfer) return;  // No pending transfer
    } catch (e) {
      return;
    }

    // Clean up URL params if present
    const url = new URL(window.location.href);
    if (url.searchParams.has('byok') || url.searchParams.has('t')) {
      url.searchParams.delete('byok');
      url.searchParams.delete('t');
      window.history.replaceState({}, '', url.toString());
    }

    log(' Auto-paste: found transfer data, waiting for input field...');

    // Wait for the input field to appear (SPA may take a moment)
    const selectors = {
      claude: '[contenteditable="true"]',
      chatgpt: '#prompt-textarea, [contenteditable="true"]',
      gemini: '[contenteditable="true"], .ql-editor',
      groq: 'textarea, [contenteditable="true"]',
      deepseek: 'textarea, [contenteditable="true"]',
      grok: 'textarea, [contenteditable="true"]',
      mistral: 'textarea, [contenteditable="true"]',
      perplexity: 'textarea, [contenteditable="true"]',
    };
    const selector = selectors[currentSite];
    if (!selector) return;

    // Poll for input field (max 10 seconds — Gemini SPA can be slow)
    let attempts = 0;
    const interval = setInterval(async () => {
      attempts++;
      const inputEl = document.querySelector(selector);
      if (!inputEl && attempts < 50) return; // wait
      clearInterval(interval);

      if (!inputEl) {
        log(' Auto-paste: input field not found');
        return;
      }

      // Read transfer text from chrome.storage (no clipboard permission needed)
      let text = null;
      try {
        const result = await chrome.storage.local.get('byok_transfer');
        if (result.byok_transfer) {
          text = result.byok_transfer;
          await chrome.storage.local.remove('byok_transfer');
          log(` Auto-paste: read ${text.length} chars from storage transfer`);
        }
      } catch (e) {
        log(' Auto-paste: storage read failed', e);
      }

      if (!text) {
        log(' Auto-paste: no transfer text found');
        return;
      }

      // Insert text into the input field
      inputEl.focus();
      if (inputEl.contentEditable === 'true') {
        // Select all existing content first (clear placeholder)
        document.execCommand('selectAll', false, null);
        document.execCommand('insertText', false, text);
        inputEl.dispatchEvent(new Event('input', { bubbles: true }));
        inputEl.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        inputEl.value = text;
        inputEl.dispatchEvent(new Event('input', { bubbles: true }));
      }

      log(` Auto-paste: inserted ${text.length} chars`);
    }, 200);
  }

  // ══════════════════════════════════════════
  // MESSAGE COUNT TRACKER
  // ══════════════════════════════════════════

  // Known free plan limits (messages per window)
  const FREE_PLAN_LIMITS = {
    chatgpt:  { messages: 15, windowHours: 3, label: '~15 msgs / 3 hrs' },
    gemini:   { messages: 50, windowHours: 24, label: '~50 msgs / day' },
    groq:     { messages: 30, windowHours: 1, label: '30 msgs / min' },  // per-minute but we track hourly
    grok:     { messages: 10, windowHours: 2, label: '~10 msgs / 2 hrs' },
  };

  async function trackMessageSent() {
    try {
      const result = await chrome.storage.local.get('byok_msg_log');
      const log = result.byok_msg_log || {};
      const siteKey = currentSite;
      if (!log[siteKey]) log[siteKey] = [];

      log[siteKey].push(Date.now());

      // Clean entries older than 24h
      const cutoff = Date.now() - (24 * 60 * 60 * 1000);
      log[siteKey] = log[siteKey].filter(ts => ts > cutoff);

      await chrome.storage.local.set({ byok_msg_log: log });

      // Check if approaching limit
      const limit = FREE_PLAN_LIMITS[siteKey];
      if (limit) {
        const windowMs = limit.windowHours * 60 * 60 * 1000;
        const windowStart = Date.now() - windowMs;
        const recentCount = log[siteKey].filter(ts => ts > windowStart).length;
        const remaining = Math.max(0, limit.messages - recentCount);

        if (remaining <= 3 && remaining > 0) {
          log(` ⚠️ ~${remaining} messages remaining on ${siteKey}`);
          showLimitWarning(remaining, siteKey);
        }
      }
    } catch (e) {
      console.error('[RouteMe] Message tracking error:', e);
    }
  }

  function showLimitWarning(remaining, site) {
    if (!badge) badge = createBadge();
    const el = badge.querySelector('.byok-badge-suggestion');
    el.textContent = `⚠️ ~${remaining} messages left on ${MODEL_INFO[SITE_TO_MODEL[site]]?.name || site}`;
    el.style.color = '#f59e0b';
    el.style.cursor = 'default';
    el.onclick = null;
    badge.style.display = 'block';

    // Auto-hide after 5 seconds
    setTimeout(() => {
      if (el.textContent.includes('messages left')) badge.style.display = 'none';
    }, 5000);
  }

  // Detect when user submits a message (watch for new assistant response appearing)
  function setupSubmitDetector() {
    // Watch for new message elements appearing in the chat
    const chatSelectors = {
      claude: '[class*="response"], [data-testid*="message"], .font-claude-message',
      chatgpt: '[data-message-author-role="assistant"]',
      gemini: '.model-response-text, [class*="response-container"]',
      groq: '[class*="assistant"], [class*="response"]',
      deepseek: '[class*="assistant"], [class*="response"]',
      grok: '[class*="assistant"], [class*="response"]',
      mistral: '[class*="assistant"], [class*="response"]',
      perplexity: '[class*="answer"], [class*="response"]',
    };
    const selector = chatSelectors[currentSite];
    if (!selector) return;

    let lastResponseCount = document.querySelectorAll(selector).length;

    new MutationObserver(() => {
      const currentCount = document.querySelectorAll(selector).length;
      if (currentCount > lastResponseCount) {
        lastResponseCount = currentCount;
        trackMessageSent();
        log(` Message detected (${currentCount} responses on page)`);
      }
    }).observe(document.body, { childList: true, subtree: true });
  }

  // ══════════════════════════════════════════
  // RATE LIMIT DETECTOR
  // ══════════════════════════════════════════
  // NEW CONVERSATION DETECTION
  // ══════════════════════════════════════════

  function detectNewConversation() {
    // URL patterns that indicate a new/fresh conversation
    const newConvoPatterns = {
      claude: /claude\.ai\/(new|$|\?)/,
      chatgpt: /chatgpt\.com\/($|\?)/,
      gemini: /gemini\.google\.com\/app($|\?)/,
      groq: /chat\.groq\.com\/($|\?)/,
      deepseek: /chat\.deepseek\.com\/($|\?)/,
      grok: /grok\.com\/($|\?)/,
      mistral: /chat\.mistral\.ai\/(chat)?($|\?)/,
      perplexity: /perplexity\.ai\/($|\?|search\/new)/,
    };
    const pattern = newConvoPatterns[currentSite];
    if (pattern && pattern.test(window.location.href)) return true;

    // Also check if there are zero assistant responses on the page
    const responseSelectors = {
      claude: '[data-testid="chat-message-assistant"]',
      chatgpt: '[data-message-author-role="assistant"]',
      gemini: '.model-response-text, [class*="response-container"]',
      groq: '[class*="assistant"], [class*="response"]',
      deepseek: '[class*="assistant"], [class*="response"]',
      grok: '[class*="assistant"], [class*="response"]',
      mistral: '[class*="assistant"], [class*="response"]',
      perplexity: '[class*="answer"], [class*="response"]',
    };
    const sel = responseSelectors[currentSite];
    if (sel && document.querySelectorAll(sel).length === 0) return true;

    return false;
  }

  // Watch for SPA navigation (URL changes without page reload)
  function setupNavigationWatcher() {
    let lastUrl = window.location.href;
    new MutationObserver(() => {
      if (window.location.href !== lastUrl) {
        const oldUrl = lastUrl;
        lastUrl = window.location.href;
        conversationUrl = lastUrl;
        const wasNew = isNewConversation;
        isNewConversation = detectNewConversation();
        if (isNewConversation && !wasNew) {
          dismissedModels.clear();  // Reset dismissals on new conversation
          lastClassification = null;
          log(` New conversation detected (${oldUrl} → ${lastUrl})`);
        }
      }
    }).observe(document.body, { childList: true, subtree: true });

    // Also listen for popstate (back/forward navigation)
    window.addEventListener('popstate', () => {
      conversationUrl = window.location.href;
      isNewConversation = detectNewConversation();
      if (isNewConversation) {
        dismissedModels.clear();
        lastClassification = null;
      }
    });
  }

  // ══════════════════════════════════════════
  // SHORT FOLLOW-UP DETECTION
  // ══════════════════════════════════════════

  const SHORT_FOLLOWUP_PATTERNS = [
    /^(yes|no|yeah|yep|nope|nah|ok|okay|sure|do it|go ahead|please|thanks|ty|thx|more|continue|go on|explain|elaborate|why|how|what|show me|try again|retry|redo)\.?$/i,
    /^(sounds good|got it|makes sense|i see|right|correct|exactly|perfect|great|nice|cool|awesome|lol|haha|hmm|interesting)\.?$/i,
    /^(yes|yeah|yep|sure|ok|okay|go ahead|please)\s+(do it|go ahead|please|thanks|that works|sounds good|let's go|proceed)\.?$/i,
    /^(thanks|thank you|thx)\s+(do it|go ahead|sounds good|that works|let's go|proceed|please)\.?$/i,
  ];

  function isShortFollowup(text) {
    const normalized = normalize(text);
    const words = normalized.trim().split(/\s+/);
    if (words.length > 5) return false;
    const cleaned = normalized.trim().replace(/[.!?,]+$/, '');
    return SHORT_FOLLOWUP_PATTERNS.some(p => p.test(cleaned));
  }

  // ══════════════════════════════════════════
  // PASTED CODE DETECTION
  // ══════════════════════════════════════════

  function hasPastedCode(text) {
    // Detect raw code without markdown backticks — strong signal for code task
    const lines = text.split('\n');
    if (lines.length < 3) return false;  // Need multiple lines

    const codeIndicators = [
      /^\s*(import |from |const |let |var |function |class |def |async |return |if \(|for \(|while \()/,
      /^\s*(public |private |protected |static |void |int |string |bool )/i,
      /[{};]\s*$/,  // Lines ending with { } ;
      /^\s*\/\/|^\s*#|^\s*\*|^\s*\/\*/,  // Comments
      /=>\s*[{(]|\.then\(|\.catch\(|await /,  // JS patterns
      /^\s*<\/?[a-z]+[\s>]/i,  // HTML/JSX tags
      /^\s*@(import|media|keyframes|mixin|include)/,  // CSS/SCSS
      /^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP)\s/i,  // SQL
    ];

    let codeLineCount = 0;
    for (const line of lines) {
      if (codeIndicators.some(p => p.test(line))) codeLineCount++;
    }

    // If >30% of lines look like code, it's probably pasted code
    return codeLineCount / lines.length > 0.3;
  }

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
      parseReset: null,  // ChatGPT doesn't show reset time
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
      if (rateLimitDetected) return;  // Already detected, don't spam

      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (node.nodeType !== Node.ELEMENT_NODE) continue;
          const text = node.textContent || '';
          if (text.length > 500) continue;  // Skip large nodes (not error banners)

          if (patterns.detect.test(text)) {
            rateLimitDetected = true;
            log(` 🚫 Rate limit detected on ${currentSite}: "${text.trim().slice(0, 100)}"`);

            // Try to parse reset time
            let resetMs = null;
            if (patterns.parseReset) {
              const match = text.match(patterns.parseReset);
              if (match) {
                if (patterns.parseReset === RATE_LIMIT_PATTERNS.claude?.parseReset) {
                  // Claude: "in X hours and Y minutes"
                  const hours = parseInt(match[1], 10);
                  const mins = parseInt(match[2], 10);
                  resetMs = Date.now() + (hours * 60 + mins) * 60 * 1000;
                  log(` Reset in ${hours}h ${mins}m`);
                } else if (patterns.parseReset === RATE_LIMIT_PATTERNS.gemini?.parseReset) {
                  // Gemini: "at HH:MM"
                  const [h, m] = match[1].split(':').map(Number);
                  const now = new Date();
                  const reset = new Date();
                  reset.setHours(h, m, 0, 0);
                  if (reset <= now) reset.setDate(reset.getDate() + 1);  // Next day
                  resetMs = reset.getTime();
                  log(` Reset at ${match[1]}`);
                }
              }

              // Claude alt: "in X minutes"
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

  // ══════════════════════════════════════════
  // CONTEXT MIGRATION (Compact + Switch)
  // ══════════════════════════════════════════

  // API endpoints for free models (for compaction calls)
  const FREE_MODEL_APIS = {
    'gemini-flash': {
      endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
      buildRequest: (apiKey, prompt) => ({
        url: `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
        body: { contents: [{ parts: [{ text: prompt }] }] },
        extractResponse: (data) => data?.candidates?.[0]?.content?.parts?.[0]?.text || null,
      }),
    },
    'groq': {
      endpoint: 'https://api.groq.com/openai/v1/chat/completions',
      buildRequest: (apiKey, prompt) => ({
        url: 'https://api.groq.com/openai/v1/chat/completions',
        headers: { 'Authorization': `Bearer ${apiKey}` },
        body: { model: 'llama-3.3-70b-versatile', messages: [{ role: 'user', content: prompt }], max_tokens: 1000 },
        extractResponse: (data) => data?.choices?.[0]?.message?.content || null,
      }),
    },
    'gpt4o-mini': {
      endpoint: 'https://api.openai.com/v1/chat/completions',
      buildRequest: (apiKey, prompt) => ({
        url: 'https://api.openai.com/v1/chat/completions',
        headers: { 'Authorization': `Bearer ${apiKey}` },
        body: { model: 'gpt-4o-mini', messages: [{ role: 'user', content: prompt }], max_tokens: 1000 },
        extractResponse: (data) => data?.choices?.[0]?.message?.content || null,
      }),
    },
    'mistral': {
      endpoint: 'https://api.mistral.ai/v1/chat/completions',
      buildRequest: (apiKey, prompt) => ({
        url: 'https://api.mistral.ai/v1/chat/completions',
        headers: { 'Authorization': `Bearer ${apiKey}` },
        body: { model: 'mistral-large-latest', messages: [{ role: 'user', content: prompt }], max_tokens: 1000 },
        extractResponse: (data) => data?.choices?.[0]?.message?.content || null,
      }),
    },
    'cohere': {
      endpoint: 'https://api.cohere.com/v2/chat',
      buildRequest: (apiKey, prompt) => ({
        url: 'https://api.cohere.com/v2/chat',
        headers: { 'Authorization': `Bearer ${apiKey}` },
        body: { model: 'command-r-plus', messages: [{ role: 'user', content: prompt }] },
        extractResponse: (data) => data?.message?.content?.[0]?.text || null,
      }),
    },
  };

  /**
   * Find an alternative free model that has an API key configured.
   * Excludes the current site's model.
   * Returns { modelId, name, apiConfig } or null.
   */
  async function findAlternativeFreeModel() {
    try {
      const result = await chrome.storage.local.get('byok');
      const data = result.byok || {};
      const keys = data.keys || {};
      const currentModelId = SITE_TO_MODEL[currentSite];

      // Priority order for compaction models (fast + cheap)
      const priority = ['gemini-flash', 'groq', 'gpt4o-mini', 'mistral', 'cohere'];

      for (const modelId of priority) {
        if (modelId === currentModelId) continue;  // Don't use the same capped model
        if (!keys[modelId]) continue;  // No key configured
        if (!FREE_MODEL_APIS[modelId]) continue;  // No API adapter

        // Decrypt key
        const key = deriveKeyForStorage();
        const apiKey = xorDecryptForStorage(keys[modelId], key);
        if (!apiKey) continue;

        return {
          modelId,
          name: MODEL_INFO[modelId]?.name || modelId,
          apiKey,
          apiConfig: FREE_MODEL_APIS[modelId],
        };
      }
    } catch (e) {
      console.error('[RouteMe] Error finding alternative model:', e);
    }
    return null;
  }

  // Minimal key helpers (mirror storage.js logic for content script context)
  function deriveKeyForStorage() {
    const extensionId = chrome?.runtime?.id || 'byok-dev-mode';
    const salt = 'byok-local-encrypt-v1';
    let key = '';
    for (let i = 0; i < salt.length; i++) {
      key += String.fromCharCode(salt.charCodeAt(i) ^ extensionId.charCodeAt(i % extensionId.length));
    }
    return key;
  }

  function xorDecryptForStorage(encoded, key) {
    try {
      const text = atob(encoded);
      let result = '';
      for (let i = 0; i < text.length; i++) {
        result += String.fromCharCode(text.charCodeAt(i) ^ key.charCodeAt(i % key.length));
      }
      return result;
    } catch (e) {
      return null;
    }
  }

  /**
   * Call a free model's API to compact a conversation.
   * Returns the compacted summary string, or null on failure.
   */
  async function compactViaAPI(altModel, conversation) {
    const compactionPrompt = `You are a conversation compactor. Summarize the following conversation concisely, preserving:
- Key topics and decisions made
- Specific technical details (variable names, error messages, file paths, etc.)
- The user's current goal/question

Keep it under 500 words. Be factual, not conversational.

CONVERSATION:
${conversation.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`).join('\n\n')}

SUMMARY:`;

    const { url, headers, body, extractResponse } = altModel.apiConfig.buildRequest(altModel.apiKey, compactionPrompt);

    try {
      log(` Compacting via ${altModel.name} (routed through service worker)...`);

      // Route through background service worker to avoid CORS
      const result = await chrome.runtime.sendMessage({
        type: 'COMPACT_API',
        payload: { url, headers, body },
      });

      if (!result || result.error) {
        console.error(`[RouteMe] Compaction API error: ${result?.error || 'no response'}`);
        return null;
      }

      const summary = extractResponse(result.data);
      if (summary) {
        log(` Compaction done (${summary.length} chars)`);
      }
      return summary;
    } catch (e) {
      console.error('[RouteMe] Compaction error:', e);
      return null;
    }
  }

  /**
   * Full context migration flow:
   * 1. Scrape conversation from DOM
   * 2. Compact via free API
   * 3. Build prefill text with context + pending query
   * 4. Redirect to target model
   */
  async function compactAndMigrate(targetModelId, pendingQuery) {
    const statusEl = document.getElementById('byok-rl-status');
    const migrateBtn = document.getElementById('byok-rl-migrate');

    // Update UI
    if (migrateBtn) {
      migrateBtn.textContent = '🔄 Compacting conversation...';
      migrateBtn.style.opacity = '0.6';
      migrateBtn.disabled = true;
    }
    if (statusEl) {
      statusEl.style.cssText = 'display:block;color:#60a5fa;margin-top:8px;font-size:11px;';
      statusEl.textContent = 'Scraping conversation...';
    }

    // Step 1: Scrape conversation
    const conversation = scrapeConversation();
    // Filter out empty messages
    const validConvo = conversation.filter(m => m.text && m.text.length > 0);
    log(` Migration: ${conversation.length} scraped, ${validConvo.length} with content`);
    validConvo.forEach((m, i) => log(`   [${i}] ${m.role}: ${m.text.slice(0, 80)}...`));

    if (validConvo.length === 0) {
      if (statusEl) {
        statusEl.textContent = '⚠️ No conversation found to compact. Try switching model instead.';
        statusEl.style.color = '#f59e0b';
      }
      if (migrateBtn) { migrateBtn.style.opacity = '1'; migrateBtn.disabled = false; migrateBtn.textContent = '🔄 Continue on ' + (MODEL_INFO[targetModelId]?.name || targetModelId) + ' (with context)'; }
      return;
    }
    // Use filtered conversation from here
    const conversationToUse = validConvo;

    // Step 2: Find a model for compaction
    const altModel = await findAlternativeFreeModel();
    if (!altModel) {
      if (statusEl) {
        statusEl.textContent = '⚠️ No free API key available for compaction. Add a free model key in RouteMe settings.';
        statusEl.style.color = '#f59e0b';
      }
      if (migrateBtn) { migrateBtn.style.opacity = '1'; migrateBtn.disabled = false; }
      return;
    }

    if (statusEl) statusEl.textContent = `Compacting via ${altModel.name}...`;

    // Step 3: Compact via API
    let contextText;
    if (conversationToUse.length <= 4) {
      // Short conversation — just include verbatim, no API call needed
      contextText = conversationToUse.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`).join('\n\n');
      log(` Short conversation (${conversationToUse.length} msgs) — using verbatim (no API call)`);
      log(` Context text length: ${contextText.length} chars`);
    } else {
      // Longer conversation — use API compaction
      const summary = await compactViaAPI(altModel, conversationToUse.slice(0, -2));
      if (!summary) {
        // Fallback: use local compaction
        if (statusEl) statusEl.textContent = 'API compaction failed — using local summary...';
        contextText = buildCompactedContext(conversationToUse);
      } else {
        // API summary + last 2 messages verbatim
        const recent = conversationToUse.slice(-2);
        const verbatim = recent.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`).join('\n\n');
        contextText = `[Conversation summary]: ${summary}\n\n[Recent messages]:\n${verbatim}`;
      }
    }

    // Step 4: Build the prefill text
    const prefill = pendingQuery
      ? `I'm continuing a conversation from another AI. Here's the context:\n\n${contextText}\n\nMy new question: ${pendingQuery}`
      : `I'm continuing a conversation from another AI. Here's the context:\n\n${contextText}\n\nPlease acknowledge you have this context and ask how you can help.`;

    if (statusEl) statusEl.textContent = 'Redirecting...';

    // Step 5: Navigate to target model
    const redirect = REDIRECT_CONFIG[targetModelId];
    if (redirect && redirect.method === 'url') {
      // Tier 1: URL prefill
      const url = `${redirect.base}?${redirect.param}=${encodeURIComponent(prefill)}`;
      window.open(url, '_blank');
    } else if (redirect) {
      // Tier 2: Storage transfer + open
      await chrome.storage.local.set({ byok_transfer: prefill });
      // Add timestamp to prevent Chrome from reusing an existing tab with same URL
      window.open(`${redirect.base}?byok=1&t=${Date.now()}`, '_blank');
    } else {
      // Unknown model — copy to clipboard as last resort
      try {
        await navigator.clipboard.writeText(prefill);
        if (statusEl) {
          statusEl.textContent = '✓ Context copied to clipboard. Open your model and paste.';
          statusEl.style.color = '#4ade80';
        }
      } catch (e) {
        if (statusEl) {
          statusEl.textContent = '⚠️ Could not copy. Please copy manually.';
          statusEl.style.color = '#f59e0b';
        }
      }
      return;
    }

    // Clean up overlay
    const overlay = document.getElementById('byok-ratelimit');
    if (overlay) setTimeout(() => overlay.remove(), 1000);
    log(` ✓ Context migration to ${targetModelId} complete`);
  }

  // ══════════════════════════════════════════
  // QUEUE SYSTEM
  // ══════════════════════════════════════════

  let queueRetryTimer = null;
  let queueResetTime = null;

  async function showRateLimitUI(resetMs) {
    queueResetTime = resetMs;

    // Get the current prompt text from the input field
    const selectors = {
      claude: '[contenteditable="true"]',
      chatgpt: '#prompt-textarea, [contenteditable="true"]',
      gemini: '[contenteditable="true"], .ql-editor',
      groq: 'textarea, [contenteditable="true"]',
      deepseek: 'textarea, [contenteditable="true"]',
      grok: 'textarea, [contenteditable="true"]',
      mistral: 'textarea, [contenteditable="true"]',
      perplexity: 'textarea, [contenteditable="true"]',
    };
    const inputEl = document.querySelector(selectors[currentSite]);
    const pendingText = inputEl ? (inputEl.textContent || inputEl.innerText || inputEl.value || '').trim() : '';

    // Check if we have a free model to migrate to
    const altModel = await findAlternativeFreeModel();
    // Show migration for all tiers — let the user decide if context is worth migrating.
    // Premium users will rarely use it (queue is better), but it's their choice.
    const showMigration = !!altModel;
    const conversation = scrapeConversation();
    const hasContext = conversation.length > 0;

    // Pick the best redirect target (prefer the alt model's web UI)
    let migrateTargetId = null;
    let migrateTargetName = '';
    if (showMigration && hasContext) {
      // Find a model with a web UI to redirect to
      const redirectableModels = ['gemini-flash', 'groq', 'gpt4o-mini', 'gpt4o', 'grok', 'perplexity', 'mistral'];
      for (const m of redirectableModels) {
        if (m === SITE_TO_MODEL[currentSite]) continue;  // Not the current capped model
        if (REDIRECT_CONFIG[m]) {
          migrateTargetId = m;
          migrateTargetName = MODEL_INFO[m]?.name || m;
          break;
        }
      }
    }

    // Create the rate limit overlay
    let overlay = document.getElementById('byok-ratelimit');
    if (overlay) overlay.remove();

    overlay = document.createElement('div');
    overlay.id = 'byok-ratelimit';

    const resetLabel = resetMs
      ? formatTimeUntil(resetMs)
      : 'unknown (will retry automatically)';

    const migrateButtonHtml = (migrateTargetId && hasContext)
      ? `<button class="byok-rl-btn byok-rl-migrate" id="byok-rl-migrate">
           🔄 Continue on ${migrateTargetName} (with context)
         </button>`
      : '';

    overlay.innerHTML = `
      <div class="byok-rl-inner">
        <div class="byok-rl-header">
          <span class="byok-rl-icon">⏳</span>
          <span class="byok-rl-title">Usage limit reached</span>
        </div>
        <div class="byok-rl-reset">Resets in: <strong id="byok-rl-countdown">${resetLabel}</strong></div>
        <div class="byok-rl-options">
          <button class="byok-rl-btn byok-rl-queue" id="byok-rl-queue">
            ⏳ Queue & auto-send when ready
          </button>
          ${migrateButtonHtml}
          <button class="byok-rl-btn byok-rl-switch" id="byok-rl-switch">
            ↗ Switch to another model (fresh start)
          </button>
          <button class="byok-rl-btn byok-rl-dismiss" id="byok-rl-dismiss">
            ✕ Dismiss
          </button>
        </div>
        <div class="byok-rl-status" id="byok-rl-status" style="display:none;"></div>
      </div>
    `;
    document.body.appendChild(overlay);

    // Apply styles
    Object.assign(overlay.style, {
      position: 'fixed', bottom: '80px', right: '20px', zIndex: '999999',
      background: '#1a1a1a', border: '1px solid #333', borderRadius: '12px',
      padding: '16px', width: '340px', fontFamily: '-apple-system, sans-serif',
      boxShadow: '0 8px 32px rgba(0,0,0,0.5)', color: '#e0e0e0', fontSize: '13px',
    });

    // Style buttons
    overlay.querySelectorAll('.byok-rl-btn').forEach(btn => {
      Object.assign(btn.style, {
        display: 'block', width: '100%', padding: '10px', marginTop: '8px',
        border: 'none', borderRadius: '8px', cursor: 'pointer',
        fontSize: '12px', fontWeight: '600', textAlign: 'left',
      });
    });
    const queueBtn = overlay.querySelector('.byok-rl-queue');
    Object.assign(queueBtn.style, { background: '#1a3d2a', color: '#4ade80' });
    const migrateBtn = overlay.querySelector('.byok-rl-migrate');
    if (migrateBtn) Object.assign(migrateBtn.style, { background: '#2a1a4a', color: '#c084fc' });
    const switchBtn = overlay.querySelector('.byok-rl-switch');
    Object.assign(switchBtn.style, { background: '#1a2a4a', color: '#60a5fa' });
    const dismissBtn = overlay.querySelector('.byok-rl-dismiss');
    Object.assign(dismissBtn.style, { background: '#2a1a1a', color: '#999', marginTop: '4px', textAlign: 'center' });

    // Style header
    const header = overlay.querySelector('.byok-rl-header');
    Object.assign(header.style, { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' });
    overlay.querySelector('.byok-rl-icon').style.fontSize = '20px';
    overlay.querySelector('.byok-rl-title').style.cssText = 'font-size:15px;font-weight:700;color:#fff;';
    overlay.querySelector('.byok-rl-reset').style.cssText = 'color:#999;margin-bottom:12px;font-size:12px;';

    // Queue button handler
    queueBtn.addEventListener('click', () => {
      if (pendingText) {
        queuePrompt(pendingText, resetMs);
      } else {
        const status = overlay.querySelector('#byok-rl-status');
        status.textContent = 'Type your message first, then queue it.';
        status.style.cssText = 'display:block;color:#f59e0b;margin-top:8px;font-size:11px;';
      }
    });

    // Migrate button handler
    if (migrateBtn && migrateTargetId) {
      migrateBtn.addEventListener('click', () => {
        compactAndMigrate(migrateTargetId, pendingText);
      });
    }

    // Switch button handler
    switchBtn.addEventListener('click', () => {
      overlay.remove();
      showModelPicker();
    });

    // Dismiss handler
    dismissBtn.addEventListener('click', () => {
      overlay.remove();
      rateLimitDetected = false;
    });

    // Start countdown if we have a reset time
    if (resetMs) {
      startCountdown(resetMs);
    }
  }

  function formatTimeUntil(resetMs) {
    const diff = Math.max(0, resetMs - Date.now());
    const hours = Math.floor(diff / (60 * 60 * 1000));
    const mins = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));
    if (hours > 0) return `${hours}h ${mins}m`;
    if (mins > 0) return `${mins}m`;
    return 'any moment now';
  }

  function startCountdown(resetMs) {
    const countdownEl = document.getElementById('byok-rl-countdown');
    if (!countdownEl) return;

    const interval = setInterval(() => {
      const remaining = resetMs - Date.now();
      if (remaining <= 0) {
        clearInterval(interval);
        countdownEl.textContent = 'Ready!';
        countdownEl.style.color = '#4ade80';
        // Auto-submit queued prompt
        if (queuedPrompt) {
          submitQueuedPrompt();
        }
        return;
      }
      countdownEl.textContent = formatTimeUntil(resetMs);
    }, 10000);  // Update every 10 seconds
  }

  async function queuePrompt(text, resetMs) {
    queuedPrompt = { text, resetMs, queuedAt: Date.now(), site: currentSite };

    // Save to storage (survives page refresh)
    await chrome.storage.local.set({ byok_queue: queuedPrompt });

    // Update UI
    const status = document.getElementById('byok-rl-status');
    if (status) {
      status.style.cssText = 'display:block;color:#4ade80;margin-top:8px;font-size:11px;';
      status.textContent = `✓ Queued: "${text.slice(0, 50)}${text.length > 50 ? '...' : ''}"`;
    }

    const queueBtn = document.getElementById('byok-rl-queue');
    if (queueBtn) {
      queueBtn.textContent = '✓ Queued — will auto-send when ready';
      queueBtn.style.opacity = '0.6';
      queueBtn.style.cursor = 'default';
      queueBtn.disabled = true;
    }

    log(` Prompt queued (${text.length} chars). Reset at: ${resetMs ? new Date(resetMs).toLocaleTimeString() : 'unknown'}`);

    // If we don't know reset time, start retry polling
    if (!resetMs) {
      startRetryPolling();
    }
  }

  function startRetryPolling() {
    // Exponential backoff: 1min, 2min, 5min, 10min, 10min, ...
    const intervals = [60000, 120000, 300000, 600000];
    let attempt = 0;

    function trySubmit() {
      if (!queuedPrompt) return;

      log(` Retry attempt ${attempt + 1}...`);
      submitQueuedPrompt();

      // Schedule next retry (the submit will fail if still rate limited,
      // and the rate limit detector will re-trigger)
      const delay = intervals[Math.min(attempt, intervals.length - 1)];
      attempt++;
      queueRetryTimer = setTimeout(trySubmit, delay);
    }

    // First retry after 1 minute
    queueRetryTimer = setTimeout(trySubmit, intervals[0]);
  }

  function submitQueuedPrompt() {
    if (!queuedPrompt) return;

    const selectors = {
      claude: '[contenteditable="true"]',
      chatgpt: '#prompt-textarea, [contenteditable="true"]',
      gemini: '[contenteditable="true"], .ql-editor',
      groq: 'textarea, [contenteditable="true"]',
      deepseek: 'textarea, [contenteditable="true"]',
      grok: 'textarea, [contenteditable="true"]',
      mistral: 'textarea, [contenteditable="true"]',
      perplexity: 'textarea, [contenteditable="true"]',
    };

    const inputEl = document.querySelector(selectors[currentSite]);
    if (!inputEl) {
      log(' Cannot submit — input field not found');
      return;
    }

    const text = queuedPrompt.text;

    // Insert text
    inputEl.focus();
    if (inputEl.contentEditable === 'true') {
      // Clear existing content
      inputEl.textContent = '';
      // Use execCommand for framework compatibility (React, ProseMirror, etc.)
      document.execCommand('insertText', false, text);
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
      inputEl.value = text;
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    }

    // Find and click submit button
    const submitSelectors = {
      claude: 'button[aria-label="Send message"], button:has(svg[class*="send"])',
      chatgpt: 'button[data-testid="send-button"], button[aria-label="Send prompt"]',
      gemini: 'button[aria-label="Send message"], button.send-button',
      groq: 'button[type="submit"], button[aria-label="Send"]',
      deepseek: 'button[type="submit"], button[aria-label="Send"]',
      grok: 'button[type="submit"], button[aria-label="Send"]',
      mistral: 'button[type="submit"], button[aria-label="Send"]',
      perplexity: 'button[aria-label="Submit"]',
    };

    // Small delay to let the UI update with the new text
    setTimeout(() => {
      const submitBtn = document.querySelector(submitSelectors[currentSite]);
      if (submitBtn && !submitBtn.disabled) {
        submitBtn.click();
        log(` ✓ Queued prompt submitted (${text.length} chars)`);

        // Clean up
        queuedPrompt = null;
        chrome.storage.local.remove('byok_queue');
        if (queueRetryTimer) clearTimeout(queueRetryTimer);
        rateLimitDetected = false;

        // Remove overlay
        const overlay = document.getElementById('byok-ratelimit');
        if (overlay) overlay.remove();

        // Show success notification
        showQueueSuccess();
      } else {
        log(' Submit button not found or disabled — will retry');
      }
    }, 500);
  }

  function showQueueSuccess() {
    if (!badge) badge = createBadge();
    const el = badge.querySelector('.byok-badge-suggestion');
    el.textContent = '✓ Queued message sent!';
    el.style.color = '#4ade80';
    el.style.cursor = 'default';
    el.onclick = null;
    badge.style.display = 'block';

    setTimeout(() => {
      if (el.textContent.includes('Queued message')) badge.style.display = 'none';
    }, 5000);
  }

  // Check for previously queued prompt on page load (tab was refreshed)
  async function checkExistingQueue() {
    try {
      const result = await chrome.storage.local.get('byok_queue');
      const queued = result.byok_queue;
      if (!queued || queued.site !== currentSite) return;

      // Check if reset time has passed
      if (queued.resetMs && Date.now() >= queued.resetMs) {
        queuedPrompt = queued;
        log(' Found expired queue — submitting now');
        setTimeout(submitQueuedPrompt, 2000);  // Wait for page to fully load
        return;
      }

      // Still waiting — restore queue UI
      if (queued.resetMs && Date.now() < queued.resetMs) {
        queuedPrompt = queued;
        log(` Restoring queue — reset at ${new Date(queued.resetMs).toLocaleTimeString()}`);
        showRateLimitUI(queued.resetMs);
        return;
      }

      // No reset time — try submitting
      queuedPrompt = queued;
      log(' Found queue with no reset time — trying to submit');
      setTimeout(submitQueuedPrompt, 2000);
    } catch (e) {
      console.error('[RouteMe] Queue check error:', e);
    }
  }

  // ══════════════════════════════════════════
  // DOM CONVERSATION SCRAPER
  // ══════════════════════════════════════════

  /**
   * Extract conversation messages from the current page DOM.
   * Returns [{ role: 'user'|'assistant', text: string }]
   */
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

  /**
   * Build a compacted context string from conversation messages.
   * Keeps last N messages verbatim, summarizes older ones as brief context.
   * This is the LOCAL compaction (no API call). For API-based compaction,
   * we'd send this to a free model's API.
   */
  function buildCompactedContext(messages, keepVerbatim = 3) {
    if (messages.length <= keepVerbatim) {
      // Short conversation — just include everything
      return messages.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`).join('\n\n');
    }

    const older = messages.slice(0, -keepVerbatim);
    const recent = messages.slice(-keepVerbatim);

    // Simple local summary of older messages (extract key topics/terms)
    const topics = new Set();
    for (const msg of older) {
      // Extract potential key phrases (very basic)
      const words = msg.text.split(/\s+/).filter(w => w.length > 5);
      const uniqueish = words.filter((w, i) => words.indexOf(w) === i).slice(0, 10);
      uniqueish.forEach(w => topics.add(w.toLowerCase()));
    }

    const topicStr = [...topics].slice(0, 20).join(', ');
    const summary = `[Earlier in this conversation (${older.length} messages), topics discussed: ${topicStr}]`;

    const verbatim = recent.map(m =>
      `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`
    ).join('\n\n');

    return `${summary}\n\n--- Recent messages ---\n\n${verbatim}`;
  }

  // ══════════════════════════════════════════
  // INIT
  // ══════════════════════════════════════════

  if (currentSite) {
    // Suppress badge if we just arrived from a RouteMe redirect/migration
    const isByokRedirect = new URLSearchParams(window.location.search).has('byok');
    // Also check storage for pending transfer (URL param may have been stripped)
    const transferCheck = await chrome.storage.local.get('byok_transfer').catch(() => ({}));
    const hasPendingTransfer = !!transferCheck.byok_transfer;

    if (!isByokRedirect && !hasPendingTransfer) {
      createBadge();
      setupInputMonitor();
    } else {
      log(' Arrived from RouteMe redirect — suppressing badge');
    }
    setupSubmitDetector();
    setupRateLimitDetector();
    setupNavigationWatcher();
    isNewConversation = detectNewConversation();
    checkAutoPaste();
    checkExistingQueue();
    // Expose test function for debugging
    window.__byokTestCompact = async () => {
      log('[TEST] Scraping conversation...');
      const convo = scrapeConversation();
      log(`[TEST] Found ${convo.length} messages`);
      if (convo.length === 0) { log('[TEST] No messages found'); return; }

      const alt = await findAlternativeFreeModel();
      if (!alt) { log('[TEST] No free API key available'); return; }
      log(`[TEST] Using ${alt.name} for compaction`);

      if (convo.length <= 4) {
        log('[TEST] Short convo — would use verbatim (no API call)');
        const text = convo.map(m => `${m.role}: ${m.text.slice(0, 100)}`).join('\n');
        log('[TEST] Content:\n' + text);
        return;
      }

      const summary = await compactViaAPI(alt, convo);
      log('[TEST] Summary:', summary);
    };

    log(` v0.5.1 active on ${currentSite}`);
  }
})();
