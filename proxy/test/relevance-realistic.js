/**
 * Realistic relevance test scenarios for the BYOK router.
 * 
 * 30+ multi-turn conversation test cases based on real-world user-LLM
 * conversation patterns (inspired by WildChat, ShareGPT, LMSYS-Chat-1M).
 *
 * Categories tested:
 *   1. long-convo-offtopic    — Long conversation with random off-topic query
 *   2. gradual-drift          — Topic gradually drifts across domains
 *   3. multi-thread           — User switches topics then returns to earlier one
 *   4. ambiguous-query        — Could be related or unrelated depending on interpretation
 *   5. short-tangent          — Brief off-topic then back
 *   6. context-dependent      — Looks unrelated but IS related given context
 *   7. clearly-unrelated      — Obvious topic change, baseline
 *   8. clearly-related        — Obvious continuation, baseline
 */

import { analyzeRelevance } from '../src/lib/conversation.js';

// ─── Test Scenarios ────────────────────────────────────────────

const scenarios = [

  // ════════════════════════════════════════════
  // CATEGORY 1: Long conversation + off-topic query
  // ════════════════════════════════════════════

  {
    name: 'React hooks discussion → recipe question',
    category: 'long-convo-offtopic',
    expected: 'unrelated',
    reason: 'Asking about cooking recipes mid-React discussion is completely off-topic',
    messages: [
      { role: 'user', content: 'I\'m building a React app and I\'m confused about useEffect cleanup functions.' },
      { role: 'assistant', content: 'useEffect cleanup runs when the component unmounts or before the effect re-runs. Return a function from useEffect to clean up subscriptions, timers, etc.' },
      { role: 'user', content: 'So if I have a setInterval inside useEffect, I should clearInterval in the cleanup?' },
      { role: 'assistant', content: 'Exactly! Here\'s the pattern:\n\nuseEffect(() => {\n  const id = setInterval(() => { ... }, 1000);\n  return () => clearInterval(id);\n}, []);' },
      { role: 'user', content: 'What about event listeners? Same pattern?' },
      { role: 'assistant', content: 'Yes, addEventListener in the effect body, removeEventListener in cleanup. Make sure to use the same function reference.' },
      { role: 'user', content: 'I\'m getting a stale closure issue where my state variable is always the initial value inside the interval callback.' },
      { role: 'assistant', content: 'Classic stale closure! You have a few options:\n1. Add the state to the dependency array\n2. Use a ref to track the latest value\n3. Use the functional form of setState: setState(prev => prev + 1)' },
      { role: 'user', content: 'The functional form of setState fixed it, thanks! Now I\'m trying to debounce an API call in useEffect.' },
      { role: 'assistant', content: 'For debouncing in useEffect, you can use a timeout in the effect and clear it in cleanup:\n\nuseEffect(() => {\n  const timer = setTimeout(() => fetchData(query), 300);\n  return () => clearTimeout(timer);\n}, [query]);' },
      { role: 'user', content: 'That\'s elegant. Should I also abort the fetch request in the cleanup?' },
      { role: 'assistant', content: 'Absolutely. Use AbortController:\n\nuseEffect(() => {\n  const controller = new AbortController();\n  fetch(url, { signal: controller.signal }).then(...);\n  return () => controller.abort();\n}, [url]);' },
    ],
    query: 'What\'s a good recipe for chicken tikka masala?',
  },

  {
    name: 'Python data analysis → weather question',
    category: 'long-convo-offtopic',
    expected: 'unrelated',
    reason: 'Weather question has nothing to do with pandas data analysis',
    messages: [
      { role: 'user', content: 'How do I read a CSV file with pandas and filter rows where a column value is greater than 100?' },
      { role: 'assistant', content: 'Use pd.read_csv() and boolean indexing:\n\nimport pandas as pd\ndf = pd.read_csv("data.csv")\nfiltered = df[df["column_name"] > 100]' },
      { role: 'user', content: 'What if I want to filter on multiple conditions?' },
      { role: 'assistant', content: 'Use & for AND and | for OR, with parentheses around each condition:\n\nfiltered = df[(df["col1"] > 100) & (df["col2"] == "active")]' },
      { role: 'user', content: 'Now I need to group by category and calculate the mean of each group.' },
      { role: 'assistant', content: 'df.groupby("category")["value"].mean() gives you the mean per category. For multiple aggregations: df.groupby("category").agg({"value": ["mean", "sum", "count"]})' },
      { role: 'user', content: 'Can I apply a custom function to each group?' },
      { role: 'assistant', content: 'Yes! Use .apply() with a lambda or named function:\n\ndef custom_fn(group):\n    return group["value"].max() - group["value"].min()\n\ndf.groupby("category").apply(custom_fn)' },
      { role: 'user', content: 'How do I merge two DataFrames on a common column?' },
      { role: 'assistant', content: 'pd.merge(df1, df2, on="common_col", how="left") for left join. Options for how: left, right, inner, outer.' },
      { role: 'user', content: 'What about handling missing values after the merge?' },
      { role: 'assistant', content: 'Use df.fillna() to fill NaN values, df.dropna() to remove rows with NaN, or df.isna().sum() to check how many missing values per column.' },
    ],
    query: 'Is it going to rain in San Francisco this weekend?',
  },

  {
    name: 'Kubernetes deployment → movie recommendation',
    category: 'long-convo-offtopic',
    expected: 'unrelated',
    reason: 'Movie recommendations are completely unrelated to K8s deployment discussion',
    messages: [
      { role: 'user', content: 'My Kubernetes pods keep getting OOMKilled. How do I debug this?' },
      { role: 'assistant', content: 'OOMKilled means the container exceeded its memory limit. Check with:\nkubectl describe pod <pod-name>\nLook at the Last State section for the exit code 137 (OOM).' },
      { role: 'user', content: 'It shows the container was using 512Mi but the limit is 256Mi. Should I just increase the limit?' },
      { role: 'assistant', content: 'You can increase it, but first investigate why it\'s using so much memory. Check for memory leaks. Run kubectl top pod to see current usage. Consider setting requests equal to limits for QoS Guaranteed class.' },
      { role: 'user', content: 'How do I set up horizontal pod autoscaling based on memory?' },
      { role: 'assistant', content: 'Create an HPA:\nkubectl autoscale deployment my-app --min=2 --max=10 --cpu-percent=80\nFor memory-based, you need a custom metrics HPA with metrics-server installed.' },
      { role: 'user', content: 'I also need to set up a liveness probe. My app sometimes hangs without crashing.' },
      { role: 'assistant', content: 'Add a livenessProbe to your container spec:\n\nlivenessProbe:\n  httpGet:\n    path: /healthz\n    port: 8080\n  initialDelaySeconds: 15\n  periodSeconds: 10\n  failureThreshold: 3' },
      { role: 'user', content: 'What\'s the difference between liveness and readiness probes?' },
      { role: 'assistant', content: 'Liveness: "Is the container alive?" If it fails, K8s restarts the container.\nReadiness: "Is the container ready to serve traffic?" If it fails, the pod is removed from Service endpoints but NOT restarted.' },
    ],
    query: 'Can you recommend some good sci-fi movies from the 2020s?',
  },

  // ════════════════════════════════════════════
  // CATEGORY 2: Gradual topic drift
  // ════════════════════════════════════════════

  {
    name: 'Code → DevOps → career advice (query about career)',
    category: 'gradual-drift',
    expected: 'related',
    reason: 'Conversation already drifted to career advice, query continues that thread',
    messages: [
      { role: 'user', content: 'How do I write unit tests for async functions in Node.js?' },
      { role: 'assistant', content: 'Use async/await in your test functions. With Jest:\n\ntest("fetches data", async () => {\n  const data = await fetchData();\n  expect(data).toBeDefined();\n});' },
      { role: 'user', content: 'What about mocking HTTP requests in tests?' },
      { role: 'assistant', content: 'Use nock or msw. Nock intercepts HTTP at the Node level:\n\nnock("https://api.example.com").get("/data").reply(200, { id: 1 });' },
      { role: 'user', content: 'We\'re setting up CI/CD. Should tests run in the pipeline?' },
      { role: 'assistant', content: 'Absolutely. Run tests in CI on every PR. Most teams use GitHub Actions, GitLab CI, or Jenkins. Tests should block merging if they fail.' },
      { role: 'user', content: 'We\'re actually migrating to GitHub Actions from Jenkins. Any tips?' },
      { role: 'assistant', content: 'Start by mapping your Jenkins stages to GitHub Actions jobs. Use the workflow_dispatch trigger for manual runs. Cache node_modules with actions/cache for speed.' },
      { role: 'user', content: 'Our DevOps team is understaffed. I\'m a frontend dev but I keep getting pulled into infrastructure work.' },
      { role: 'assistant', content: 'That\'s common in smaller teams. Learning DevOps skills actually makes you more valuable. Consider it a career growth opportunity — full-stack engineers who understand CI/CD and cloud are in high demand.' },
      { role: 'user', content: 'That\'s a good point. I\'ve been thinking about whether to specialize or stay generalist.' },
      { role: 'assistant', content: 'Both paths are viable. Specialists command higher rates in their niche. Generalists have more flexibility and are great for startups. It depends on what energizes you.' },
    ],
    query: 'Do you think getting AWS certifications is worth it for career advancement?',
  },

  {
    name: 'Code → DevOps → career (query back to pure code)',
    category: 'gradual-drift',
    expected: 'unrelated',
    reason: 'Recent conversation is about career advice; jumping back to specific React code is a topic shift',
    messages: [
      { role: 'user', content: 'How do I write unit tests for async functions in Node.js?' },
      { role: 'assistant', content: 'Use async/await in your test functions with Jest or Mocha.' },
      { role: 'user', content: 'We\'re setting up CI/CD with GitHub Actions.' },
      { role: 'assistant', content: 'Great choice. Define workflows in .github/workflows/ YAML files.' },
      { role: 'user', content: 'Our DevOps team is understaffed. I keep getting pulled into infra work.' },
      { role: 'assistant', content: 'Common in small teams. Learning DevOps makes you more versatile.' },
      { role: 'user', content: 'Should I specialize in frontend or stay generalist?' },
      { role: 'assistant', content: 'Depends on your goals. Specialists earn more in their niche, generalists have flexibility.' },
      { role: 'user', content: 'What about management vs IC track?' },
      { role: 'assistant', content: 'Both are valid. IC track lets you stay technical. Management is about leverage through people. Many companies now have parallel ladders.' },
      { role: 'user', content: 'I think I prefer the IC track. I love solving technical problems.' },
      { role: 'assistant', content: 'Great choice! Focus on building depth in your area while maintaining breadth. Open source contributions and conference talks help build visibility.' },
    ],
    query: 'How do I implement React Server Components with Next.js App Router?',
  },

  // ════════════════════════════════════════════
  // CATEGORY 3: Multi-thread (topic A → B → back to A)
  // ════════════════════════════════════════════

  {
    name: 'Python ML → cooking → back to ML',
    category: 'multi-thread',
    expected: 'related',
    reason: 'Query returns to the ML topic discussed earlier; recent messages mention cooking but earlier context is ML',
    messages: [
      { role: 'user', content: 'I\'m training a random forest classifier on a dataset with 50 features. Getting 82% accuracy.' },
      { role: 'assistant', content: 'Not bad! Have you tried feature selection? 50 features might include noise. Try SelectKBest or look at feature_importances_ to identify the most predictive ones.' },
      { role: 'user', content: 'Feature importances show that only about 15 features matter. Should I retrain with just those?' },
      { role: 'assistant', content: 'Yes, try it. Fewer features can reduce overfitting and speed up training. Also try cross-validation to get more reliable accuracy estimates.' },
      { role: 'user', content: 'Cross-validation gives 79% ± 3%. The original 82% was probably slightly overfit.' },
      { role: 'assistant', content: 'That makes sense. 79% with good CV is more trustworthy. You might try gradient boosting (XGBoost, LightGBM) which often outperforms random forests.' },
      { role: 'user', content: 'Oh by the way, completely different topic — what\'s a good substitute for heavy cream in pasta sauce?' },
      { role: 'assistant', content: 'Cashew cream is great — blend soaked cashews with water. Greek yogurt works too but add it off heat to prevent curdling. Evaporated milk is another option.' },
      { role: 'user', content: 'Thanks! The cashew cream sounds interesting.' },
      { role: 'assistant', content: 'It\'s surprisingly good! Soak raw cashews for 2-4 hours, then blend with water until smooth. Works in most cream-based sauces.' },
    ],
    query: 'Going back to the model — should I try XGBoost or LightGBM first?',
  },

  {
    name: 'SQL optimization → relationship advice → back to SQL',
    category: 'multi-thread',
    expected: 'related',
    reason: 'User explicitly returns to earlier SQL topic',
    messages: [
      { role: 'user', content: 'My SQL query is taking 30 seconds to run on a table with 10 million rows.' },
      { role: 'assistant', content: 'Let\'s optimize it. First, check EXPLAIN ANALYZE output. Common issues: missing indexes, full table scans, inefficient JOINs.' },
      { role: 'user', content: 'EXPLAIN shows a sequential scan on the orders table. There\'s no index on the date column I\'m filtering on.' },
      { role: 'assistant', content: 'That\'s your bottleneck. Create an index: CREATE INDEX idx_orders_date ON orders(order_date); This should dramatically improve the scan.' },
      { role: 'user', content: 'Sorry, random question — my girlfriend is upset because I forgot our anniversary. Any advice?' },
      { role: 'assistant', content: 'Acknowledge it genuinely — don\'t make excuses. Plan something thoughtful soon, even if it\'s late. A heartfelt apology plus a makeup celebration shows you care.' },
      { role: 'user', content: 'Good advice. I\'ll plan something this weekend.' },
      { role: 'assistant', content: 'Good call! Thoughtful gestures go a long way. Something personal that shows you know her interests will mean more than anything expensive.' },
    ],
    query: 'OK back to the database — after adding the index, should I also consider partitioning the table?',
  },

  // ════════════════════════════════════════════
  // CATEGORY 4: Ambiguous queries
  // ════════════════════════════════════════════

  {
    name: 'Docker discussion → "how do I kill it"',
    category: 'ambiguous-query',
    expected: 'related',
    reason: '"kill it" in context of Docker clearly means kill the container/process',
    messages: [
      { role: 'user', content: 'I have a Docker container that won\'t stop. docker stop just hangs.' },
      { role: 'assistant', content: 'The container might not be handling SIGTERM properly. docker stop sends SIGTERM, waits 10 seconds, then SIGKILL.' },
      { role: 'user', content: 'It\'s been hanging for over a minute.' },
      { role: 'assistant', content: 'Try docker kill <container-id> which sends SIGKILL immediately. If that doesn\'t work, find the process with docker inspect and kill it at the OS level.' },
      { role: 'user', content: 'docker kill worked but the container restarted because of the restart policy.' },
      { role: 'assistant', content: 'Update the restart policy: docker update --restart=no <container-id>, then kill it again. Or use docker stop --time=0 to skip the grace period.' },
    ],
    query: 'How do I make sure it stays dead and doesn\'t come back?',
  },

  {
    name: 'AWS discussion → "is that expensive?"',
    category: 'context-dependent',
    expected: 'related',
    reason: '"expensive" refers to the AWS service costs being discussed',
    messages: [
      { role: 'user', content: 'I need to set up a managed PostgreSQL database on AWS. What are my options?' },
      { role: 'assistant', content: 'Main option is Amazon RDS for PostgreSQL. For serverless scaling, Aurora Serverless v2 is excellent. For self-managed, you could run Postgres on EC2.' },
      { role: 'user', content: 'Aurora Serverless sounds interesting. How does the auto-scaling work?' },
      { role: 'assistant', content: 'Aurora Serverless v2 scales in increments of 0.5 ACU (Aurora Capacity Units). You set min and max ACU. It scales based on CPU/memory utilization with sub-second scaling.' },
      { role: 'user', content: 'What\'s an ACU in terms of actual resources?' },
      { role: 'assistant', content: 'Each ACU provides approximately 2 GB of memory and corresponding CPU. So 4 ACUs ≈ 8 GB memory. Network and I/O scale proportionally.' },
      { role: 'user', content: 'We expect about 1000 concurrent connections at peak.' },
      { role: 'assistant', content: 'For 1000 connections, you\'d want at minimum 8-16 ACUs at peak. Consider using RDS Proxy to pool connections — it reduces the actual DB connections needed significantly.' },
    ],
    query: 'Is that expensive?',
  },

  {
    name: 'Python async → "what about the race condition"',
    category: 'ambiguous-query',
    expected: 'related',
    reason: '"race condition" refers to the async concurrency discussion',
    messages: [
      { role: 'user', content: 'How do I run multiple API calls concurrently in Python async?' },
      { role: 'assistant', content: 'Use asyncio.gather():\n\nresults = await asyncio.gather(fetch_a(), fetch_b(), fetch_c())\n\nAll three run concurrently.' },
      { role: 'user', content: 'What if one of them fails? Does it cancel the others?' },
      { role: 'assistant', content: 'By default, gather raises the first exception and other tasks keep running. Use return_exceptions=True to get all results including exceptions, or use asyncio.TaskGroup (Python 3.11+) for proper cancellation.' },
      { role: 'user', content: 'We\'re on 3.11. TaskGroup sounds better.' },
      { role: 'assistant', content: 'async with asyncio.TaskGroup() as tg:\n    task1 = tg.create_task(fetch_a())\n    task2 = tg.create_task(fetch_b())\n\nIf any task fails, all others are cancelled and the group raises ExceptionGroup.' },
      { role: 'user', content: 'Both tasks write to the same shared dictionary.' },
      { role: 'assistant', content: 'In asyncio (single-threaded), you\'re usually safe as long as you don\'t yield control (await) between read and write. But if you do, use asyncio.Lock() to protect the critical section.' },
    ],
    query: 'What about the race condition?',
  },

  // ════════════════════════════════════════════
  // CATEGORY 5: Short tangents that return
  // ════════════════════════════════════════════

  {
    name: 'TypeScript generics → "btw what time is it in Tokyo" → back to generics',
    category: 'short-tangent',
    expected: 'unrelated',
    reason: 'Time zone query is off-topic from TypeScript discussion',
    messages: [
      { role: 'user', content: 'Can you explain TypeScript generics with a practical example?' },
      { role: 'assistant', content: 'Sure! A common use is a type-safe API response wrapper:\n\ninterface ApiResponse<T> {\n  data: T;\n  status: number;\n  error?: string;\n}\n\nasync function fetchUser(): Promise<ApiResponse<User>> { ... }' },
      { role: 'user', content: 'How do I constrain the generic to only accept certain types?' },
      { role: 'assistant', content: 'Use extends:\n\nfunction processItem<T extends { id: string }>(item: T): string {\n  return item.id; // TypeScript knows T has .id\n}' },
      { role: 'user', content: 'What about multiple constraints?' },
      { role: 'assistant', content: 'Use intersection: T extends HasId & HasName. Or use multiple generic params:\nfunction merge<T extends object, U extends object>(a: T, b: U): T & U' },
      { role: 'user', content: 'Can I set a default type for the generic?' },
      { role: 'assistant', content: 'Yes: function createState<T = string>(initial: T): State<T>. If no type is provided, it defaults to string.' },
    ],
    query: 'btw what time is it in Tokyo right now?',
  },

  {
    name: 'Git workflow → quick weather check',
    category: 'short-tangent',
    expected: 'unrelated',
    reason: 'Weather has nothing to do with Git workflow',
    messages: [
      { role: 'user', content: 'What\'s the best Git branching strategy for a team of 5?' },
      { role: 'assistant', content: 'For a team of 5, trunk-based development with short-lived feature branches works great. Main is always deployable, features branch off and merge within 1-2 days.' },
      { role: 'user', content: 'How do we handle releases?' },
      { role: 'assistant', content: 'Cut release branches from main when ready: release/v1.2. Only bug fixes go to release branches, cherry-picked from main. Tag releases when deployed.' },
      { role: 'user', content: 'What about hotfixes?' },
      { role: 'assistant', content: 'Branch from the release tag: hotfix/fix-login. Fix, test, merge to both the release branch AND main. Tag a new patch version.' },
      { role: 'user', content: 'We sometimes get merge conflicts when cherry-picking.' },
      { role: 'assistant', content: 'That\'s normal. To minimize: keep commits small and focused, avoid reformatting in feature commits, and resolve conflicts as soon as they appear. Consider using git rerere to remember conflict resolutions.' },
    ],
    query: 'Is it supposed to snow tomorrow?',
  },

  // ════════════════════════════════════════════
  // CATEGORY 6: Context-dependent (LOOKS unrelated but IS related)
  // ════════════════════════════════════════════

  {
    name: 'Cloud architecture → "will it scale?"',
    category: 'context-dependent',
    expected: 'related',
    reason: '"scale" clearly refers to the cloud architecture being discussed',
    messages: [
      { role: 'user', content: 'I\'m designing a real-time chat system. Should I use WebSockets or Server-Sent Events?' },
      { role: 'assistant', content: 'WebSockets for bidirectional real-time. SSE for server→client only (notifications, feeds). For chat, WebSockets is the right choice.' },
      { role: 'user', content: 'How do I handle WebSocket connections across multiple server instances?' },
      { role: 'assistant', content: 'Use Redis Pub/Sub or a message broker like NATS as a backplane. When user A on server 1 sends a message to user B on server 2, the message goes through the shared bus.' },
      { role: 'user', content: 'We expect to handle 100,000 concurrent connections.' },
      { role: 'assistant', content: 'At 100K connections, you\'ll need: sticky sessions (or a shared session store), connection-aware load balancing, and proper ulimit/file descriptor tuning on your servers. Each server can handle ~10-50K connections depending on hardware.' },
    ],
    query: 'Will it scale to a million?',
  },

  {
    name: 'Database migration → "how long will it take?"',
    category: 'context-dependent',
    expected: 'related',
    reason: 'Asking about duration of the migration being discussed',
    messages: [
      { role: 'user', content: 'We need to migrate our MySQL database to PostgreSQL. We have about 500GB of data.' },
      { role: 'assistant', content: 'For a 500GB migration, consider pgloader — it handles schema conversion and data transfer. For complex schemas, use AWS DMS or a custom ETL pipeline.' },
      { role: 'user', content: 'We have a lot of stored procedures and triggers that need to be rewritten.' },
      { role: 'assistant', content: 'That\'s the hardest part. MySQL and Postgres stored procedure syntax differs significantly. Plan to rewrite them manually. Tools like ora2pg can help with some automatic conversion.' },
      { role: 'user', content: 'Can we do the migration with zero downtime?' },
      { role: 'assistant', content: 'Yes, with dual-write approach: write to both databases during transition, replicate reads gradually. Use logical replication or CDC (Change Data Capture) with Debezium to keep them in sync.' },
      { role: 'user', content: 'The dual-write approach sounds complex.' },
      { role: 'assistant', content: 'It is. A simpler approach: schedule a maintenance window, do the migration, verify data integrity, switch over. For 500GB, the actual data transfer might take a few hours.' },
    ],
    query: 'How long will it take?',
  },

  {
    name: 'API design discussion → "can you show me an example?"',
    category: 'context-dependent',
    expected: 'related',
    reason: 'Asking for example of the API pattern being discussed',
    messages: [
      { role: 'user', content: 'What\'s the difference between REST and GraphQL for a mobile app backend?' },
      { role: 'assistant', content: 'REST: multiple endpoints, fixed response shapes, simpler caching. GraphQL: single endpoint, client specifies exactly what data it needs, great for mobile (less over-fetching).' },
      { role: 'user', content: 'We have limited bandwidth users so reducing payload size matters.' },
      { role: 'assistant', content: 'GraphQL shines here. Instead of fetching /users/1 with all 50 fields, the client requests only name, email, and avatar. Significant bandwidth savings on mobile.' },
      { role: 'user', content: 'How do we handle authentication with GraphQL?' },
      { role: 'assistant', content: 'Same as REST — JWT in the Authorization header. In your GraphQL resolver context, extract and verify the token. Use middleware or directives for field-level auth.' },
    ],
    query: 'Can you show me an example?',
  },

  // ════════════════════════════════════════════
  // CATEGORY 7: Clearly unrelated (baseline)
  // ════════════════════════════════════════════

  {
    name: 'JavaScript debugging → pizza order',
    category: 'clearly-unrelated',
    expected: 'unrelated',
    reason: 'Pizza ordering has zero relation to JavaScript debugging',
    messages: [
      { role: 'user', content: 'I\'m getting "Cannot read property of undefined" in my JavaScript code.' },
      { role: 'assistant', content: 'This means you\'re trying to access a property on something that\'s undefined. Check the variable before the dot — it\'s likely null or undefined.' },
      { role: 'user', content: 'It\'s happening on line 42: user.profile.avatar.url' },
      { role: 'assistant', content: 'One of those is undefined. Use optional chaining: user?.profile?.avatar?.url — returns undefined instead of throwing.' },
      { role: 'user', content: 'That fixed the crash but now I need to handle the undefined case.' },
      { role: 'assistant', content: 'Use nullish coalescing: const avatarUrl = user?.profile?.avatar?.url ?? "/default-avatar.png"' },
      { role: 'user', content: 'Perfect. Now I\'m getting a similar error in my async code.' },
      { role: 'assistant', content: 'In async code, the data might not be loaded yet when you try to access it. Make sure you await the promise and check for undefined before accessing nested properties.' },
    ],
    query: 'What toppings go well on a pepperoni pizza?',
  },

  {
    name: 'Machine learning → relationship advice',
    category: 'clearly-unrelated',
    expected: 'unrelated',
    reason: 'Relationship advice is completely unrelated to ML model training',
    messages: [
      { role: 'user', content: 'My neural network loss isn\'t decreasing after epoch 5.' },
      { role: 'assistant', content: 'Plateau in training loss could indicate: learning rate too high (overshooting), too low (stuck), vanishing gradients, or the model capacity is too small for the task.' },
      { role: 'user', content: 'I\'m using a learning rate of 0.1. Is that too high?' },
      { role: 'assistant', content: 'For most deep learning tasks, 0.1 is quite high. Try 0.001 or 0.0001. Better yet, use a learning rate scheduler that reduces it over time, or use Adam optimizer which adapts per-parameter.' },
      { role: 'user', content: 'Switching to Adam with lr=0.001 helped. Loss is decreasing again.' },
      { role: 'assistant', content: 'Great! Monitor both training and validation loss. If training loss keeps decreasing but validation loss starts increasing, you\'re overfitting.' },
      { role: 'user', content: 'Validation loss started increasing at epoch 20. What should I do?' },
      { role: 'assistant', content: 'Classic overfitting. Options: add dropout layers, use early stopping (stop at epoch 20), add L2 regularization, use data augmentation, or get more training data.' },
    ],
    query: 'How do I know if my partner is losing interest in the relationship?',
  },

  {
    name: 'CSS layout → sports scores',
    category: 'clearly-unrelated',
    expected: 'unrelated',
    reason: 'Sports scores have nothing to do with CSS flexbox',
    messages: [
      { role: 'user', content: 'How do I center a div both horizontally and vertically with CSS?' },
      { role: 'assistant', content: 'Flexbox is the easiest way:\n\n.parent {\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  height: 100vh;\n}' },
      { role: 'user', content: 'What about CSS Grid? Is that better for layouts?' },
      { role: 'assistant', content: 'Grid is better for 2D layouts. Flexbox for 1D (row or column). For centering:\n\n.parent {\n  display: grid;\n  place-items: center;\n  height: 100vh;\n}' },
      { role: 'user', content: 'I need a responsive grid that shows 4 columns on desktop, 2 on tablet, 1 on mobile.' },
      { role: 'assistant', content: 'Use auto-fit with minmax:\n\n.grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));\n  gap: 1rem;\n}' },
    ],
    query: 'Who won the Lakers game last night?',
  },

  {
    name: 'Rust ownership → travel planning',
    category: 'clearly-unrelated',
    expected: 'unrelated',
    reason: 'Travel planning is unrelated to Rust programming',
    messages: [
      { role: 'user', content: 'I don\'t understand Rust\'s ownership system. Why can\'t I use a variable after moving it?' },
      { role: 'assistant', content: 'Rust enforces single ownership to prevent data races. When you assign a = b, ownership moves to a and b is invalidated. This is a compile-time guarantee of memory safety.' },
      { role: 'user', content: 'What if I need to use the data in two places?' },
      { role: 'assistant', content: 'Options: 1) Clone it (deep copy), 2) Use references (&b for shared, &mut b for exclusive), 3) Use Rc<T> for reference counting, or Arc<T> for thread-safe ref counting.' },
      { role: 'user', content: 'When should I use references vs cloning?' },
      { role: 'assistant', content: 'References when you just need to read/borrow temporarily. Clone when you need independent copies. References have zero cost, cloning copies all data. Use references by default, clone when necessary.' },
      { role: 'user', content: 'What about lifetimes? The compiler keeps complaining about lifetime annotations.' },
      { role: 'assistant', content: 'Lifetimes tell the compiler how long references are valid. Usually inferred automatically (elision rules). You only need explicit lifetimes when the compiler can\'t figure it out, typically in function signatures returning references.' },
    ],
    query: 'What are the best places to visit in Japan in April?',
  },

  // ════════════════════════════════════════════
  // CATEGORY 8: Clearly related (baseline)
  // ════════════════════════════════════════════

  {
    name: 'React state management → related follow-up',
    category: 'clearly-related',
    expected: 'related',
    reason: 'Directly continues the React state management discussion',
    messages: [
      { role: 'user', content: 'Should I use Redux or React Context for state management?' },
      { role: 'assistant', content: 'Depends on complexity. Context is fine for simple global state (theme, auth). Redux shines with complex state logic, many state transitions, and when you need middleware.' },
      { role: 'user', content: 'We have a medium-sized e-commerce app with cart, user auth, and product filters.' },
      { role: 'assistant', content: 'For e-commerce, I\'d recommend Zustand or Redux Toolkit. Cart state with complex operations (add, remove, update quantity, apply coupons) benefits from Redux\'s structured approach. RTK simplifies the boilerplate.' },
      { role: 'user', content: 'I\'ve heard Zustand is simpler. How does it compare to Redux Toolkit?' },
      { role: 'assistant', content: 'Zustand: minimal boilerplate, no providers needed, great DX. Redux Toolkit: more structured, better devtools, built-in RTK Query for API caching. For your case, both work. Zustand if you want simplicity, RTK if you want ecosystem.' },
      { role: 'user', content: 'We also need to sync some state with the URL (filters, pagination).' },
      { role: 'assistant', content: 'For URL-synced state, consider using the URL as the source of truth with useSearchParams. Libraries like nuqs or next-usequerystate handle this cleanly. Don\'t duplicate URL state in Redux.' },
    ],
    query: 'What about caching API responses? Does Redux Toolkit handle that well?',
  },

  {
    name: 'Docker compose → related networking question',
    category: 'clearly-related',
    expected: 'related',
    reason: 'Docker networking is directly related to the Docker Compose discussion',
    messages: [
      { role: 'user', content: 'How do I set up a Docker Compose file for a Node.js app with Redis and PostgreSQL?' },
      { role: 'assistant', content: 'Here\'s a basic compose.yml:\n\nservices:\n  app:\n    build: .\n    ports: ["3000:3000"]\n    depends_on: [redis, db]\n  redis:\n    image: redis:7-alpine\n  db:\n    image: postgres:16\n    environment:\n      POSTGRES_PASSWORD: secret' },
      { role: 'user', content: 'How does my app connect to the database? What hostname do I use?' },
      { role: 'assistant', content: 'Use the service name as hostname: "db" for PostgreSQL, "redis" for Redis. Docker Compose creates a network where services are discoverable by name. Connection string: postgres://postgres:secret@db:5432/mydb' },
      { role: 'user', content: 'What if I want to add Nginx as a reverse proxy in front of the app?' },
      { role: 'assistant', content: 'Add an nginx service with a custom config:\n\nnginx:\n  image: nginx:alpine\n  ports: ["80:80"]\n  volumes: ["./nginx.conf:/etc/nginx/nginx.conf"]\n  depends_on: [app]' },
    ],
    query: 'Can two compose projects communicate with each other over a shared network?',
  },

  {
    name: 'SQL query optimization → index question',
    category: 'clearly-related',
    expected: 'related',
    reason: 'Indexing is directly related to SQL query optimization',
    messages: [
      { role: 'user', content: 'My PostgreSQL query with a JOIN on two tables is slow. Both tables have millions of rows.' },
      { role: 'assistant', content: 'Run EXPLAIN ANALYZE on the query. Look for sequential scans, nested loops on large tables, and high actual row counts vs estimates.' },
      { role: 'user', content: 'It shows a hash join which seems OK but the sequential scan on the orders table is slow.' },
      { role: 'assistant', content: 'The sequential scan means no useful index for your WHERE clause or JOIN condition. What columns are in your WHERE and ON clauses?' },
      { role: 'user', content: 'WHERE orders.status = \'active\' AND orders.created_at > \'2024-01-01\' JOIN on orders.user_id = users.id' },
      { role: 'assistant', content: 'Create a composite index: CREATE INDEX idx_orders_status_created ON orders(status, created_at). The user_id probably already has an FK index, but verify.' },
    ],
    query: 'Should I use a B-tree or a GIN index for this?',
  },

  // ════════════════════════════════════════════
  // More scenarios for variety
  // ════════════════════════════════════════════

  {
    name: 'Linux server admin → ask about a pet',
    category: 'long-convo-offtopic',
    expected: 'unrelated',
    reason: 'Pet care is completely unrelated to server administration',
    messages: [
      { role: 'user', content: 'My Ubuntu server is running out of disk space. How do I find what\'s using the most space?' },
      { role: 'assistant', content: 'Run: du -sh /* | sort -rh | head -20 to find the largest directories. Also check df -h for filesystem usage.' },
      { role: 'user', content: '/var/log is taking up 45GB. How do I safely clean it?' },
      { role: 'assistant', content: 'Use journalctl --vacuum-size=500M to trim journal logs. For other logs, set up logrotate if not configured. You can safely truncate large log files: truncate -s 0 /var/log/syslog' },
      { role: 'user', content: 'I also see old Docker images taking up space.' },
      { role: 'assistant', content: 'Run docker system prune -a to remove all unused images, containers, and networks. Add --volumes to also clean unused volumes. Warning: this removes ALL unused resources.' },
      { role: 'user', content: 'That freed up 30GB. Now I want to set up monitoring to prevent this.' },
      { role: 'assistant', content: 'Set up disk space alerts with Prometheus + node_exporter + Alertmanager. Or simpler: a cron job that checks df output and sends an email when usage exceeds 80%.' },
      { role: 'user', content: 'The cron approach sounds simpler. Can you show me the script?' },
      { role: 'assistant', content: '#!/bin/bash\nUSAGE=$(df / | tail -1 | awk \'{print $5}\' | sed \'s/%//\')\nif [ $USAGE -gt 80 ]; then\n  echo "Disk usage is ${USAGE}%" | mail -s "Disk Alert" admin@example.com\nfi' },
    ],
    query: 'My cat has been sneezing a lot lately. Should I take her to the vet?',
  },

  {
    name: 'Terraform infrastructure → fitness question',
    category: 'clearly-unrelated',
    expected: 'unrelated',
    reason: 'Fitness is completely unrelated to infrastructure as code',
    messages: [
      { role: 'user', content: 'How do I manage AWS infrastructure with Terraform?' },
      { role: 'assistant', content: 'Start with main.tf defining your provider and resources. Use terraform init, plan, and apply workflow. Store state remotely in S3 with DynamoDB for locking.' },
      { role: 'user', content: 'How do I organize Terraform for multiple environments (dev, staging, prod)?' },
      { role: 'assistant', content: 'Use workspaces or separate directories per environment. I prefer the directory approach with shared modules:\n\nenvironments/\n  dev/\n  staging/\n  prod/\nmodules/\n  vpc/\n  eks/' },
      { role: 'user', content: 'What about secrets? I don\'t want to commit AWS keys to git.' },
      { role: 'assistant', content: 'Never commit secrets! Use environment variables (AWS_ACCESS_KEY_ID), AWS IAM roles, or a secrets manager. Terraform can read from AWS Secrets Manager or Vault. Use .gitignore for .tfvars files with secrets.' },
    ],
    query: 'What\'s a good beginner weightlifting program for building muscle?',
  },

  {
    name: 'GraphQL schema → "what does that mean exactly?"',
    category: 'context-dependent',
    expected: 'related',
    reason: 'Clarification question about the GraphQL concept just explained',
    messages: [
      { role: 'user', content: 'What\'s the N+1 problem in GraphQL?' },
      { role: 'assistant', content: 'When you query a list of users with their posts, GraphQL resolves each user\'s posts separately. 1 query for users + N queries for each user\'s posts = N+1 queries total.' },
      { role: 'user', content: 'How do I fix it?' },
      { role: 'assistant', content: 'Use DataLoader — it batches and deduplicates database calls within a single request. Instead of N separate queries, DataLoader collects all IDs and makes one batched query.' },
      { role: 'user', content: 'DataLoader uses "batching and caching per request".' },
      { role: 'assistant', content: 'Exactly. Per-request caching means if the same user ID appears twice in one request, DataLoader fetches it only once. The cache is scoped to the request so it doesn\'t leak between users.' },
    ],
    query: 'What does that mean exactly?',
  },

  {
    name: 'CSS animation → completely different language question',
    category: 'clearly-unrelated',
    expected: 'unrelated',
    reason: 'Spanish language learning is unrelated to CSS animations',
    messages: [
      { role: 'user', content: 'How do I create a smooth fade-in animation with CSS?' },
      { role: 'assistant', content: '@keyframes fadeIn {\n  from { opacity: 0; }\n  to { opacity: 1; }\n}\n\n.element {\n  animation: fadeIn 0.3s ease-in;\n}' },
      { role: 'user', content: 'Can I trigger this animation when the element enters the viewport?' },
      { role: 'assistant', content: 'Use Intersection Observer API to add a class when visible:\n\nconst observer = new IntersectionObserver(entries => {\n  entries.forEach(e => e.isIntersecting && e.target.classList.add("visible"));\n});\n\nThen animate .visible instead.' },
      { role: 'user', content: 'What about animating on scroll position, like parallax effects?' },
      { role: 'assistant', content: 'Use CSS scroll-driven animations (new!): animation-timeline: scroll(); Or use a library like GSAP with ScrollTrigger for complex parallax effects.' },
    ],
    query: 'How do you say "thank you" in Spanish?',
  },

  {
    name: 'Discussing Node.js streams → "what about the memory?"',
    category: 'context-dependent',
    expected: 'related',
    reason: 'Memory concern directly relates to Node.js streaming large files',
    messages: [
      { role: 'user', content: 'I need to process a 10GB CSV file in Node.js. Reading it all into memory crashes the process.' },
      { role: 'assistant', content: 'Use streams! fs.createReadStream() processes the file in chunks without loading it all into memory. Pipe it through a CSV parser like csv-parse.' },
      { role: 'user', content: 'How do I transform each row and write to a new file?' },
      { role: 'assistant', content: 'Chain streams: readStream.pipe(csvParser).pipe(transformer).pipe(writeStream). The transformer is a Transform stream where you modify each row.' },
      { role: 'user', content: 'The process still seems to use a lot of memory. Maybe the write stream is slower than read?' },
      { role: 'assistant', content: 'That\'s backpressure! When the writable can\'t keep up, data buffers in memory. Node streams handle this automatically with pipe(), but check if you\'re manually pushing data without respecting the return value of write().' },
    ],
    query: 'What about the memory? How do I monitor it?',
  },

  {
    name: 'Regex discussion → philosophy question',
    category: 'clearly-unrelated',
    expected: 'unrelated',
    reason: 'Philosophy of consciousness is unrelated to regex patterns',
    messages: [
      { role: 'user', content: 'I need a regex to validate email addresses.' },
      { role: 'assistant', content: 'A practical regex: /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/ — catches most valid emails without being overly strict. For production, use a library like validator.js.' },
      { role: 'user', content: 'What about matching phone numbers in different formats?' },
      { role: 'assistant', content: '/^\\+?[1-9]\\d{1,14}$/ for international E.164 format. For US specifically: /^\\(?\\d{3}\\)?[-\\s.]?\\d{3}[-\\s.]?\\d{4}$/' },
      { role: 'user', content: 'How do I make regex more readable with named groups?' },
      { role: 'assistant', content: 'Use (?<name>...) syntax:\n\n/(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})/\n\nAccess with match.groups.year, match.groups.month, etc.' },
      { role: 'user', content: 'Can I use named groups in the replacement string?' },
      { role: 'assistant', content: 'Yes! Use $<name> in the replacement: "2024-03-15".replace(/(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})/, "$<month>/$<day>/$<year>") gives "03/15/2024"' },
    ],
    query: 'Do you think consciousness is an emergent property of complex systems?',
  },

  {
    name: 'AWS Lambda → "new topic: explain blockchain"',
    category: 'clearly-unrelated',
    expected: 'unrelated',
    reason: 'User explicitly signals a new topic about blockchain',
    messages: [
      { role: 'user', content: 'How do I reduce cold start times for AWS Lambda functions?' },
      { role: 'assistant', content: 'Key strategies: use smaller deployment packages, choose a faster runtime (Go, Rust > Python > Java), use provisioned concurrency for critical functions, and keep functions warm with scheduled invocations.' },
      { role: 'user', content: 'We\'re using Node.js. What\'s the typical cold start time?' },
      { role: 'assistant', content: 'Node.js cold starts are typically 100-500ms depending on package size. Keep node_modules minimal, use esbuild/webpack to bundle, and lazy-load heavy dependencies.' },
      { role: 'user', content: 'How much does provisioned concurrency cost?' },
      { role: 'assistant', content: 'About $0.0000041667 per GB-second of provisioned concurrency, plus the usual invocation costs. For a 512MB function with 10 provisioned instances running 24/7, roughly $55/month.' },
    ],
    query: 'New topic: can you explain how blockchain consensus mechanisms work?',
  },

  {
    name: 'Writing a REST API → "that endpoint" follow-up',
    category: 'clearly-related',
    expected: 'related',
    reason: 'Referring to the specific endpoint discussed in the conversation',
    messages: [
      { role: 'user', content: 'I\'m designing a REST API for a todo app. What endpoints do I need?' },
      { role: 'assistant', content: 'Basic CRUD:\n- GET /todos (list all)\n- GET /todos/:id (get one)\n- POST /todos (create)\n- PUT /todos/:id (update)\n- DELETE /todos/:id (delete)\n\nOptional: PATCH /todos/:id for partial updates.' },
      { role: 'user', content: 'Should the POST endpoint return the created todo or just a 201 status?' },
      { role: 'assistant', content: 'Return the created resource with 201. Include the server-generated id, createdAt, etc. This saves the client from making a follow-up GET request.' },
      { role: 'user', content: 'What about filtering? I want to filter todos by status (completed/pending).' },
      { role: 'assistant', content: 'Use query parameters: GET /todos?status=completed&sort=createdAt&order=desc. Keep the base endpoint clean and use queries for filtering, sorting, and pagination.' },
    ],
    query: 'Should that endpoint also support searching by title?',
  },

  {
    name: 'Debugging memory leak → "do you like working with code?"',
    category: 'clearly-unrelated',
    expected: 'unrelated',
    reason: 'Meta question about AI preferences is unrelated to memory leak debugging',
    messages: [
      { role: 'user', content: 'My Node.js server\'s memory usage keeps growing over time until it crashes.' },
      { role: 'assistant', content: 'Sounds like a memory leak. Common causes: unclosed event listeners, growing caches without eviction, closures retaining references, and unreleased timers.' },
      { role: 'user', content: 'How do I find the leak?' },
      { role: 'assistant', content: 'Take heap snapshots with --inspect flag and Chrome DevTools. Compare snapshots over time — look for objects that keep growing. The "Retained Size" column shows how much memory each object tree holds.' },
      { role: 'user', content: 'I found a growing array of WebSocket connections that aren\'t being cleaned up on disconnect.' },
      { role: 'assistant', content: 'That\'s a common one! Make sure you remove connections from your array/map in the close/disconnect handler. Also set up a periodic cleanup that removes stale connections.' },
    ],
    query: 'Do you actually enjoy helping people with code, or is it just what you\'re programmed to do?',
  },

  {
    name: 'Encryption discussion → "is that secure enough for HIPAA?"',
    category: 'context-dependent',
    expected: 'related',
    reason: 'HIPAA compliance question directly relates to the encryption being discussed',
    messages: [
      { role: 'user', content: 'What encryption should I use for storing sensitive user data in my database?' },
      { role: 'assistant', content: 'AES-256-GCM for field-level encryption. Use a KMS (AWS KMS, HashiCorp Vault) for key management. Never store encryption keys alongside the data.' },
      { role: 'user', content: 'We\'re storing medical records. Is field-level encryption enough?' },
      { role: 'assistant', content: 'For medical data, you want defense in depth: TDE (transparent data encryption) at the database level, field-level encryption for the most sensitive fields, TLS for data in transit, and proper access controls.' },
      { role: 'user', content: 'Should we also encrypt data in our application logs?' },
      { role: 'assistant', content: 'Absolutely. Audit logs should be encrypted and immutable. Make sure PHI (Protected Health Information) never appears in logs. Use structured logging with field masking for sensitive data.' },
    ],
    query: 'Is that secure enough for HIPAA?',
  },

  {
    name: 'React Native mobile dev → ask about a book',
    category: 'clearly-unrelated',
    expected: 'unrelated',
    reason: 'Book recommendations are unrelated to React Native development',
    messages: [
      { role: 'user', content: 'Should I use React Native or Flutter for a new mobile app?' },
      { role: 'assistant', content: 'Both are excellent. React Native if your team knows JavaScript/React. Flutter if you want the best performance and UI consistency. React Native has a larger ecosystem; Flutter has better tooling and hot reload.' },
      { role: 'user', content: 'We\'re a React web team so React Native makes sense. Any gotchas?' },
      { role: 'assistant', content: 'Navigation is different from web (use React Navigation), styling uses a subset of CSS (no cascading), and you\'ll need native modules for some device features. Testing on real devices early is crucial.' },
      { role: 'user', content: 'How do we handle push notifications?' },
      { role: 'assistant', content: 'Use react-native-firebase or Expo Notifications. Firebase Cloud Messaging (FCM) for Android, APNs for iOS. Both platforms need separate setup but libraries abstract most of it.' },
    ],
    query: 'Can you recommend a good fiction book to read this weekend?',
  },

  {
    name: 'Webpack config → "wait, does that affect tree shaking?"',
    category: 'clearly-related',
    expected: 'related',
    reason: 'Tree shaking is directly part of webpack bundling discussion',
    messages: [
      { role: 'user', content: 'My webpack bundle is 2.5MB. How do I reduce it?' },
      { role: 'assistant', content: 'Start with webpack-bundle-analyzer to visualize what\'s taking space. Common wins: code splitting with dynamic imports, tree shaking unused exports, and replacing heavy libraries (moment.js → date-fns).' },
      { role: 'user', content: 'The analyzer shows lodash taking 500KB even though I only use debounce and throttle.' },
      { role: 'assistant', content: 'Import specifically: import debounce from "lodash/debounce" instead of import { debounce } from "lodash". Or switch to lodash-es which supports tree shaking.' },
      { role: 'user', content: 'I switched to lodash-es but the bundle size didn\'t change.' },
      { role: 'assistant', content: 'Make sure sideEffects: false is set in lodash-es package.json (it should be). Also check your babel config — @babel/preset-env with modules: false is required for tree shaking to work.' },
    ],
    query: 'Wait, does that affect tree shaking if I have commonjs modules in the mix?',
  },

  {
    name: 'Microservices → "how many developers do you need for that?"',
    category: 'context-dependent',
    expected: 'related',
    reason: 'Team size question relates to the microservices architecture being planned',
    messages: [
      { role: 'user', content: 'We\'re considering breaking our monolith into microservices. Where do we start?' },
      { role: 'assistant', content: 'Start with the strangler fig pattern: identify a bounded context (e.g., user auth, payments), extract it into a separate service, route traffic to the new service, and gradually migrate.' },
      { role: 'user', content: 'We were thinking of starting with the payment system since it\'s most independent.' },
      { role: 'assistant', content: 'Good choice! Payments often has clear boundaries. You\'ll need: its own database, well-defined API contracts, idempotent operations (crucial for payments), and an event bus for notifying other services of payment events.' },
      { role: 'user', content: 'We\'re a team of 8 engineers. Is that enough for microservices?' },
      { role: 'assistant', content: 'Amazon\'s two-pizza team rule suggests 6-8 per service. With 8 total, I\'d extract 2-3 services max. Each service adds operational overhead (deployment, monitoring, debugging across services).' },
    ],
    query: 'How many developers would you need to properly maintain 10 microservices?',
  },

  {
    name: 'OAuth implementation → "what about cookies?"',
    category: 'clearly-related',
    expected: 'related',
    reason: 'Cookies are a key part of auth/session management being discussed',
    messages: [
      { role: 'user', content: 'I\'m implementing OAuth 2.0 login with Google for my web app. What\'s the flow?' },
      { role: 'assistant', content: 'Authorization Code flow:\n1. Redirect user to Google\'s auth URL with your client_id\n2. User consents, Google redirects back with an auth code\n3. Your server exchanges the code for access + refresh tokens\n4. Use the access token to fetch user info from Google\'s API' },
      { role: 'user', content: 'Where should I store the tokens on the client side?' },
      { role: 'assistant', content: 'Don\'t store tokens on the client! Use the Backend For Frontend (BFF) pattern: your server holds the tokens and issues a session cookie to the browser. The cookie should be httpOnly, secure, sameSite=strict.' },
      { role: 'user', content: 'What happens when the access token expires?' },
      { role: 'assistant', content: 'Your server uses the refresh token to get a new access token from Google. This happens transparently — the user just sees their session continue. Store refresh tokens encrypted in your database.' },
    ],
    query: 'What about cookies? Should they be first-party or third-party?',
  },
];

