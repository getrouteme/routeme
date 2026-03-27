# BYOK Model Hierarchy — Rankings by Specialty

> Last updated: 2026-02-27
> Sources: Chatbot Arena (LMSYS), provider benchmarks, SWE-bench, HumanEval, MATH, MMLU, community consensus
> Pricing: per 1M tokens (input/output) — check provider pages for latest

---

## Pricing Reference (verified via OpenRouter, Feb 2026)

| Model | Provider | Input/1M | Output/1M | Free Tier | Context | Notes |
|-------|----------|----------|-----------|-----------|---------|-------|
| **Claude Opus 4.6** | Anthropic | $5.00 | $25.00 | — | 1M | Strongest for coding + long workflows |
| **Claude Sonnet 4.6** | Anthropic | $3.00 | $15.00 | — | 1M | Frontier coding/agents, latest Sonnet |
| **Claude Sonnet 4.5** | Anthropic | $3.00 | $15.00 | — | 1M | Previous gen, still excellent |
| **Claude Haiku 3.5** | Anthropic | $0.80 | $4.00 | — | 200K | Fast + cheap |
| **Gemini 3 Flash Preview** | Google | $0.50 | $3.00 | — | 1.05M | Near-Pro reasoning, fast, #1 ranked categories |
| **Gemini 2.0 Flash** | Google | $0.10 | $0.40 | ✅ 1500 req/day | 1M | Best free option |
| **GPT-4o** | OpenAI | $2.50 | $10.00 | — | 128K | Flagship multimodal |
| **GPT-4o-mini** | OpenAI | $0.15 | $0.60 | — | 128K | Best value mid-tier |
| **GPT-4.1** | OpenAI | $2.00 | $8.00 | — | 1M | Latest flagship |
| **GPT-4.1-nano** | OpenAI | $0.10 | $0.40 | — | 1M | Ultra-cheap |
| **o3 / o4-mini** | OpenAI | $1.10-10 | $4.40-40 | — | 200K | Reasoning models |
| **Grok 4.1 Fast** | xAI | $0.20 | $0.50 | — | 2M | Great agentic + tool calling, huge context |
| **DeepSeek V3.2** | DeepSeek | $0.25 | $0.40 | — | 164K | GPT-5 class reasoning, IMO gold medal |
| **MiniMax M2.5** | MiniMax | $0.295 | $1.20 | — | 197K | SWE-bench 80.2%, strong coder |
| **GLM-5** | Z.ai | $0.95 | $2.55 | — | 205K | Complex systems + agent workflows |
| **Kimi K2.5** | Moonshot | $0.45 | $2.20 | — | 262K | Visual coding + agent swarm |
| **Mistral Large** | Mistral | $2.00 | $6.00 | — | 128K | Strong European languages |
| **Llama 3.3 70B** | Groq | Free | Free | ✅ 30 req/min | 128K | Via Groq, fast inference |
| **Arcee Trinity Large** | Arcee | Free | Free | ✅ | 131K | Open-weight, creative writing, agentic |
| **Qwen3 VL 235B** | Qwen | Free | Free | ✅ | 131K | Multimodal reasoning, free |
| **NVIDIA Nemotron Nano 9B** | NVIDIA | Free | Free | ✅ | 128K | Reasoning + non-reasoning, tiny |

---

## Rankings by Task Type

### 🖥️ Code Generation & Debugging
Best at: writing code, debugging, refactoring, architecture, code review

| Rank | Model | Tier | Why |
|------|-------|------|-----|
| 1 | Claude Sonnet 4 / Opus 4 | Premium | SWE-bench leader, best code reasoning |
| 2 | GPT-4.1 / o3 | Premium | Strong on HumanEval, good debugging |
| 3 | Gemini 2.5 Pro | Premium | Competitive on code, huge context |
| 4 | DeepSeek V3 / R1 | Budget | Surprisingly strong coder for the price |
| 5 | GPT-4o-mini | Budget | Decent for simple code tasks |
| 6 | Llama 3.3 70B (Groq) | Free | Good for boilerplate, simple scripts |
| 7 | Gemini 2.0 Flash | Free | OK for code, not its strength |

**Routing rule:** Code → Claude first. If budget-constrained and task is simple (fix a typo, explain an error), Llama 3.3 via Groq is free and fast.

---

### 📝 Writing & Creative
Best at: essays, stories, emails, copywriting, tone/voice

