import { classify } from './src/lib/classifier.js';
import { readFileSync } from 'fs';

const lines = readFileSync('../classifier/training-dataset.jsonl', 'utf8')
  .trim().split('\n').map(l => JSON.parse(l));

let correct = 0, wrong = 0;
const errors = { byCategory: {}, byExpected: { simple: { correct: 0, total: 0 }, complex: { correct: 0, total: 0 } } };
const wrongExamples = [];

for (const { prompt, expected, category } of lines) {
  const result = classify(prompt);
  const predicted = result.complexity;

  errors.byExpected[expected].total++;

  if (predicted === expected) {
    correct++;
    errors.byExpected[expected].correct++;
  } else {
    wrong++;
    if (!errors.byCategory[category]) errors.byCategory[category] = { wrong: 0, total: 0 };
    errors.byCategory[category].wrong++;
    if (wrongExamples.length < 20) {
      wrongExamples.push({ prompt: prompt.slice(0, 80), expected, predicted, taskType: result.taskType, category });
    }
  }

  if (!errors.byCategory[category]) errors.byCategory[category] = { wrong: 0, total: 0 };
  errors.byCategory[category].total++;
}

console.log(`\n=== BYOK Classifier Accuracy ===`);
console.log(`Total: ${lines.length} | Correct: ${correct} | Wrong: ${wrong}`);
console.log(`Accuracy: ${(correct / lines.length * 100).toFixed(1)}%\n`);

console.log(`Simple: ${errors.byExpected.simple.correct}/${errors.byExpected.simple.total} (${(errors.byExpected.simple.correct/errors.byExpected.simple.total*100).toFixed(1)}%)`);
console.log(`Complex: ${errors.byExpected.complex.correct}/${errors.byExpected.complex.total} (${(errors.byExpected.complex.correct/errors.byExpected.complex.total*100).toFixed(1)}%)\n`);

console.log(`Errors by category:`);
Object.entries(errors.byCategory)
  .filter(([,v]) => v.wrong > 0)
  .sort((a, b) => b[1].wrong - a[1].wrong)
  .forEach(([cat, { wrong: w, total: t }]) => {
    console.log(`  ${cat}: ${w}/${t} wrong (${(w/t*100).toFixed(0)}% error rate)`);
  });

console.log(`\nSample misclassifications:`);
wrongExamples.forEach(e => {
  console.log(`  "${e.prompt}" [${e.category}]`);
  console.log(`    expected: ${e.expected}, got: ${e.predicted} (type: ${e.taskType})`);
});
