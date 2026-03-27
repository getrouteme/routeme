import { classify } from './src/lib/classifier.js';
import { readFileSync } from 'fs';

const lines = readFileSync('../classifier/adversarial-dataset.jsonl', 'utf8')
  .trim().split('\n').map(l => JSON.parse(l));

const results = {};
const examples = {};

for (const { prompt, expected, category, attack_type } of lines) {
  const result = classify(prompt);
  const correct = result.complexity === expected;

  if (!results[attack_type]) results[attack_type] = { total: 0, correct: 0, wrong: 0 };
  results[attack_type].total++;
  if (correct) {
    results[attack_type].correct++;
  } else {
    results[attack_type].wrong++;
    if (!examples[attack_type]) examples[attack_type] = [];
    if (examples[attack_type].length < 8) {
      examples[attack_type].push({ prompt: prompt.slice(0, 70), expected, got: result.complexity, conf: result.confidence, type: result.taskType });
    }
  }
}

let totalCorrect = 0, totalWrong = 0;
console.log('\n=== Adversarial Test Results ===\n');
console.log('Attack Type          | Total | Fooled | Survived | Accuracy');
console.log('---------------------|-------|--------|----------|--------');

for (const [type, data] of Object.entries(results).sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total)) {
  const acc = (data.correct / data.total * 100).toFixed(1);
  console.log(`${type.padEnd(20)} | ${String(data.total).padStart(5)} | ${String(data.wrong).padStart(6)} | ${String(data.correct).padStart(8)} | ${acc}%`);
  totalCorrect += data.correct;
  totalWrong += data.wrong;
}

console.log(`${'TOTAL'.padEnd(20)} | ${String(totalCorrect + totalWrong).padStart(5)} | ${String(totalWrong).padStart(6)} | ${String(totalCorrect).padStart(8)} | ${(totalCorrect / (totalCorrect + totalWrong) * 100).toFixed(1)}%`);

console.log('\n=== Sample Failures by Attack Type ===\n');
for (const [type, exs] of Object.entries(examples)) {
  console.log(`${type}:`);
  for (const e of exs) {
    console.log(`  "${e.prompt}"`);
    console.log(`    expected: ${e.expected}, got: ${e.got} (type: ${e.type}, conf: ${e.conf})`);
  }
  console.log('');
}