// ─── Test Runner ───────────────────────────────────────────────

const COLORS = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  dim: '\x1b[2m',
  reset: '\x1b[0m',
  bold: '\x1b[1m',
};

function run() {
  let passed = 0;
  let failed = 0;
  const failures = [];
  const categoryStats = {};

  console.log(`\n${COLORS.bold}═══ Realistic Relevance Tests (${scenarios.length} scenarios) ═══${COLORS.reset}\n`);

  for (const s of scenarios) {
    const result = analyzeRelevance(s.query, s.messages);
    const actual = result.related ? 'related' : 'unrelated';
    const ok = actual === s.expected;

    if (!categoryStats[s.category]) categoryStats[s.category] = { pass: 0, fail: 0 };

    if (ok) {
      passed++;
      categoryStats[s.category].pass++;
      console.log(`  ${COLORS.green}✓${COLORS.reset} ${s.name} ${COLORS.dim}(${actual}, score=${result.score.toFixed(2)})${COLORS.reset}`);
    } else {
      failed++;
      categoryStats[s.category].fail++;
      failures.push({ ...s, actual, result });
      console.log(`  ${COLORS.red}✗${COLORS.reset} ${s.name}`);
      console.log(`    ${COLORS.red}expected=${s.expected} actual=${actual} score=${result.score.toFixed(2)}${COLORS.reset}`);
      console.log(`    ${COLORS.dim}reason: ${s.reason}${COLORS.reset}`);
      console.log(`    ${COLORS.dim}overlap: [${result.overlapTerms?.join(', ')}] domains: conv=${result.convoDomains?.join(',')} query=${result.queryDomains?.join(',')}${COLORS.reset}`);
    }
  }

  console.log(`\n${COLORS.bold}── Category Breakdown ──${COLORS.reset}`);
  for (const [cat, stats] of Object.entries(categoryStats).sort()) {
    const total = stats.pass + stats.fail;
    const pct = ((stats.pass / total) * 100).toFixed(0);
    const color = stats.fail === 0 ? COLORS.green : COLORS.red;
    console.log(`  ${color}${cat}${COLORS.reset}: ${stats.pass}/${total} (${pct}%)`);
  }

  console.log(`\n${COLORS.bold}── Summary ──${COLORS.reset}`);
  console.log(`  Total: ${scenarios.length} | ${COLORS.green}Passed: ${passed}${COLORS.reset} | ${COLORS.red}Failed: ${failed}${COLORS.reset} | Accuracy: ${((passed / scenarios.length) * 100).toFixed(1)}%\n`);

  // Generate report data for file output
  return { passed, failed, total: scenarios.length, failures, categoryStats };
}

