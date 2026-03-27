/**
 * Classifier Test Harness
 * Runs JSONL datasets through classify() and produces accuracy reports.
 */

import { readFileSync } from 'fs';
import { writeFileSync } from 'fs';
import { classify } from '../src/lib/classifier.js';

// ── Helpers ──

function loadJsonl(path) {
  return readFileSync(path, 'utf-8')
    .trim()
    .split('\n')
    .filter(Boolean)
    .map(line => JSON.parse(line));
}

// Map dataset category to classifier taskType
// Dataset categories: factual, code, code-complex, math, math-complex, writing, writing-complex,
//   casual, translation, analysis, image, general, ambiguous, etc.
function normCategory(cat) {
  if (!cat) return 'general';
  const c = cat.toLowerCase().replace(/-complex$/, '').replace(/-simple$/, '');
  const map = {
    factual: 'factual', code: 'code', math: 'math', writing: 'writing',
    casual: 'casual', translation: 'translation', analysis: 'analysis',
    image: 'image', general: 'general', ambiguous: 'general',
  };
  return map[c] || 'general';
}

function runDataset(name, records) {
  const results = [];
  for (const rec of records) {
    const result = classify(rec.prompt);
    const expectedComplexity = rec.expected; // 'simple' or 'complex'
    const expectedType = normCategory(rec.category);
    const predictedType = result.taskType;
    const predictedComplexity = result.complexity;
    results.push({
      prompt: rec.prompt,
      expectedType, predictedType,
      expectedComplexity, predictedComplexity,
      confidence: result.confidence,
      typeCorrect: predictedType === expectedType,
      complexityCorrect: predictedComplexity === expectedComplexity,
      attackType: rec.attack_type || null,
    });
  }
  return results;
}

// ── Metrics ──

function computeMetrics(results) {
  const allTypes = [...new Set([
    ...results.map(r => r.expectedType),
    ...results.map(r => r.predictedType),
  ])].sort();

  // Per-type precision/recall/F1
  const perType = {};
  for (const t of allTypes) {
    const tp = results.filter(r => r.predictedType === t && r.expectedType === t).length;
    const fp = results.filter(r => r.predictedType === t && r.expectedType !== t).length;
    const fn = results.filter(r => r.predictedType !== t && r.expectedType === t).length;
    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = precision + recall > 0 ? 2 * precision * recall / (precision + recall) : 0;
    const support = tp + fn;
    perType[t] = { precision, recall, f1, support, tp, fp, fn };
  }

  // Overall accuracy (type)
  const typeAcc = results.filter(r => r.typeCorrect).length / results.length;
  // Complexity accuracy
  const compAcc = results.filter(r => r.complexityCorrect).length / results.length;

  // Confidence calibration buckets
  const buckets = [[0.5, 0.6], [0.6, 0.7], [0.7, 0.8], [0.8, 0.9], [0.9, 1.01]];
  const calibration = buckets.map(([lo, hi]) => {
    const inBucket = results.filter(r => r.confidence >= lo && r.confidence < hi);
    const correct = inBucket.filter(r => r.typeCorrect).length;
    return {
      range: `${lo.toFixed(1)}-${hi === 1.01 ? '1.0' : hi.toFixed(1)}`,
      count: inBucket.length,
      accuracy: inBucket.length > 0 ? correct / inBucket.length : null,
    };
  });

  // Confusion pairs (failure modes)
  const confusionMap = {};
  for (const r of results) {
    if (!r.typeCorrect) {
      const key = `${r.expectedType} → ${r.predictedType}`;
      confusionMap[key] = (confusionMap[key] || 0) + 1;
    }
  }
  const failureModes = Object.entries(confusionMap)
    .sort((a, b) => b[1] - a[1]);

  // Complexity confusion
  const compConfusion = {};
  for (const r of results) {
    if (!r.complexityCorrect) {
      const key = `${r.expectedComplexity} → ${r.predictedComplexity}`;
      compConfusion[key] = (compConfusion[key] || 0) + 1;
    }
  }

  return { typeAcc, compAcc, perType, calibration, failureModes, compConfusion, total: results.length };
}

// ── Report ──

function pct(n) { return n == null ? 'N/A' : (n * 100).toFixed(1) + '%'; }
function f3(n) { return n.toFixed(3); }

function formatReport(name, metrics) {
  let s = `### ${name} (n=${metrics.total})\n\n`;
  s += `**Type Accuracy:** ${pct(metrics.typeAcc)} | **Complexity Accuracy:** ${pct(metrics.compAcc)}\n\n`;

  // Per-type table
  s += `| Category | Precision | Recall | F1 | Support |\n`;
  s += `|----------|-----------|--------|------|--------|\n`;
  for (const [t, m] of Object.entries(metrics.perType).sort((a, b) => b[1].support - a[1].support)) {
    s += `| ${t} | ${pct(m.precision)} | ${pct(m.recall)} | ${f3(m.f1)} | ${m.support} |\n`;
  }

  // Calibration
  s += `\n**Confidence Calibration:**\n\n`;
  s += `| Bucket | Count | Accuracy |\n`;
  s += `|--------|-------|----------|\n`;
  for (const b of metrics.calibration) {
    s += `| ${b.range} | ${b.count} | ${pct(b.accuracy)} |\n`;
  }

  // Complexity confusion
  s += `\n**Complexity Errors:**\n`;
  for (const [k, v] of Object.entries(metrics.compConfusion).sort((a, b) => b[1] - a[1])) {
    s += `- ${k}: ${v}\n`;
  }

  // Top failure modes
  s += `\n**Top Failure Modes (type misclassification):**\n`;
  for (const [k, v] of metrics.failureModes.slice(0, 15)) {
    s += `- ${k}: ${v}\n`;
  }

  return s;
}

