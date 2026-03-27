#!/usr/bin/env node

/**
 * BYOK CLI — manage your AI router from the terminal.
 *
 * Usage:
 *   byok init                          Interactive setup wizard
 *   byok add <provider> <api-key>      Add a provider + auto-detect models
 *   byok remove <provider>             Remove a provider and its models
 *   byok stack                         Show your current model stack
 *   byok models                        Show all available models in the registry
 *   byok test <prompt>                 Classify a prompt and show routing
 *   byok stats [today|week|month]      Show usage stats
 *   byok start                         Start the proxy server
 *   byok config                        Show current config (keys redacted)
 *   byok config path                   Show config file path
 */

import { loadConfig, saveConfig, getStack, getPreferences, getConfigPath, setKey } from './lib/config.js';
import { MODELS } from './lib/model-registry.js';
import { classify, pickModel } from './lib/classifier.js';
import { getStats } from './lib/stats.js';
import { createInterface } from 'readline';

const args = process.argv.slice(2);
const cmd = args[0];

// ─── Helpers ───

function redactKey(key) {
  if (!key) return '(not set)';
  if (key.length <= 12) return '****';
  return key.slice(0, 8) + '...' + key.slice(-4);
}

function modelsForProvider(provider) {
  return Object.entries(MODELS)
    .filter(([, m]) => m.provider === provider)
    .map(([byokId, m]) => ({ byokId, ...m }));
}

const PROVIDER_NAMES = {
  anthropic: 'Anthropic (Claude)',
  openai: 'OpenAI (GPT)',
  google: 'Google (Gemini)',
  groq: 'Groq (Llama, free)',
  mistral: 'Mistral',
  deepseek: 'DeepSeek',
  xai: 'xAI (Grok)',
  openrouter: 'OpenRouter',
  minimax: 'MiniMax',
};

const PROVIDER_KEY_PREFIXES = {
  anthropic: 'sk-ant-',
  openai: 'sk-',
  google: 'AIza',
  groq: 'gsk_',
  deepseek: 'sk-',
  xai: 'xai-',
};

function detectProvider(apiKey) {
  for (const [provider, prefix] of Object.entries(PROVIDER_KEY_PREFIXES)) {
    if (apiKey.startsWith(prefix)) return provider;
  }
  return null;
}

function ask(rl, question) {
  return new Promise(resolve => rl.question(question, resolve));
}

// ─── Commands ───

async function cmdInit() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });

  console.log('\n🔧 BYOK Setup Wizard\n');
  console.log('Add your AI provider API keys. Keys are stored locally and never leave your machine.\n');

  const config = loadConfig();
  config.keys = config.keys || {};
  config.stack = config.stack || [];

  const providers = ['anthropic', 'openai', 'google', 'groq', 'deepseek', 'xai', 'mistral'];

  for (const provider of providers) {
    const name = PROVIDER_NAMES[provider] || provider;
    const existing = config.keys[provider];

    if (existing) {
      const keep = await ask(rl, `  ${name}: ${redactKey(existing)} — keep? [Y/n] `);
      if (keep.toLowerCase() === 'n') {
        delete config.keys[provider];
        config.stack = config.stack.filter(m => m.provider !== provider);
        console.log(`    Removed.\n`);
      } else {
        console.log(`    Kept.\n`);
        continue;
      }
    }

    const key = await ask(rl, `  ${name} API key (enter to skip): `);
    if (key.trim()) {
      config.keys[provider] = key.trim();
      // Auto-add models for this provider
      const models = modelsForProvider(provider);
      for (const m of models) {
        if (!config.stack.find(s => s.byokId === m.byokId)) {
          config.stack.push({ byokId: m.byokId, provider: m.provider, model: m.id, tier: m.tier });
        }
      }
      console.log(`    ✅ Added ${models.length} models.\n`);
    } else {
      console.log('');
    }
  }

  // Set preferences
  console.log('  Routing preferences:');
  const strategy = await ask(rl, '  Default strategy — cost-optimize or quality-first? [cost-optimize] ');
  config.preferences = config.preferences || {};
  config.preferences.default_strategy = strategy.trim() || 'cost-optimize';
  config.preferences.conservative_routing = true;
  config.preferences.fallback_on_error = true;

  saveConfig(config);
  rl.close();

  console.log(`\n✅ Config saved to ${getConfigPath()}`);
  console.log(`   ${config.stack.length} models in your stack.`);
  console.log(`   Run 'byok start' to launch the proxy.\n`);
}

