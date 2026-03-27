import { classify } from '../proxy/src/lib/classifier.js';
import { writeFileSync } from 'fs';

const OUT = '/data/.openclaw/workspace/projects/ai-router/classifier/real-prompts.jsonl';
const REPORT = '/data/.openclaw/workspace/projects/ai-router/classifier/REAL-DATA-REPORT.md';

const seen = new Set();
const prompts = [];

function addPrompt(text, source) {
  const t = text.trim().replace(/\n+/g, ' ').replace(/\s+/g, ' ');
  if (t.length < 10 || t.length > 500) return;
  if (seen.has(t)) return;
  seen.add(t);
  prompts.push({ prompt: t, source });
}

async function fetchJSON(url, retries = 2) {
  for (let i = 0; i <= retries; i++) {
    try {
      const r = await fetch(url);
      if (!r.ok) { console.error(`FAIL ${r.status}: ${url.substring(0,80)}`); return null; }
      return await r.json();
    } catch(e) {
      if (i === retries) { console.error(`ERR: ${e.message}`); return null; }
      await new Promise(r => setTimeout(r, 2000));
    }
  }
}

// Generate many offsets for WildChat - need ~50 batches to get enough English
const wcOffsets = [];
for (let i = 0; i < 838000; i += 10000) wcOffsets.push(i);
// Also add some dense sampling in early range
for (let i = 0; i < 50000; i += 1000) wcOffsets.push(i);
const uniqueWC = [...new Set(wcOffsets)].sort((a,b) => a-b);

// OASST2 - sample every 1000
const oaOffsets = [];
for (let i = 0; i < 128000; i += 1000) oaOffsets.push(i);

// Parallel fetcher with concurrency limit
async function fetchAll(label, baseUrl, offsets, extractor, concurrency = 5) {
  let idx = 0;
  async function worker() {
    while (idx < offsets.length) {
      const myIdx = idx++;
      const offset = offsets[myIdx];
      const data = await fetchJSON(`${baseUrl}&offset=${offset}&length=100`);
      if (data?.rows) extractor(data.rows);
      if (myIdx % 10 === 0) console.log(`  ${label} ${myIdx}/${offsets.length}, prompts: ${prompts.length}`);
    }
  }
  const workers = Array.from({length: concurrency}, () => worker());
  await Promise.all(workers);
}

console.log(`Pulling WildChat (${uniqueWC.length} batches)...`);
await fetchAll('WC', 'https://datasets-server.huggingface.co/rows?dataset=allenai/WildChat-1M&config=default&split=train', uniqueWC, (rows) => {
  for (const { row } of rows) {
    if (row.language !== 'English') continue;
    if (!row.conversation) continue;
    for (const msg of row.conversation) {
      if (msg.role === 'user') addPrompt(msg.content, 'wildchat');
    }
  }
}, 8);

console.log(`After WildChat: ${prompts.length}`);

console.log(`Pulling OASST2 (${oaOffsets.length} batches)...`);
await fetchAll('OA', 'https://datasets-server.huggingface.co/rows?dataset=OpenAssistant/oasst2&config=default&split=train', oaOffsets, (rows) => {
  for (const { row } of rows) {
    if (row.lang !== 'en' || row.role !== 'prompter') continue;
    addPrompt(row.text, 'oasst2');
  }
}, 8);

console.log(`\nTotal unique prompts: ${prompts.length}`);

// Save JSONL
writeFileSync(OUT, prompts.map(p => JSON.stringify(p)).join('\n') + '\n');
console.log(`Saved to ${OUT}`);

// Classify all
console.log('Classifying...');
const results = prompts.map(p => ({ ...p, ...classify(p.prompt) }));

const simple = results.filter(r => r.complexity === 'simple');
const complex = results.filter(r => r.complexity === 'complex');
const typeDist = {};
for (const r of results) typeDist[r.taskType || 'unknown'] = (typeDist[r.taskType || 'unknown'] || 0) + 1;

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
const suspSimple = simple.filter(r => r.prompt.split(/\s+/).length > 8 && genVerbs.test(r.prompt));
const suspComplex = complex.filter(r => r.prompt.split(/\s+/).length < 10 && /^(what|who|when|where)\b/i.test(r.prompt));

function wordCountStats(arr) {
  const wc = arr.map(r => r.prompt.split(/\s+/).length).sort((a, b) => a - b);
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
const pct = (n, t) => ((n / t) * 100).toFixed(1);
const total = results.length;

let report = `# Real-Data Classifier Calibration Report

**Date:** ${new Date().toISOString().split('T')[0]}  
**Total prompts collected:** ${total}  
**Sources:** WildChat (${results.filter(r=>r.source==='wildchat').length}), OASST2 (${results.filter(r=>r.source==='oasst2').length})

## 1. Binary Distribution (Simple vs Complex)

| Classification | Count | Percentage |
|---|---|---|
| **Simple** | ${simple.length} | ${pct(simple.length, total)}% |
| **Complex** | ${complex.length} | ${pct(complex.length, total)}% |

## 2. Type Distribution

| Type | Count | Percentage |
|---|---|---|
${Object.entries(typeDist).sort((a,b)=>b[1]-a[1]).map(([t,c])=>`| ${t} | ${c} | ${pct(c,total)}% |`).join('\n')}

## 3. Confidence Distribution

| Bucket | Count | Percentage |
|---|---|---|
${Object.entries(confBuckets).map(([b,c])=>`| ${b} | ${c} | ${pct(c,total)}% |`).join('\n')}

## 4. Word Count Distribution

### Simple prompts
- Mean: ${simpleWC.avg} words | Median: ${simpleWC.median} | Range: ${simpleWC.min}-${simpleWC.max}

| Bucket | Count | % |
|---|---|---|
${Object.entries(simpleWC.buckets).map(([b,c])=>`| ${b} | ${c} | ${pct(c,simple.length)}% |`).join('\n')}

### Complex prompts
- Mean: ${complexWC.avg} words | Median: ${complexWC.median} | Range: ${complexWC.min}-${complexWC.max}

| Bucket | Count | % |
|---|---|---|
${Object.entries(complexWC.buckets).map(([b,c])=>`| ${b} | ${c} | ${pct(c,complex.length)}% |`).join('\n')}

## 5. Suspicious Simple Audit

Prompts classified as **simple** containing generative verbs + >8 words.  
**Total suspicious:** ${suspSimple.length} / ${simple.length} simple (${pct(suspSimple.length, simple.length)}%)

| # | Prompt | Type | Conf |
|---|---|---|---|
${suspSimple.slice(0,50).map((r,i)=>`| ${i+1} | ${r.prompt.replace(/\|/g,'\\|').substring(0,120)} | ${r.taskType || "unknown"} | ${r.confidence.toFixed(2)} |`).join('\n')}

## 6. Suspicious Complex Audit

Prompts classified as **complex** that look like simple questions (<10 words, start with what/who/when/where).  
**Total suspicious:** ${suspComplex.length} / ${complex.length} complex (${pct(suspComplex.length, complex.length)}%)

| # | Prompt | Type | Conf |
|---|---|---|---|
${suspComplex.slice(0,50).map((r,i)=>`| ${i+1} | ${r.prompt.replace(/\|/g,'\\|').substring(0,120)} | ${r.taskType || "unknown"} | ${r.confidence.toFixed(2)} |`).join('\n')}
`;

writeFileSync(REPORT, report);
console.log(`Report saved to ${REPORT}`);
console.log(`Simple: ${simple.length} (${pct(simple.length,total)}%), Complex: ${complex.length} (${pct(complex.length,total)}%)`);
