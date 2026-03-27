/**
 * BYOK Proxy — OpenAI-compatible API server with intelligent routing.
 * Port 5766 (BYOK on phone keypad: 2965... close enough)
 */

import Fastify from 'fastify';
import { classify, pickModel } from './lib/classifier.js';
import { isShortFollowup, hasPastedCode, analyzeRelevance, estimateSavings } from './lib/conversation.js';
import { loadConfig, getStack, getPreferences, setKey, saveConfig, getConfigPath } from './lib/config.js';
import { getAdapter } from './adapters/index.js';
import { logRequest, getStats } from './lib/stats.js';
import { MODELS } from './lib/model-registry.js';

import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DASHBOARD_DIR = join(__dirname, '../../dashboard/dist');

const PORT = parseInt(process.env.BYOK_PORT || '5766');
const HOST = process.env.BYOK_HOST || '127.0.0.1';

const app = Fastify({ logger: false });

// ─── Health ───
app.get('/byok/health', async () => ({ status: 'ok', version: '0.1.0' }));

// ─── Config ───
app.get('/byok/config', async () => {
  const config = loadConfig();
  // Redact keys for display
  const redacted = { ...config, keys: {} };
  for (const [k, v] of Object.entries(config.keys || {})) {
    redacted.keys[k] = v ? `${v.slice(0, 8)}...${v.slice(-4)}` : null;
  }
  return redacted;
});

app.post('/byok/config', async (req) => {
  const { provider, apiKey, models } = req.body || {};
  if (!provider || !apiKey) {
    return { error: 'provider and apiKey required' };
  }
  setKey(provider, apiKey, models || []);
  return { ok: true, provider };
});

app.post('/byok/config/full', async (req) => {
  const config = req.body;
  if (!config) return { error: 'Config body required' };
  saveConfig(config);
  return { ok: true };
});

// ─── Model Registry ───
app.get('/byok/models', async () => {
  const stack = getStack();
  const stackIds = stack.map(m => m.byokId);
  const all = Object.entries(MODELS).map(([id, m]) => ({
    byokId: id,
    provider: m.provider,
    providerId: m.id,
    tier: m.tier,
    cost: { input_per_1M: m.cost[0], output_per_1M: m.cost[1] },
    context: m.context,
    strengths: m.strengths,
    inStack: stackIds.includes(id),
    notes: m.notes,
  }));
  return { models: all, stack: stackIds };
});

// ─── Classify (dry run) ───
app.post('/byok/classify', async (req) => {
  const { prompt, messages } = req.body || {};
  if (!prompt) return { error: 'prompt required' };

  // Conversation-aware analysis
  const conversationContext = {};
  if (messages && messages.length > 0) {
    // Exclude the last message (the one being classified) from context
    const previousMessages = messages.slice(0, -1);
    conversationContext.isShortFollowup = isShortFollowup(prompt);
    conversationContext.hasPastedCode = hasPastedCode(prompt);
    conversationContext.relevance = analyzeRelevance(prompt, previousMessages);
  }

  // Check pasted code even without conversation context
  const pastedCode = hasPastedCode(prompt);
  if (!conversationContext.hasPastedCode && pastedCode) {
    conversationContext.hasPastedCode = true;
  }

  let classification;
  if (conversationContext.hasPastedCode) {
    classification = { taskType: 'code', complexity: 'complex', confidence: 0.95 };
  } else {
    classification = classify(prompt);
  }

  const stack = getStack();
  let routing = null;

  if (stack.length > 0) {
    const prefs = getPreferences();
    const pick = pickModel(classification, stack, { conservative: prefs.conservative_routing });
    const reg = MODELS[pick.byokId];
    routing = {
      byokId: pick.byokId,
      provider: pick.provider,
      model: pick.model,
      reason: pick.reason,
      uncertain: pick.uncertain || false,
      cost: reg ? { input_per_1M: reg.cost[0], output_per_1M: reg.cost[1] } : null,
    };
  }

  return { classification, routing, conversation: conversationContext };
});

// ─── Stats ───
app.get('/byok/stats', async (req) => {
  const period = req.query?.period || 'all';
  return getStats(period);
});

// ─── Models list (OpenAI-compatible) ───
app.get('/v1/models', async () => {
  const stack = getStack();
  const models = [
    { id: 'byok-auto', object: 'model', owned_by: 'byok', description: 'Auto-route to best model' },
    { id: 'byok-simple', object: 'model', owned_by: 'byok', description: 'Force route to cheapest model' },
    { id: 'byok-premium', object: 'model', owned_by: 'byok', description: 'Force route to best premium model' },
    ...stack.map(m => ({ id: m.model, object: 'model', owned_by: m.provider })),
  ];
  return { object: 'list', data: models };
});

