# BYOK Classification & Routing Strategy

## Core Principle

**The only question that matters is: "Can this go to a free/cheap model, or does it need premium?"**

We don't need fine-grained task type classification. We need a binary routing decision with asymmetric error costs.

## Error Asymmetry

| Error Type | What happens | User impact | Frequency tolerance |
|-----------|-------------|-------------|-------------------|
| **False downgrade** (premium task → free model) | User gets bad answer | CATASTROPHIC — trust destroyed, uninstall | Near zero (< 1%) |
| **Missed opportunity** (free-eligible → stays on premium) | User burns premium tokens | HARMLESS — good answer, just expensive | Acceptable (40-50%) |

## Accuracy Targets

### Routing Decision (Binary)
- **Precision on "free-eligible": 95%+** — when we say it can go to free, we're right 19/20 times
- **Recall on "free-eligible": 50-60%** — we catch half the opportunities. That's fine.
- **When uncertain: ALWAYS premium** — this is the design principle, not a fallback

### Why task type accuracy doesn't matter
- `code→factual` misclassification sounds bad but if complexity="complex", it still routes to premium
- `general→casual` misclassification is irrelevant — both route to free tier
- The ONLY misclassification that matters: complex task incorrectly marked simple AND free-eligible

### Relevance Detection
- **Precision on "unrelated": 95%+** — when we route away mid-conversation, we're right
- **Recall on "unrelated": 40-50%** — we miss half the off-topic tangents. Fine.
- Current threshold (0.15) is correct — biased toward "related" = safe

## The Real Metric

**Savings per 100 messages with zero quality degradation.**

Not accuracy %. Not F1. Real dollars saved per conversation without the user ever thinking "that answer sucked because of BYOK."

## Implications for Development

### Stop doing:
- Chasing fine-grained task type accuracy (9 categories)
- Adding disambiguation terms for rare edge cases
- Trying to catch every off-topic query

### Start doing:
- Measuring the binary routing decision accuracy directly
- Testing with real conversation data (WildChat, ShareGPT)
- Calculating actual dollar savings per correctly-routed query
- Building confidence calibration so uncertain=premium is reliable

### Classification Simplification
Consider collapsing task types to 3 routing tiers:
1. **PREMIUM** — code, complex analysis, complex writing, complex math
2. **FREE-ELIGIBLE** — simple factual, casual, trivia, translation, simple math, simple writing
3. **UNCERTAIN** — stays on premium (conservative)

This is a much easier classification problem than 9 task types × 2 complexity levels.

### Relevance: Precision Over Recall
The disambiguation dictionary (39 terms) is valuable because it prevents false "unrelated" calls. Keep it. But don't expand aggressively — each new term risks a false negative that routes away a related query.

## Distribution Hypothesis (to validate with real data)

Based on typical AI chat usage patterns:
- ~40% of messages are simple/casual (high savings potential)
- ~40% are complex/technical (must stay on premium)  
- ~20% are ambiguous (should stay on premium — conservative)

If we correctly route even HALF of the 40% simple messages (20% of total), at ~$0.02 savings per message, that's $0.40 saved per 100 messages. For a heavy user sending 500+ messages/day, that's $2/day or $60/month.

## Priority Order

### P0 — Step 1: Binary routing decision (premium vs free-eligible)
1. Re-score classifier results as binary — expect much higher accuracy than 44%
2. Measure precision specifically on "free-eligible" routing decisions
3. Use WildChat/ShareGPT data to validate distribution hypothesis
4. Fix the complexity bias (complex→simple misclassification is the dangerous error)
5. Recalibrate confidence scores based on binary accuracy
6. Adjust thresholds based on empirical precision targets

### P1 — Step 2: Model selection within tier
- Still matters for multi-subscription users (code→Sonnet vs math→DeepSeek)
- Low-stakes (wrong free model still gives free answer)
- Revisit after Step 1 precision hits 95%+

### P2 — Anonymous telemetry feedback loop
- Opt-in toggle, metadata only (confidence, type, action, capUsagePercent)
- Filter signal: only count dismissals near cap limit
- Build after Chrome Web Store launch, when we have real users
