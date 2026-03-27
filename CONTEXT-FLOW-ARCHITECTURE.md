# Context Flow Architecture — Free User Pingpong Sessions

## The Scenario

A free user works across multiple models as they hit rate limits:

1. User starts on **Gemini Flash** (best free all-rounder)
2. Hits rate limit → compact → continue on **Groq**
3. Hits rate limit on Groq → compact → continue on **GPT-4o Mini**
4. Hits rate limit → Gemini has recovered → return to **Gemini**

## Key Insight: Original Sessions Persist

Browser tabs stay open. Gemini's conversation from step 1 is still there. When the user returns in step 4, we don't need to send the full history — Gemini already has it.

## The Default Free User Chain

Most tasks are general/casual/code (~70%+). The typical fallback order:

| Priority | Model | Strength | Reset Time |
|----------|-------|----------|------------|
| 1 | Gemini Flash | Best free all-rounder, vision | 24h |
| 2 | Groq (Llama) | Fast, good general | 24h |
| 3 | GPT-4o Mini | Solid all-rounder, vision | 3h |
| 4 | DeepSeek | Code + math | 24h |
| 5 | Copilot | General, vision | 24h |
| 6 | Others | Fallbacks | Varies |

GPT-4o Mini resets fastest (3h), so in practice: Gemini → Groq → GPT-4o Mini → by the time they exhaust Mini, it may already be resetting.

## Context Per Hop

### Hop 1: Model A → Model B (first migration)
- **Full compact** of A's conversation
- B gets: compacted context + user's new prompt
- This is the standard flow, works today

### Hop 2: Model B → Model C (chain migration)
- Compact only B's **NEW messages** (after the migration point)
- C gets: "Previously discussed on [A]: [original compact]. Then on [B]: [new stuff from B]"
- The payload should be smaller, not bigger

### Hop 3: Model C → back to Model A (return trip)
- A still has the original conversation in its tab
- Only need: delta from B + C
- Ideal: focus the original tab, paste bridge summary
- Fallback: open new tab with full chain context (if original tab was closed)

## Key Rule: Each Hop Only Carries What's New

The compaction payload gets **smaller** with each hop, not bigger. We never re-compact context a model already has.

## Implementation

### Migration Chain Tracking
```js
// chrome.storage.local
byok_migration_chain: {
  active: true,
  hops: [
    { modelId: 'gemini-flash', tabId: 123, startedAt: ts, messageCount: 12 },
    { modelId: 'groq', tabId: 456, startedAt: ts, migratedFrom: 'gemini-flash', newMessages: 8 },
    { modelId: 'gpt4o-mini', tabId: 789, startedAt: ts, migratedFrom: 'groq', newMessages: 5 },
  ]
}
```

### Decision Logic on Migration
1. Check chain — has user been on the target model before?
2. **YES (returning):** Check if original tab is still open
   - Tab open: focus it, paste only delta bridge
   - Tab closed: open new session with full chain context
3. **NO (new model):** Compact only current model's new messages, prepend chain summary

### Delta Bridge Format
When returning to a model that already has context:
```
"While you were rate-limited, I continued working with [Model B] and [Model C]. 
Here's what we covered:
- [B]: [summary of new discussion on B]
- [C]: [summary of new discussion on C]

My current question: [user's prompt]"
```

## How Often Will This Happen?

- **1 hop** (A→B): Very common for heavy free users
- **2 hops** (A→B→C): Occasional  
- **3+ hops**: Rare — by this point earlier models are usually recovering
- Most users will bounce between 2-3 models max before resets kick in

## Shipping Plan

- **V1 (CWS launch):** Full compaction every hop. Simple, works, no chain awareness.
- **V2:** Migration chain tracking + delta-only compaction on returns + tab awareness.
