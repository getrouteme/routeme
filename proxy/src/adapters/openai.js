/**
 * OpenAI adapter — passthrough since our API is already OpenAI-compatible.
 * Also works for any OpenAI-compatible provider (Groq, Mistral, OpenRouter).
 */

import { getKey } from '../lib/config.js';

const PROVIDER_URLS = {
  openai: 'https://api.openai.com/v1/chat/completions',
  groq: 'https://api.groq.com/openai/v1/chat/completions',
  mistral: 'https://api.mistral.ai/v1/chat/completions',
  openrouter: 'https://openrouter.ai/api/v1/chat/completions',
};

/**
 * Call an OpenAI-compatible provider.
 */
export async function complete(messages, model, stream = false, provider = 'openai') {
  const apiKey = getKey(provider);
  if (!apiKey) throw new Error(`No ${provider} API key configured`);

  const url = PROVIDER_URLS[provider];
  if (!url) throw new Error(`Unknown OpenAI-compatible provider: ${provider}`);

  const body = { model, messages, stream };

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`${provider} API error ${res.status}: ${err}`);
  }

  if (stream) {
    return { stream: res.body, provider, model };
  }

  const data = await res.json();
  return {
    provider,
    model: data.model || model,
    content: data.choices?.[0]?.message?.content || '',
    usage: data.usage || { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
  };
}

/**
 * OpenAI SSE stream is already in the right format — just passthrough.
 */
export async function* transformStream(readableStream) {
  const reader = readableStream.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ') || line === '') {
          yield line + '\n';
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}
