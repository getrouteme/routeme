# AI Router — Project Doc

## Concept
One interface, all free AI models, zero cost. When one model rate-limits you, it silently switches to the next. For people who don't pay for AI subs but want reliable, unlimited-feeling access.

## Value Prop
"All your free AI, one place, no limits."

Free-tier users hit daily caps on ChatGPT, Gemini, etc. after just a few messages. By spreading queries across ALL free models, you effectively 3-5x your free usage. The user never thinks about which model to use or that they've been rate-limited.

## Target User
- People who use free ChatGPT/Gemini but hit limits
- Students, casual users, people who won't pay $20/mo
- Secondary: power users (like Lu) who want to offload simple queries from paid subs

## How It Works
1. User sends a message
2. Router checks which free models still have available quota
3. Sends to the best available model
4. If rate-limited mid-request, falls back to next model
5. Returns response seamlessly

## Context Handling
- **Sticky sessions:** Same model for entire conversation (simplest, solves 90%)
- **Context forwarding:** If model switch mid-convo is needed, pass last N messages as context
- **Conversation reset:** New conversation = can pick any model fresh

## Free Models / APIs Available (as of Feb 2026)
| Model | Provider | Free Tier | Notes |
|-------|----------|-----------|-------|
| Gemini 2.5 Flash | Google | Generous free API | Best free option currently |
| Llama 3.3 70B | Groq | Free with rate limits | Very fast inference |
| Mistral Small/Medium | Mistral | Free API tier | Decent quality |
| Command R+ | Cohere | Free API tier | Good for general tasks |
| GPT-4o-mini | OpenAI | Free tier limited | Lowest quality ceiling |
| HuggingChat models | HuggingFace | Free | Open source models |

**Note:** Need to verify current free tier limits for each and track changes — providers change these frequently.

## Competitive Landscape
| Product | How it differs from us |
|---------|----------------------|
| Poe ($20/mo) | Paid, uses their quotas, not truly free |
| ChatHub (extension) | Side-by-side comparison, no smart routing |
| TypingMind | BYO API keys, developer-focused |
| OpenRouter | API-level, developer-focused, not consumer |
| **Nobody** does limit-aware automatic fallback across free tiers for consumers |

## Architecture (v1)
- Lightweight proxy server (Node.js or Python)
- Host on Lu's VPS initially
- Simple web UI (chat interface)
- Backend tracks rate limit status per model
- Sticky session routing (same model per conversation)
- Fallback logic when limits hit

## Monetization Ideas (future)
- Free tier: routing across free models (core product)
- Paid tier ($5-10/mo): add premium models, priority, no ads
- Referral: affiliate links to paid AI subs for users who want more

## Risks
- Free API tiers can change/disappear anytime
- Rate limit detection can be tricky (not all APIs return clean 429s)
- Quality inconsistency between models (user might notice)
- TOS compliance — need to verify each provider allows proxy/aggregation usage

## MVP Scope
1. Web chat UI
2. 3 free model backends (Gemini Flash, Groq/Llama, Mistral)
3. Sticky sessions (one model per conversation)
4. Automatic fallback on rate limit
5. Basic rate limit tracking per model
6. Deploy on VPS

## Next Steps
- [ ] Sign up for free API keys (Gemini, Groq, Mistral, Cohere)
- [ ] Verify free tier limits and TOS for proxy usage
- [ ] Build proxy server (Node.js)
- [ ] Build minimal chat UI
- [ ] Test rate limit detection + fallback logic
- [ ] Deploy and dogfood it ourselves
