/**
 * RouteMe Classifier — determines task type and complexity from query metadata.
 * Runs entirely client-side. Never sends content to our servers.
 */

const TASK_PATTERNS = {
  factual: {
    starters: ['what is', 'what are', 'who is', 'who was', 'when was', 'when did', 'where is', 'where was', 'how many', 'how much', 'define', 'meaning of'],
    keywords: ['definition', 'capital of', 'population of', 'translate', 'convert', 'spell', 'abbreviation']
  },
  code: {
    keywords: ['debug', 'refactor', 'function', 'error', 'bug', 'code', 'script', 'implement', 'compile', 'runtime', 'syntax', 'api', 'endpoint', 'database', 'query', 'regex'],
    indicators: ['```', 'def ', 'function ', 'const ', 'let ', 'var ', 'import ', 'from ', 'class ', 'return ', '=> ', '() {', '.js', '.py', '.ts', '.jsx', '.tsx']
  },
  writing: {
    keywords: ['write', 'draft', 'compose', 'rewrite', 'edit this', 'proofread', 'poem', 'story', 'essay', 'blog post', 'article', 'email', 'letter', 'bio', 'caption', 'tagline', 'slogan']
  },
  analysis: {
    keywords: ['analyze', 'analyse', 'compare', 'contrast', 'explain why', 'pros and cons', 'evaluate', 'assess', 'review', 'break down', 'deep dive', 'investigate']
  },
  math: {
    keywords: ['calculate', 'solve', 'equation', 'integral', 'derivative', 'probability', 'statistics', 'formula', 'proof', 'theorem'],
    indicators: [' + ', ' - ', ' * ', ' / ', ' = ', '%', '√']
  },
  translation: {
    keywords: ['translate', 'translation', 'in spanish', 'in french', 'in german', 'in japanese', 'in chinese', 'in korean', 'in arabic', 'in portuguese', 'to english', 'from english']
  }
};

// Model strength rankings (default, user can override)
const MODEL_STRENGTHS = {
  code:        ['claude', 'gpt4o', 'gemini-pro', 'gemini-flash', 'groq', 'mistral'],
  writing:     ['claude', 'gpt4o', 'gemini-pro', 'gemini-flash', 'mistral', 'groq'],
  factual:     ['gemini-flash', 'gpt4o-mini', 'groq', 'mistral', 'gemini-pro', 'gpt4o', 'claude'],
  analysis:    ['claude', 'gpt4o', 'gemini-pro', 'gemini-flash', 'mistral', 'groq'],
  math:        ['claude', 'gpt4o', 'gemini-pro', 'gemini-flash', 'groq', 'mistral'],
  translation: ['gemini-flash', 'gemini-pro', 'gpt4o', 'claude', 'mistral', 'groq'],
  image:       ['gpt4o', 'gemini-pro', 'gemini-flash', 'claude'],
  general:     ['claude', 'gpt4o', 'gemini-pro', 'gemini-flash', 'groq', 'mistral']
};

/**
 * Classify a user's query into a task type and complexity level.
 * @param {string} query - The user's message text
 * @param {object} meta - Additional metadata { hasImage, hasFile, hasCode, conversationLength }
 * @returns {{ taskType: string, complexity: 'simple'|'complex', confidence: number }}
 */
export function classify(query, meta = {}) {
  const lower = query.toLowerCase().trim();
  const wordCount = query.split(/\s+/).filter(Boolean).length;
  
  // Check for images/files first
  if (meta.hasImage) {
    return { taskType: 'image', complexity: 'complex', confidence: 0.95 };
  }
  
  // Check for code
  const hasCodeBlock = query.includes('```') || meta.hasCode;
  const codeKeywordMatch = TASK_PATTERNS.code.keywords.some(k => lower.includes(k));
  const codeIndicatorMatch = TASK_PATTERNS.code.indicators.some(i => query.includes(i));
  
  if (hasCodeBlock || (codeKeywordMatch && codeIndicatorMatch)) {
    return { taskType: 'code', complexity: 'complex', confidence: 0.9 };
  }
  
  // Check for translation (before factual, since "translate X" is simple)
  const isTranslation = TASK_PATTERNS.translation.keywords.some(k => lower.includes(k));
  if (isTranslation && wordCount < 100) {
    return { taskType: 'translation', complexity: 'simple', confidence: 0.85 };
  }
  
  // Check for factual/lookup (simple)
  const isFactualStarter = TASK_PATTERNS.factual.starters.some(s => lower.startsWith(s));
  const isFactualKeyword = TASK_PATTERNS.factual.keywords.some(k => lower.includes(k));
  
  if ((isFactualStarter || isFactualKeyword) && wordCount < 80) {
    return { taskType: 'factual', complexity: 'simple', confidence: 0.85 };
  }
  
  // Check for analysis
  const isAnalysis = TASK_PATTERNS.analysis.keywords.some(k => lower.includes(k));
  if (isAnalysis) {
    return { taskType: 'analysis', complexity: 'complex', confidence: 0.8 };
  }
  
  // Check for writing
  const isWriting = TASK_PATTERNS.writing.keywords.some(k => lower.includes(k));
  if (isWriting) {
    const complexity = wordCount > 50 ? 'complex' : 'simple';
    return { taskType: 'writing', complexity, confidence: 0.75 };
  }
  
  // Check for math
  const isMath = TASK_PATTERNS.math.keywords.some(k => lower.includes(k));
  const hasMathIndicators = TASK_PATTERNS.math.indicators.some(i => query.includes(i));
  if (isMath || hasMathIndicators) {
    return { taskType: 'math', complexity: wordCount > 50 ? 'complex' : 'simple', confidence: 0.8 };
  }
  
  // Fallback: use word count heuristic
  if (wordCount < 30) {
    return { taskType: 'factual', complexity: 'simple', confidence: 0.5 };
  }
  
  if (wordCount > 200 || meta.hasFile) {
    return { taskType: 'general', complexity: 'complex', confidence: 0.6 };
  }
  
  return { taskType: 'general', complexity: 'complex', confidence: 0.4 };
}

/**
 * Given a classification and user's available models, pick the best one.
 * @param {{ taskType: string, complexity: string }} classification
 * @param {string[]} availableModels - Model IDs the user has configured
 * @param {object} userPrefs - User's custom routing rules
 * @returns {{ model: string, reason: string }}
 */
export function route(classification, availableModels, userPrefs = {}) {
  const { taskType, complexity } = classification;
  
  // Check user overrides first
  if (userPrefs.rules) {
    for (const rule of userPrefs.rules) {
      if (rule.taskType === taskType) {
        if (availableModels.includes(rule.model)) {
          return { model: rule.model, reason: `User rule: always use ${rule.model} for ${taskType}` };
        }
      }
    }
  }
  
  // Get ranked models for this task type
  const rankings = MODEL_STRENGTHS[taskType] || MODEL_STRENGTHS.general;
  
  if (complexity === 'simple') {
    // For simple tasks, prefer the cheapest capable model
    const cheapModels = ['gemini-flash', 'gpt4o-mini', 'groq', 'mistral'];
    for (const model of cheapModels) {
      if (availableModels.includes(model)) {
        return { model, reason: `Simple ${taskType} task → using free/cheap model` };
      }
    }
  }
  
  // For complex tasks, use the best available model for this task type
  for (const model of rankings) {
    if (availableModels.includes(model)) {
      return { model, reason: `${taskType} task → best available model` };
    }
  }
  
  // Fallback: first available model
  return { model: availableModels[0], reason: 'Fallback: only available model' };
}
