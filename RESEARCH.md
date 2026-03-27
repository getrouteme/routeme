# AI Router — Research & Feasibility Analysis

**Date:** February 27, 2026
**Status:** Pre-development research
**Author:** Lu's AI assistant

---

## TABLE OF CONTENTS
1. [The Session Problem (Make or Break)](#1-the-session-problem)
2. [Free Tier API Limits — Real Numbers](#2-free-tier-api-limits)
3. [Target Audience Analysis](#3-target-audience)
4. [Context Handling Solutions](#4-context-handling)
5. [Feature Set Design](#5-feature-set)
6. [Architecture & Technical Plan](#6-architecture)
7. [Monetization](#7-monetization)
8. [Risks & Mitigations](#8-risks)
9. [Competitive Landscape Deep Dive](#9-competition)
10. [Roadmap](#10-roadmap)

---

## 1. THE SESSION PROBLEM

**This is the single biggest question. If we can't solve it, the project is dead.**

### The Problem
If we sign up for one Gemini API key, one Groq key, one Mistral key — those free tier limits are shared across ALL our users. 100 users sending 10 messages each = 1,000 messages against OUR single key. Free tiers typically allow 15-60 requests/minute and a few hundred to a few thousand per day. We'd blow through limits in hours.

### Possible Solutions

#### Option A: Users Bring Their Own Keys (BYOK)
Each user signs up for their own free API accounts (Gemini, Groq, etc.) and enters their API keys into our app. We just route between THEIR keys.

**Pros:**
- Completely solves the scaling problem
- Each user gets their own full free tier allocation
- No cost to us for inference
- No TOS issues — users are using their own accounts

**Cons:**
- MASSIVE friction for free-tier casual users. You're asking non-technical people to go to 4-5 different sites, create accounts, generate API keys, and paste them in. That's the opposite of "simple."
- This is basically what TypingMind already does
- Our target audience (non-paying, casual users) will NOT do this

**Verdict:** Works for power users (Feature 2 — paid user routing). Does NOT work for the free casual user pitch.

#### Option B: OAuth / "Sign in with Google" → Access Their Free Tiers
Some providers (like Google/Gemini) tie free API access to a Google account. If users sign into our app via Google OAuth, we could theoretically use their Gemini quota on their behalf.

**Pros:**
- Lower friction than manual API keys
- Per-user quota naturally

**Cons:**
- Google's Gemini API free tier requires a project + API key in Google Cloud Console. OAuth alone doesn't grant API access.
- OpenAI doesn't offer OAuth-based API access at all
- This doesn't work for most providers. The free WEB interface (chatgpt.com) is separate from the free API tier. They are different products with different auth.
- Potential TOS violation depending on implementation

**Verdict:** Doesn't work with current provider setups. The web UI free tier ≠ API free tier for most providers.

#### Option C: Pooled Keys with Rate Limit Management
We create multiple API accounts and pool them. When one key hits its limit, rotate to the next. Essentially a key pool.

**Pros:**
- Transparent to users — they just chat
- We control the experience

**Cons:**
- Creating multiple accounts to circumvent rate limits violates every provider's TOS
- Accounts will get banned
- Not scalable or sustainable
- Legally and ethically questionable

**Verdict:** Hard no. This is the "fake accounts" approach and will get shut down.

#### Option D: Browser Automation / Web UI Proxy
Instead of using APIs, automate the actual free web interfaces (chatgpt.com, gemini.google.com) on behalf of users.

**Pros:**
- Uses the actual generous free web tier (ChatGPT free web is much more generous than free API)

**Cons:**
- Violates TOS for every provider
- Technically fragile (UI changes break everything)
- CAPTCHAs, anti-bot measures
- Requires browser sessions per user (expensive infra)
- This is what services like "GPT-4 Free" scam sites do. They get shut down constantly.

**Verdict:** Hard no. Fragile, unethical, unsustainable.

#### Option E: Self-Hosted Open Source Models
Run open source models (Llama 3.3, Mistral, Phi, Qwen) on our own hardware. No API keys, no TOS issues, unlimited usage.

**Pros:**
- Completely under our control
- No per-user session problem — we own the infra
- No TOS risk
- True unlimited usage for all users
- Privacy selling point ("your data never leaves our servers")

**Cons:**
- Requires GPU servers. A decent Llama 3.3 70B setup needs at least an A100 or equivalent ($1-2/hr on cloud, ~$1,500-2,000/mo)
- Smaller models (7B-13B) can run on cheaper hardware but quality drops significantly
- Lu's VPS can NOT run these — needs GPU
- Upfront cost is real

**Verdict:** This is the REAL solution if the project gets traction. Not viable for MVP due to cost, but it's the endgame architecture. Could start with quantized smaller models on cheaper GPU instances.

#### Option F: Hybrid — BYOK for Power Users + Free Hosted for Casual (with limits)
- Power users (Feature 2): BYOK, they paste their own API keys
- Casual users (Feature 1): We provide limited free access via our own keys/hosted models, with a daily cap per user
- Revenue from paid tier subsidizes the free inference costs

**Pros:**
- Solves the chicken-and-egg problem
- Free tier is genuinely free but capped (say 20 messages/day via our keys)
- Users who want more either BYOK or pay us $5/mo
- Sustainable economics

**Cons:**
- Free tier is limited, which undercuts the "unlimited" pitch
- Still costs us money for free tier inference
- Need to manage our own API costs carefully

**Verdict:** Most realistic approach. This is how most freemium AI products actually work.

### SESSION PROBLEM — BOTTOM LINE

**The "aggregate all free tiers into unlimited AI" pitch has a fundamental problem: free API tiers are per-account, and you can't magically multiply them across users without either (a) making users bring their own keys or (b) paying for inference yourself.**

The honest product is closer to:
- **Free users:** Get a limited but generous free tier powered by our hosted models or pooled API budget, with smart fallback
- **Power users:** BYOK + smart routing across their own paid/free accounts
- **Paying users ($5-10/mo):** Higher limits, premium models, priority

This is still a good product. It's just not "unlimited free AI" — it's "the smartest way to use AI without overpaying."

---

## 2. FREE TIER API LIMITS — REAL NUMBERS

### As of February 2026 (these change frequently)

| Provider | Model | Free Tier Limits | Quality |
|----------|-------|-----------------|---------|
| **Google Gemini** | 2.5 Flash | 15 RPM, 1M tokens/min, 1,500 req/day | Very good |
| **Google Gemini** | 2.5 Pro | 2 RPM, 32K tokens/min, 50 req/day | Excellent |
| **Groq** | Llama 3.3 70B | 30 RPM, 15K tokens/min | Good |
| **Groq** | Mixtral 8x7B | 30 RPM, 15K tokens/min | Decent |
| **Mistral** | Mistral Small | Free tier available, limits vary | Decent |
| **Cohere** | Command R+ | 10 RPM, 1,000 req/month | Good |
| **OpenAI** | GPT-4o-mini | Very limited free API credits (expire) | Decent |
| **HuggingFace** | Various open models | Rate limited, free inference API | Varies |
| **Anthropic** | None | No free API tier | N/A |

### Key Takeaways:
- **Gemini Flash is the MVP of free tiers.** 1,500 requests/day is extremely generous for a single user.
- **Groq is fast but limits are per-minute, not per-day.** Good for burst usage.
- **OpenAI's free tier is basically nonexistent** for API usage. The free web UI is separate.
- **Cohere's 1,000/month is too low** to be a primary model.

### Per-User Math (if we're paying):
For ONE user doing 50 messages/day using cheap models:
- Gemini Flash: ~$0.01-0.03/day (practically free at their pricing)
- Groq Llama: Free within limits
- Mistral Small: ~$0.01-0.02/day

So hosting costs per active user could be as low as **$1-3/month** if we're smart about routing. That's manageable if even 10-20% of users convert to a paid tier.

---

## 3. TARGET AUDIENCE

### The Critical Question: Do Free Users Even Hit Limits?

**Data points:**
- ChatGPT free tier (web): ~10-15 GPT-4o messages per few hours, then falls back to 4o-mini (unlimited but worse)
- Most casual users ask 2-5 questions per session, maybe 1-2 sessions per day
- That's 5-10 messages/day — most free users probably DON'T hit limits with a single provider

**So who DOES hit limits?**
- Students doing homework/research (heavy burst usage)
- People using AI for work but whose employer won't pay for it
- Content creators using AI for brainstorming/writing
- Developers who use AI for coding help but don't want to pay
- People in developing countries where $20/mo is significant

**Market size estimate:**
- ChatGPT has ~200M+ monthly users
- ~95% are on free tier
- Maybe 10-20% of free users hit limits regularly
- That's 20-40M potential users globally who feel the pain

### Revised Target Audiences

**Audience 1: "Frustrated Free Users" (Feature 1)**
- People who HAVE hit ChatGPT limits and been annoyed
- Students, freelancers, casual power users
- They don't want to pay $20/mo but want more than free gives them
- **Value prop:** More free AI usage than any single provider, seamless experience

**Audience 2: "Paid AI Power Users" (Feature 2)**
- People like Lu — paying $20-100/mo for AI
- Hit daily/weekly caps on paid plans
- Use AI for real work
- **Value prop:** Smart routing to stay under limits, use cheap models for simple tasks, extend your paid subscription further

**Audience 3: "AI Curious / Comparison Shoppers" (Feature 3 — see below)**
- People who want to try different AI models without signing up for each one
- Don't know which AI is best for them
- **Value prop:** Try all the top AIs in one place, see which you like best

### Honest Assessment
Audience 2 (power users) is smaller but has real purchasing intent. Audience 1 (free users) is larger but harder to monetize. Audience 3 is a nice marketing angle.

**The biggest market might actually be international users** where $20/mo for ChatGPT Plus is a significant expense but free tier limits are painful. India, Brazil, Southeast Asia, Africa — massive AI interest, low willingness to pay Western prices.

---

## 4. CONTEXT HANDLING

### The Problem
If User starts a conversation on Gemini, asks a follow-up, and Gemini is now rate-limited — the next model (Groq/Llama) has no idea what was discussed.

### Solutions Ranked by Complexity

#### 1. Sticky Sessions (Simplest — MVP)
- Assign one model per conversation
- User starts new chat → pick best available model
- Stay on that model for the whole conversation
- Only switch models between conversations

**Pros:** Zero context loss, dead simple
**Cons:** If your model gets rate-limited mid-conversation, you're stuck waiting
**Mitigation:** Pick models with generous per-conversation limits (Gemini Flash: 15 RPM is plenty for a single conversation)

#### 2. Context Forwarding
- When switching models mid-conversation, send the last N messages (3-5) as context to the new model
- Format: "Here's the conversation so far: [messages]. Continue from here."

**Pros:** Seamless model switching
**Cons:** Uses extra tokens (but on free tiers, token limits are usually generous). Response quality may differ. New model might not maintain exact same tone/approach.

#### 3. Summary Handoff
- When switching models, generate a 2-3 sentence summary of the conversation and pass it to the new model
- Less token-heavy than full context forwarding

**Pros:** Compact, efficient
**Cons:** Loses nuance, summary generation itself costs tokens

#### 4. Full Context Window
- Store entire conversation history per user
- Pass full history to any model when switching
- Most providers' free tiers have large context windows (128K+ tokens)

**Pros:** Best continuity
**Cons:** Token-heavy for long conversations, some free tiers have token-per-minute limits

### Recommendation
**MVP: Sticky sessions.** It's simple, works, and avoids the problem entirely. Add context forwarding in v2 if users actually request mid-conversation model switching.

---

## 5. FEATURE SET

### Feature 1: Free AI Aggregator ("FreeAI Mode")
**For:** Non-paying users who want more free AI usage

- One chat interface
- We pick the best available free model automatically
- Sticky sessions per conversation
- Rate limit detection + automatic fallback between conversations
- User sees which model they're talking to (transparency)
- Daily cap per user on our dime (e.g., 30-50 messages/day free)

### Feature 2: Smart Router ("ProRouter Mode")
**For:** Paid AI subscribers who want to optimize usage

- User inputs their API keys / subscriptions (Claude, GPT-4, Gemini, etc.)
- Task classifier determines complexity:
  - Simple (definitions, translations, quick lookups) → cheapest model
  - Medium (writing, summarizing, general coding) → mid-tier model
  - Complex (deep analysis, architecture, long reasoning) → premium model
- User can override ("always use Claude for code")
- Usage dashboard: "You saved X messages on your Claude cap today"
- Tracks remaining quota per provider

**Classifier approach (rule-based v1):**
```
SIMPLE if:
  - Query < 50 words AND
  - No code blocks AND
  - No file attachments AND
  - Matches patterns: "what is", "define", "translate", "convert", "how do you spell", "when was", "who is"

COMPLEX if:
  - Query > 200 words OR
  - Contains code blocks OR
  - Contains file/image attachments OR
  - Matches patterns: "analyze", "compare", "build", "debug", "design", "explain why", "write a [long thing]"

MEDIUM: everything else
```

### Feature 3: Model Comparison ("Arena Mode")
**For:** AI curious users + marketing hook

- Send one prompt, see responses from 2-3 models side-by-side
- Vote for which response you prefer
- Leaderboard of models by category
- Great for content marketing / virality
- Similar to LMSYS Chatbot Arena but consumer-friendly

### Feature 4: Conversation Sync & Export
- All conversations saved in one place regardless of which model answered
- Export to markdown, PDF
- Search across all conversations
- "Your AI memory" — unified history across all models

### Feature 5: Custom Routing Rules
- "Always use GPT-4 for emails"
- "Use Gemini for coding"
- "Use the cheapest model for translations"
- User-defined rules that override the auto-classifier
- Learns from user corrections over time

### Feature 6: Usage Analytics Dashboard
- How many messages per day/week/month
- Token usage breakdown by model
- Money saved vs. using only paid models
- "You used 47 free messages today that would have cost $X on ChatGPT Plus"

---

## 6. ARCHITECTURE

### Tech Stack (v1 MVP)

```
┌─────────────────────────────────────┐
│         Web UI (React/Next.js)       │
│  Chat interface + Settings + Dashboard│
└─────────────┬───────────────────────┘
              │ WebSocket / REST
              ▼
┌─────────────────────────────────────┐
│        Router Server (Node.js)       │
│                                      │
│  ┌──────────┐  ┌──────────────────┐  │
│  │ Classifier│  │ Rate Limit Tracker│ │
│  │ (rule-    │  │ (per-model,      │ │
│  │  based)   │  │  per-user quotas)│ │
│  └──────────┘  └──────────────────┘  │
│                                      │
│  ┌──────────────────────────────────┐│
│  │     Model Adapter Layer          ││
│  │  Gemini | Groq | Mistral | BYOK ││
│  └──────────────────────────────────┘│
└─────────────────────────────────────┘
              │
              ▼
┌─────────────────────────────────────┐
│          Database (SQLite/Postgres)   │
│  Users, conversations, usage stats,  │
│  API keys (encrypted), rate limits   │
└─────────────────────────────────────┘
```

### Key Components

**Router Server:**
- Receives user message
- Checks classifier → determines complexity
- Checks rate limit tracker → which models are available
- Picks best model → forwards request
- Streams response back to user
- Logs usage

**Rate Limit Tracker:**
- Tracks requests per model per time window
- Pre-emptive limiting (don't send if we know we'll get 429'd)
- Resets on provider schedules (per-minute, per-day)
- For BYOK: tracks each user's keys separately

**Model Adapter Layer:**
- Unified interface: `sendMessage(model, messages, options) → stream`
- Handles auth, formatting differences between providers
- Each provider has slightly different API format — adapter normalizes

**Database:**
- User accounts (email, auth)
- Conversations + messages (with model attribution)
- API keys per user (encrypted at rest)
- Usage logs for analytics
- Rate limit state

### Hosting (MVP)
- Lu's VPS for the router server and web UI
- No GPU needed for v1 (using external APIs)
- SQLite for database (upgrade to Postgres later)
- Cloudflare Pages or same VPS for frontend

### Estimated MVP Build Time
- Router server + 3 model adapters: 2-3 days
- Basic web chat UI: 1-2 days
- Rate limit tracking: 1 day
- User auth + key storage: 1 day
- Basic classifier: half day
- Testing + deployment: 1 day
- **Total: ~7-10 days of focused work**

---

## 7. MONETIZATION

### Free Tier (loss leader / growth)
- 30-50 messages/day via our API keys
- Access to 2-3 free models
- Basic chat UI
- Ads or branding ("Powered by [App Name]")

### Pro Tier ($5-8/mo)
- Unlimited messages (BYOK required for premium models)
- Smart routing / classifier
- All models including BYOK
- Usage analytics dashboard
- No ads
- Conversation export
- Custom routing rules

### Team Tier ($15-20/mo per seat — future)
- Shared API key pool
- Admin dashboard
- Usage controls per team member

### Revenue Math
- 1,000 free users × $0 = $0 revenue, ~$500-1,000/mo API costs
- 100 Pro users × $7/mo = $700/mo (covers free tier costs + profit)
- Need ~10% free→paid conversion (industry standard is 2-5%, but our free tier is limited enough to push upgrades)

### PRIMARY: Referral / Education Funnel (Lu's model — best alignment)
The app genuinely helps free users by aggregating all free AI. But it also EDUCATES them on WHY free has limits — context windows, rate limits, quality ceilings. When they're ready to pay, referral links are right there.

- App transparently shows limitations as they hit them: "Response cut short — Gemini free has 32K context. Claude Pro handles 200K."
- "Upgrade" buttons with referral codes to each provider
- AI providers pay $5-20 per conversion
- Win-win-win: user gets educated, provider gets customer, we get referral fee
- At 5% monthly conversion rate with 10K users = $2,500-10,000/mo
- Zero adversarial paywalls — the limits are the providers' limits, not ours
- This is a CUSTOMER ACQUISITION CHANNEL for AI providers, not a competitor

---

## 8. RISKS & MITIGATIONS

| Risk | Severity | Mitigation |
|------|----------|------------|
| Free API tiers get reduced/removed | HIGH | Diversify across many providers. Have self-hosted fallback plan. Build BYOK as primary long-term model. |
| TOS violation claims from providers | MEDIUM | BYOK model is safe. For our own keys, we're just a regular API user. Don't do anything sketchy (no account pooling, no web scraping). |
| Quality inconsistency between models | MEDIUM | Be transparent about which model is responding. Let users set preferences. Sticky sessions reduce mid-convo switches. |
| Users don't want to create accounts / enter keys | HIGH (for BYOK) | Make free tier work without any setup. BYOK is optional upgrade. OAuth where possible. |
| Bigger player builds this | MEDIUM | Move fast, build community, focus on UX. OpenRouter could add consumer UI. Google could aggregate their own models. First-mover advantage matters. |
| Free users never convert to paid | HIGH | Keep free tier limited enough to create upgrade pressure. Focus on power user features that justify payment. |
| Privacy concerns (we see all conversations) | MEDIUM | Clear privacy policy. Option for local-only mode. Don't train on user data. End-to-end encryption for BYOK. |

---

## 9. COMPETITIVE LANDSCAPE DEEP DIVE

### Direct Competitors

**Poe (by Quora) — poe.com**
- Multi-model chat ($20/mo or limited free)
- Has GPT-4, Claude, Gemini, Llama, custom bots
- Uses THEIR API quotas, not user's
- No smart routing — user manually picks model
- **Gap we fill:** Smart auto-routing, BYOK, focused on cost optimization

**OpenRouter — openrouter.ai**
- API-level model router
- Developer-focused, no consumer UI
- Pay-per-token across 100+ models
- **Gap we fill:** Consumer-friendly UI, free tier, not developer-only

**TypingMind — typingmind.com**
- Beautiful chat UI, BYOK
- One-time purchase ($39-79)
- No smart routing, manual model selection
- **Gap we fill:** Auto-routing, free tier, rate limit awareness

**ChatHub — Chrome extension**
- Side-by-side model comparison
- BYOK
- No routing, no intelligence
- **Gap we fill:** Smart routing, standalone app, not just a Chrome extension

**ChatGate, MixerBox, AI Chat Aggregators**
- Various small apps that aggregate AI chatbots
- Most are wrappers around web UIs (fragile, TOS-violating)
- Low quality, ad-heavy
- **Gap we fill:** Legitimate API-based approach, better UX, actual routing intelligence

### Indirect Competitors
- **ChatGPT free tier** — good enough for most casual users
- **Google Gemini free** — increasingly capable
- **Microsoft Copilot free** — built into Windows/Edge
- These are "good enough" for most people, which is the real competition

### Our Unique Position
Nobody combines:
1. Consumer-friendly UI +
2. Legitimate API-based multi-model access +
3. Intelligent auto-routing based on task complexity +
4. Rate limit-aware fallback +
5. BYOK for power users +
6. Usage analytics showing money saved

---

## 10. ROADMAP

### Phase 1: MVP (Week 1-2)
- [ ] Set up free API keys (Gemini, Groq, Mistral)
- [ ] Build Node.js router server with 3 model adapters
- [ ] Build minimal React chat UI
- [ ] Implement sticky sessions
- [ ] Implement basic rate limit detection + fallback
- [ ] Deploy on VPS
- [ ] Dogfood it ourselves

### Phase 2: Core Features (Week 3-4)
- [ ] User accounts + auth
- [ ] BYOK (enter your own API keys)
- [ ] Task classifier (rule-based)
- [ ] Usage analytics dashboard
- [ ] Conversation history + search

### Phase 3: Polish & Launch (Week 5-6)
- [ ] Model comparison / Arena mode
- [ ] Custom routing rules
- [ ] Mobile-responsive design
- [ ] Landing page
- [ ] Post to Product Hunt, Reddit, Hacker News
- [ ] Collect feedback

### Phase 4: Monetization (Week 7-8)
- [ ] Stripe integration for Pro tier
- [ ] Affiliate links for AI subscriptions
- [ ] Ad integration for free tier (tasteful)

### Phase 5: Scale (Month 3+)
- [ ] Self-hosted open source model option (GPU instance)
- [ ] Browser extension version
- [ ] Mobile app
- [ ] Team features
- [ ] API for developers who want to use our router

---

## FINAL HONEST ASSESSMENT

### What's strong:
- The BYOK + smart routing for power users (Feature 2) is genuinely useful and has no clean competitor
- The "one interface for all AI" UX is a real pain point
- Usage analytics / "money saved" is a great retention hook
- MVP is buildable in 1-2 weeks

### What's shaky:
- The "unlimited free AI" pitch doesn't hold up under scrutiny — you can't multiply free tiers across users without paying for inference yourself
- Free casual users may not need this badly enough to create an account
- The real product is more like "the smart way to manage your AI usage" than "free unlimited AI"

### What I'd actually build:
**Start with Feature 2 (ProRouter for power users).** It's the clearest value prop, easiest to build (BYOK means no inference costs), and targets users who actually pay for things. Add a limited free tier (Feature 1) as a growth funnel. The classifier + rate-limit-aware routing + usage dashboard is a genuinely novel combination.

**Name ideas to brainstorm:**
- RouterAI
- ModelMux
- AnyModel
- AI Switch
- Omni.ai
- UnifyAI

**The $5-8/mo price point for Pro is the sweet spot** — cheap enough that power users don't think twice, expensive enough to build a real business at scale.