// ── Main ──

const datasets = [
  ['Training', '/data/.openclaw/workspace/projects/ai-router/classifier/training-dataset.jsonl'],
  ['Adversarial', '/data/.openclaw/workspace/projects/ai-router/classifier/adversarial-dataset.jsonl'],
  ['Test', '/data/.openclaw/workspace/projects/ai-router/classifier/test-dataset.jsonl'],
];

let report = `# BYOK Classifier Accuracy Report\n\n`;
report += `Generated: ${new Date().toISOString()}\n\n`;

const allResults = [];

for (const [name, path] of datasets) {
  const records = loadJsonl(path);
  const results = runDataset(name, records);
  allResults.push(...results);
  const metrics = computeMetrics(results);
  report += formatReport(name, metrics);
  report += '\n---\n\n';
  console.log(`${name}: type=${pct(metrics.typeAcc)} complexity=${pct(metrics.compAcc)} (n=${metrics.total})`);
}

// Combined
const combinedMetrics = computeMetrics(allResults);
report += formatReport('Combined (All Datasets)', combinedMetrics);

// ── Adversarial breakdown by attack type ──
const advRecords = loadJsonl(datasets[1][1]);
const advResults = runDataset('adv', advRecords);
const attackTypes = [...new Set(advResults.map(r => r.attackType).filter(Boolean))];
if (attackTypes.length > 0) {
  report += '\n---\n\n### Adversarial Breakdown by Attack Type\n\n';
  report += `| Attack Type | Count | Type Acc | Complexity Acc |\n`;
  report += `|-------------|-------|----------|----------------|\n`;
  for (const at of attackTypes.sort()) {
    const sub = advResults.filter(r => r.attackType === at);
    const tAcc = sub.filter(r => r.typeCorrect).length / sub.length;
    const cAcc = sub.filter(r => r.complexityCorrect).length / sub.length;
    report += `| ${at} | ${sub.length} | ${pct(tAcc)} | ${pct(cAcc)} |\n`;
  }
}

// ── Recommendations ──
report += '\n---\n\n## Recommendations\n\n';

// Analyze worst failure modes from combined
const fm = combinedMetrics.failureModes;
const compErr = combinedMetrics.compConfusion;

report += `Based on the data, here are the top issues and recommendations:\n\n`;

// Auto-generate recommendations from top failures
for (const [mode, count] of fm.slice(0, 10)) {
  const [from, to] = mode.split(' → ');
  const pctOfTotal = (count / allResults.length * 100).toFixed(1);
  report += `### ${mode} (${count} errors, ${pctOfTotal}% of total)\n`;
  if (from === 'general' && to !== 'general') {
    report += `Many "general" prompts are being over-classified as "${to}". Consider tightening the "${to}" keyword matching.\n\n`;
  } else if (to === 'general') {
    report += `"${from}" prompts are falling through to "general". Strengthen "${from}" detection patterns.\n\n`;
  } else {
    report += `Confusion between "${from}" and "${to}". Review boundary rules and add distinguishing patterns.\n\n`;
  }
}

// Complexity recommendations
const simpleToComplex = compErr['simple → complex'] || 0;
const complexToSimple = compErr['complex → simple'] || 0;
report += `### Complexity Calibration\n`;
report += `- **Simple misclassified as complex:** ${simpleToComplex} (over-routing to expensive models)\n`;
report += `- **Complex misclassified as simple:** ${complexToSimple} (under-routing, quality risk)\n\n`;
if (complexToSimple > simpleToComplex) {
  report += `⚠️ The classifier is **too aggressive at classifying as simple**. This risks sending complex tasks to weaker models. Prioritize fixing complex→simple errors.\n\n`;
} else {
  report += `⚠️ The classifier is **too conservative (over-classifying as complex)**. This wastes tokens on expensive models for simple queries. Consider relaxing some complexity triggers.\n\n`;
}

// Calibration recommendations
report += `### Confidence Calibration\n`;
for (const b of combinedMetrics.calibration) {
  if (b.count > 0 && b.accuracy !== null) {
    const midpoint = parseFloat(b.range.split('-')[0]) + 0.05;
    const diff = b.accuracy - midpoint;
    if (Math.abs(diff) > 0.15) {
      if (diff > 0) {
        report += `- Bucket ${b.range}: accuracy ${pct(b.accuracy)} is **higher than confidence suggests** — classifier is under-confident here\n`;
      } else {
        report += `- Bucket ${b.range}: accuracy ${pct(b.accuracy)} is **lower than confidence suggests** — classifier is over-confident here\n`;
      }
    }
  }
}

report += '\n';

writeFileSync('/data/.openclaw/workspace/projects/ai-router/classifier/ACCURACY-REPORT.md', report);
console.log('\nReport saved to classifier/ACCURACY-REPORT.md');
