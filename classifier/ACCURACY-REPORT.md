# BYOK Classifier Accuracy Report

Generated: 2026-03-04T05:35:17.433Z

### Training (n=2358)

**Type Accuracy:** 45.2% | **Complexity Accuracy:** 73.2%

| Category | Precision | Recall | F1 | Support |
|----------|-----------|--------|------|--------|
| code | 82.2% | 46.2% | 0.591 | 559 |
| general | 28.6% | 0.4% | 0.008 | 507 |
| factual | 23.3% | 74.2% | 0.354 | 302 |
| writing | 91.9% | 44.1% | 0.596 | 281 |
| analysis | 47.2% | 50.9% | 0.490 | 218 |
| casual | 34.8% | 93.1% | 0.507 | 204 |
| math | 97.1% | 36.1% | 0.526 | 183 |
| translation | 100.0% | 86.5% | 0.928 | 104 |

**Confidence Calibration:**

| Bucket | Count | Accuracy |
|--------|-------|----------|
| 0.5-0.6 | 5 | 0.0% |
| 0.6-0.7 | 2 | 100.0% |
| 0.7-0.8 | 254 | 1.2% |
| 0.8-0.9 | 1218 | 55.3% |
| 0.9-1.0 | 879 | 44.0% |

**Complexity Errors:**
- complex → simple: 588
- simple → complex: 45

**Top Failure Modes (type misclassification):**
- general → factual: 248
- code → factual: 247
- general → casual: 122
- general → analysis: 108
- writing → factual: 94
- analysis → factual: 76
- factual → casual: 73
- math → casual: 57
- math → factual: 49
- writing → casual: 45
- code → casual: 42
- general → code: 17
- analysis → casual: 16
- writing → code: 14
- translation → factual: 13

---

### Adversarial (n=516)

**Type Accuracy:** 37.2% | **Complexity Accuracy:** 40.5%

| Category | Precision | Recall | F1 | Support |
|----------|-----------|--------|------|--------|
| code | 66.9% | 40.9% | 0.508 | 198 |
| factual | 49.3% | 92.8% | 0.644 | 111 |
| general | 0.0% | 0.0% | 0.000 | 103 |
| analysis | 0.0% | 0.0% | 0.000 | 65 |
| math | 100.0% | 12.9% | 0.229 | 31 |
| casual | 1.2% | 50.0% | 0.023 | 4 |
| writing | 14.3% | 33.3% | 0.200 | 3 |
| translation | 25.0% | 100.0% | 0.400 | 1 |

**Confidence Calibration:**

| Bucket | Count | Accuracy |
|--------|-------|----------|
| 0.5-0.6 | 0 | N/A |
| 0.6-0.7 | 0 | N/A |
| 0.7-0.8 | 55 | 3.6% |
| 0.8-0.9 | 294 | 27.6% |
| 0.9-1.0 | 167 | 65.3% |

**Complexity Errors:**
- complex → simple: 297
- simple → complex: 10

**Top Failure Modes (type misclassification):**
- code → casual: 72
- general → casual: 49
- code → factual: 43
- general → code: 33
- analysis → casual: 32
- analysis → factual: 29
- general → factual: 17
- math → factual: 15
- math → casual: 12
- analysis → code: 3
- factual → code: 3
- factual → writing: 3
- factual → casual: 2
- general → translation: 2
- casual → factual: 2

---

### Test (n=102)

**Type Accuracy:** 49.0% | **Complexity Accuracy:** 88.2%

| Category | Precision | Recall | F1 | Support |
|----------|-----------|--------|------|--------|
| general | 80.0% | 18.2% | 0.296 | 44 |
| factual | 55.4% | 91.2% | 0.689 | 34 |
| casual | 41.7% | 55.6% | 0.476 | 9 |
| analysis | 50.0% | 60.0% | 0.545 | 5 |
| math | 0.0% | 0.0% | 0.000 | 5 |
| writing | 33.3% | 33.3% | 0.333 | 3 |
| translation | 100.0% | 100.0% | 1.000 | 2 |
| code | 0.0% | 0.0% | 0.000 | 0 |

**Confidence Calibration:**

| Bucket | Count | Accuracy |
|--------|-------|----------|
| 0.5-0.6 | 1 | 100.0% |
| 0.6-0.7 | 9 | 77.8% |
| 0.7-0.8 | 19 | 42.1% |
| 0.8-0.9 | 31 | 19.4% |
| 0.9-1.0 | 42 | 66.7% |

**Complexity Errors:**
- simple → complex: 7
- complex → simple: 5