// ─── Chat completions (the main endpoint) ───
app.post('/v1/chat/completions', async (req, reply) => {
  const { model: requestedModel, messages, stream } = req.body || {};

  if (!messages || messages.length === 0) {
    reply.code(400);
    return { error: { message: 'messages is required', type: 'invalid_request_error' } };
  }

  const stack = getStack();
  if (stack.length === 0) {
    reply.code(500);
    return { error: { message: 'No models configured. POST /byok/config to add providers.', type: 'server_error' } };
  }

  // Extract last user message for classification
  const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
  const prompt = lastUserMsg?.content || '';

  let target;
  let classification = { taskType: 'general', complexity: 'complex', confidence: 1.0 };

  if (requestedModel === 'byok-auto' || !requestedModel) {
    const prefs = getPreferences();
    const isMultiTurn = messages.filter(m => m.role === 'user').length > 1;
    const previousMessages = messages.slice(0, -1);

    // 1. Short follow-up detection → conservative, stay on premium
    if (isMultiTurn && isShortFollowup(prompt)) {
      classification = { taskType: 'followup', complexity: 'simple', confidence: 0.95 };
      const premium = stack.filter(m => m.tier === 'premium');
      target = premium[0] || stack[0];
      target.reason = `Short follow-up "${prompt}" → staying on ${target.byokId} (context preservation)`;
      console.log(`[BYOK] Short follow-up detected: "${prompt}"`);
    }
    // 2. Pasted code detection → force code/complex
    else if (hasPastedCode(prompt)) {
      classification = { taskType: 'code', complexity: 'complex', confidence: 0.95 };
      target = pickModel(classification, stack, { conservative: prefs.conservative_routing });
      target.reason = `Pasted code detected → ${target.byokId}`;
      console.log(`[BYOK] Pasted code detected`);
    }
    else {
      // 3. Normal classification
      classification = classify(prompt);
      target = pickModel(classification, stack, { conservative: prefs.conservative_routing });

      // 4. Mid-conversation smart routing: if simple + multi-turn, check relevance
      if (isMultiTurn && classification.complexity === 'simple' && target.tier !== 'free') {
        const relevance = analyzeRelevance(prompt, previousMessages);
        if (!relevance.related) {
          // Unrelated simple query → route to cheapest adequate model
          const freeModels = stack.filter(m => m.tier === 'free');
          if (freeModels.length > 0) {
            const cheapTarget = pickModel(classification, freeModels.length > 0 ? freeModels : stack, {});
            const savings = estimateSavings(target.byokId, cheapTarget.byokId, prompt);
            console.log(`[BYOK] Unrelated simple query (score: ${relevance.score.toFixed(2)}) → routing to ${cheapTarget.byokId} (saves ~$${savings.toFixed(4)})`);
            target = cheapTarget;
            target.reason = `Unrelated to conversation (score: ${relevance.score.toFixed(2)}) → ${target.byokId} (saved ~$${savings.toFixed(4)})`;
            target.rerouted = true;
            target.savings = savings;
          }
        } else {
          console.log(`[BYOK] Simple but related (score: ${relevance.score.toFixed(2)}, overlap: ${relevance.overlapTerms.slice(0, 3).join(',')}) → staying on ${target.byokId}`);
        }
      }
    }
  } else if (requestedModel === 'byok-simple') {
    // Force cheapest
    classification = { taskType: 'forced', complexity: 'simple', confidence: 1.0 };
    const free = stack.filter(m => m.tier === 'free');
    target = free[0] || stack[0];
    target.reason = 'Forced simple routing';
  } else if (requestedModel === 'byok-premium') {
    // Force premium
    classification = { taskType: 'forced', complexity: 'complex', confidence: 1.0 };
    const premium = stack.filter(m => m.tier === 'premium');
    target = premium[0] || stack[0];
    target.reason = 'Forced premium routing';
  } else {
    // Passthrough — find matching model in stack
    const match = stack.find(m => m.model === requestedModel);
    if (match) {
      target = { ...match, reason: 'Direct model selection (passthrough)' };
    } else {
      reply.code(400);
      return { error: { message: `Model ${requestedModel} not in your stack`, type: 'invalid_request_error' } };
    }
  }

  // Set BYOK headers
  reply.header('X-BYOK-Model', target.model);
  reply.header('X-BYOK-Provider', target.provider);
  reply.header('X-BYOK-Task', classification.taskType);
  reply.header('X-BYOK-Complexity', classification.complexity);
  reply.header('X-BYOK-Reason', target.reason || '');
  if (target.rerouted) reply.header('X-BYOK-Rerouted', 'true');
  if (target.savings) reply.header('X-BYOK-Savings', `$${target.savings.toFixed(4)}`);

  console.log(`[BYOK] ${classification.complexity}/${classification.taskType} (${classification.confidence}) → ${target.provider}/${target.model} | "${prompt.slice(0, 60)}..."`);

  try {
    const adapter = getAdapter(target.provider);
    const result = await adapter.complete(messages, target.model, !!stream);

    if (stream && result.stream) {
      reply.raw.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'X-BYOK-Model': target.model,
        'X-BYOK-Provider': target.provider,
        'X-BYOK-Task': classification.taskType,
        'X-BYOK-Complexity': classification.complexity,
      });

      for await (const chunk of adapter.transformStream(result.stream, target.model)) {
        reply.raw.write(chunk);
      }
      reply.raw.end();

      // Log with estimated tokens (can't know exact for streaming)
      logRequest({
        taskType: classification.taskType,
        complexity: classification.complexity,
        confidence: classification.confidence,
        provider: target.provider,
        model: target.model,
        promptTokens: Math.ceil(prompt.length / 4),
        completionTokens: 0, // unknown for streaming
      });

      return;
    }

    // Non-streaming response
    const { cost, saved } = logRequest({
      taskType: classification.taskType,
      complexity: classification.complexity,
      confidence: classification.confidence,
      provider: target.provider,
      model: target.model,
      promptTokens: result.usage?.prompt_tokens || 0,
      completionTokens: result.usage?.completion_tokens || 0,
    });

    reply.header('X-BYOK-Saved', `$${saved.toFixed(4)}`);

    return {
      id: `chatcmpl-${Date.now()}`,
      object: 'chat.completion',
      created: Math.floor(Date.now() / 1000),
      model: result.model,
      choices: [{
        index: 0,
        message: { role: 'assistant', content: result.content },
        finish_reason: 'stop',
      }],
      usage: result.usage,
      byok: {
        task_type: classification.taskType,
        complexity: classification.complexity,
        confidence: classification.confidence,
        provider: target.provider,
        original_model: requestedModel,
        routed_model: target.model,
        reason: target.reason,
        saved: `$${saved.toFixed(4)}`,
      },
    };
  } catch (err) {
    console.error(`[BYOK] Error: ${err.message}`);

    // Fallback on error if configured
    const prefs = getPreferences();
    if (prefs.fallback_on_error && stack.length > 1) {
      const fallback = stack.find(m => m.provider !== target.provider) || stack[0];
      console.log(`[BYOK] Falling back to ${fallback.provider}/${fallback.model}`);

      try {
        const fbAdapter = getAdapter(fallback.provider);
        const fbResult = await fbAdapter.complete(messages, fallback.model, false);

        return {
          id: `chatcmpl-${Date.now()}`,
          object: 'chat.completion',
          created: Math.floor(Date.now() / 1000),
          model: fbResult.model,
          choices: [{
            index: 0,
            message: { role: 'assistant', content: fbResult.content },
            finish_reason: 'stop',
          }],
          usage: fbResult.usage,
          byok: {
            fallback: true,
            original_error: err.message,
            provider: fallback.provider,
            model: fallback.model,
          },
        };
      } catch (fbErr) {
        reply.code(502);
        return { error: { message: `Both primary and fallback failed. Primary: ${err.message}. Fallback: ${fbErr.message}`, type: 'server_error' } };
      }
    }

    reply.code(502);
    return { error: { message: err.message, type: 'upstream_error' } };
  }
});

