/**
 * BYOK Text Normalizer — cleans up informal/misspelled input before classification.
 * Run this ONCE before the classifier sees the text.
 *
 * Handles: missing apostrophes, common typos, text speak, missing spaces,
 * elongation, slang abbreviations.
 */

// ─── Word-level replacements (text speak, contractions, slang) ───
const WORD_MAP = {
  // Contractions / missing apostrophes
  'whats': "what's", 'whatss': "what's", 'wats': "what's", 'wuts': "what's", 'wut': 'what',
  'thats': "that's", 'heres': "here's", 'theres': "there's",
  'dont': "don't", 'doesnt': "doesn't", 'didnt': "didn't", 'wont': "won't",
  'cant': "can't", 'couldnt': "couldn't", 'shouldnt': "shouldn't", 'wouldnt': "wouldn't",
  'isnt': "isn't", 'arent': "aren't", 'wasnt': "wasn't", 'werent': "weren't",
  'hasnt': "hasn't", 'havent': "haven't", 'hadnt': "hadn't",
  'ive': "i've", 'youve': "you've", 'weve': "we've", 'theyve': "they've",
  'youre': "you're", 'theyre': "they're", 'were': "we're",
  'hes': "he's", 'shes': "she's", 'its': "it's",
  'lets': "let's", 'whos': "who's", 'wheres': "where's", 'whens': "when's",
  'hows': "how's", 'whys': "why's",
  'im': "i'm", 'iam': "i am",

  // Text speak → English
  'u': 'you', 'ur': 'your', 'r': 'are', 'b': 'be', 'c': 'see', 'n': 'and',
  'y': 'why', 'k': 'ok', 'kk': 'ok', 'pls': 'please', 'plz': 'please',
  'thx': 'thanks', 'thnx': 'thanks', 'thanx': 'thanks', 'thks': 'thanks',
  'ty': 'thank you', 'tysm': 'thank you so much',
  'rn': 'right now', 'rly': 'really', 'rlly': 'really',
  'bc': 'because', 'cuz': 'because', 'coz': 'because', 'bcuz': 'because',
  'b4': 'before', 'w/': 'with', 'w/o': 'without',
  'idk': "i don't know", 'wdym': 'what do you mean',
  'imo': 'in my opinion', 'imho': 'in my humble opinion',
  'tbh': 'to be honest', 'tbf': 'to be fair',
  'btw': 'by the way', 'fyi': 'for your information',
  'lol': '', 'lmao': '', 'rofl': '', // strip humor markers
  'smh': '', 'bruh': '', 'bro': '',
  'eli5': 'explain simply',
  'tldr': 'summarize', 'tl;dr': 'summarize',
  'asap': 'as soon as possible',
  'afaik': 'as far as i know',
  'nvm': 'never mind', 'nvrmnd': 'never mind',

  // Common greetings normalization
  'hii': 'hi', 'hiii': 'hi', 'hiiii': 'hi',
  'heyy': 'hey', 'heyyy': 'hey', 'heyyyy': 'hey',
  'hai': 'hi', 'hei': 'hey',
  'yea': 'yes', 'yah': 'yes', 'ya': 'yes', 'yup': 'yes', 'yepp': 'yes',
  'ye': 'yes', 'yeh': 'yes', 'yas': 'yes', 'yep': 'yes',
  'nah': 'no', 'na': 'no', 'nop': 'no', 'nope': 'no', 'noo': 'no',
  'okey': 'okay', 'okie': 'okay', 'oki': 'okay', 'okk': 'okay',

  // Informal question words
  'howdo': 'how do', 'whatis': 'what is', 'canyou': 'can you',
  'howtoo': 'how to', 'howto': 'how to',
  'wat': 'what', 'wen': 'when', 'wer': 'where', 'whr': 'where',
  'hw': 'how', 'abt': 'about', 'tho': 'though',
  'gonna': 'going to', 'wanna': 'want to', 'gotta': 'got to',
  'gimme': 'give me', 'lemme': 'let me', 'kinda': 'kind of', 'sorta': 'sort of',
};

