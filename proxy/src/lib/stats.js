/**
 * BYOK Stats — tracks usage, routing decisions, and estimated savings.
 * Uses SQLite for persistent local storage.
 */

import Database from 'better-sqlite3';
import { join } from 'path';
import { homedir } from 'os';
import { mkdirSync } from 'fs';

const DB_DIR = join(homedir(), '.byok');
const DB_PATH = join(DB_DIR, 'stats.db');

let db = null;

function getDb() {
  if (db) return db;
  mkdirSync(DB_DIR, { recursive: true });
  db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp TEXT DEFAULT (datetime('now')),
      task_type TEXT,
      complexity TEXT,
      confidence REAL,
      provider TEXT,
      model TEXT,
      prompt_tokens INTEGER DEFAULT 0,
      completion_tokens INTEGER DEFAULT 0,
      estimated_cost REAL DEFAULT 0,
      premium_cost REAL DEFAULT 0,
      saved REAL DEFAULT 0
    )
  `);

  return db;
}

import { MODELS, estimateCost as registryEstimateCost, calculateSavings } from './model-registry.js';

// Reverse lookup: provider model ID → byokId
const MODEL_ID_TO_BYOK = {};
for (const [byokId, m] of Object.entries(MODELS)) {
  MODEL_ID_TO_BYOK[m.id] = byokId;
  MODEL_ID_TO_BYOK[byokId] = byokId;
}

function resolveByokId(model) {
  return MODEL_ID_TO_BYOK[model] || model;
}

const DEFAULT_BASELINE = 'claude-sonnet-4.6';

export function logRequest({ taskType, complexity, confidence, provider, model, promptTokens, completionTokens, baseline }) {
  const d = getDb();
  const byokId = resolveByokId(model);
  const baselineId = baseline || DEFAULT_BASELINE;
  const { actual: cost, baseline: premiumCost, saved } = calculateSavings(byokId, baselineId, promptTokens, completionTokens);

  d.prepare(`
    INSERT INTO requests (task_type, complexity, confidence, provider, model, prompt_tokens, completion_tokens, estimated_cost, premium_cost, saved)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(taskType, complexity, confidence, provider, model, promptTokens, completionTokens, cost, premiumCost, saved);

  return { cost, premiumCost, saved };
}

export function getStats(period = 'all') {
  const d = getDb();

  let where = '';
  if (period === 'today') where = "WHERE date(timestamp) = date('now')";
  else if (period === 'week') where = "WHERE timestamp >= datetime('now', '-7 days')";
  else if (period === 'month') where = "WHERE timestamp >= datetime('now', '-30 days')";

  const summary = d.prepare(`
    SELECT
      COUNT(*) as total_requests,
      SUM(prompt_tokens + completion_tokens) as total_tokens,
      ROUND(SUM(estimated_cost), 4) as total_cost,
      ROUND(SUM(premium_cost), 4) as total_premium_cost,
      ROUND(SUM(saved), 4) as total_saved,
      SUM(CASE WHEN complexity = 'simple' THEN 1 ELSE 0 END) as simple_count,
      SUM(CASE WHEN complexity = 'complex' THEN 1 ELSE 0 END) as complex_count
    ${where ? 'FROM requests ' + where : 'FROM requests'}
  `).get();

  const byProvider = d.prepare(`
    SELECT provider, model, COUNT(*) as count, ROUND(SUM(estimated_cost), 4) as cost
    FROM requests ${where}
    GROUP BY provider, model
    ORDER BY count DESC
  `).all();

  const byTaskType = d.prepare(`
    SELECT task_type, COUNT(*) as count
    FROM requests ${where}
    GROUP BY task_type
    ORDER BY count DESC
  `).all();

  return { summary, byProvider, byTaskType };
}
