# Realistic Relevance Test Report

**Date:** 2026-03-04
**Total Scenarios:** 36
**Passed:** 28 | **Failed:** 8 | **Accuracy:** 77.8%

## Category Breakdown

| Category | Pass | Fail | Total | Accuracy |
|----------|------|------|-------|----------|
| ambiguous-query | 1 | 1 | 2 | 50% |
| clearly-related | 6 | 0 | 6 | 100% |
| clearly-unrelated | 10 | 0 | 10 | 100% |
| context-dependent | 4 | 4 | 8 | 50% |
| gradual-drift | 1 | 1 | 2 | 50% |
| long-convo-offtopic | 4 | 0 | 4 | 100% |
| multi-thread | 1 | 1 | 2 | 50% |
| short-tangent | 1 | 1 | 2 | 50% |

## Failures

### ✗ Code → DevOps → career (query back to pure code)
- **Category:** gradual-drift
- **Expected:** unrelated | **Actual:** related | **Score:** 0.45
- **Query:** "How do I implement React Server Components with Next.js App Router?"
- **Reason:** Recent conversation is about career advice; jumping back to specific React code is a topic shift
- **Overlap terms:** []
- **Conv domains:** [code]
- **Query domains:** [code]

### ✗ SQL optimization → relationship advice → back to SQL
- **Category:** multi-thread
- **Expected:** related | **Actual:** unrelated | **Score:** 0.00
- **Query:** "OK back to the database — after adding the index, should I also consider partitioning the table?"
- **Reason:** User explicitly returns to earlier SQL topic
- **Overlap terms:** []
- **Conv domains:** []
- **Query domains:** [code]

### ✗ Docker discussion → "how do I kill it"
- **Category:** ambiguous-query
- **Expected:** related | **Actual:** unrelated | **Score:** 0.13
- **Query:** "How do I make sure it stays dead and doesn't come back?"
- **Reason:** "kill it" in context of Docker clearly means kill the container/process
- **Overlap terms:** [doesn]
- **Conv domains:** [code]
- **Query domains:** []

### ✗ AWS discussion → "is that expensive?"
- **Category:** context-dependent
- **Expected:** related | **Actual:** unrelated | **Score:** 0.00
- **Query:** "Is that expensive?"
- **Reason:** "expensive" refers to the AWS service costs being discussed
- **Overlap terms:** []
- **Conv domains:** []
- **Query domains:** []

### ✗ TypeScript generics → "btw what time is it in Tokyo" → back to generics
- **Category:** short-tangent
- **Expected:** unrelated | **Actual:** related | **Score:** 0.85
- **Query:** "btw what time is it in Tokyo right now?"
- **Reason:** Time zone query is off-topic from TypeScript discussion
- **Overlap terms:** []
- **Conv domains:** []
- **Query domains:** []

### ✗ Cloud architecture → "will it scale?"
- **Category:** context-dependent
- **Expected:** related | **Actual:** unrelated | **Score:** 0.00
- **Query:** "Will it scale to a million?"
- **Reason:** "scale" clearly refers to the cloud architecture being discussed
- **Overlap terms:** []
- **Conv domains:** [code, shopping]
- **Query domains:** []

### ✗ Database migration → "how long will it take?"
- **Category:** context-dependent
- **Expected:** related | **Actual:** unrelated | **Score:** 0.00
- **Query:** "How long will it take?"
- **Reason:** Asking about duration of the migration being discussed
- **Overlap terms:** []
- **Conv domains:** []
- **Query domains:** []

### ✗ Microservices → "how many developers do you need for that?"
- **Category:** context-dependent
- **Expected:** related | **Actual:** unrelated | **Score:** 0.13
- **Query:** "How many developers would you need to properly maintain 10 microservices?"
- **Reason:** Team size question relates to the microservices architecture being planned
- **Overlap terms:** [microservices]
- **Conv domains:** [code, shopping, sports]
- **Query domains:** []


## Test Categories

1. **long-convo-offtopic** — Long conversation with random off-topic query inserted
2. **gradual-drift** — Topic gradually drifts across domains
3. **multi-thread** — User switches topics then returns to earlier one
4. **ambiguous-query** — Could be related or not depending on interpretation
5. **short-tangent** — Brief off-topic then back to main topic
6. **context-dependent** — Looks unrelated but IS related given context
7. **clearly-unrelated** — Obvious topic change (baseline)
8. **clearly-related** — Obvious continuation (baseline)
