/**
 * Quick stats viewer for usage-log.jsonl
 * Run: node stats.js [--today|--period|--all]
 */

import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

const USAGE_FILE = join(process.env.HOME || '/root', '.byok', 'usage-log.jsonl');

if (!existsSync(USAGE_FILE)) {
  console.log('No usage data yet.');
  process.exit(0);
}

const entries = readFileSync(USAGE_FILE, 'utf-8')
  .trim().split('\n').filter(Boolean)
  .map(l => JSON.parse(l))
  .filter(e => e.inputTokens !== undefined); // Skip ratelimit/error entries

const arg = process.argv[2] || '--today';
const now = new Date();

let filtered = entries;
if (arg === '--today') {
  const today = now.toISOString().slice(0, 10);
  filtered = entries.filter(e => e.ts.startsWith(today));
} else if (arg === '--period') {
  // Show last 3 days (approximate reset period)
  const cutoff = new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString();
  filtered = entries.filter(e => e.ts >= cutoff);
}

let totalInput = 0, totalOutput = 0, totalCache = 0, count = 0;
const byModel = {};

for (const e of filtered) {
  totalInput += e.inputTokens;
  totalOutput += e.outputTokens;
  totalCache += e.cacheRead || 0;
  count++;
  
  const m = e.model || 'unknown';
  if (!byModel[m]) byModel[m] = { input: 0, output: 0, cache: 0, count: 0 };
  byModel[m].input += e.inputTokens;
  byModel[m].output += e.outputTokens;
  byModel[m].cache += e.cacheRead || 0;
  byModel[m].count++;
}

console.log(`=== Usage Stats (${arg.replace('--', '')}) ===`);
console.log(`Messages:      ${count}`);
console.log(`Input tokens:  ${totalInput.toLocaleString()}`);
console.log(`Output tokens: ${totalOutput.toLocaleString()}`);
console.log(`Cache reads:   ${totalCache.toLocaleString()}`);
console.log(`Total tokens:  ${(totalInput + totalOutput).toLocaleString()}`);
console.log();

if (Object.keys(byModel).length > 0) {
  console.log('By model:');
  for (const [model, stats] of Object.entries(byModel)) {
    console.log(`  ${model}: ${stats.count} msgs, ${stats.input.toLocaleString()} in / ${stats.output.toLocaleString()} out`);
  }
}

// Show latest ratelimit info if available
const rlEntries = readFileSync(USAGE_FILE, 'utf-8')
  .trim().split('\n').filter(Boolean)
  .map(l => JSON.parse(l))
  .filter(e => e.type === 'ratelimit');

if (rlEntries.length > 0) {
  const latest = rlEntries[rlEntries.length - 1];
  console.log();
  console.log(`Latest rate limit info (${latest.ts}):`);
  console.log(`  Tokens remaining: ${latest.tokensRemaining?.toLocaleString()}`);
  console.log(`  Resets at: ${latest.tokensReset}`);
  console.log(`  Requests remaining: ${latest.requestsRemaining}`);
}
