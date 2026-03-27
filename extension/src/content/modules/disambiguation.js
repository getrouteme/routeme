// ══════════════════════════════════════════
// TOPIC RELEVANCE — DISAMBIGUATION
// ══════════════════════════════════════════

// Lightweight stemmer — needed here for disambiguateTerm fallback lookup
function stem(word) {
  if (word.length <= 3) return word;
  return word
    .replace(/ies$/, 'y').replace(/ying$/, 'y').replace(/ting$/, 't')
    .replace(/ning$/, 'n').replace(/ding$/, 'd').replace(/ging$/, 'g')
    .replace(/king$/, 'k').replace(/ping$/, 'p').replace(/ming$/, 'm')
    .replace(/ring$/, 'r').replace(/sing$/, 's').replace(/ling$/, 'l')
    .replace(/zing$/, 'z').replace(/ving$/, 've').replace(/ating$/, 'ate')
    .replace(/ing$/, '').replace(/ed$/, '').replace(/es$/, '').replace(/s$/, '');
}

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
  code: /\b(function|variable|class|method|api|endpoint|database|server|component|module|import|export|async|await|promise|callback|error|bug|debug|deploy|git|commit|branch|merge|pull|push|npm|package|dependency|build|compile|render|state|props|hook|route|middleware|schema|query|model|controller|docker|container|test|mock|webpack|vite|react|vue|angular|node|express|django|flask|python|javascript|typescript|rust|html|css|sql|regex|algorithm|array|object|string|boolean|interface|type|enum|socket|http|rest|graphql|json|yaml|auth|token|jwt|oauth|session|cookie|header|request|response|console|return|loop|while)\b/i,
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