| Rank | Model | Tier | Why |
|------|-------|------|-----|
| 1 | Claude Sonnet 4 / Opus 4 | Premium | Best prose quality, natural voice |
| 2 | GPT-4o / 4.1 | Premium | Strong creative, good at formats |
| 3 | Gemini 2.5 Pro | Premium | Good but slightly more "robotic" |
| 4 | Mistral Large | Mid | Good multilingual writing |
| 5 | GPT-4o-mini | Budget | Adequate for emails, short copy |
| 6 | Llama 3.3 70B | Free | Serviceable for drafts |
| 7 | Gemini 2.0 Flash | Free | Weakest at creative writing |

**Routing rule:** Serious writing → Claude. Quick emails/short copy → GPT-4o-mini or even Flash.

---

### 🔍 Factual Lookup & Q&A
Best at: trivia, definitions, quick answers, "what is X"

| Rank | Model | Tier | Why |
|------|-------|------|-----|
| 1 | Gemini 2.0 Flash | **Free** | Fast, accurate on facts, free |
| 2 | GPT-4.1-nano | Ultra-cheap | Quick factual answers |
| 3 | GPT-4o-mini | Budget | Good general knowledge |
| 4 | Llama 3.3 70B (Groq) | Free | Fast via Groq, decent knowledge |
| 5 | Any premium model | Premium | Overkill for simple facts |

**Routing rule:** Simple factual → Gemini Flash (free) or Groq Llama. Never waste premium tokens on "what's the capital of France."

---

### 🧮 Math & Reasoning
Best at: proofs, multi-step problems, logic puzzles, calculations

| Rank | Model | Tier | Why |
|------|-------|------|-----|
| 1 | o3 / o4-mini | Premium | Built for reasoning, chain-of-thought |
| 2 | DeepSeek R1 | Budget | Reasoning model at 1/20th the price of o3 |
| 3 | Claude Opus 4 | Premium | Extended thinking excels at math |
| 4 | Gemini 2.5 Pro | Premium | Strong on MATH benchmark |
| 5 | Claude Sonnet 4 | Premium | Good but not reasoning-specialized |
| 6 | GPT-4o | Premium | Decent, not best at hard math |
| 7 | Gemini 2.0 Flash | Free | OK for arithmetic, struggles with proofs |

**Routing rule:** Hard math/proofs → o3 or DeepSeek R1 (budget). Simple arithmetic → literally anything, route to free.

---

### 🌐 Translation & Multilingual
Best at: translation quality, language understanding, multilingual tasks

| Rank | Model | Tier | Why |
|------|-------|------|-----|
| 1 | Gemini 2.5 Pro | Premium | Trained on most languages, best coverage |
| 2 | GPT-4o / 4.1 | Premium | Strong multilingual |
| 3 | Mistral Large | Mid | Excellent European languages |
| 4 | Claude Sonnet 4 | Premium | Good but fewer languages |
| 5 | Gemini 2.0 Flash | Free | Decent translation, free |
| 6 | Llama 3.3 70B | Free | OK for common language pairs |

**Routing rule:** Translation → Gemini (best coverage, Flash is free for common pairs). European languages → Mistral is underrated.

---

### 🖼️ Image/Vision Analysis
Best at: describing images, reading charts/diagrams, visual QA

| Rank | Model | Tier | Why |
|------|-------|------|-----|
| 1 | GPT-4o / 4.1 | Premium | Best vision understanding |
| 2 | Gemini 2.5 Pro | Premium | Close second, great at charts |
| 3 | Claude Sonnet 4 | Premium | Good vision, improving |
| 4 | Gemini 2.0 Flash | Free | Decent vision, free |
| 5 | Llama (via Groq) | Free | No vision support |

**Routing rule:** Image tasks → GPT-4o. Budget → Gemini Flash (free with vision).

---

### 📊 Analysis & Research
Best at: comparing options, deep analysis, summarizing research, strategy

| Rank | Model | Tier | Why |
|------|-------|------|-----|
| 1 | Claude Opus 4 | Premium | Deepest reasoning, best at nuance |
| 2 | Claude Sonnet 4 | Premium | Great analysis at lower cost |
| 3 | o3 | Premium | Strong analytical reasoning |
| 4 | GPT-4.1 | Premium | Good structured analysis |
| 5 | Gemini 2.5 Pro | Premium | Good with huge context windows |
| 6 | DeepSeek R1 | Budget | Solid analysis for the price |
| 7 | GPT-4o-mini | Budget | Adequate for light analysis |