// ─── Serve dashboard (production) ───
if (existsSync(DASHBOARD_DIR)) {
  app.register(import('@fastify/static'), {
    root: DASHBOARD_DIR,
    prefix: '/',
    decorateReply: false,
  });
}

// ─── Start ───
app.listen({ port: PORT, host: HOST }, (err, address) => {
  if (err) {
    console.error(err);
    process.exit(1);
  }
  console.log(`
╔══════════════════════════════════════════╗
║  BYOK Proxy v0.1.0                      ║
║  ${address.padEnd(40)}║
║                                          ║
║  Config: ${getConfigPath().padEnd(31)}║
║  POST /v1/chat/completions  (route)      ║
║  GET  /v1/models            (list)       ║
║  GET  /byok/stats           (analytics)  ║
║  GET  /byok/health          (health)     ║
╚══════════════════════════════════════════╝
  `);

  const stack = getStack();
  if (stack.length === 0) {
    console.log('[BYOK] ⚠️  No models configured yet!');
    console.log('[BYOK] Add keys: curl -X POST http://localhost:5766/byok/config -H "Content-Type: application/json" -d \'{"provider":"anthropic","apiKey":"sk-ant-...","models":[{"provider":"anthropic","model":"claude-sonnet-4-5-20250514","tier":"premium"}]}\'');
  } else {
    console.log(`[BYOK] Stack: ${stack.map(m => `${m.provider}/${m.model} (${m.tier})`).join(', ')}`);
  }
});
