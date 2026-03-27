import { classify } from '../proxy/src/lib/classifier.js';
import { writeFileSync, readFileSync } from 'fs';

const WILDCHAT_OFFSETS = [0, 5000, 15000, 50000, 100000, 200000, 400000, 600000, 800000];
const OASST2_OFFSETS = [0, 5000, 15000, 30000, 60000, 90000, 120000];
const OUT = '/data/.openclaw/workspace/projects/ai-router/classifier/real-prompts.jsonl';
const REPORT = '/data/.openclaw/workspace/projects/ai-router/classifier/REAL-DATA-REPORT.md';

const seen = new Set();
const prompts = [];

function addPrompt(text, source) {
  const t = text.trim();
  if (t.length < 10 || t.length > 500) return;
  if (seen.has(t)) return;
  seen.add(t);
  prompts.push({ prompt: t, source });
}

async function fetchJSON(url) {
  const r = await fetch(url);
  if (!r.ok) { console.error(`FAIL ${r.status}: ${url}`); return null; }
  return r.json();
}

// Pull WildChat
for (const offset of WILDCHAT_OFFSETS) {
  console.log(`WildChat offset=${offset}...`);
  const data = await fetchJSON(`https://datasets-server.huggingface.co/rows?dataset=allenai/WildChat-1M&config=default&split=train&offset=${offset}&length=100`);
  if (!data?.rows) continue;
  for (const { row } of data.rows) {
    if (row.language !== 'English') continue;
    if (!row.conversation) continue;
    for (const msg of row.conversation) {
      if (msg.role === 'user') addPrompt(msg.content, 'wildchat');
    }
  }
  console.log(`  Total so far: ${prompts.length}`);
}

// Pull OASST2
for (const offset of OASST2_OFFSETS) {
  console.log(`OASST2 offset=${offset}...`);
  const data = await fetchJSON(`https://datasets-server.huggingface.co/rows?dataset=OpenAssistant/oasst2&config=default&split=train&offset=${offset}&length=100`);
  if (!data?.rows) continue;
  for (const { row } of data.rows) {
    if (row.lang !== 'en' || row.role !== 'prompter') continue;
    addPrompt(row.text, 'oasst2');
  }
  console.log(`  Total so far: ${prompts.length}`);
}

console.log(`\nTotal unique prompts: ${prompts.length}`);

// Save JSONL
writeFileSync(OUT, prompts.map(p => JSON.stringify(p)).join('\n') + '\n');
console.log(`Saved to ${OUT}`);

// Classify all
console.log('Classifying...');
const results = prompts.map(p => {
  const c = classify(p.prompt);
  return { ...p, ...c };
});

// Stats
const simple = results.filter(r => r.complexity === 'simple');
const complex = results.filter(r => r.complexity === 'complex');

const typeDist = {};
for (const r of results) typeDist[r.type] = (typeDist[r.type] || 0) + 1;

const confBuckets = { '0.0-0.2': 0, '0.2-0.4': 0, '0.4-0.6': 0, '0.6-0.8': 0, '0.8-1.0': 0 };
for (const r of results) {
  const c = r.confidence;
  if (c < 0.2) confBuckets['0.0-0.2']++;
  else if (c < 0.4) confBuckets['0.2-0.4']++;
  else if (c < 0.6) confBuckets['0.4-0.6']++;
  else if (c < 0.8) confBuckets['0.6-0.8']++;
  else confBuckets['0.8-1.0']++;
}

const genVerbs = /\b(write|create|generate|build|develop|design|compose|draft|plan|analyze|compare|explain)\b/i;
const suspSimple = simple.filter(r => {
  const words = r.prompt.split(/\s+/);
  return words.length > 8 && genVerbs.test(r.prompt);
});

const suspComplex = complex.filter(r => {
  const words = r.prompt.split(/\s+/);
  return words.length < 10 && /^(what|who|when|where)\b/i.test(r.prompt);
});

