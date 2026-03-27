#!/bin/bash
# build.sh — concatenate modules into dist/content.js
# Run from extension/

set -e

OUT="dist/content.js"
mkdir -p dist

# Start with IIFE wrapper + debug flag
cat > "$OUT" << 'HEADER'
(async function() {'use strict';
const ROUTEME_DEBUG = false;
const log = ROUTEME_DEBUG ? (...a) => console.log('[RouteMe]', ...a) : () => {};
HEADER

# Concatenate modules in dependency order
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
  src/content/modules/onboarding.js \
  src/content/content-orchestrator.js \
  >> "$OUT"

# Close IIFE
echo "})();" >> "$OUT"

LINES=$(wc -l < "$OUT")
echo "Built $OUT ($LINES lines)"
