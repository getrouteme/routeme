/**
 * Anthropic adapter — translates OpenAI format ↔ Anthropic Messages API
 */

import { getKey } from '../lib/config.js';

const BASE_URL = 'https://api.anthropic.com/v1/messages';

/**
 * Convert OpenAI-format messages to Anthropic format and call the API.
 * Supports streaming via SSE.
 */
export async function complete(messages, model, stream = false) {
  const apiKey = getKey('anthropic');
  if (!apiKey) throw new Error('No Anthropic API key configured');

  // Extract system message if present
  let system = undefined;
  const filtered = [];
  for (const msg of messages) {
    if (msg.role === 'system') {
      system = msg.content;
    } else {
      filtered.push({ role: msg.role, content: msg.content });
    }
  }

  const body = {
    model: model || 'claude-sonnet-4-5-20250514',
    max_tokens: 8192,
    messages: filtered,
    stream,
  };
  if (system) body.system = system;

  const res = await fetch(BASE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Anthropic API error ${res.status}: ${err}`);
  }

  if (stream) {
    return { stream: res.body, provider: 'anthropic', model: body.model };
  }

  const data = await res.json();
  return {
    provider: 'anthropic',
    model: data.model,
    content: data.content?.[0]?.text || '',
    usage: {
      prompt_tokens: data.usage?.input_tokens || 0,
      completion_tokens: data.usage?.output_tokens || 0,
      total_tokens: (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0),
    },
  };
}

/**
 * Transform Anthropic SSE stream into OpenAI-compatible SSE chunks.
 */
export async function* transformStream(readableStream, model) {
  const reader = readableStream.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  const id = `chatcmpl-${Date.now()}`;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const data = line.slice(6).trim();
        if (data === '[DONE]') {
          yield 'data: [DONE]\n\n';
          return;
        }

        try {
          const event = JSON.parse(data);

          if (event.type === 'content_block_delta' && event.delta?.text) {
            yield `data: ${JSON.stringify({
              id,
              object: 'chat.completion.chunk',
              created: Math.floor(Date.now() / 1000),
              model,
              choices: [{
                index: 0,
                delta: { content: event.delta.text },
                finish_reason: null,
              }],
            })}\n\n`;
          }

          if (event.type === 'message_stop') {
            yield `data: ${JSON.stringify({
              id,
              object: 'chat.completion.chunk',
              created: Math.floor(Date.now() / 1000),
              model,
              choices: [{
                index: 0,
                delta: {},
                finish_reason: 'stop',
              }],
            })}\n\n`;
            yield 'data: [DONE]\n\n';
            return;
          }
        } catch {}
      }
    }
  } finally {
    reader.releaseLock();
  }
}
