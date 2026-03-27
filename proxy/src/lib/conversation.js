import { normalize } from './normalizer.js';

/**
 * BYOK Conversation Intelligence — analyzes message context for smart routing.
 * Used by the proxy to detect:
 * - Short follow-ups that should inherit the previous model
 * - Unrelated queries mid-conversation that can route to free models
 * - Pasted code blocks without markdown formatting
 * - Ambiguous terms that mean different things in code vs everyday English
 *
 * Synced with extension content.js (Mar 2026).
 */

// ══════════════════════════════════════════
// SHORT FOLLOW-UP DETECTION
// ══════════════════════════════════════════

const SHORT_FOLLOWUP_PATTERNS = [
  /^(yes|no|yeah|yep|nope|nah|ok|okay|sure|do it|go ahead|please|thanks|ty|thx|more|continue|go on|explain|elaborate|why|how|what|when|where|and|but|so|meaning|show me|try again|retry|redo)[.?!]?$/i,
  /^(sounds good|got it|makes sense|i see|right|correct|exactly|perfect|great|nice|cool|awesome|lol|haha|hmm|interesting)\.?$/i,
  /^(yes|yeah|yep|sure|ok|okay|go ahead|please)\s+(do it|go ahead|please|thanks|that works|sounds good|let's go|proceed)\.?$/i,
  /^(thanks|thank you|thx)\s+(do it|go ahead|sounds good|that works|let's go|proceed|please)\.?$/i,
];

export function isShortFollowup(text) {
  const normalized = normalize(text);
  const words = normalized.trim().split(/\s+/);
  if (words.length > 5) return false;
  const cleaned = normalized.trim().replace(/[.!?,]+$/, '');
  return SHORT_FOLLOWUP_PATTERNS.some(p => p.test(cleaned));
}

// ══════════════════════════════════════════
// PASTED CODE DETECTION
// ══════════════════════════════════════════

const CODE_LINE_PATTERNS = [
  /^\s*(import |from |const |let |var |function |class |def |async |return |if \(|for \(|while \()/,
  /^\s*(public |private |protected |static |void |int |string |bool )/i,
  /[{};]\s*$/,
  /^\s*\/\/|^\s*#|^\s*\*|^\s*\/\*/,
  /=>\s*[{(]|\.then\(|\.catch\(|await /,
  /^\s*<\/?[a-z]+[\s>]/i,
  /^\s*@(import|media|keyframes|mixin|include)/,
  /^\s*(SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP)\s/i,
  /^\s*(print|println|printf|echo|console\.log|fmt\.Print|System\.out)/,
  /^\s*\w+\s*=\s*[{\[\('"]/,  // assignment patterns
  /^\s*(elif|elsif|else if|catch|except|finally|case |default:)/,
  /^\s*(require|module\.exports|export default|export const)/,
];

export function hasPastedCode(text) {
  const lines = text.split('\n');
  if (lines.length < 3) return false;

  let codeLineCount = 0;
  for (const line of lines) {
    if (line.trim().length === 0) continue; // skip blank lines
    if (CODE_LINE_PATTERNS.some(p => p.test(line))) codeLineCount++;
  }

  const nonBlankLines = lines.filter(l => l.trim().length > 0).length;
  if (nonBlankLines === 0) return false;

  return codeLineCount / nonBlankLines > 0.3;
}

// ══════════════════════════════════════════
// AMBIGUOUS TERM DISAMBIGUATION
// ══════════════════════════════════════════
// Words that mean different things in code vs everyday English.
// Each entry maps to neighbor words that pin the term to a specific domain.
// If an overlapping keyword resolves to a DIFFERENT domain than the conversation,
// it's a false match and gets excluded from overlap scoring.

const AMBIGUOUS_TERMS = {
  'return': {
    code:     /\b(value|function|null|void|statement|type|async|promise|await|method|call|undefined|boolean|string|int|array|object|result|output|error|throw|yield|exit)\b/i,
    shopping: /\b(shirt|pants|shoes|item|product|store|amazon|refund|exchange|receipt|package|order|bought|purchased|policy|label|shipping)\b/i,
    general:  /\b(home|back|soon|later|trip|visit|favor|investment)\b/i,
  },
  'class': {
    code:     /\b(method|constructor|extends|implements|instance|abstract|interface|static|public|private|inherit\w*|object|super|new|prototype|component|model|base|override|encapsulat\w*|polymorphi\w*|subclass|superclass|instantiat\w*|python|java|typescript|react)\b/i,
    education:/\b(semester|school|teacher|professor|grade|schedule|take|course|student|lecture|homework|exam|college|university|enroll|credit|degree|major|minor|gpa)\b/i,
    general:  /\b(first|world|upper|middle|lower|working|social|economy|business)\b/i,
  },
  'server': {
    code:     /\b(api|node|express|crash|deploy|port|http|https|request|response|database|nginx|apache|docker|host|endpoint|socket|proxy|backend|process|restart|log|error|memory|cpu)\b/i,
    food:     /\b(restaurant|waiter|waitress|tip|food|table|order|menu|dish|rude|friendly|service|seated|reservation|bartender)\b/i,
  },
  'object': {
    code:     /\b(property|method|key|value|json|prototype|instance|class|constructor|array|type|parse|stringify|entries|assign|freeze|spread|destructure|immutable)\b/i,
    general:  /\b(physical|found|heavy|sharp|moving|flying|unidentified|foreign|shiny|round|small|large)\b/i,
  },
  'table': {
    code:     /\b(database|sql|schema|column|row|query|join|index|primary|foreign|key|insert|select|drop|create|alter|migrate|relation|normalize)\b/i,
    furniture:/\b(dining|kitchen|coffee|desk|chair|wood|ikea|room|buy|sit|eat|surface|leg|fold|round|square)\b/i,
  },
  'branch': {
    code:     /\b(git|merge|checkout|main|master|feature|pull|push|commit|rebase|remote|origin|repository|diff|conflict|pr|review)\b/i,
    general:  /\b(tree|bank|office|local|location|manager|open|nearest|drive)\b/i,
  },
  'push': {
    code:     /\b(git|remote|origin|commit|force|array|stack|notification|event|deploy|upstream|branch)\b/i,
    general:  /\b(button|door|hard|baby|stroller|car|limit|boundary|exercise|ups)\b/i,
  },
  'pull': {
    code:     /\b(request|git|merge|origin|remote|branch|upstream|image|docker|fetch)\b/i,
    general:  /\b(muscle|door|handle|trigger|weight|over|apart|string|tooth|lever)\b/i,
  },
  'port': {
    code:     /\b(number|3000|8080|5000|443|80|listen|forward|open|close|bind|tcp|udp|socket|container|expose|firewall|localhost)\b/i,
    travel:   /\b(ship|boat|harbor|dock|cruise|sea|ocean|cargo|authority|wine)\b/i,
  },
  'bug': {
    code:     /\b(fix|debug|report|issue|error|crash|reproduce|ticket|tracker|regression|patch|log|stack|trace|test|found)\b/i,
    general:  /\b(insect|spider|bite|spray|repellent|garden|house|bed|mosquito|ant|fly|creepy)\b/i,
  },
  'node': {
    code:     /\b(javascript|npm|express|module|require|package|runtime|version|install|server|backend|async|event|loop|stream|buffer|v18|v20|v22)\b/i,
    general:  /\b(lymph|body|network|graph|tree|linked|list|point|connection)\b/i,
  },
  'key': {
    code:     /\b(api|value|object|property|json|pair|primary|foreign|ssh|encryption|decrypt|public|private|secret|token|env|environment|hash|sign)\b/i,
    general:  /\b(car|house|door|lock|lost|copy|chain|ring|piano|keyboard|find|spare|master)\b/i,
  },
  'token': {
    code:     /\b(api|auth|jwt|oauth|bearer|access|refresh|session|parse|lexer|csrf|authentication|header|expir|secret|sign|verify)\b/i,
    general:  /\b(arcade|game|subway|bus|gesture|appreciation|gift|vending|coin|slot)\b/i,
  },
  'thread': {
    code:     /\b(process|concurrent|parallel|mutex|lock|safe|pool|worker|async|race|condition|deadlock|synchron|spawn|join|cpu|core)\b/i,
    general:  /\b(needle|sew|fabric|cotton|clothing|discussion|forum|conversation|post|reply|count|bed|sheet)\b/i,
  },
  'stack': {
    code:     /\b(overflow|trace|error|call|push|pop|data|structure|memory|heap|queue|lifo|tech|full|developer|mean|mern|lamp|framework)\b/i,
    general:  /\b(pancake|paper|book|plate|pile|hay|chip|poker|deck)\b/i,
  },
  'cache': {
    code:     /\b(redis|memory|clear|invalidat|hit|miss|ttl|expire|store|layer|cdn|browser|http|header|warm|cold|evict|lru|memcached)\b/i,
    general:  /\b(hidden|treasure|weapon|secret|stash|supply|food|emergency|geocach)\b/i,
  },
  'log': {
    code:     /\b(console|error|debug|info|warn|file|output|print|level|format|rotate|stream|tail|grep|stdout|stderr|logger|winston|morgan)\b/i,
    general:  /\b(wood|fire|cabin|tree|fell|chop|timber|camp|fireplace)\b/i,
  },
  'host': {
    code:     /\b(server|localhost|domain|name|ip|address|port|deploy|virtual|docker|container|web|cloud|provider|ssh|remote)\b/i,
    general:  /\b(party|event|dinner|guest|airbnb|show|tv|podcast|ceremony|wedding)\b/i,
  },
  'patch': {
    code:     /\b(update|fix|bug|security|version|release|apply|merge|hotfix|software|firmware|deploy|npm|pip)\b/i,
    general:  /\b(eye|skin|nicotine|pumpkin|garden|sew|fabric|tire|road|repair|cabbage)\b/i,
  },
  'pipe': {
    code:     /\b(stdin|stdout|unix|linux|command|shell|bash|operator|stream|transform|chain|named|ipc|process)\b/i,
    general:  /\b(water|plumb|smoke|tobacco|metal|copper|pvc|drain|leak|burst|fitting|wrench)\b/i,
  },
  'fork': {
    code:     /\b(process|git|repository|repo|child|parent|exec|spawn|github|clone|open.?source|upstream)\b/i,
    general:  /\b(road|knife|eat|dinner|tuning|river|path|utensil|spoon|fork.?lift)\b/i,
  },
  'mount': {
    code:     /\b(file.?system|volume|disk|drive|docker|container|component|react|render|lifecycle|unmount|partition|nfs|usb)\b/i,
    general:  /\b(mountain|horse|everest|climb|bike|tv|wall|frame|picture|display)\b/i,
  },
  'pool': {
    code:     /\b(connection|thread|worker|database|process|resource|memory|object|buffer|allocation|max|size|limit|reuse)\b/i,
    general:  /\b(swimming|water|car|dead|gene|blood|betting|billiard|ball|float|dive|chlorine)\b/i,
  },
  'root': {
    code:     /\b(user|admin|sudo|permission|access|directory|path|file|system|linux|ssh|privileges|install|cause)\b/i,
    general:  /\b(tree|plant|hair|tooth|canal|beer|vegetable|square|cause|deep|grass)\b/i,
  },
  'deploy': {
    code:     /\b(server|production|staging|cloud|aws|vercel|heroku|netlify|docker|ci|cd|pipeline|build|release|rollback|container)\b/i,
    general:  /\b(troops|military|army|parachute|airbag|strategy|resources|personnel)\b/i,
  },
  'model': {
    code:     /\b(data|schema|database|orm|django|rails|mvc|mongoose|sequelize|migration|relation|field|attribute|instance|class|train|neural|machine.?learning|ai|gpt|llm|fine.?tune|weight|parameter|inference)\b/i,
    general:  /\b(fashion|runway|pose|photo|shoot|agency|supermodel|3d|scale|airplane|car|kit|hobby|clay|paint|house|price|predict)\b/i,
  },
  'container': {
    code:     /\b(docker|kubernetes|k8s|pod|image|registry|volume|port|orchestrat|microservice|deploy|runtime|build|compose|swarm)\b/i,
    general:  /\b(food|storage|plastic|glass|lid|kitchen|tupperware|box|shipping|cargo|soup|store|refrigerat|freeze|pantry)\b/i,
  },
  'image': {
    code:     /\b(docker|container|build|pull|push|registry|tag|layer|base|runtime|png|jpg|svg|upload|render|canvas|pixel|resize|compress|cdn|blob|buffer|binary)\b/i,
    general:  /\b(body|self|brand|reputation|public|mirror|mental|perception|photo|camera|selfie|portrait|picture)\b/i,
  },
  'shell': {
    code:     /\b(bash|zsh|terminal|command|script|unix|linux|pipe|stdin|stdout|exec|spawn|subprocess|ssh|prompt|environment|variable|path)\b/i,
    general:  /\b(sea|beach|ocean|turtle|egg|snail|clam|oyster|shotgun|bullet|casing|taco|pasta|pastry)\b/i,
  },
  'window': {
    code:     /\b(browser|dom|global|object|event|popup|modal|dialog|alert|resize|scroll|viewport|frame|iframe|open|close|focus|blur|javascript|electron)\b/i,
    general:  /\b(house|room|glass|curtain|blind|clean|broken|pane|sill|view|install|replace|open|shut)\b/i,
  },
  'driver': {
    code:     /\b(database|browser|device|kernel|gpu|printer|install|update|selenium|webdriver|chrome|module|hardware|usb|bluetooth)\b/i,
    general:  /\b(car|truck|taxi|uber|lyft|license|road|drunk|reckless|formula|racing|golf|screw|nail)\b/i,
  },
  'link': {
    code:     /\b(url|href|anchor|click|redirect|hyperlink|broken|dead|external|internal|deep|symlink|symbolic|hard|linker|compile|library)\b/i,
    general:  /\b(chain|cuff|golf|sausage|missing|weak|connection|relationship|friendship)\b/i,
  },
  'field': {
    code:     /\b(input|form|text|database|column|schema|hidden|required|validation|readonly|struct|class|property|attribute|json|object)\b/i,
    general:  /\b(soccer|football|baseball|farm|crop|wheat|corn|grass|open|magnetic|electric|force|study|research|expert|medicine)\b/i,
  },
  'record': {
    code:     /\b(database|row|insert|update|delete|query|table|entry|log|struct|type|typescript|immutable)\b/i,
    general:  /\b(world|break|set|vinyl|album|music|audio|video|tape|player|studio|guinness|personal|best|time|speed)\b/i,
  },
  'cell': {
    code:     /\b(spreadsheet|excel|csv|table|grid|row|column|format|value|formula|notebook|jupyter|colab)\b/i,
    general:  /\b(biology|blood|body|cancer|membrane|nucleus|division|phone|battery|prison|jail|solar|fuel)\b/i,
  },
  'view': {
    code:     /\b(mvc|template|render|component|page|html|dom|layout|route|controller|model|django|rails|react|frontend|ui)\b/i,
    general:  /\b(mountain|ocean|scenic|beautiful|room|hotel|window|opinion|point|perspective|political|world)\b/i,
  },
  'run': {
    code:     /\b(script|command|program|server|test|build|docker|npm|node|python|execute|process|pipeline|ci|terminal|cron|task|job|migration)\b/i,
    general:  /\b(mile|marathon|jog|sprint|track|race|exercise|morning|shoes|treadmill|park|trail|knee|fitness)\b/i,
  },
  'execute': {
    code:     /\b(command|query|sql|script|function|program|process|shell|terminal|runtime|async|batch|task|cron)\b/i,
    general:  /\b(plan|strategy|order|will|estate|legal|contract|deal|trade|prisoner|death|sentence|penalty)\b/i,
  },
};

/**
 * Disambiguate an overlapping term based on surrounding context.
 * Returns the domain the term belongs to in the given text, or null if ambiguous.
 */
function disambiguateTerm(term, surroundingText) {
  const lower = term.toLowerCase();
  const entry = AMBIGUOUS_TERMS[lower] || AMBIGUOUS_TERMS[stem(lower)];
  if (!entry) return null; // not an ambiguous term

  let bestDomain = null;
  let bestScore = 0;

  for (const [domain, pattern] of Object.entries(entry)) {
    const matches = surroundingText.match(pattern);
    const score = matches ? matches.length : 0;
    if (score > bestScore) {
      bestScore = score;
      bestDomain = domain;
    }
  }

  return bestDomain; // null if no neighbor matches found
}

// ══════════════════════════════════════════
// TOPIC RELEVANCE ANALYSIS
// ══════════════════════════════════════════

const STOP_WORDS = new Set([
  'the','a','an','is','are','was','were','be','been','being','have','has','had',
  'do','does','did','will','would','could','should','can','may','might','shall',
  'not','no','yes','and','or','but','if','then','else','when','where','how','what',
  'who','which','that','this','these','those','it','its','i','you','he','she','we',
  'they','me','him','her','us','them','my','your','his','our','their','mine','yours',
  'of','in','to','for','with','on','at','from','by','about','as','into','through',
  'during','before','after','above','below','between','out','off','over','under',
  'again','further','once','here','there','all','each','every','both','few','more',
  'most','other','some','such','than','too','very','just','also','now','so','get',
  'got','like','know','think','want','need','use','make','go','see','look','come',
  'take','give','tell','say','said','try','let','put','still','thing','things',
  'really','actually','basically','pretty','well','much','many','way','even',
  'something','anything','nothing','everything','going','using','want','sure',
  'okay','ok','thanks','thank','please','help','right','good','great','nice',
]);

const DOMAIN_SIGNALS = {
  code: /\b(function|variable|class|method|api|endpoint|database|server|component|module|import|export|async|await|promise|callback|error|bug|debug|deploy|git|commit|branch|merge|npm|package|dependency|build|compile|render|state|props|hook|route|middleware|schema|query|model|controller|docker|container|test|mock|webpack|vite|react|vue|angular|node|express|django|flask|python|javascript|typescript|rust|html|css|sql|regex|algorithm|array|object|string|boolean|interface|type|enum|socket|http|rest|graphql|json|yaml|auth|token|jwt|oauth|session|cookie|header|request|response|console|return|loop|while)\b/i,
  math: /\b(equation|formula|calculate|integral|derivative|matrix|vector|probability|statistics|theorem|proof|algebra|calculus|geometry|trigonometry|logarithm|exponent|polynomial|coefficient|factorial|permutation|combination|sequence|series|limit|convergence|differential|gradient|eigenvalue|determinant)\b/i,
  writing: /\b(essay|article|paragraph|thesis|argument|introduction|conclusion|draft|outline|narrative|dialogue|character|plot|scene|chapter|manuscript|revision|edit|proofread|tone|voice|style|rhetoric|metaphor|analogy|citation|bibliography|abstract|summary)\b/i,
  science: /\b(molecule|atom|cell|gene|protein|enzyme|bacteria|virus|evolution|gravity|energy|force|momentum|velocity|acceleration|photon|electron|quantum|relativity|entropy|thermodynamics|biology|chemistry|physics|geology|ecology|astronomy)\b/i,
};

const UNRELATED_DOMAINS = {
  weather: /\b(weather|forecast|temperature|rain|snow|sunny|cloudy|humid|wind|storm)\b/i,
  shopping: /\b(buy|purchase|price|cost|deal|discount|coupon|sale|store|shop|amazon|walmart|ebay|order|shipping|delivery|cart|checkout)\b/i,
  sports: /\b(game|score|team|player|season|championship|league|nba|nfl|mlb|nhl|soccer|football|basketball|baseball|hockey|tennis|golf)\b/i,
  food: /\b(recipe|cook|bake|ingredient|meal|dinner|lunch|breakfast|restaurant|menu|calories|nutrition|diet)\b/i,
  travel: /\b(flight|hotel|booking|vacation|trip|travel|airport|airline|destination|tourist|visa|passport)\b/i,
  entertainment: /\b(movie|film|show|series|episode|season|actor|actress|director|album|song|artist|concert|ticket|netflix|spotify|youtube)\b/i,
  health: /\b(symptom|doctor|medicine|prescription|diagnosis|treatment|therapy|exercise|workout|gym|fitness|vitamin|supplement)\b/i,
  trivia: /\b(capital of|tallest|oldest|longest|fastest|biggest|smallest|who invented|who discovered|when was|where is|how old is|how tall is|how far is)\b/i,
};

function extractTopicKeywords(text) {
  return [...new Set(
    text.toLowerCase()
      .replace(/[^a-z0-9\s\-_.]/g, ' ')
      .split(/\s+/)
      .filter(w => w.length > 3 && !STOP_WORDS.has(w))
  )];
}

// ── Lightweight stemming (just common suffixes) ──
// Not a full Porter stemmer — just enough to match "testing"↔"test", "functions"↔"function" etc.
// Minimal stemmer — only strips plural/tense suffixes to match variants.
// Intentionally conservative to avoid mangling words.
function stem(word) {
  if (word.length <= 3) return word; // don't stem short words
  return word
    .replace(/ies$/, 'y')      // "queries" → "query"
    .replace(/ying$/, 'y')     // "deploying" → "deploy"  
    .replace(/ting$/, 't')     // "testing" → "test"
    .replace(/ning$/, 'n')     // "running" → "run"  
    .replace(/ding$/, 'd')     // "building" → "build"
    .replace(/ging$/, 'g')     // "debugging" → "debug"
    .replace(/king$/, 'k')     // "checking" → "check"
    .replace(/ping$/, 'p')     // "mapping" → "map"
    .replace(/ming$/, 'm')     // "programming" → "program"
    .replace(/ring$/, 'r')     // "rendering" → "render"
    .replace(/sing$/, 's')     // "processing" → "process"
    .replace(/ling$/, 'l')     // "handling" → "handl" (close enough)
    .replace(/zing$/, 'z')     // "optimizing" → "optimiz"
    .replace(/ving$/, 've')    // "resolving" → "resolve"
    .replace(/ating$/, 'ate')  // "validating" → "validate"
    .replace(/ing$/, '')       // generic -ing removal (last resort)
    .replace(/ed$/, '')        // "configured" → "configur"
    .replace(/es$/, '')        // "classes" → "class"  
    .replace(/s$/, '');         // "functions" → "function"
}

// ── Deictic / reference detection ──
// Queries that use pronouns/demonstratives pointing back to conversation context.
// These are ALWAYS contextual regardless of keyword overlap.
const DEICTIC_PATTERNS = [
  /^(what|how|why|can you|could you|would you)\s+(does|do|did|is|are|was|were|about)?\s*(that|this|it|these|those)\b/i,
  /^(explain|elaborate|clarify|expand on)\s+(that|this|it)\b/i,
  /\b(can you|could you|would you|please)\s+(explain|elaborate|clarify|expand on)\s+(that|this|it)\b/i,
  /\b(what does that mean|what do you mean|what did you mean)\b/i,
  /\b(why (doesn't|does|didn't|did|isn't|is|won't|would) (it|that|this))\b/i,
  /\b(is (that|this|it) (correct|right|wrong|better|worse|possible|necessary|true|false))\b/i,
  /\b(can you (show|give|provide|explain|clarify) (me )?(an? )?(example|more detail|more info))/i,
  /\b(what about (the|that|this|those|these|its?))\b/i,
  /\b(how (does|do|did|would|should|could) (that|this|it) (work|compare|help|affect|change))\b/i,
  /\b(is there a (better|faster|simpler|cleaner|easier|different) (way|approach|method|solution))\b/i,
  /\b(what('s| is| are) the (difference|issue|problem|error|alternative|tradeoff))\b/i,
  /\b(why not|what if|how about) (we|i|you)?\s*(just|instead|also|try)/i,
  // Statements about contextual "it/this/that" — feedback on what was just discussed
  /^(this|that|it) (is|was|isn't|wasn't|doesn't|didn't|works|worked|broke|failed|crashed|seems|looks)\b/i,
  /^(it|that|this) (should|shouldn't|needs|doesn't need|won't|can't|might)\b/i,
];

function hasDeictic(text) {
  return DEICTIC_PATTERNS.some(p => p.test(text.trim()));
}

// ── Continuation signals ──
// Phrases that explicitly signal continuing the current conversation.
const CONTINUATION_PATTERNS = [
  /^(also|additionally|and also|one more thing|another thing|btw|by the way|oh and|plus)\b/i,
  /^(can you also|could you also|please also|also can you|also could you)\b/i,
  /^(what about|how about|and what about|and how about)\b/i,
  /^(going back to|back to|returning to|regarding|about the|on the topic of)\b/i,
  /^(follow.?up|following up|to follow up|related to that|on that note|speaking of)\b/i,
  /^(and|but|so|then|now)\s+(how|what|why|can|could|should|would|do|does|is|are)\b/i,
];

function hasContinuationSignal(text) {
  return CONTINUATION_PATTERNS.some(p => p.test(text.trim()));
}

// ── Topic switch signals ──
// Explicit signals that the user is deliberately changing topics.
// These STRONGLY suggest the query is unrelated.
const TOPIC_SWITCH_PATTERNS = [
  /\b(unrelated|off.?topic|random question|completely different|change of topic|switching gears)\b/i,
  /\b(anyway|anyhow),?\s+(unrelated|different|random|quick question|can you|what|how|who|where)\b/i,
  /\b(enough about|forget about|never mind the|moving on|on another note)\b/i,
  /\b(totally different|separate question|different topic|new question|quick aside)\b/i,
]

function hasTopicSwitch(text) {
  return TOPIC_SWITCH_PATTERNS.some(p => p.test(text.trim()));
}

/**
 * Detect domains in text, with disambiguation of ambiguous terms.
 * A domain match only counts if the matching keyword isn't disambiguated to a different domain.
 */
function detectDomains(text) {
  const domains = [];

  for (const [domain, pattern] of Object.entries(DOMAIN_SIGNALS)) {
    const matches = text.match(pattern);
    if (matches) {
      // Check if any matched terms are ambiguous and resolve to a different domain
      let hasRealMatch = false;
      for (const match of matches) {
        const word = match.trim().toLowerCase();
        const resolved = disambiguateTerm(word, text);
        if (!resolved || resolved === domain) {
          hasRealMatch = true; // not ambiguous, or resolves to same domain
          break;
        }
        // else: ambiguous word resolves to different domain — skip
      }
      if (hasRealMatch) domains.push(domain);
    }
  }

  for (const [domain, pattern] of Object.entries(UNRELATED_DOMAINS)) {
    if (pattern.test(text)) domains.push(domain);
  }

  return domains;
}

/**
 * Analyze whether a new message is related to the conversation context.
 * Uses keyword overlap with ambiguous term disambiguation.
 *
 * @param {string} newMessage - The new user message
 * @param {Array<{role: string, content: string}>} messages - Previous messages (NOT including newMessage)
 * @returns {{ related: boolean, score: number, overlapTerms: string[], disambiguated: object, convoDomains: string[], queryDomains: string[] }}
 */
export function analyzeRelevance(newMessage, messages) {
  if (!messages || messages.length === 0) {
    return { related: false, score: 0, overlapTerms: [], convoDomains: [], queryDomains: [], reason: 'no context' };
  }

  // Normalize input to handle text speak, typos, missing apostrophes
  const normalizedMsg = normalize(newMessage);

  // ── Early signal checks (against normalized text) ──
  // Topic switch checked FIRST — explicit intent to change topics overrides everything
  if (hasTopicSwitch(normalizedMsg)) {
    return { related: false, score: 0, overlapTerms: [], convoDomains: [], queryDomains: [], reason: 'explicit topic switch' };
  }

  if (hasDeictic(normalizedMsg)) {
    return { related: true, score: 0.9, overlapTerms: [], convoDomains: [], queryDomains: [], reason: 'deictic reference' };
  }

  if (hasContinuationSignal(normalizedMsg)) {
    return { related: true, score: 0.85, overlapTerms: [], convoDomains: [], queryDomains: [], reason: 'continuation signal' };
  }

  // Short follow-ups ("why?", "no", "and?") are contextual by nature
  if (isShortFollowup(normalizedMsg)) {
    return { related: true, score: 0.8, overlapTerms: [], convoDomains: [], queryDomains: [], reason: 'short followup' };
  }

  // Use last 4 messages for topic signal
  const recent = messages.slice(-4);
  const convoText = recent.map(m => m.content || m.text || '').join(' ');
  const convoKeywords = extractTopicKeywords(convoText);
  const queryKeywords = extractTopicKeywords(normalizedMsg);

  // ── Stemmed overlap (catches "testing"↔"test", "functions"↔"function") ──
  // Build a map from stem → original convo keyword (for disambiguation lookup)
  const convoStems = new Map();
  for (const kw of convoKeywords) {
    const s = stem(kw);
    if (!convoStems.has(s)) convoStems.set(s, kw);
  }
  const convoSet = new Set(convoKeywords);
  const rawOverlapTerms = queryKeywords.filter(w => {
    const exactMatch = convoSet.has(w);
    const stemmedMatch = !exactMatch && convoStems.has(stem(w));
    if (!exactMatch && !stemmedMatch) return false;
    // All matches (exact or stemmed) go through disambiguation
    const convoWord = exactMatch ? w : convoStems.get(stem(w));
    const queryDomain = disambiguateTerm(w, normalizedMsg);
    const convoDomain = disambiguateTerm(convoWord, convoText);
    if (queryDomain && convoDomain && queryDomain !== convoDomain) {
      return false; // same word/stem, different domain
    }
    return true;
  });

  // rawOverlapTerms already has disambiguation applied (false overlaps filtered out)
  const trueOverlapTerms = rawOverlapTerms;

  // Domain analysis
  const convoDomains = detectDomains(convoText);
  const queryDomains = detectDomains(normalizedMsg);
  const domainOverlap = queryDomains.filter(d => convoDomains.includes(d));

  // Check if query is in a clearly unrelated domain
  const queryUnrelatedDomains = queryDomains.filter(d => UNRELATED_DOMAINS[d]);
  const convoHasUnrelatedDomain = convoDomains.some(d => UNRELATED_DOMAINS[d]);
  const isQueryInUnrelatedDomain = queryUnrelatedDomains.length > 0 && !convoHasUnrelatedDomain;

  // Scoring
  let score = 0;

  // True keyword overlap (after disambiguation)
  if (queryKeywords.length > 0) {
    score += (trueOverlapTerms.length / queryKeywords.length) * 0.5;
  }

  // Domain overlap (code+code, math+math, etc.)
  if (queryDomains.length > 0 && domainOverlap.length > 0) {
    score += 0.3;
  }

  // Strong penalty for clearly unrelated domain with no keyword overlap
  if (isQueryInUnrelatedDomain && trueOverlapTerms.length === 0) {
    score -= 0.4;
  } else if (isQueryInUnrelatedDomain) {
    score -= 0.2;
  }

  // Bonus for technical domain overlap
  if (domainOverlap.includes('code') || domainOverlap.includes('math')) {
    score += 0.15;
  }

  // Penalty if query has NO domain overlap AND no true keyword overlap
  if (domainOverlap.length === 0 && trueOverlapTerms.length === 0 && queryDomains.length > 0) {
    score -= 0.1;
  }

  score = Math.max(0, Math.min(1, score));

  const RELATED_THRESHOLD = 0.15;

  return {
    related: score >= RELATED_THRESHOLD,
    score,
    overlapTerms: trueOverlapTerms,
    rawOverlapTerms: rawOverlapTerms,
    convoDomains,
    queryDomains,
    domainOverlap,
  };
}

// ══════════════════════════════════════════
// ESTIMATED COSTS (for savings tracking)
// ══════════════════════════════════════════

export const MODEL_COST_PER_MSG = {
  'claude-sonnet':  0.0195,
  'claude-opus':    0.075,
  'gpt-4o':         0.0105,
  'gpt-4o-mini':    0.00048,
  'gemini-pro':     0.00725,
  'gemini-flash':   0,
  'groq':           0,
  'deepseek-v3':    0.00139,
  'deepseek-r1':    0.00275,
  'grok':           0.006,
  'mistral-large':  0.002,
  'perplexity':     0,
};

export { hasDeictic, hasContinuationSignal, hasTopicSwitch };

export function estimateSavings(fromModelId, toModelId, messageText) {
  const fromCost = MODEL_COST_PER_MSG[fromModelId] || 0;
  const toCost = MODEL_COST_PER_MSG[toModelId] || 0;
  const saved = fromCost - toCost;
  if (saved <= 0) return 0;

  const wordCount = messageText.split(/\s+/).length;
  const lengthMultiplier = Math.max(1, wordCount / 20);
  return saved * lengthMultiplier;
}