// Word count distribution
function wordCountStats(arr) {
  const wc = arr.map(r => r.prompt.split(/\s+/).length);
  wc.sort((a, b) => a - b);
  const avg = (wc.reduce((s, v) => s + v, 0) / wc.length).toFixed(1);
  const med = wc[Math.floor(wc.length / 2)];
  const buckets = { '1-5': 0, '6-10': 0, '11-20': 0, '21-50': 0, '51+': 0 };
  for (const w of wc) {
    if (w <= 5) buckets['1-5']++;
    else if (w <= 10) buckets['6-10']++;
    else if (w <= 20) buckets['11-20']++;
    else if (w <= 50) buckets['21-50']++;
    else buckets['51+']++;
  }
  return { avg, median: med, min: wc[0], max: wc[wc.length - 1], buckets };
}

const simpleWC = wordCountStats(simple);
const complexWC = wordCountStats(complex);

// Generate report
const pct = (n, t) => ((n / t) * 100).toFixed(1);
const total = results.length;

let report = `# Real-Data Classifier Calibration Report

**Date:** ${new Date().toISOString().split('T')[0]}
**Total prompts collected:** ${total}
**Sources:** WildChat (${results.filter(r => r.source === 'wildchat').length}), OASST2 (${results.filter(r => r.source === 'oasst2').length})

## 1. Binary Distribution (Simple vs Complex)

| Classification | Count | Percentage |
|---|---|---|
| **Simple** | ${simple.length} | ${pct(simple.length, total)}% |
| **Complex** | ${complex.length} | ${pct(complex.length, total)}% |

## 2. Type Distribution

| Type | Count | Percentage |
|---|---|---|
${Object.entries(typeDist).sort((a, b) => b[1] - a[1]).map(([t, c]) => `| ${t} | ${c} | ${pct(c, total)}% |`).join('\n')}

## 3. Confidence Distribution

| Bucket | Count | Percentage |
|---|---|---|
${Object.entries(confBuckets).map(([b, c]) => `| ${b} | ${c} | ${pct(c, total)}% |`).join('\n')}

## 4. Word Count Distribution

### Simple prompts
- Mean: ${simpleWC.avg} words, Median: ${simpleWC.median}, Range: ${simpleWC.min}-${simpleWC.max}

| Bucket | Count | % of Simple |
|---|---|---|
${Object.entries(simpleWC.buckets).map(([b, c]) => `| ${b} | ${c} | ${pct(c, simple.length)}% |`).join('\n')}

### Complex prompts
- Mean: ${complexWC.avg} words, Median: ${complexWC.median}, Range: ${complexWC.min}-${complexWC.max}

| Bucket | Count | % of Complex |
|---|---|---|
${Object.entries(complexWC.buckets).map(([b, c]) => `| ${b} | ${c} | ${pct(c, complex.length)}% |`).join('\n')}

## 5. Suspicious Simple Audit

Prompts classified as **simple** but contain generative verbs and >8 words.
**Total suspicious:** ${suspSimple.length} / ${simple.length} simple (${pct(suspSimple.length, simple.length)}%)

| # | Prompt | Type | Confidence |
|---|---|---|---|
${suspSimple.slice(0, 50).map((r, i) => `| ${i + 1} | ${r.prompt.replace(/\|/g, '\\|').substring(0, 120)} | ${r.type} | ${r.confidence.toFixed(2)} |`).join('\n')}

## 6. Suspicious Complex Audit

Prompts classified as **complex** but look like simple questions (<10 words, start with what/who/when/where).
**Total suspicious:** ${suspComplex.length} / ${complex.length} complex (${pct(suspComplex.length, complex.length)}%)

| # | Prompt | Type | Confidence |
|---|---|---|---|
${suspComplex.slice(0, 50).map((r, i) => `| ${i + 1} | ${r.prompt.replace(/\|/g, '\\|').substring(0, 120)} | ${r.type} | ${r.confidence.toFixed(2)} |`).join('\n')}
`;

writeFileSync(REPORT, report);
console.log(`Report saved to ${REPORT}`);
console.log(`\nDone! Simple: ${simple.length} (${pct(simple.length, total)}%), Complex: ${complex.length} (${pct(complex.length, total)}%)`);
