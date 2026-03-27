# Classification Architecture — Data-Driven Redesign

**Date:** 2026-03-03  
**Based on:** 12,193 real user prompts from WildChat + OASST2

## What the Data Reveals

### The Distribution Problem
- Classifier marks **72% as simple** — real rate is probably **45-50%**
- 1,204 prompts with generative verbs (write/create/build/code) incorrectly classified as simple
- Only 6 prompts incorrectly classified as complex
- **The classifier's default leans simple. It should lean complex.**

### Pattern Analysis (12,193 real prompts)
| Pattern | % Classified Simple | Reality |
|---------|-------------------|---------|
| "write..." prompts (998) | 62% simple | Most are complex (blog posts, code, stories, essays) |
| "create/make/build..." (499) | 56% simple | Most are complex (apps, designs, systems) |
| "what/who/when/where..." (1,056) | 90% simple | Mostly correct — these ARE simple |
| "how..." (650) | 86% simple | Mostly correct — simple how-to questions |
| "explain..." (183) | 90% simple | Depends on depth, but usually simple answer is fine |
| code-related keywords (546) | 43% simple | Should be ~10% simple |
| "list/give/suggest..." (441) | 65% simple | Depends — "list 5 capitals" is simple, "list all edge cases in my auth system" is complex |

### The Key Insight
**Questions are simple. Imperatives are complex.**

- "What is recursion?" → simple (any model can answer this)
- "Write a recursive fibonacci with memoization" → complex (needs code-capable model)
- "How does Docker work?" → simple (factual explanation)
- "Build a Docker deployment pipeline" → complex (needs to generate substantial output)

The word count and verb type predict complexity better than any keyword matching.

## Architecture Recommendation: Two-Pass with Flipped Default

### Why not pure binary?
Lu's point is correct: users with multiple paid subscriptions need task-type routing. "Write code" should go to Sonnet, "solve this integral" should go to DeepSeek. Binary loses this.

### Why not 9 categories?
44% accuracy. Categories bleed into each other. "General" is a meaningless catch-all (27.8% of prompts).

### The answer: Two-pass system

```
PASS 1: Complexity Gate (binary — high stakes)
  Purpose: "Can this go to a free model?"
  Default: COMPLEX (conservative)
  
  Mark SIMPLE only if ALL of:
    ✓ Starts with question word (what/who/when/where/how/is/are/do/does)
      OR is a greeting/acknowledgment
      OR is a simple math expression  
      OR is a translation request
    ✓ No generative verbs (write/create/build/generate/develop/design/
      compose/draft/code/implement/make/produce + substantial object)
    ✓ No code syntax detected
    ✓ Word count ≤ 30
    ✓ Not multi-part
    ✓ No complex keywords (in-depth, step by step, analyze, compare)
  
  If ANY check fails → COMPLEX

PASS 2: Task Type (routing hint — lower stakes)
  Purpose: "Which model is best for this?"
  Runs on ALL prompts regardless of complexity
  Categories: code, math, writing, analysis, translation, factual, casual
  
  Used to select model WITHIN the tier:
    - SIMPLE + factual → cheapest model
    - SIMPLE + math → math-strong cheap model (if available)  
    - COMPLEX + code → code-strong premium model
    - COMPLEX + writing → creative premium model
    - COMPLEX + math → math-strong premium model
    - COMPLEX + unknown → highest-ranked premium model
```

### Why This Works

**Pass 1 is conservative by design.** The default is COMPLEX. You have to EARN the "simple" label by passing every check. This means:
- "Write me a blog post" → fails generative verb check → COMPLEX ✓
- "Create a firefox extension" → fails generative verb check → COMPLEX ✓
- "What is the capital of France?" → passes all checks → SIMPLE ✓
- "What time is it in Tokyo?" → passes all checks → SIMPLE ✓
- "Explain quantum entanglement step by step" → fails complex keyword check → COMPLEX ✓

**Pass 2 is best-effort.** Wrong task type within the same tier is low-impact. If a math prompt gets typed as "factual" but it's already in the COMPLEX tier, it still routes to a premium model — just maybe not the math-specialized one. Acceptable.

### Projected Impact

Current: 72% simple (too aggressive)  
After flipped default + generative verb guard: ~45-50% simple (matches real distribution)  
Precision improvement: 76% → estimated 90-95%  
Recall impact: 98.6% → estimated 85-90% (we'll miss some truly simple prompts, acceptable)

### What About "write me a short reply" vs "write me an essay"?

The generative verb check would mark BOTH as complex. That's intentionally conservative. "Write me a short reply" is arguably simple, but routing it to a premium model costs nothing — the user gets a good answer. Routing "write me an essay" to a free model is catastrophic.

If we want to refine later: add length qualifiers. "write" + <5 words total + no code/technical terms → might be simple. But for MVP, the conservative approach is correct.

### What Changes in Code

1. **New function: `complexityGate(prompt)`** — returns 'simple' or 'complex'
   - Runs BEFORE classify()
   - Only cares about the binary decision
   - Flipped default: starts as COMPLEX, proves SIMPLE

2. **Existing `classify()` stays** — still returns task type
   - But complexity field is now overridden by complexityGate()
   - classify() focuses on task type only

3. **Routing logic updated:**
   ```
   const gate = complexityGate(prompt)
   const { taskType } = classify(prompt)
   
   if (gate === 'simple') {
     model = cheapestAdequateModel(taskType, freeModels)
   } else {
     model = bestModel(taskType, premiumModels)
   }
   ```

## Validation Plan

1. Implement complexityGate()
2. Run against 12,193 real prompts — measure new simple/complex distribution
3. Target: 45-50% simple rate
4. Manually audit 200 random "simple" classifications — target 95%+ actually simple
5. Manually audit 200 random "complex" classifications — verify <5% should be simple
6. Iterate thresholds until equilibrium
