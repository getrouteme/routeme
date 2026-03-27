/**
 * Benchmark classifier against gold-standard-300.jsonl
 * Measures complexity gate accuracy (the thing that matters).
 */

import { readFileSync } from 'fs';
import { classify, complexityGate } from '../src/lib/classifier.js';

const records = readFileSync('/data/.openclaw/workspace/projects/ai-router/classifier/gold-standard-300.jsonl', 'utf-8')
  .trim().split('\n').filter(Boolean).map(l => JSON.parse(l));

let correct = 0, total = 0;
let dangerousErrors = []; // classifier=simple, gold=complex (routes complex to free model)
let safeErrors = [];      // classifier=complex, gold=simple (missed savings)

for (const rec of records) {
  const predicted = complexityGate(rec.prompt);
  const expected = rec.humanLabel;
  total++;
  if (predicted === expected) {
    correct++;
  } else if (predicted === 'simple' && expected === 'complex') {
    dangerousErrors.push({ prompt: rec.prompt.slice(0, 100), source: rec.source });
  } else {
    safeErrors.push({ prompt: rec.prompt.slice(0, 100), source: rec.source });
  }
}

const accuracy = (correct / total * 100).toFixed(1);
const precision = total - dangerousErrors.length - safeErrors.length;
const simpleCorrect = records.filter(r => r.humanLabel === 'simple' && complexityGate(r.prompt) === 'simple').length;
const simplePredicted = records.filter(r => complexityGate(r.prompt) === 'simple').length;
const simpleActual = records.filter(r => r.humanLabel === 'simple').length;
const complexActual = records.filter(r => r.humanLabel === 'complex').length;

const freeEligiblePrecision = simplePredicted > 0 ? (simpleCorrect / simplePredicted * 100).toFixed(1) : 'N/A';
const freeEligibleRecall = simpleActual > 0 ? (simpleCorrect / simpleActual * 100).toFixed(1) : 'N/A';

console.log(`=== Gold Standard Benchmark (n=${total}) ===`);
console.log(`Distribution: ${simpleActual} simple (${(simpleActual/total*100).toFixed(1)}%) / ${complexActual} complex (${(complexActual/total*100).toFixed(1)}%)`);
console.log(`Predicted:    ${simplePredicted} simple / ${total - simplePredicted} complex`);
console.log();
console.log(`Overall accuracy:        ${accuracy}%`);
console.log(`Free-eligible precision: ${freeEligiblePrecision}% (of prompts marked simple, how many truly are)`);
console.log(`Free-eligible recall:    ${freeEligibleRecall}% (of truly simple prompts, how many we catch)`);
console.log(`Dangerous errors:        ${dangerousErrors.length} (complex→simple, TRUST DESTROYERS)`);
console.log(`Safe errors:             ${safeErrors.length} (simple→complex, missed savings)`);
console.log();

if (dangerousErrors.length > 0) {
  console.log(`--- DANGEROUS ERRORS (${dangerousErrors.length}) ---`);
  for (const e of dangerousErrors) {
    console.log(`  [${e.source}] ${e.prompt}`);
  }
  console.log();
}

if (safeErrors.length > 0) {
  console.log(`--- SAFE ERRORS (${safeErrors.length}) ---`);
  for (const e of safeErrors) {
    console.log(`  [${e.source}] ${e.prompt}`);
  }
}
