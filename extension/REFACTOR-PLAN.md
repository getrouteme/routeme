# Content Script Refactor Plan

## Current: `content.js` — 2502 lines, one monolith

## Proposed Split

### 1. `src/content/modules/normalizer.js` (~35 lines)
- `WORD_MAP` (L35-69)
- `normalize()` (L71-84)

### 2. `src/content/modules/classifier.js` (~115 lines)
- `GREETINGS`, `SIMPLE_STARTERS`, `CODE_SYNTAX`, `CODE_KEYWORDS`, `COMPLEX_KEYWORDS` (L91-152)
- `splitMultiPart()` (L153-169)
- `classify()` (L171-275)

### 3. `src/content/modules/models.js` (~90 lines)
- `MODEL_INFO`, `SITE_TO_MODEL`, `TASK_RANKINGS` (L282-314)
- `getUsageToday()`, `MODEL_COST_PER_MSG`, `incrementUsage()`, `trackSavings()` (L315-400)

### 4. `src/content/modules/files.js` (~95 lines)
- `FILE_CATEGORIES`, `categorizeFile()`, `parseSizeStr()`, `detectAttachments()`, `analyzeFileContext()` (L408-569)

### 5. `src/content/modules/routing.js` (~80 lines)
- `FILE_TASK_RANKINGS` (L576-585)
- `pickModel()` (L586-667)

### 6. `src/content/modules/ui.js` (~180 lines)
- `createBadge()`, `showSuggestion()`, `REDIRECT_CONFIG`, `navigateToModel()`, `hideBadge()`, `showModelPicker()` (L673-818)
- `showInlineRoutePrompt()`, `hideInlineRoutePrompt()` (L1205-1286)

### 7. `src/content/modules/disambiguation.js` (~210 lines)
- `STOP_WORDS`, `DOMAIN_SIGNALS`, `UNRELATED_DOMAINS`, `AMBIGUOUS_TERMS` (L887-1025)
- `disambiguateTerm()` (L1026-1038)

### 8. `src/content/modules/relevance.js` (~110 lines)
- `stem()` (L1040-1050)
- `DEICTIC_PATTERNS`, `CONTINUATION_PATTERNS`, `TOPIC_SWITCH_PATTERNS` (L1052-1083)
- `extractTopicKeywords()`, `detectDomain()`, `analyzeQueryRelevance()` (L1085-1197)

### 9. `src/content/modules/followup.js` (~30 lines)
- `SHORT_FOLLOWUP_PATTERNS`, `isShortFollowup()` (L1601-1614)
- `hasPastedCode()` (L1620-1643)

### 10. `src/content/modules/rate-limit.js` (~60 lines)
- `RATE_LIMIT_PATTERNS` (L1649-1674)
- `setupRateLimitDetector()` (L1676-1733)

### 11. `src/content/modules/migration.js` (~170 lines)
- `FREE_MODEL_APIS`, `findAlternativeFreeModel()` (L1740-1825)
- `deriveKeyForStorage()`, `xorDecryptForStorage()` (L1826-1851)
- `compactViaAPI()`, `compactAndMigrate()` (L1853-2007)

### 12. `src/content/modules/queue.js` (~200 lines)
- `showRateLimitUI()`, `formatTimeUntil()`, `startCountdown()` (L2016-2194)
- `queuePrompt()`, `startRetryPolling()`, `submitQueuedPrompt()`, `showQueueSuccess()`, `checkExistingQueue()` (L2195-2363)

### 13. `src/content/modules/scraper.js` (~90 lines)
- `scrapeConversation()` (L2372-2426)
- `buildCompactedContext()` (L2427-2454)

### 14. `src/content/content.js` — ORCHESTRATOR (~150 lines)
- `detectSite()` (L18-29)
- State variables: `currentSite`, `badge`, `lastClassification`, `isNewConversation`, `conversationUrl`, `dismissedModels`
- `classifyAndSuggest()` (L1288-1355) — calls into modules
- `setupInputMonitor()` (L824-877)
- `setupSubmitDetector()`, `trackMessageSent()`, `showLimitWarning()` (L1447-1528)
- `detectNewConversation()`, `setupNavigationWatcher()` (L1536-1595)
- `checkAutoPaste()` (L1361-1440)
- Init/boot logic (L2455-2502)

## Build Script

```bash
#!/bin/bash
# build.sh — concatenate modules into content.js
# Run from extension/

OUT="dist/content.js"
mkdir -p dist

cat \
  src/content/modules/normalizer.js \
  src/content/modules/classifier.js \
  src/content/modules/models.js \
  src/content/modules/files.js \
  src/content/modules/routing.js \
  src/content/modules/disambiguation.js \
  src/content/modules/relevance.js \
  src/content/modules/followup.js \
  src/content/modules/ui.js \
  src/content/modules/rate-limit.js \
  src/content/modules/migration.js \
  src/content/modules/queue.js \
  src/content/modules/scraper.js \
  src/content/content.js \
  > "$OUT"

# Wrap in IIFE
echo "(async function() {'use strict';" | cat - "$OUT" > tmp && mv tmp "$OUT"
echo "})();" >> "$OUT"

echo "Built $OUT ($(wc -l < "$OUT") lines)"
```

## Manifest Change
Point content_scripts to `dist/content.js` instead of `src/content/content.js`.

## Module Convention
- No `import`/`export` — plain functions and consts (concat build)
- Each module is a plain JS fragment (no IIFE wrapper per module)
- The build script wraps everything in one IIFE
- Modules can reference anything defined in files above them in the concat order
- Order matters: normalizer → classifier → models → files → routing → disambiguation → relevance → followup → ui → rate-limit → migration → queue → scraper → orchestrator

## Token Savings Estimate
- Current: ~2500 lines per read = ~50K tokens
- After: largest module is ~210 lines (disambiguation). Typical feature touch reads 1-2 modules = 200-400 lines = ~4-8K tokens
- **~85-90% reduction per feature edit**