function cmdAdd() {
  const provider = args[1];
  const apiKey = args[2];

  if (!provider || !apiKey) {
    // Try auto-detecting provider from key
    if (provider && !apiKey) {
      const detected = detectProvider(provider);
      if (detected) {
        console.log(`Detected provider: ${PROVIDER_NAMES[detected]}`);
        return addProvider(detected, provider);
      }
    }
    console.log('Usage: byok add <provider> <api-key>');
    console.log('       byok add <api-key>          (auto-detect provider)');
    console.log(`\nProviders: ${Object.keys(PROVIDER_NAMES).join(', ')}`);
    process.exit(1);
  }

  addProvider(provider, apiKey);
}

function addProvider(provider, apiKey) {
  const models = modelsForProvider(provider);
  if (models.length === 0) {
    console.log(`⚠️  Unknown provider: ${provider}`);
    console.log(`Known providers: ${Object.keys(PROVIDER_NAMES).join(', ')}`);
    process.exit(1);
  }

  const config = loadConfig();
  config.keys = config.keys || {};
  config.keys[provider] = apiKey;
  config.stack = config.stack || [];

  let added = 0;
  for (const m of models) {
    if (!config.stack.find(s => s.byokId === m.byokId)) {
      config.stack.push({ byokId: m.byokId, provider: m.provider, model: m.id, tier: m.tier });
      added++;
    }
  }

  saveConfig(config);
  console.log(`✅ ${PROVIDER_NAMES[provider] || provider}: key saved, ${added} models added.`);
  console.log(`   Stack now has ${config.stack.length} models total.`);
}

function cmdRemove() {
  const provider = args[1];
  if (!provider) {
    console.log('Usage: byok remove <provider>');
    process.exit(1);
  }

  const config = loadConfig();
  delete config.keys?.[provider];
  const before = config.stack?.length || 0;
  config.stack = (config.stack || []).filter(m => m.provider !== provider);
  const removed = before - config.stack.length;

  saveConfig(config);
  console.log(`✅ Removed ${provider}: key deleted, ${removed} models removed.`);
}

function cmdStack() {
  const stack = getStack();
  if (stack.length === 0) {
    console.log('No models configured. Run `byok init` or `byok add <provider> <key>`.');
    return;
  }

  console.log('\n📦 Your Model Stack\n');

  // Group by tier
  const tiers = ['free', 'ultra-cheap', 'budget', 'mid', 'premium', 'ultra-premium'];
  for (const tier of tiers) {
    const models = stack.filter(m => {
      const reg = MODELS[m.byokId];
      return reg && reg.tier === tier;
    });
    if (models.length === 0) continue;

    console.log(`  ${tier.toUpperCase()}`);
    for (const m of models) {
      const reg = MODELS[m.byokId];
      if (!reg) continue;
      const cost = reg.cost[1] === 0 ? 'FREE' : `$${reg.cost[1]}/M out`;
      const topStrength = Object.entries(reg.strengths)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([k, v]) => `${k}:${v}`)
        .join(', ');
      console.log(`    ${m.byokId.padEnd(22)} ${cost.padEnd(14)} ${topStrength}`);
    }
    console.log('');
  }
}

function cmdModels() {
  const stack = getStack();
  const stackIds = new Set(stack.map(m => m.byokId));

  console.log('\n📋 All Available Models\n');

  const tiers = ['free', 'ultra-cheap', 'budget', 'mid', 'premium', 'ultra-premium'];
  for (const tier of tiers) {
    const models = Object.entries(MODELS).filter(([, m]) => m.tier === tier);
    if (models.length === 0) continue;

    console.log(`  ${tier.toUpperCase()}`);
    for (const [byokId, m] of models) {
      const inStack = stackIds.has(byokId) ? '✅' : '  ';
      const cost = m.cost[1] === 0 ? 'FREE' : `$${m.cost[1]}/M`;
      console.log(`    ${inStack} ${byokId.padEnd(22)} ${(PROVIDER_NAMES[m.provider] || m.provider).padEnd(22)} ${cost.padEnd(10)} ${m.notes || ''}`);
    }
    console.log('');
  }
}