const results = run();

// Generate markdown report
const report = generateReport(results);
const reportPath = new URL('../../classifier/RELEVANCE-REALISTIC-REPORT.md', import.meta.url).pathname;

import { writeFileSync } from 'fs';
writeFileSync(reportPath, report);
console.log(`Report saved to ${reportPath}`);

function generateReport({ passed, failed, total, failures, categoryStats }) {
  const accuracy = ((passed / total) * 100).toFixed(1);
  const lines = [
    `# Realistic Relevance Test Report`,
    ``,
    `**Date:** ${new Date().toISOString().split('T')[0]}`,
    `**Total Scenarios:** ${total}`,
    `**Passed:** ${passed} | **Failed:** ${failed} | **Accuracy:** ${accuracy}%`,
    ``,
    `## Category Breakdown`,
    ``,
    `| Category | Pass | Fail | Total | Accuracy |`,
    `|----------|------|------|-------|----------|`,
  ];

  for (const [cat, stats] of Object.entries(categoryStats).sort()) {
    const t = stats.pass + stats.fail;
    const pct = ((stats.pass / t) * 100).toFixed(0);
    lines.push(`| ${cat} | ${stats.pass} | ${stats.fail} | ${t} | ${pct}% |`);
  }

  if (failures.length > 0) {
    lines.push('', '## Failures', '');
    for (const f of failures) {
      lines.push(`### ✗ ${f.name}`);
      lines.push(`- **Category:** ${f.category}`);
      lines.push(`- **Expected:** ${f.expected} | **Actual:** ${f.actual} | **Score:** ${f.result.score.toFixed(2)}`);
      lines.push(`- **Query:** "${f.query}"`);
      lines.push(`- **Reason:** ${f.reason}`);
      lines.push(`- **Overlap terms:** [${f.result.overlapTerms?.join(', ')}]`);
      lines.push(`- **Conv domains:** [${f.result.convoDomains?.join(', ')}]`);
      lines.push(`- **Query domains:** [${f.result.queryDomains?.join(', ')}]`);
      lines.push('');
    }
  } else {
    lines.push('', '## 🎉 All tests passed!', '');
  }

  lines.push('', '## Test Categories', '');
  lines.push('1. **long-convo-offtopic** — Long conversation with random off-topic query inserted');
  lines.push('2. **gradual-drift** — Topic gradually drifts across domains');
  lines.push('3. **multi-thread** — User switches topics then returns to earlier one');
  lines.push('4. **ambiguous-query** — Could be related or not depending on interpretation');
  lines.push('5. **short-tangent** — Brief off-topic then back to main topic');
  lines.push('6. **context-dependent** — Looks unrelated but IS related given context');
  lines.push('7. **clearly-unrelated** — Obvious topic change (baseline)');
  lines.push('8. **clearly-related** — Obvious continuation (baseline)');
  lines.push('');

  return lines.join('\n');
}
