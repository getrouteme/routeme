import { classify, pickModel } from './src/lib/classifier.js';

const stack = [
  {byokId: 'claude-sonnet-4.6', provider: 'anthropic', model: 'claude-sonnet-4-6-20260217', tier: 'premium'},
  {byokId: 'gemini-2.0-flash', provider: 'google', model: 'gemini-2.0-flash', tier: 'free'},
  {byokId: 'llama-3.3-70b', provider: 'groq', model: 'llama-3.3-70b-versatile', tier: 'free'},
  {byokId: 'deepseek-v3.2', provider: 'deepseek', model: 'deepseek-v3.2', tier: 'budget'},
  {byokId: 'grok-4.1-fast', provider: 'xai', model: 'grok-4.1-fast', tier: 'budget'},
];

const tests = [
  'what is the capital of france',
  'write a full stack web app with auth, database, and deployment pipeline',
  'translate hello to japanese',
  'prove that the square root of 2 is irrational using proof by contradiction',
  'hey',
  'analyze the pros and cons of microservices vs monolith architecture for a startup with 3 engineers',
  'describe this image',
  'what does GDP stand for',
  'debug this segfault in my C code that uses pointer arithmetic and linked lists across multiple files',
  'write me a short bio for twitter',
  'explain quantum entanglement in detail with examples',
  'how do you say goodbye in french',
  'give me 5 name ideas for a coffee shop',
  'What is the capital of France? Also, can you write me a full authentication system with JWT tokens?',
  'translate hello to spanish. Also explain the theory of relativity in detail with examples',
  'hey what time is it? and also build me a REST API with pagination and rate limiting',
];

for (const prompt of tests) {
  const c = classify(prompt);
  const pick = pickModel(c, stack, { conservative: true });
  console.log(`"${prompt.slice(0, 60)}"`);
  console.log(`  ${c.complexity}/${c.taskType} (conf: ${c.confidence}) → ${pick.byokId}`);
  console.log(`  ${pick.reason}`);
  console.log();
}
