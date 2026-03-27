/**
 * Benchmark complexity gate against 25K real prompts.
 * No ground truth labels — measures distribution + spots patterns.
 */

import { readFileSync } from 'fs';
import { classify, complexityGate } from '../src/lib/classifier.js';

const records = readFileSync('/data/.openclaw/workspace/projects/ai-router/classifier/real-prompts.jsonl', 'utf-8')
  .trim().split('\n').filter(Boolean).map(l => JSON.parse(l));

let simple = 0, complex = 0;
const bySource = {};
const byTaskType = {};
const simpleExamples = [];
const complexExamples = [];

for (const rec of records) {
  const gate = complexityGate(rec.prompt);
  const { taskType } = classify(rec.prompt);
  const src = rec.source || 'unknown';

  if (gate === 'simple') {
    simple++;
    if (simpleExamples.length < 30) simpleExamples.push({ prompt: rec.prompt.slice(0, 120), source: src, taskType });
  } else {
    complex++;
    if (complexExamples.length < 10) complexExamples.push({ prompt: rec.prompt.slice(0, 120), source: src, taskType });
  }

  if (!bySource[src]) bySource[src] = { simple: 0, complex: 0, total: 0 };
  bySource[src][gate]++;
  bySource[src].total++;

  if (!byTaskType[taskType]) byTaskType[taskType] = { simple: 0, complex: 0 };
  byTaskType[taskType][gate]++;
}

const total = simple + complex;
console.log(`=== Real Prompts Benchmark (n=${total}) ===`);
console.log(`Simple:  ${simple} (${(simple/total*100).toFixed(1)}%)`);
console.log(`Complex: ${complex} (${(complex/total*100).toFixed(1)}%)`);
console.log(`Target:  45-50% simple`);
console.log();

console.log(`--- By Source ---`);
const sources = Object.entries(bySource).sort((a, b) => b[1].total - a[1].total);
console.log(`${'Source'.padEnd(25)} ${'Total'.padStart(6)} ${'Simple'.padStart(7)} ${'%'.padStart(6)}`);
for (const [src, counts] of sources) {
  const pct = (counts.simple / counts.total * 100).toFixed(1);
  console.log(`${src.padEnd(25)} ${String(counts.total).padStart(6)} ${String(counts.simple).padStart(7)} ${pct.padStart(5)}%`);
}

console.log();
console.log(`--- By Task Type ---`);
const types = Object.entries(byTaskType).sort((a, b) => (b[1].simple + b[1].complex) - (a[1].simple + a[1].complex));
console.log(`${'Type'.padEnd(15)} ${'Simple'.padStart(7)} ${'Complex'.padStart(8)} ${'% Simple'.padStart(9)}`);
for (const [t, counts] of types) {
  const tot = counts.simple + counts.complex;
  console.log(`${t.padEnd(15)} ${String(counts.simple).padStart(7)} ${String(counts.complex).padStart(8)} ${(counts.simple/tot*100).toFixed(1).padStart(8)}%`);
}

console.log();
console.log(`--- Sample SIMPLE classifications (spot check) ---`);
for (const e of simpleExamples) {
  console.log(`  [${e.source}|${e.taskType}] ${e.prompt}`);
}
