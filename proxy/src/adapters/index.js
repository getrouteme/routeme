/**
 * Provider adapter registry — routes to the correct adapter based on provider name.
 */

import * as anthropic from './anthropic.js';
import * as openai from './openai.js';
import * as google from './google.js';

const adapters = {
  anthropic,
  openai,
  google,
  // OpenAI-compatible providers use the openai adapter with provider param
  groq: {
    complete: (messages, model, stream) => openai.complete(messages, model, stream, 'groq'),
    transformStream: openai.transformStream,
  },
  mistral: {
    complete: (messages, model, stream) => openai.complete(messages, model, stream, 'mistral'),
    transformStream: openai.transformStream,
  },
  openrouter: {
    complete: (messages, model, stream) => openai.complete(messages, model, stream, 'openrouter'),
    transformStream: openai.transformStream,
  },
};

export function getAdapter(provider) {
  const adapter = adapters[provider];
  if (!adapter) throw new Error(`No adapter for provider: ${provider}`);
  return adapter;
}

export function listProviders() {
  return Object.keys(adapters);
}
