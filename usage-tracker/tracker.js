/**
 * BYOK Usage Tracker — Anthropic API passthrough proxy.
 * Forwards all requests to api.anthropic.com, logs token usage to SQLite.
 * 
 * Set ANTHROPIC_BASE_URL=http://localhost:5767 to intercept.
 * Uses port 5767 to avoid conflict with BYOK proxy on 5766.
 */

import http from 'http';
import https from 'https';
import { existsSync, mkdirSync, appendFileSync } from 'fs';
import { join } from 'path';

const PORT = 5767;
const UPSTREAM = 'https://api.anthropic.com';
const DATA_DIR = join(process.env.HOME || '/root', '.byok');
const USAGE_FILE = join(DATA_DIR, 'usage-log.jsonl');

if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });

function logUsage(entry) {
  appendFileSync(USAGE_FILE, JSON.stringify(entry) + '\n');
}

const server = http.createServer(async (req, res) => {
  // Collect request body
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = Buffer.concat(chunks);

  // Forward to Anthropic
  const url = new URL(req.url, UPSTREAM);
  
  const headers = { ...req.headers };
  delete headers.host;
  delete headers['content-length'];
  headers['content-length'] = body.length;

  const options = {
    hostname: url.hostname,
    port: 443,
    path: url.pathname + url.search,
    method: req.method,
    headers,
  };

  const proxyReq = https.request(options, (proxyRes) => {
    const respChunks = [];
    proxyRes.on('data', (chunk) => {
      respChunks.push(chunk);
      // Stream through to client
      res.write(chunk);
    });

    proxyRes.on('end', () => {
      res.end();

      // Parse response for usage data (only for messages endpoint)
      if (req.url.includes('/v1/messages') && req.method === 'POST') {
        try {
          const respBody = Buffer.concat(respChunks).toString();
          
          // Handle streaming (SSE) — look for usage in the final event
          let usage = null;
          let model = null;
          
          if (proxyRes.headers['content-type']?.includes('text/event-stream')) {
            // SSE: find message_delta and message_start events
            const lines = respBody.split('\n');
            for (const line of lines) {
              if (!line.startsWith('data: ')) continue;
              try {
                const event = JSON.parse(line.slice(6));
                if (event.type === 'message_start' && event.message) {
                  model = event.message.model;
                  if (event.message.usage) {
                    usage = { ...event.message.usage };
                  }
                }
                if (event.type === 'message_delta' && event.usage) {
                  usage = { ...usage, ...event.usage };
                }
              } catch {}
            }
          } else {
            // Non-streaming JSON response
            const data = JSON.parse(respBody);
            usage = data.usage;
            model = data.model;
          }

          if (usage) {
            // Parse request for model info
            let reqModel = model;
            try {
              const reqData = JSON.parse(body.toString());
              reqModel = reqData.model || model;
            } catch {}

            const entry = {
              ts: new Date().toISOString(),
              model: reqModel,
              inputTokens: usage.input_tokens || 0,
              outputTokens: usage.output_tokens || 0,
              cacheRead: usage.cache_read_input_tokens || 0,
              cacheCreation: usage.cache_creation_input_tokens || 0,
              status: proxyRes.statusCode,
            };
            logUsage(entry);
          }

          // Log rate limit headers
          const remaining = proxyRes.headers['anthropic-ratelimit-tokens-remaining'];
          const reset = proxyRes.headers['anthropic-ratelimit-tokens-reset'];
          if (remaining) {
            logUsage({
              ts: new Date().toISOString(),
              type: 'ratelimit',
              tokensRemaining: parseInt(remaining),
              tokensReset: reset,
              requestsRemaining: proxyRes.headers['anthropic-ratelimit-requests-remaining'],
            });
          }
        } catch (e) {
          // Don't crash the proxy over logging errors
        }
      }
    });

    // Forward response headers
    const filteredHeaders = { ...proxyRes.headers };
    res.writeHead(proxyRes.statusCode, filteredHeaders);
  });

  proxyReq.on('error', (err) => {
    res.writeHead(502);
    res.end(JSON.stringify({ error: 'Proxy error', message: err.message }));
    logUsage({ ts: new Date().toISOString(), type: 'error', error: err.message });
  });

  proxyReq.write(body);
  proxyReq.end();
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[BYOK Usage Tracker] Listening on http://127.0.0.1:${PORT}`);
  console.log(`[BYOK Usage Tracker] Logging to ${USAGE_FILE}`);
  console.log(`[BYOK Usage Tracker] Set ANTHROPIC_BASE_URL=http://127.0.0.1:${PORT} to intercept`);
});
