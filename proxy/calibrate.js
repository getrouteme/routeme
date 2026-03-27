import { classify } from './src/lib/classifier.js';
import { readFileSync } from 'fs';

const lines = readFileSync('../classifier/training-dataset.jsonl', 'utf8')
  .trim().split('\n').map(l => JSON.parse(l));

// Bucket results by confidence level
const buckets = {};

for (const { prompt, expected } of lines) {
  const result = classify(prompt);
  const conf = result.confidence;
  if (!buckets[conf]) buckets[conf] = { total: 0, correct: 0, wrong: 0, wrongExamples: [] };
  
  buckets[conf].total++;
  if (result.complexity === expected) {
    buckets[conf].correct++;
  } else {
    buckets[conf].wrong++;
    if (buckets[conf].wrongExamples.length < 5) {
      buckets[conf].wrongExamples.push({
        prompt: prompt.slice(0, 60),
        expected,
        got: result.complexity,
        taskType: result.taskType,
      });
    }
  }
}

console.log('=== Confidence Calibration Report ===\n');
console.log('Conf   | Total | Correct | Wrong | Actual Accuracy | Calibrated?');
console.log('-------|-------|---------|-------|-----------------|------------');

const sorted = Object.entries(buckets).sort((a, b) => parseFloat(b[0]) - parseFloat(a[0]));

for (const [conf, data] of sorted) {
  const accuracy = (data.correct / data.total * 100).toFixed(1);
  const calibrated = Math.abs(parseFloat(conf) * 100 - parseFloat(accuracy)) < 10 ? '✅' : '❌';
  console.log(
    `${parseFloat(conf).toFixed(2).padStart(5)}  | ${String(data.total).padStart(5)} | ${String(data.correct).padStart(7)} | ${String(data.wrong).padStart(5)} | ${accuracy.padStart(14)}% | ${calibrated}`
  );
}

// Signal-based analysis: what features predict misclassification?
console.log('\n=== Misclassification Patterns ===\n');

const misses = { shortComplex: 0, longSimple: 0, noKeyword: 0 };
const wordCountBuckets = {};

for (const { prompt, expected } of lines) {
  const result = classify(prompt);
  const wc = prompt.split(/\s+/).length;
  const wcBucket = wc <= 5 ? '1-5' : wc <= 10 ? '6-10' : wc <= 15 ? '11-15' : wc <= 20 ? '16-20' : wc <= 30 ? '21-30' : '31+';
  
  if (!wordCountBuckets[wcBucket]) wordCountBuckets[wcBucket] = { total: 0, correct: 0 };
  wordCountBuckets[wcBucket].total++;
  
  if (result.complexity === expected) {
    wordCountBuckets[wcBucket].correct++;
  } else {
    if (wc <= 15 && expected === 'complex') misses.shortComplex++;
    if (wc > 30 && expected === 'simple') misses.longSimple++;
  }
}

console.log('Accuracy by word count:');
const wcOrder = ['1-5', '6-10', '11-15', '16-20', '21-30', '31+'];
for (const wc of wcOrder) {
  const b = wordCountBuckets[wc];
  if (b) console.log(`  ${wc.padEnd(6)} words: ${(b.correct/b.total*100).toFixed(1)}% accuracy (${b.total} prompts)`);
}

console.log(`\nShort prompts (≤15 words) misclassified as simple when complex: ${misses.shortComplex}`);
console.log(`Long prompts (>30 words) misclassified as complex when simple: ${misses.longSimple}`);

// Recommend confidence threshold
console.log('\n=== Recommended Thresholds ===\n');
for (const [conf, data] of sorted) {
  const accuracy = data.correct / data.total * 100;
  if (accuracy < 80) {
    console.log(`⚠️  Confidence ${conf}: ${accuracy.toFixed(1)}% actual accuracy — NEEDS SECOND OPINION`);
  } else {
    console.log(`✅ Confidence ${conf}: ${accuracy.toFixed(1)}% actual accuracy — SAFE to trust`);
  }
}

// Compute overall: if we only trust high-confidence, what's the split?
console.log('\n=== Routing Simulation ===\n');
let trusted = 0, trustedCorrect = 0, untrusted = 0;
for (const { prompt, expected } of lines) {
  const result = classify(prompt);
  if (result.confidence >= 0.85) {
    trusted++;
    if (result.complexity === expected) trustedCorrect++;
  } else {
    untrusted++;
  }
}
console.log(`At threshold ≥0.85:`);
console.log(`  Trusted: ${trusted}/${lines.length} (${(trusted/lines.length*100).toFixed(1)}%) — accuracy: ${(trustedCorrect/trusted*100).toFixed(1)}%`);
console.log(`  Needs second opinion: ${untrusted}/${lines.length} (${(untrusted/lines.length*100).toFixed(1)}%)`);

let trusted2 = 0, trustedCorrect2 = 0, untrusted2 = 0;
for (const { prompt, expected } of lines) {
  const result = classify(prompt);
  if (result.confidence >= 0.80) {
    trusted2++;
    if (result.complexity === expected) trustedCorrect2++;
  } else {
    untrusted2++;
  }
}
console.log(`\nAt threshold ≥0.80:`);
console.log(`  Trusted: ${trusted2}/${lines.length} (${(trusted2/lines.length*100).toFixed(1)}%) — accuracy: ${(trustedCorrect2/trusted2*100).toFixed(1)}%`);
console.log(`  Needs second opinion: ${untrusted2}/${lines.length} (${(untrusted2/lines.length*100).toFixed(1)}%)`);
