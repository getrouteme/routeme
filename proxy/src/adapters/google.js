/**
 * Google Gemini adapter — translates OpenAI format ↔ Gemini GenerativeAI API
 */

import { getKey } from '../lib/config.js';

const BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

/**
 * Convert OpenAI-format messages to Gemini format and call the API.
 */
export async function complete(messages, model, stream = false) {
  const apiKey = getKey('google');
  if (!apiKey) throw new Error('No Google API key configured');

  model = model || 'gemini-2.0-flash';

  // Convert messages to Gemini format
  let systemInstruction = undefined;
  const contents = [];

  for (const msg of messages) {
    if (msg.role === 'system') {
      systemInstruction = { parts: [{ text: msg.content }] };
    } else {
      contents.push({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }],
      });
    }
  }

  const body = { contents };
  if (systemInstruction) body.systemInstruction = systemInstruction;

  const endpoint = stream ? 'streamGenerateContent' : 'generateContent';
  const url = `${BASE_URL}/${model}:${endpoint}?key=${apiKey}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Google API error ${res.status}: ${err}`);
  }

  if (stream) {
    return { stream: res.body, provider: 'google', model };
  }

  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const usage = data.usageMetadata || {};

  return {
    provider: 'google',
    model,
    content: text,
    usage: {
      prompt_tokens: usage.promptTokenCount || 0,
      completion_tokens: usage.candidatesTokenCount || 0,
      total_tokens: usage.totalTokenCount || 0,
    },
  };
}

/**
 * Transform Gemini streaming response into OpenAI-compatible SSE chunks.
 * Gemini streams JSON array chunks, not SSE.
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

      // Gemini streams JSON chunks separated by newlines
      // Try to parse complete JSON objects
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim().replace(/^[\[,\]]/, '').trim();
        if (!trimmed) continue;

        try {
          const chunk = JSON.parse(trimmed);
          const text = chunk.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            yield `data: ${JSON.stringify({
              id,
              object: 'chat.completion.chunk',
              created: Math.floor(Date.now() / 1000),
              model,
              choices: [{
                index: 0,
                delta: { content: text },
                finish_reason: null,
              }],
            })}\n\n`;
          }

          const reason = chunk.candidates?.[0]?.finishReason;
          if (reason === 'STOP') {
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
          }
        } catch {}
      }
    }

    yield 'data: [DONE]\n\n';
  } finally {
    reader.releaseLock();
  }
}