**Top Failure Modes (type misclassification):**
- general → factual: 16
- general → code: 10
- general → casual: 4
- casual → factual: 4
- factual → casual: 3
- math → factual: 3
- general → analysis: 3
- general → writing: 2
- analysis → code: 1
- analysis → factual: 1
- general → math: 1
- math → code: 1
- math → general: 1
- writing → general: 1
- writing → factual: 1

---

### Combined (All Datasets) (n=2976)

**Type Accuracy:** 43.9% | **Complexity Accuracy:** 68.0%

| Category | Precision | Recall | F1 | Support |
|----------|-----------|--------|------|--------|
| code | 75.8% | 44.8% | 0.563 | 757 |
| general | 58.8% | 1.5% | 0.030 | 654 |
| factual | 29.2% | 80.1% | 0.427 | 447 |
| analysis | 46.9% | 39.6% | 0.429 | 288 |
| writing | 86.9% | 43.9% | 0.583 | 287 |
| math | 95.9% | 32.0% | 0.479 | 219 |
| casual | 27.1% | 90.8% | 0.417 | 217 |
| translation | 96.9% | 86.9% | 0.916 | 107 |

**Confidence Calibration:**

| Bucket | Count | Accuracy |
|--------|-------|----------|
| 0.5-0.6 | 6 | 16.7% |
| 0.6-0.7 | 11 | 81.8% |
| 0.7-0.8 | 328 | 4.0% |
| 0.8-0.9 | 1543 | 49.3% |
| 0.9-1.0 | 1088 | 48.2% |

**Complexity Errors:**
- complex → simple: 890
- simple → complex: 62

**Top Failure Modes (type misclassification):**
- code → factual: 290
- general → factual: 281
- general → casual: 175
- code → casual: 114
- general → analysis: 112
- analysis → factual: 106
- writing → factual: 95
- factual → casual: 78
- math → casual: 69
- math → factual: 67
- general → code: 60
- analysis → casual: 48
- writing → casual: 45
- casual → factual: 18
- analysis → code: 17

---

### Adversarial Breakdown by Attack Type

| Attack Type | Count | Type Acc | Complexity Acc |
|-------------|-------|----------|----------------|
| boundary | 51 | 60.8% | 56.9% |
| encoding_tricks | 70 | 67.1% | 45.7% |
| false_complex | 101 | 90.1% | 92.1% |
| false_simple | 244 | 9.4% | 4.9% |
| multi_part_evasion | 50 | 0.0% | 86.0% |

---

## Recommendations

Based on the data, here are the top issues and recommendations:

### code → factual (290 errors, 9.7% of total)
Confusion between "code" and "factual". Review boundary rules and add distinguishing patterns.

### general → factual (281 errors, 9.4% of total)
Many "general" prompts are being over-classified as "factual". Consider tightening the "factual" keyword matching.

### general → casual (175 errors, 5.9% of total)
Many "general" prompts are being over-classified as "casual". Consider tightening the "casual" keyword matching.

### code → casual (114 errors, 3.8% of total)
Confusion between "code" and "casual". Review boundary rules and add distinguishing patterns.

### general → analysis (112 errors, 3.8% of total)
Many "general" prompts are being over-classified as "analysis". Consider tightening the "analysis" keyword matching.

### analysis → factual (106 errors, 3.6% of total)
Confusion between "analysis" and "factual". Review boundary rules and add distinguishing patterns.

### writing → factual (95 errors, 3.2% of total)
Confusion between "writing" and "factual". Review boundary rules and add distinguishing patterns.

### factual → casual (78 errors, 2.6% of total)
Confusion between "factual" and "casual". Review boundary rules and add distinguishing patterns.

### math → casual (69 errors, 2.3% of total)
Confusion between "math" and "casual". Review boundary rules and add distinguishing patterns.

### math → factual (67 errors, 2.3% of total)
Confusion between "math" and "factual". Review boundary rules and add distinguishing patterns.

### Complexity Calibration
- **Simple misclassified as complex:** 62 (over-routing to expensive models)
- **Complex misclassified as simple:** 890 (under-routing, quality risk)

⚠️ The classifier is **too aggressive at classifying as simple**. This risks sending complex tasks to weaker models. Prioritize fixing complex→simple errors.

### Confidence Calibration
- Bucket 0.5-0.6: accuracy 16.7% is **lower than confidence suggests** — classifier is over-confident here
- Bucket 0.6-0.7: accuracy 81.8% is **higher than confidence suggests** — classifier is under-confident here
- Bucket 0.7-0.8: accuracy 4.0% is **lower than confidence suggests** — classifier is over-confident here
- Bucket 0.8-0.9: accuracy 49.3% is **lower than confidence suggests** — classifier is over-confident here
- Bucket 0.9-1.0: accuracy 48.2% is **lower than confidence suggests** — classifier is over-confident here

