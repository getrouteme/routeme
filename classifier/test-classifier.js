// Test the classifier against our labeled dataset
import { readFileSync } from 'fs';

// Port the classifier logic from the content script
function classify(query) {
  const lower = query.toLowerCase().trim();
  const wordCount = query.split(/\s+/).filter(Boolean).length;
  
  const hasCodeBlock = query.includes('```');
  const hasCodeSyntax = /\bfunction\s*\(|\bconst\s+\w|\bdef\s+\w|\bclass\s+\w|\breturn\s+\w|=>|console\.\w/.test(query);
  const hasCode = hasCodeBlock || hasCodeSyntax;
  
  const simpleStarters = ['what is', 'what are', 'who is', 'who was', 'when was', 'when did', 'where is', 'where was', 'how many', 'how much', 'define', 'translate', 'convert', 'meaning of', 'capital of', 'what does', 'is there', 'can you', 'tell me'];
  const codeKeywords = ['debug', 'refactor', 'implement', 'error message', 'bug in', 'code review', 'script', 'endpoint', 'regex', 'stack trace', 'compile'];
  const analysisKeywords = ['analyze', 'analyse', 'compare and contrast', 'explain why', 'evaluate the', 'break down the', 'deep dive', 'critically assess'];
  
  // Complex signals: things that genuinely require reasoning, creativity, or expertise
  // NOT just "explain X" or "how does X work" — those are factual
  const complexActions = ['write a full', 'write a complete', 'write a detailed', 'write a comprehensive',
    'build me', 'build a', 'create a', 'design a', 'architect', 'develop a',
    'check out my', 'review my', 'review this', 'refactor', 'optimize', 'improve my',
    'write unit test', 'write test', 'write a short story', 'write a story', 'write a poem',
    'write a script', 'write a song', 'draft a', 'compose a', 'craft a',
    'prove that', 'prove the', 'derive the', 'derive a'];
  const complexThinking = ['step by step', 'tradeoff', 'trade-off', 'second-order',
    'game-theoretic', 'implications of', 'strategic', 'architectural decision',
    'system design'];
  const isComplex = complexActions.some(k => lower.includes(k)) || complexThinking.some(k => lower.includes(k));
  
  const mathSymbols = ['∫', '∑', '∂', '√', 'π', '∞', 'θ', 'Δ', '≥', '≤', '≠'];
  const hasMathSymbols = mathSymbols.some(s => query.includes(s));
  
  if (hasCode || codeKeywords.some(k => lower.includes(k))) {
    return { taskType: 'code', complexity: 'complex' };
  }
  const mathTerms = ['integral', 'derivative', 'equation', 'backpropagation', 'attention mechanism',
    'gradient descent', 'softmax', 'the math behind', 'the mathematics of', 'the math of',
    'linear algebra', 'calculus', 'eigenvalue', 'matrix multiplication', 'fourier transform',
    'bayesian', 'markov chain', 'neural network architecture'];
  if (hasMathSymbols || mathTerms.some(t => lower.includes(t))) {
    return { taskType: 'math', complexity: 'complex' };
  }
  if (analysisKeywords.some(k => lower.includes(k)) || isComplex) {
    return { taskType: 'analysis', complexity: 'complex' };
  }
  if (wordCount > 80) {
    return { taskType: 'general', complexity: 'complex' };
  }
  const isSimpleStarter = simpleStarters.some(s => lower.startsWith(s));
  if (isSimpleStarter && wordCount < 30 && !isComplex && !hasMathSymbols) {
    return { taskType: 'factual', complexity: 'simple' };
  }
  if (wordCount < 15 && !isComplex && !hasMathSymbols && !hasCode) {
    const looksSimple = lower.endsWith('?') || isSimpleStarter;
    if (looksSimple) {
      return { taskType: 'factual', complexity: 'simple' };
    }
  }
  if (wordCount < 30 && !isComplex && !hasMathSymbols && !hasCode) {
    return { taskType: 'general', complexity: 'simple' };
  }
  return { taskType: 'general', complexity: 'complex' };
}

// Load and test
const lines = readFileSync('./test-dataset.jsonl', 'utf8').trim().split('\n');
const tests = lines.map(l => JSON.parse(l));

let correct = 0;
let wrong = 0;
const failures = [];

for (const test of tests) {
  const result = classify(test.prompt);
  const predicted = result.complexity;
  
  if (predicted === test.expected) {
    correct++;
  } else {
    wrong++;
    failures.push({
      prompt: test.prompt.substring(0, 80) + (test.prompt.length > 80 ? '...' : ''),
      expected: test.expected,
      predicted: predicted,
      taskType: result.taskType,
      category: test.category
    });
  }
}

console.log(`\n=== CLASSIFIER TEST RESULTS ===`);
console.log(`Total: ${tests.length}`);
console.log(`Correct: ${correct} (${(correct/tests.length*100).toFixed(1)}%)`);
console.log(`Wrong: ${wrong} (${(wrong/tests.length*100).toFixed(1)}%)`);
console.log(`\n=== FAILURES ===`);
for (const f of failures) {
  console.log(`\n  "${f.prompt}"`);
  console.log(`  Expected: ${f.expected} | Got: ${f.predicted} (${f.taskType}) | Category: ${f.category}`);
}

// Category breakdown
console.log(`\n=== BY CATEGORY ===`);
const categories = {};
for (const test of tests) {
  const result = classify(test.prompt);
  const cat = test.category;
  if (!categories[cat]) categories[cat] = { correct: 0, wrong: 0 };
  if (result.complexity === test.expected) {
    categories[cat].correct++;
  } else {
    categories[cat].wrong++;
  }
}
for (const [cat, stats] of Object.entries(categories).sort((a,b) => b[1].wrong - a[1].wrong)) {
  const total = stats.correct + stats.wrong;
  const pct = (stats.correct / total * 100).toFixed(0);
  const marker = stats.wrong > 0 ? '❌' : '✅';
  console.log(`  ${marker} ${cat}: ${stats.correct}/${total} (${pct}%)`);
}