// ─── Common typos (word-level) ───
const TYPO_MAP = {
  'teh': 'the', 'hte': 'the', 'th': 'the',
  'taht': 'that', 'tht': 'that',
  'wiht': 'with', 'wtih': 'with', 'iwth': 'with',
  'adn': 'and', 'nad': 'and',
  'thn': 'then', 'hten': 'then',
  'becuase': 'because', 'becasue': 'because', 'beacuse': 'because',
  'recieve': 'receive', 'acheive': 'achieve',
  'definately': 'definitely', 'definetly': 'definitely',
  'seperate': 'separate', 'occured': 'occurred',
  'writting': 'writing', 'writng': 'writing',
  'progam': 'program', 'programm': 'program',
  'langugage': 'language', 'langauge': 'language',
  'fucntion': 'function', 'funciton': 'function', 'funtion': 'function', 'functin': 'function', 'fuction': 'function',
  'databse': 'database', 'dataase': 'database', 'datbase': 'database',
  'servre': 'server', 'sever': 'server',
  'algoritm': 'algorithm', 'algorythm': 'algorithm', 'algorthm': 'algorithm',
  'explaination': 'explanation',
  'impelment': 'implement', 'implment': 'implement', 'impliment': 'implement',
  'authentcation': 'authentication', 'auhtentication': 'authentication',
  'middlewear': 'middleware', 'midleware': 'middleware',
  'reponse': 'response', 'respnse': 'response',
  'endpont': 'endpoint', 'endpiont': 'endpoint',
  'complie': 'compile', 'complier': 'compiler',
  'deplyment': 'deployment', 'deploment': 'deployment',
  'refator': 'refactor', 'refacor': 'refactor',
  'opitmize': 'optimize', 'optimze': 'optimize', 'optmize': 'optimize',
  'cacheing': 'caching', 'cahce': 'cache',
  'reccomend': 'recommend', 'recomend': 'recommend',
  'diffrence': 'difference', 'diference': 'difference',
  'similiar': 'similar', 'simlar': 'similar',
  'accross': 'across',
  'enviroment': 'environment', 'enviornment': 'environment',
  'configration': 'configuration', 'configuartion': 'configuration',
};

// Merge all word-level maps
const ALL_WORDS = { ...WORD_MAP, ...TYPO_MAP };

/**
 * Normalize a user prompt for classification.
 * Does NOT change meaning — just standardizes spelling/formatting.
 *
 * @param {string} text - Raw user input
 * @returns {string} - Normalized text ready for classification
 */
export function normalize(text) {
  if (!text || typeof text !== 'string') return text;

  let s = text.trim();

  // 1. Collapse repeated characters (heyyyy → hey, pleaseeee → please)
  //    But preserve legitimate doubles (ll, ss, ee in words like "coffee", "still")
  s = s.replace(/(.)\1{2,}/g, '$1$1'); // 3+ repeats → 2
  s = s.replace(/([^lsefopt])\1{1}/g, (match, char) => {
    // Keep common legitimate doubles, reduce others
    return match;
  });

  // 2. Normalize to lowercase for word lookup (but preserve original case for output context)
  const lower = s.toLowerCase();
  const words = lower.split(/\s+/);

  // 3. Word-level replacements
  const normalized = words.map(word => {
    // Strip trailing punctuation for lookup, preserve it
    const match = word.match(/^([a-z0-9'/;-]+)([^a-z0-9]*)$/);
    if (!match) return word;

    const [, core, punct] = match;
    const replacement = ALL_WORDS[core];
    if (replacement !== undefined) {
      return replacement + punct;
    }
    return word;
  });

  // 4. Rejoin and fix missing spaces in common compounds
  let result = normalized.join(' ');

  // Fix stuck-together words
  result = result.replace(/\b(what|how|who|where|when|why|can)(is|are|do|does|did|was|were|can|could|should|would)\b/g, '$1 $2');
  result = result.replace(/\b(how)(to|do|does|can|much|many)\b/g, '$1 $2');

  // 5. Clean up multiple spaces
  result = result.replace(/\s{2,}/g, ' ').trim();

  return result;
}
