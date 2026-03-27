# BYOK — MVP Technical Spec

## What We're Building
A zero-knowledge AI router that helps power users optimize their paid AI subscriptions by intelligently routing tasks to the best model in their stack.

## How It Works
1. User installs Chrome extension
2. Enters their AI API keys (stored locally, never leaves device)
3. Sets up their "stack profile" (which models they have access to)
4. Extension classifies each query locally (no server call)
5. Routes to optimal model based on task type + model strengths
6. Tracks usage stats locally, syncs anonymized analytics to dashboard

## Architecture

### Chrome Extension (core product)
- Intercepts chat on provider websites (claude.ai, chatgpt.com, gemini.google.com)
- Local classifier: analyzes query metadata (word count, has code, task type)
- Local key storage (chrome.storage.local, encrypted)
- Routes user to the best model for the task
- Tracks usage + savings

### Web Dashboard (Next.js)
- Landing page
- Usage analytics (synced from extension)
- Stack profile management
- Model recommendations ("you're missing a good free model for simple tasks")
- Account/preferences (synced across devices)

### Backend API (Node.js, minimal)
- Auth (accounts for cross-device sync)
- Preference sync
- Anonymous usage analytics
- NOT in the critical path — extension works fully offline

## Classifier (client-side, rule-based v1)

### Task Type Detection
- **Factual/lookup**: "what is", "who is", "when was", "define", "translate"
- **Code**: contains code blocks, mentions languages, "debug", "refactor"
- **Writing/creative**: "write", "draft", "poem", "story", "email"
- **Analysis**: "analyze", "compare", "explain why", "pros and cons"
- **Image**: has image attached
- **Math/logic**: numbers, equations, "calculate", "solve"
- **Simple**: < 80 words + matches factual patterns
- **Complex**: > 200 words OR code OR images OR multi-step

### Model Strength Mapping
| Task Type | Best Model (general) |
|-----------|---------------------|
| Code | Claude > GPT-4o > Gemini |
| Writing | Claude > GPT-4o > Gemini |
| Factual/simple | Gemini Flash > GPT-4o-mini > any free model |
| Image analysis | GPT-4o > Gemini > Claude |
| Math/logic | Claude > GPT-4o > Gemini |
| Translation | Gemini > GPT-4o > Claude |

User preferences override these defaults.

## Stack Profile
On setup, user tells us what they have:
- Which paid subs (Claude Pro, ChatGPT Plus, Gemini Pro, etc.)
- Which free API keys they've set up (Groq, Mistral, etc.)
- We recommend filling gaps: "You don't have a free model for simple tasks — Gemini Flash free tier handles 1,500 requests/day"

## Security
- API keys NEVER leave the user's device
- Stored in chrome.storage.local with encryption
- Extension makes API calls directly to providers
- Our server never sees keys, messages, or conversation content
- Zero-knowledge architecture

## Key Metric
"You saved X premium messages today" — the core value prop users see.

## Tech Stack
- **Extension**: Chrome Manifest V3, vanilla JS or lightweight framework
- **Dashboard**: Next.js + React
- **Backend**: Node.js + Express
- **Database**: SQLite (users, prefs, anonymous usage logs)
- **Hosting**: Lu's VPS
- **Auth**: Simple email/password or magic links

## Build Order
1. Chrome extension with local classifier + routing (core loop)
2. Stack profile setup flow in extension
3. Usage tracking + "savings" counter
4. Web dashboard (landing page + analytics)
5. Backend for account sync
6. Model recommendations engine

