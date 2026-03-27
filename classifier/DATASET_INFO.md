# AI Prompt Classifier Training Dataset

## Overview
This dataset contains **2,358 labeled prompts** for training a binary classifier to route user prompts to either:
- **Simple** → cheap/free models (Gemini Flash)  
- **Complex** → premium models (Claude, GPT-4o)

## Dataset Statistics

### Label Distribution
- **Simple**: 1,333 prompts (56.5%)
- **Complex**: 1,025 prompts (43.5%)
- **Split**: ~57/43 (close to target 50/50)

### Category Breakdown

| Category | Total | Simple | Complex | Primary Type |
|----------|-------|--------|---------|--------------|
| code | 559 | 207 | 352 | Mixed |
| factual | 302 | 302 | 0 | Simple |
| analysis | 218 | 0 | 218 | Complex |
| casual | 204 | 204 | 0 | Simple |
| writing-simple | 145 | 145 | 0 | Simple |
| research | 140 | 0 | 140 | Complex |
| writing-complex | 136 | 0 | 136 | Complex |
| definition | 116 | 116 | 0 | Simple |
| math-simple | 107 | 107 | 0 | Simple |
| translation | 104 | 104 | 0 | Simple |
| conversion | 101 | 101 | 0 | Simple |
| ambiguous | 80 | 0 | 80 | Complex |
| math-complex | 76 | 0 | 76 | Complex |
| image-description | 35 | 24 | 11 | Mixed |
| summarization | 35 | 23 | 12 | Mixed |

## Format
Each line is a JSON object with:
```json
{
  "prompt": "user prompt text",
  "expected": "simple" | "complex",
  "category": "category_name"
}
```

## Quality Features

### ✅ Realistic User Behavior
- Typos and misspellings
- Casual language and slang
- Fragments and incomplete sentences
- Modern internet speak (bruh, fr, ngl, etc.)
- Real-world phrasing

### ✅ Edge Cases Included
- **Short but complex**: "prove P=NP", "build AGI"
- **Long but simple**: "hey so like i was wondering if you could maybe tell me what the capital of france is..."
- **Ambiguous prompts**: Labeled conservatively as complex

### ✅ Cross-Category Coverage
All specified categories covered:
- **Simple categories**: factual, casual, translation, math-simple, definition, conversion, writing-simple
- **Complex categories**: code-complex, analysis, research, writing-complex, math-complex
- **Mixed categories**: code, image-description, summarization, ambiguous

## Example Prompts

### Simple Examples
```
"what is the capital of france"
"translate hello to spanish"  
"what is 15 + 27"
"what does photosynthesis mean"
"hey whats up"
"how many inches in a foot"
"give me 10 name ideas for a coffee shop"
"what does this error mean: TypeError cannot read property of undefined"
```

### Complex Examples
```
"write a full stack app with auth and database"
"analyze the economic impact of remote work on cities"
"research the latest developments in quantum computing"
"write a 2000 word essay on the ethics of artificial intelligence"
"prove that the square root of 2 is irrational"
"build a react native app with firebase authentication"
"compare capitalism and socialism pros and cons"
"implement oauth2 authentication from scratch"
```

### Edge Cases
```
"write hello world in python" (simple - basic code)
"write operating system from scratch" (complex - advanced project)
"tell me about quantum physics" (complex - deep topic despite short)
"explain blockchain" (complex - ambiguous depth)
"what is consciousness" (complex - philosophical)
```

## Usage Notes

1. **Conservative labeling**: When in doubt, prompts are labeled as complex
2. **Realistic variety**: Includes both perfect grammar and casual/sloppy user input
3. **No duplicates**: Each prompt is unique (no near-duplicates)
4. **Balanced categories**: Good distribution across all target categories
5. **Training ready**: Already shuffled, one prompt per line, ready for ML training

## File Location
`/data/.openclaw/workspace/projects/ai-router/classifier/training-dataset.jsonl`

---
Generated: 2026-02-27  
Total Prompts: 2,358  
Format: JSONL (one JSON object per line)
