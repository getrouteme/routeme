# Real User Data Analysis (WildChat)

**Date:** 2026-03-03
**Sample:** 502 English user prompts from WildChat-1M (offsets: 2000, 5000, 8000, 12000, 20000)

## Current Classifier Performance on Real Data

### Binary Distribution (our classifier)
- Simple (free-eligible): 388 (77.3%)
- Complex (premium): 114 (22.7%)

### Estimated Real Distribution (manual review)
- Truly simple: ~40-45%
- Truly complex: ~55-60%
- **We're over-classifying simple by ~30 percentage points**

### Type Distribution
| Type | Count | % |
|------|-------|---|
| factual | 211 | 42.0% |
| general | 101 | 20.1% |
| casual | 93 | 18.5% |
| code | 57 | 11.4% |
| translation | 17 | 3.4% |
| writing | 14 | 2.8% |
| analysis | 4 | 0.8% |
| image | 3 | 0.6% |
| math | 2 | 0.4% |

## Key Findings

### 1. "Write/Generate/Create" is the biggest blind spot
Prompts starting with "write me a...", "generate...", "create..." get caught by simple starters or fall through to general/simple. These are often complex creative/code tasks.

Examples of dangerous misclassifications:
- "write me a javascript that retrieves info from countries.json" → writing/simple (should be code/complex)
- "develop a webpage for a travel company" → factual/simple (should be code/complex)
- "write the first scene of book 3 of the kingkillers chronicles" → factual/simple (should be writing/complex)
- "write a political essay of ender's game" → factual/simple (should be writing/complex)

### 2. Factual starter patterns are too greedy
"can you", "give me", "how do i" capture everything including complex requests.

### 3. "Class" triggers code detection on non-code prompts
"Class 76 locomotive" → code/complex (it's about trains)

## Calibration Target

To achieve 95% precision on free-eligible routing:
- Real simple distribution: ~40%
- We should classify: ~42% as simple (slight over-capture is ok)
- Currently classifying: 77% as simple (way too aggressive)
- **Need to reduce simple classification rate by ~35 percentage points**

## Approach
- Don't blindly tighten rules — use this real data as calibration benchmark
- The "write/create/generate + complex object" pattern needs a guard
- factual starters need exclusions for generative requests
- Confidence scores need recalibration against binary accuracy

## Data Files
- `wildchat-sample.jsonl` — 92 prompts (first pull)
- `wildchat-large.jsonl` — 502 prompts (larger sample)
- Source: allenai/WildChat-1M on Hugging Face
