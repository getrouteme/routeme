# Chrome Web Store Listing

## Name
RouteMe - Smart AI Router

## Short Description (132 chars max)
Route AI prompts to the right model. Save premium tokens for complex tasks, use free models for simple ones. Zero-knowledge privacy.

## Detailed Description

**Stop burning premium AI tokens on simple questions.**

RouteMe (Bring Your Own Keys) analyzes your prompts in real-time and suggests when a free model can handle the task — saving your Claude Pro, ChatGPT Plus, and other premium subscriptions for the work that actually needs them.

**How it works:**
• Type a prompt on any supported AI site
• RouteMe classifies it locally (nothing leaves your browser)
• If a free model can handle it, you'll see a subtle suggestion badge
• One click redirects you to the free alternative with your prompt pre-filled
• Dismiss any suggestion — RouteMe learns your preferences per session

**Supported AI sites:**
• Claude (claude.ai)
• ChatGPT (chatgpt.com)
• Gemini (gemini.google.com)
• Grok (grok.com)
• Perplexity (perplexity.ai)
• Groq (groq.com)
• DeepSeek (chat.deepseek.com)
• Mistral (chat.mistral.ai)

**Privacy-first architecture:**
• Zero-knowledge — your prompts, keys, and conversations NEVER leave your device
• All classification happens locally in your browser
• No analytics, no telemetry, no server calls
• No account required
• Open source

**Smart classification:**
• Two-pass system: complexity gate + task-type routing
• 95.8% precision on free-eligible classification
• Conservative by default — when uncertain, keeps you on premium
• Detects code, math, analysis, writing, translation, and more
• Handles multi-part queries, follow-ups, and context switches

**Rate limit detection:**
• Detects when you've hit your daily cap
• Offers to migrate your conversation context to a free model
• Queue system with auto-retry for temporary limits

**Savings tracking:**
• See how much money RouteMe has saved you in the popup dashboard
• Daily and cumulative savings history

**Who is this for?**
Power users who pay for multiple AI subscriptions and hit daily caps. If you're spending $20-200/month on AI and still running out of tokens, RouteMe helps you use them smarter.

## Category
Productivity

## Language
English

## Website
https://route.me

## Privacy Policy URL
https://route.me/privacy.html

---

## Permissions Justification

### storage
Stores user preferences, savings history, and session state locally. No data is synced or transmitted.

### tabs
Required to open free model alternatives in new tabs when users accept routing suggestions, and to detect which AI site the user is currently on.

### activeTab
Used to read the current page URL to determine which AI provider the user is on. No page content is read through this permission.

### Host Permissions (claude.ai, chatgpt.com, gemini.google.com, etc.)
Content script injection is required to:
1. Detect user input in the chat interface via MutationObserver
2. Show non-intrusive routing suggestion badges
3. Scrape conversation context (locally only) for context migration
4. Detect rate limit messages in the page DOM
5. Pre-fill prompts on redirect targets

All processing happens locally. No data is transmitted to any server.

---

## CWS Assets Needed

- [ ] 128x128 icon (have)
- [ ] 440x280 small promo tile
- [ ] 1280x800 screenshot(s) — at least 1, ideally 3-5
- [ ] Privacy policy at route.me/privacy.html (have, needs deploy)

## Screenshot Ideas
1. Badge appearing on claude.ai suggesting free alternative
2. Popup showing savings dashboard
3. One-click redirect flow
4. Rate limit detection in action
5. Before/after: premium tokens saved