## Future Features (post-MVP)
- **Token Top-Up Marketplace** — When users hit their daily subscription cap, offer on-demand API tokens at a lower price than the provider's official "extra usage" rate. We buy API credits in bulk at volume discount, resell at margin. Frictionless: "You hit your cap. Want 10K more tokens for $0.50? [Yes]"
- **Rate Limit Queue System** — When a user hits their usage cap (e.g., Claude's 5-hour window), BYOK intercepts the rate limit error, holds the pending prompt, and auto-resubmits when the cap resets. Context is retained because the prompt fires in the same open conversation tab.
  - **Detection**: Content script monitors for rate limit error banners/messages in the DOM via MutationObserver
  - **Provider-specific rate limit messages (verified Mar 2026):**
    - Claude: "You've reached your usage limit. You can send more messages in [X] hours and [Y] minutes." → parse hours+minutes, exact reset time
    - ChatGPT: "You've reached your usage limit. Please try again later." + "Upgrade to Plus" upsell → NO reset time shown, must estimate or retry
    - Gemini: "You've reached your limit for chats with this model." OR "You can continue this chat at [HH:MM]." → sometimes shows HH:MM reset time; also offers "Continue with Fast" fallback toggle
    - Grok: Unknown — needs testing
  - **Detection regex patterns:**
    ```
    claude:  /you've reached your usage limit.*?in (\d+) hours? and (\d+) minutes?/i
    chatgpt: /you've reached your usage limit/i
    gemini:  /you've reached your (?:usage )?limit.*?(?:at (\d{1,2}:\d{2})|try again later)/i
    ```
  - **Reset time strategy:**
    - Tier A (Claude, Gemini): Parse reset time directly from error message
    - Tier B (ChatGPT, others): No reset time in message. Use hybrid approach:
      1. Track message count + timestamps in chrome.storage.local (best-effort early warning)
      2. Actual rate limit error in DOM is ground truth — triggers queue
      3. Retry with exponential backoff (1min, 2min, 5min, 10min) until success
      4. If tab was closed and reopened, count may be stale — that's OK, the DOM error catches it
  - **Usage tracking (for estimation):** Store `{ modelId, timestamp }` per message seen. ~2KB/day. Clean entries older than 24h. Used for "~5 messages remaining" badge warning, NOT for blocking. Survives tab close via chrome.storage.local.
  - **Storage**: Queued prompt stored in chrome.storage.local; `chrome.alarms` for retry timer
  - **UX**: Badge shows "⏳ 1 queued" — user can cancel, edit, or force-send to a different model
  - **Scope**: Same-conversation only (tab stays open, history intact). No cross-conversation queuing.
  - **Known limitation**: If user sends messages on another device (phone app), our count won't reflect those. DOM error detection handles this gracefully.
- **Context Migration (Compact + Switch)** — When a free-tier user exhausts their cap on a free model mid-conversation, offer to compact the conversation and continue on a different free model from their stack. Complements the queue system — user chooses: wait (queue) or switch (compact).
  - **Target users**: Free-tier users only. NOT for power users on premium models — complex conversations lose too much in compaction, and burning paid tokens to re-establish context defeats the purpose.
  - **Flow**: User hits cap on e.g. GPT Free → BYOK offers: "⏳ Wait for reset" OR "🔄 Continue on Gemini Flash (with context)"
  - **How it works**:
    1. Scrape conversation history from DOM (site-specific selectors for message bubbles)
    2. Use another free API key from user's stack to make compaction call
    3. Smart compaction: summarize older messages, keep last 2-3 verbatim (preserves immediate context)
    4. Prefill destination model with: summary + verbatim recent messages + user's new query
  - **Token cost**: One free API call for compaction (~4K in, ~500 out). Negligible on free tiers.
  - **Prerequisites**: DOM conversation scraper (per-site selectors), at least 2 free models in user's stack, user opt-in (sending conversation to another API must be explicit)
  - **Edge case**: If ALL free models are capped → only queue option remains
  - **Why not for premium users**: Deep coding/analysis sessions compacted from Claude → GPT would lose critical variable names, error traces, architectural decisions. Even if user pays for multiple premium models, the context loss outweighs the convenience.
- Mobile app
- CLI tool
- Full proxy server
- AI-powered classifier (ML, trained on user override data)
- Payment/billing
