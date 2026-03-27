# BYOK API Proxy — Technical Spec

## Problem
Power users who interact with LLMs via APIs, CLI tools, Telegram bots (OpenClaw), or custom apps don't benefit from the Chrome extension. They need the same smart routing without a browser.

## Solution
An API proxy that sits between the user's client and AI providers. Same classifier, same routing logic — just a different interface.

## How It Works

```
User's Client (OpenClaw, curl, custom app)
    ↓ OpenAI-compatible API call
BYOK Proxy (localhost or hosted)
    ↓ classifies prompt
    ↓ picks best model from user's stack
    ↓ forwards to chosen provider
    ↓ streams response back
User's Client
```

### The Key Insight
Use the **OpenAI-compatible API format** as the universal interface. Almost every AI tool already supports it. User just changes their base URL:
- Before: `https://api.anthropic.com/v1/...`
- After: `http://localhost:5766/v1/...` (or `https://proxy.byok.to/v1/...`)

## Architecture

### Proxy Server (Node.js)
```
POST /v1/chat/completions    ← standard OpenAI-compatible endpoint
POST /v1/completions         ← legacy completions
GET  /v1/models              ← returns user's available models

POST /byok/config            ← manage stack, keys, preferences
GET  /byok/stats             ← usage analytics, savings
GET  /byok/health            ← health check
```

### Request Flow
1. Client sends standard chat completion request (model field ignored or set to `byok-auto`)
2. Proxy extracts the last user message
3. Classifier runs (same logic as extension)
4. Picks best model from user's configured stack
5. Translates request to target provider's format (OpenAI → Anthropic, Google, etc.)
6. Forwards request, streams response back in OpenAI format
7. Logs usage locally (model used, tokens, estimated cost, task type)

### Model Field Behavior
- `model: "byok-auto"` → classifier picks the best model (default)
- `model: "byok-simple"` → force route to cheapest model
- `model: "byok-premium"` → force route to best premium model
- `model: "claude-sonnet-4-5"` → passthrough, skip classification
- `model: "gpt-4o"` → passthrough, skip classification

### Provider Adapters
Each provider needs a thin adapter to translate between OpenAI format and their native API:

| Provider | Native Format | Adapter Complexity |
|----------|--------------|-------------------|
| OpenAI / GPT | OpenAI (native) | None — passthrough |
| Anthropic / Claude | Messages API | Medium — role mapping, system prompt handling |
| Google / Gemini | GenerativeAI API | Medium — parts format, safety settings |
| Groq | OpenAI-compatible | None — passthrough |
| Mistral | OpenAI-compatible | None — passthrough |
| OpenRouter | OpenAI-compatible | None — passthrough |

### Streaming
Must support SSE streaming (`stream: true`). Non-negotiable — every serious AI tool uses streaming.

Response format stays OpenAI-compatible regardless of which provider actually served the response. The `model` field in the response reflects the actual model used.

## Deployment Modes

### 1. Local (primary for power users)
- Runs on user's machine or VPS
- Keys stored in local config file (encrypted at rest)
- Zero network hops for classification
- `npx byok-proxy start` or Docker container

### 2. Hosted (convenience tier)
- Runs on our infrastructure
- Keys encrypted client-side before storage (Web Crypto AES-256-GCM)
- Server decrypts keys in memory only during request forwarding
- Trade-off: convenience vs trust. We see the keys in memory during requests.
- Optional: bring-your-own-server deployment script

## Key Storage (Local Mode)

```json
// ~/.byok/config.json (encrypted at rest)
{
  "keys": {
    "anthropic": "sk-ant-...",
    "openai": "sk-...",
    "google": "AIza...",
    "groq": "gsk_..."
  },
  "stack": [
    {"provider": "anthropic", "model": "claude-sonnet-4-5", "tier": "premium", "daily_limit": null},
    {"provider": "groq", "model": "llama-3.3-70b", "tier": "free", "daily_limit": 30},
    {"provider": "google", "model": "gemini-2.0-flash", "tier": "free", "daily_limit": 1500}
  ],
  "preferences": {
    "default_strategy": "cost-optimize",
    "fallback_on_error": true,
    "conservative_routing": true
  }
}
```

## Integration Examples

### OpenClaw (Lu's setup)
In OpenClaw config, change the model endpoint:
```yaml
provider:
  baseUrl: http://localhost:5766/v1
  apiKey: "not-needed-for-local"
  model: "byok-auto"
```
Now every Telegram message gets classified and routed automatically.

### curl
```bash
curl http://localhost:5766/v1/chat/completions \
  -H "Content-Type: application/json" \
  -d '{"model":"byok-auto","messages":[{"role":"user","content":"what is the capital of france"}]}'
# → routed to Gemini Flash (simple/factual)
```

### Python (openai SDK)
```python
from openai import OpenAI
client = OpenAI(base_url="http://localhost:5766/v1", api_key="local")
response = client.chat.completions.create(
    model="byok-auto",
    messages=[{"role": "user", "content": "debug this segfault in my C code..."}]
)
# → routed to Claude (complex/code)
```

## Response Headers (bonus)
Include custom headers so the user knows what happened:
```
X-BYOK-Model: claude-sonnet-4-5
X-BYOK-Provider: anthropic
X-BYOK-Task: code
X-BYOK-Complexity: complex
X-BYOK-Reason: "Code task detected, routed to top-ranked code model"
X-BYOK-Saved: $0.00  (or estimated savings vs always using premium)
```

## Stats & Analytics
Local SQLite database tracks:
- Every request: timestamp, task type, complexity, model chosen, tokens used, estimated cost
- Daily/weekly/monthly summaries
- "Money saved" calculation: (cost if always premium) - (actual cost with routing)
- Exposed via `GET /byok/stats` and the web dashboard

## Web Dashboard Integration
The proxy exposes the same stats API the dashboard reads from. Whether the user uses the extension or the proxy, their analytics merge into one view on the dashboard.

## Build Order
1. **Core proxy** — OpenAI-compatible endpoint, classifier, single provider (Anthropic)
2. **Provider adapters** — add OpenAI, Google, Groq, Mistral
3. **Streaming support** — SSE passthrough with format translation
4. **Config CLI** — `byok config add-key anthropic sk-ant-...`
5. **Stats tracking** — SQLite + `/byok/stats` endpoint
6. **Docker image** — one-liner deployment
7. **Dashboard integration** — shared stats format with extension
8. **Hosted mode** — encrypted key storage, multi-tenant

## Tech Stack
- **Runtime**: Node.js (shares classifier code with extension)
- **HTTP**: Fastify (lightweight, fast, streaming-friendly)
- **DB**: SQLite via better-sqlite3
- **Config**: ~/.byok/config.json (encrypted with machine-derived key)
- **Package**: npm + Docker
- **Port**: 5766 (BYOK on phone keypad: 2965)

## Security Considerations
- Local mode: keys never leave the machine. Same security as having them in env vars.
- Hosted mode: keys decrypted in memory during request only. Logs never contain keys or message content.
- Rate limiting on hosted mode to prevent abuse.
- No telemetry on message content, ever.

## Why This Matters
The extension captures browser users. The proxy captures everyone else:
- CLI power users
- Developers with custom tooling
- Bot operators (Telegram, Discord, Slack)
- CI/CD pipelines that call AI APIs
- Anyone who doesn't want to use a browser

Same product, same classifier, same value prop — different interface.