function cmdTest() {
  const prompt = args.slice(1).join(' ');
  if (!prompt) {
    console.log('Usage: byok test <prompt>');
    console.log('Example: byok test "what is the capital of france"');
    process.exit(1);
  }

  const stack = getStack();
  const classification = classify(prompt);
  const prefs = getPreferences();

  console.log(`\n🔍 Classification`);
  console.log(`   Prompt:     "${prompt}"`);
  console.log(`   Task type:  ${classification.taskType}`);
  console.log(`   Complexity: ${classification.complexity}`);
  console.log(`   Confidence: ${(classification.confidence * 100).toFixed(0)}%`);
  if (classification.multiPart) {
    console.log(`   Multi-part: yes (${classification.partCount} parts)`);
  }

  if (stack.length > 0) {
    const pick = pickModel(classification, stack, { conservative: prefs.conservative_routing });
    const reg = MODELS[pick.byokId];
    const cost = reg ? (reg.cost[1] === 0 ? 'FREE' : `$${reg.cost[1]}/M output`) : '?';

    console.log(`\n🎯 Routing`);
    console.log(`   Model:  ${pick.byokId} (${pick.provider})`);
    console.log(`   Cost:   ${cost}`);
    console.log(`   Reason: ${pick.reason}`);
    if (pick.uncertain) console.log(`   ⚠️  Low confidence — conservative fallback`);
  } else {
    console.log(`\n⚠️  No models configured — can't show routing. Run 'byok init'.`);
  }
  console.log('');
}

function cmdStats() {
  const period = args[1] || 'all';

  try {
    const stats = getStats(period);
    const s = stats.summary;

    console.log(`\n📊 Usage Stats (${period})\n`);
    console.log(`   Requests:       ${s.total_requests || 0}`);
    console.log(`   Total tokens:   ${(s.total_tokens || 0).toLocaleString()}`);
    console.log(`   Actual cost:    $${(s.total_cost || 0).toFixed(4)}`);
    console.log(`   Premium cost:   $${(s.total_premium_cost || 0).toFixed(4)}`);
    console.log(`   💰 Saved:       $${(s.total_saved || 0).toFixed(4)}`);
    console.log(`   Simple/Complex: ${s.simple_count || 0} / ${s.complex_count || 0}`);

    if (stats.byProvider.length > 0) {
      console.log(`\n   By provider:`);
      for (const p of stats.byProvider) {
        console.log(`     ${p.provider}/${p.model}: ${p.count} requests ($${p.cost})`);
      }
    }
    console.log('');
  } catch (e) {
    console.log('No stats yet. Start using the proxy to track usage.');
  }
}

function cmdConfig() {
  if (args[1] === 'path') {
    console.log(getConfigPath());
    return;
  }

  const config = loadConfig();
  const display = {
    ...config,
    keys: Object.fromEntries(
      Object.entries(config.keys || {}).map(([k, v]) => [k, redactKey(v)])
    ),
  };
  console.log(JSON.stringify(display, null, 2));
}

async function cmdStart() {
  const stack = getStack();
  if (stack.length === 0) {
    console.log('⚠️  No models configured. Run `byok init` first.\n');
    process.exit(1);
  }

  // Dynamic import to start the server
  await import('./index.js');
}

function cmdHelp() {
  console.log(`
🔧 BYOK — Bring Your Own Keys

  Smart AI router that saves you money by routing prompts to the optimal model.

Commands:
  byok init                       Interactive setup wizard
  byok add <provider> <api-key>   Add a provider (auto-detects models)
  byok add <api-key>              Auto-detect provider from key prefix
  byok remove <provider>          Remove a provider and its models
  byok stack                      Show your current model stack
  byok models                     Show all available models
  byok test "<prompt>"            Test classification + routing for a prompt
  byok stats [today|week|month]   Show usage stats and savings
  byok start                      Start the proxy server
  byok config                     Show config (keys redacted)
  byok config path                Show config file location

Providers: anthropic, openai, google, groq, deepseek, xai, mistral, openrouter, minimax

Examples:
  byok init
  byok add anthropic sk-ant-api03-xxxxx
  byok add groq gsk_xxxxx
  byok test "what is the capital of france"
  byok test "build me a REST API with auth"
  byok start
`);
}

// ─── Router ───

const commands = {
  init: cmdInit,
  add: cmdAdd,
  remove: cmdRemove,
  stack: cmdStack,
  models: cmdModels,
  test: cmdTest,
  stats: cmdStats,
  start: cmdStart,
  config: cmdConfig,
  help: cmdHelp,
  '--help': cmdHelp,
  '-h': cmdHelp,
};

const handler = commands[cmd];
if (!handler) {
  if (cmd) console.log(`Unknown command: ${cmd}\n`);
  cmdHelp();
  process.exit(cmd ? 1 : 0);
} else {
  Promise.resolve(handler()).catch(e => { console.error(e.message); process.exit(1); });
}
