import { classify } from './src/lib/classifier.js';
import { normalize } from './src/lib/normalizer.js';

const tests = [
  'whats the capital of france',
  'wut is an api',
  'my code dont work pls help',
  'eli5 quantum physics',
  'thx',
  'heyyyy how r u',
  'can u build me a webapp w/ auth',
  'howdo i fix my databse',
  'WHATS THE MEANING OF LIFE',
  'gimme 5 name ideas 4 a coffee shop',
  'y does my react app keep crashinggg',
  'tldr this article',
  'i wanna learn abt algorithms',
  'write me a functin taht sorts an array',
];

for (const raw of tests) {
  const normalized = normalize(raw);
  const c = classify(raw);
  console.log(`"${raw}"`);
  if (normalized !== raw.trim().toLowerCase()) {
    console.log(`  normalized: "${normalized}"`);
  }
  console.log(`  → ${c.complexity}/${c.taskType} (conf: ${c.confidence})`);
  console.log();
}