const AMBIGUOUS_TERMS = {
  'return': {
    code: /\b(value|function|null|void|statement|type|async|promise|await|method|call|undefined|boolean|string|int|array|object|result|output|error|throw|yield|exit)\b/i,
    shopping: /\b(shirt|pants|shoes|item|product|store|amazon|refund|exchange|receipt|package|order|bought|purchased|policy|label|shipping)\b/i,
    general: /\b(home|back|soon|later|trip|visit|favor|investment)\b/i,
  },
  'class': {
    code: /\b(method|constructor|extends|implements|instance|abstract|interface|static|public|private|inherit\w*|object|super|new|prototype|component|model|base|override|encapsulat\w*|polymorphi\w*|subclass|superclass|instantiat\w*|python|java|typescript|react)\b/i,
    education: /\b(semester|school|teacher|professor|grade|schedule|take|course|student|lecture|homework|exam|college|university|enroll|credit|degree|major|minor|gpa)\b/i,
    general: /\b(first|world|upper|middle|lower|working|social|economy|business)\b/i,
  },
  'server': {
    code: /\b(api|node|express|crash|deploy|port|http|https|request|response|database|nginx|apache|docker|host|endpoint|socket|proxy|backend|process|restart|log|error|memory|cpu)\b/i,
    food: /\b(restaurant|waiter|waitress|tip|food|table|order|menu|dish|rude|friendly|service|seated|reservation|bartender)\b/i,
  },
  'object': {
    code: /\b(property|method|key|value|json|prototype|instance|class|constructor|array|type|parse|stringify|entries|assign|freeze|spread|destructure|immutable)\b/i,
    general: /\b(physical|found|heavy|sharp|moving|flying|unidentified|foreign|shiny|round|small|large)\b/i,
  },
  'table': {
    code: /\b(database|sql|schema|column|row|query|join|index|primary|foreign|key|insert|select|drop|create|alter|migrate|relation|normalize)\b/i,
    furniture: /\b(dining|kitchen|coffee|desk|chair|wood|ikea|room|buy|sit|eat|surface|leg|fold|round|square)\b/i,
  },
  'branch': {
    code: /\b(git|merge|checkout|main|master|feature|pull|push|commit|rebase|remote|origin|repository|diff|conflict|pr|review)\b/i,
    general: /\b(tree|bank|office|local|location|manager|open|nearest|drive)\b/i,
  },
  'push': {
    code: /\b(git|remote|origin|commit|force|array|stack|notification|event|deploy|upstream|branch)\b/i,
    general: /\b(button|door|hard|baby|stroller|car|limit|boundary|exercise|ups)\b/i,
  },
  'pull': {
    code: /\b(request|git|merge|origin|remote|branch|upstream|image|docker|fetch)\b/i,
    general: /\b(muscle|door|handle|trigger|weight|over|apart|string|tooth|lever)\b/i,
  },
  'port': {
    code: /\b(number|3000|8080|5000|443|80|listen|forward|open|close|bind|tcp|udp|socket|container|expose|firewall|localhost)\b/i,
    travel: /\b(ship|boat|harbor|dock|cruise|sea|ocean|cargo|authority|wine)\b/i,
  },
  'bug': {
    code: /\b(fix|debug|report|issue|error|crash|reproduce|ticket|tracker|regression|patch|log|stack|trace|test|found)\b/i,
    general: /\b(insect|spider|bite|spray|repellent|garden|house|bed|mosquito|ant|fly|creepy)\b/i,
  },
  'node': {
    code: /\b(javascript|npm|express|module|require|package|runtime|version|install|server|backend|async|event|loop|stream|buffer)\b/i,
    general: /\b(lymph|body|network|graph|tree|linked|list|point|connection)\b/i,
  },
  'key': {
    code: /\b(api|value|object|property|json|pair|primary|foreign|ssh|encryption|decrypt|public|private|secret|token|env|environment|hash|sign)\b/i,
    general: /\b(car|house|door|lock|lost|copy|chain|ring|piano|keyboard|find|spare|master)\b/i,
  },
  'token': {
    code: /\b(api|auth|jwt|oauth|bearer|access|refresh|session|parse|lexer|csrf|authentication|header|expir|secret|sign|verify)\b/i,
    general: /\b(arcade|game|subway|bus|gesture|appreciation|gift|vending|coin|slot)\b/i,
  },
  'thread': {
    code: /\b(process|concurrent|parallel|mutex|lock|safe|pool|worker|async|race|condition|deadlock|synchron|spawn|join|cpu|core)\b/i,
    general: /\b(needle|sew|fabric|cotton|clothing|discussion|forum|conversation|post|reply|count|bed|sheet)\b/i,
  },
  'stack': {
    code: /\b(overflow|trace|error|call|push|pop|data|structure|memory|heap|queue|lifo|tech|full|developer|mean|mern|lamp|framework)\b/i,
    general: /\b(pancake|paper|book|plate|pile|hay|chip|poker|deck)\b/i,
  },
  'cache': {
    code: /\b(redis|memory|clear|invalidat|hit|miss|ttl|expire|store|layer|cdn|browser|http|header|warm|cold|evict|lru|memcached)\b/i,
    general: /\b(hidden|treasure|weapon|secret|stash|supply|food|emergency|geocach)\b/i,
  },
  'log': {
    code: /\b(console|error|debug|info|warn|file|output|print|level|format|rotate|stream|tail|grep|stdout|stderr|logger)\b/i,
    general: /\b(wood|fire|cabin|tree|fell|chop|timber|camp|fireplace)\b/i,
  },
  'host': {
    code: /\b(server|localhost|domain|name|ip|address|port|deploy|virtual|docker|container|web|cloud|provider|ssh|remote)\b/i,
    general: /\b(party|event|dinner|guest|airbnb|show|tv|podcast|ceremony|wedding)\b/i,
  },
  'patch': {
    code: /\b(update|fix|bug|security|version|release|apply|merge|hotfix|software|firmware|deploy|npm|pip)\b/i,
    general: /\b(eye|skin|nicotine|pumpkin|garden|sew|fabric|tire|road|repair)\b/i,
  },
  'pipe': {
    code: /\b(stdin|stdout|unix|linux|command|shell|bash|operator|stream|transform|chain|named|ipc|process)\b/i,
    general: /\b(water|plumb|smoke|tobacco|metal|copper|pvc|drain|leak|burst|fitting|wrench)\b/i,
  },
  'fork': {
    code: /\b(process|git|repository|repo|child|parent|exec|spawn|github|clone|upstream)\b/i,
    general: /\b(road|knife|eat|dinner|tuning|river|path|utensil|spoon)\b/i,
  },
  'mount': {
    code:     /\b(file.?system|volume|disk|drive|docker|container|component|react|render|lifecycle|unmount|partition|nfs|usb)\b/i,
    general:  /\b(mountain|horse|everest|climb|bike|tv|wall|frame|picture|display)\b/i,
  },
  'pool': {
    code: /\b(connection|thread|worker|database|process|resource|memory|object|buffer|allocation|max|size|limit|reuse)\b/i,
    general: /\b(swimming|water|car|dead|gene|blood|betting|billiard|ball|float|dive|chlorine)\b/i,
  },
  'root': {
    code: /\b(user|admin|sudo|permission|access|directory|path|file|system|linux|ssh|privileges|install)\b/i,
    general: /\b(tree|plant|hair|tooth|canal|beer|vegetable|square|deep|grass)\b/i,
  },
  'deploy': {
    code: /\b(server|production|staging|cloud|aws|vercel|heroku|netlify|docker|ci|cd|pipeline|build|release|rollback|container)\b/i,
    general: /\b(troops|military|army|parachute|airbag|strategy|resources|personnel)\b/i,
  },
  'model': {
    code: /\b(data|schema|database|orm|django|rails|mvc|mongoose|sequelize|migration|relation|field|attribute|instance|class|train|neural|machine.?learning|ai|gpt|llm|fine.?tune|weight|parameter|inference)\b/i,
    general: /\b(fashion|runway|pose|photo|shoot|agency|supermodel|3d|scale|airplane|car|kit|hobby|clay|paint|house|price|predict)\b/i,
  },
  'container': {
    code: /\b(docker|kubernetes|k8s|pod|image|registry|volume|port|orchestrat|microservice|deploy|runtime|build|compose|swarm)\b/i,
    general: /\b(food|storage|plastic|glass|lid|kitchen|tupperware|box|shipping|cargo|soup|store|refrigerat|freeze|pantry)\b/i,
  },
  'image': {
    code: /\b(docker|container|build|pull|push|registry|tag|layer|base|runtime|png|jpg|svg|upload|render|canvas|pixel|resize|compress|cdn|blob|buffer|binary)\b/i,
    general: /\b(body|self|brand|reputation|public|mirror|mental|perception|photo|camera|selfie|portrait|picture)\b/i,
  },
  'shell': {
    code: /\b(bash|zsh|terminal|command|script|unix|linux|pipe|stdin|stdout|exec|spawn|subprocess|ssh|prompt|environment|variable|path)\b/i,
    general: /\b(sea|beach|ocean|turtle|egg|snail|clam|oyster|shotgun|bullet|casing|taco|pasta|pastry)\b/i,
  },
  'window': {
    code: /\b(browser|dom|global|object|event|popup|modal|dialog|alert|resize|scroll|viewport|frame|iframe|open|close|focus|blur|javascript|electron)\b/i,
    general: /\b(house|room|glass|curtain|blind|clean|broken|pane|sill|view|install|replace|open|shut)\b/i,
  },
  'driver': {
    code: /\b(database|browser|device|kernel|gpu|printer|install|update|selenium|webdriver|chrome|module|hardware|usb|bluetooth)\b/i,
    general: /\b(car|truck|taxi|uber|lyft|license|road|drunk|reckless|formula|racing|golf|screw|nail)\b/i,
  },
  'link': {
    code: /\b(url|href|anchor|click|redirect|hyperlink|broken|dead|external|internal|deep|symlink|symbolic|hard|linker|compile|library)\b/i,
    general: /\b(chain|cuff|golf|sausage|missing|weak|connection|relationship|friendship)\b/i,
  },
  'field': {
    code: /\b(input|form|text|database|column|schema|hidden|required|validation|readonly|struct|class|property|attribute|json|object)\b/i,
    general: /\b(soccer|football|baseball|farm|crop|wheat|corn|grass|open|magnetic|electric|force|study|research|expert|medicine)\b/i,
  },
  'record': {
    code: /\b(database|row|insert|update|delete|query|table|entry|log|struct|type|typescript|immutable)\b/i,
    general: /\b(world|break|set|vinyl|album|music|audio|video|tape|player|studio|guinness|personal|best|time|speed)\b/i,
  },
  'cell': {
    code: /\b(spreadsheet|excel|csv|table|grid|row|column|format|value|formula|notebook|jupyter|colab)\b/i,
    general: /\b(biology|blood|body|cancer|membrane|nucleus|division|phone|battery|prison|jail|solar|fuel)\b/i,
  },
  'view': {
    code: /\b(mvc|template|render|component|page|html|dom|layout|route|controller|model|django|rails|react|frontend|ui)\b/i,
    general: /\b(mountain|ocean|scenic|beautiful|room|hotel|window|opinion|point|perspective|political|world)\b/i,
  },
  'run': {
    code: /\b(script|command|program|server|test|build|docker|npm|node|python|execute|process|pipeline|ci|terminal|cron|task|job|migration)\b/i,
    general: /\b(mile|marathon|jog|sprint|track|race|exercise|morning|shoes|treadmill|park|trail|knee|fitness)\b/i,
  },
  'execute': {
    code: /\b(command|query|sql|script|function|program|process|shell|terminal|runtime|async|batch|task|cron)\b/i,
    general: /\b(plan|strategy|order|will|estate|legal|contract|deal|trade|prisoner|death|sentence|penalty)\b/i,
  },
};

function disambiguateTerm(term, surroundingText) {
  const lower = term.toLowerCase();
  const entry = AMBIGUOUS_TERMS[lower] || AMBIGUOUS_TERMS[stem(lower)];
  if (!entry) return null;
  let bestDomain = null;
  let bestScore = 0;
  for (const [domain, pattern] of Object.entries(entry)) {
    const matches = surroundingText.match(pattern);
    const score = matches ? matches.length : 0;
    if (score > bestScore) { bestScore = score; bestDomain = domain; }
  }
  return bestDomain;
}