**Routing rule:** Deep analysis → Claude. Quick summaries → GPT-4o-mini or Flash.

---

### 💬 Casual / Chat / Simple Tasks
Best at: greetings, simple questions, chitchat, one-liners

| Rank | Model | Tier | Why |
|------|-------|------|-----|
| 1 | Gemini 2.0 Flash | **Free** | Why pay for "hi"? |
| 2 | Llama 3.3 70B (Groq) | **Free** | Fast, free |
| 3 | GPT-4.1-nano | Ultra-cheap | Pennies |
| 4 | Any model | — | All handle casual fine |

**Routing rule:** Casual → cheapest available. Always.

---

### 📄 Long Context / Document Processing
Best at: processing huge documents, books, codebases

| Rank | Model | Tier | Context Window | Why |
|------|-------|------|----------------|-----|
| 1 | Gemini 1.5/2.5 Pro | Premium | 1M-2M tokens | Largest context, best retention |
| 2 | Claude Sonnet/Opus | Premium | 200K tokens | Good retention within window |
| 3 | GPT-4.1 | Premium | 1M tokens | Large context, newer model |
| 4 | GPT-4o | Premium | 128K tokens | Adequate |
| 5 | Llama 3.3 70B | Free | 128K tokens | OK but quality drops at edges |

**Routing rule:** If prompt + context > 128K tokens → Gemini (only real option at that scale and price). Under 128K → any premium.

---

## Routing Decision Matrix (for classifier)

```
SIMPLE + factual     → Gemini Flash (free) > Groq Llama > GPT-4.1-nano
SIMPLE + casual      → Gemini Flash (free) > Groq Llama > anything
SIMPLE + translation → Gemini Flash (free) > Mistral Small
SIMPLE + math        → Gemini Flash (free) > Groq Llama
SIMPLE + writing     → GPT-4o-mini > Gemini Flash > Groq Llama
SIMPLE + code        → Groq Llama > GPT-4o-mini > Gemini Flash

COMPLEX + code       → Claude Sonnet > GPT-4.1 > Gemini 2.5 Pro
COMPLEX + writing    → Claude Sonnet > GPT-4o > Gemini 2.5 Pro
COMPLEX + math       → o3/o4-mini > DeepSeek R1 > Claude Opus
COMPLEX + analysis   → Claude Sonnet > o3 > GPT-4.1
COMPLEX + translation→ Gemini 2.5 Pro > GPT-4o > Mistral Large
COMPLEX + image      → GPT-4o > Gemini 2.5 Pro > Claude Sonnet
COMPLEX + long_ctx   → Gemini 2.5 Pro > GPT-4.1 > Claude Sonnet
COMPLEX + general    → Claude Sonnet > GPT-4o > Gemini 2.5 Pro
```

## Cost Tiers

| Tier | Cost Range (per 1M output) | Models |
|------|---------------------------|--------|
| **Free** | $0 | Gemini Flash, Groq Llama/Mixtral |
| **Ultra-cheap** | $0.30-0.60 | GPT-4.1-nano, Mistral Small, Gemini Flash Lite |
| **Budget** | $0.60-4.00 | GPT-4o-mini, Haiku 3.5, DeepSeek V3 |
| **Mid** | $4.00-10.00 | GPT-4o, Mistral Large, Gemini 2.5 Pro |
| **Premium** | $10.00-15.00 | Claude Sonnet, GPT-4.1 |
| **Ultra-premium** | $40.00-75.00 | o3, Claude Opus |

## Stack Recommendations by Budget

### Free Only ($0/mo)
- Gemini 2.0 Flash (general, factual, translation)
- Groq Llama 3.3 70B (code, chat, fast responses)
- *Coverage: ~70% of tasks handled well*

### Budget ($0-5/mo API spend)
- Above + GPT-4o-mini (writing, general)
- Above + DeepSeek V3 (code, analysis)
- *Coverage: ~85% of tasks*

### Power User ($5-20/mo)
- Above + Claude Sonnet (code, writing, analysis)
- Above + Gemini 2.5 Pro (long context, translation)
- *Coverage: ~95% of tasks routed optimally*

### No Compromises ($20+/mo)
- All of the above + o3/o4-mini (hard reasoning)
- Claude Opus (deep analysis)
- *Coverage: 100%, always best model for every task*
