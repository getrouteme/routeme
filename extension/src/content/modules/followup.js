// ══════════════════════════════════════════
// SHORT FOLLOW-UP DETECTION
// ══════════════════════════════════════════

const SHORT_FOLLOWUP_PATTERNS = [
  /^(yes|no|yeah|yep|nope|nah|ok|okay|sure|do it|go ahead|please|thanks|ty|thx|more|continue|go on|explain|elaborate|why|how|what|when|where|and|but|so|meaning|show me|try again|retry|redo)[.?!]?$/i,
  /^(sounds good|got it|makes sense|i see|right|correct|exactly|perfect|great|nice|cool|awesome|lol|haha|hmm|interesting)\.?$/i,
  /^(yes|yeah|yep|sure|ok|okay|go ahead|please)\s+(do it|go ahead|please|thanks|that works|sounds good|let's go|proceed)\.?$/i,
  /^(thanks|thank you|thx)\s+(do it|go ahead|sounds good|that works|let's go|proceed|please)\.?$/i,
];

function isShortFollowup(text) {
  const normalized = normalize(text);
  const words = normalized.trim().split(/\s+/);
  if (words.length > 5) return false;
  const cleaned = normalized.trim().replace(/[.!?,]+$/, '');
  return SHORT_FOLLOWUP_PATTERNS.some(p => p.test(cleaned));
}

// ══════════════════════════════════════════
// PASTED CODE DETECTION
// ══════════════════════════════════════════

function hasPastedCode(text) {
  const lines = text.split('\n');
  if (lines.length < 3) return false;

  const codeIndicators = [
    /^\s*(import |from |const |let |var |function |class |def |async |return |if \(|for \(|while \()/,
    /^\s*(public |private |protected |static |void |int |string |bool )/i,
    /[{};]\s*$/,
    /^\s*\/\/|^\s*#|^\s*\*|^\s*\/\*/,
    /=>\s*[{(]|\.then\(|\.catch\(|await /,
    /^\s*<\/?[a-z]+[\s>]/i,
    /^\s*@(import|media|keyframes|mixin|include)/,
    /^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP)\s/i,
  ];

  let codeLineCount = 0;
  for (const line of lines) {
    if (codeIndicators.some(p => p.test(line))) codeLineCount++;
  }

  return codeLineCount / lines.length > 0.3;
}
