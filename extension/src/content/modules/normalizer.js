// ══════════════════════════════════════════
// TEXT NORMALIZER (synced from proxy normalizer.js)
// ══════════════════════════════════════════

const WORD_MAP = {
  'whats':"what's",'whatss':"what's",'wats':"what's",'wuts':"what's",'wut':'what',
  'thats':"that's",'heres':"here's",'theres':"there's",
  'dont':"don't",'doesnt':"doesn't",'didnt':"didn't",'wont':"won't",
  'cant':"can't",'couldnt':"couldn't",'shouldnt':"shouldn't",'wouldnt':"wouldn't",
  'isnt':"isn't",'arent':"aren't",'wasnt':"wasn't",'werent':"weren't",
  'hasnt':"hasn't",'havent':"haven't",'hadnt':"hadn't",
  'ive':"i've",'youve':"you've",'weve':"we've",'theyve':"they've",
  'youre':"you're",'theyre':"they're",
  'hes':"he's",'shes':"she's",'its':"it's",
  'lets':"let's",'whos':"who's",'wheres':"where's",'whens':"when's",
  'hows':"how's",'whys':"why's",'im':"i'm",'iam':'i am',
  'u':'you','ur':'your','r':'are','pls':'please','plz':'please',
  'thx':'thanks','thnx':'thanks','thanx':'thanks','thks':'thanks',
  'ty':'thank you','tysm':'thank you so much',
  'bc':'because','cuz':'because','coz':'because',
  'b4':'before','w/':'with','w/o':'without',
  'idk':"i don't know",'wdym':'what do you mean',
  'eli5':'explain simply','tldr':'summarize','tl;dr':'summarize',
  'hii':'hi','hiii':'hi','heyy':'hey','heyyy':'hey','hai':'hi',
  'yea':'yes','yah':'yes','ya':'yes','yup':'yes','ye':'yes','yeh':'yes',
  'nah':'no','na':'no','nop':'no','nope':'no',
  'okey':'okay','okie':'okay','oki':'okay','kk':'ok',
  'wat':'what','wen':'when','wer':'where','hw':'how','abt':'about',
  'gonna':'going to','wanna':'want to','gotta':'got to',
  'gimme':'give me','lemme':'let me','kinda':'kind of',
  // Common typos
  'teh':'the','taht':'that','wiht':'with','adn':'and',
  'becuase':'because','becasue':'because',
  'fucntion':'function','funciton':'function','funtion':'function','functin':'function',
  'databse':'database','dataase':'database',
  'algoritm':'algorithm','algorythm':'algorithm',
  'authentcation':'authentication','middlewear':'middleware',
  'refator':'refactor','opitmize':'optimize','optimze':'optimize',
};

function normalize(text) {
  if (!text) return text;
  let s = text.trim();
  s = s.replace(/(.)\1{2,}/g, '$1$1');
  const words = s.toLowerCase().split(/\s+/);
  const normalized = words.map(word => {
    const match = word.match(/^([a-z0-9'/;-]+)([^a-z0-9]*)$/);
    if (!match) return word;
    const [, core, punct] = match;
    return (WORD_MAP[core] !== undefined ? WORD_MAP[core] : core) + punct;
  });
  let result = normalized.join(' ');
  result = result.replace(/\b(what|how|who|where|when|why|can)(is|are|do|does|did|was|were|can|could|should|would)\b/g, '$1 $2');
  return result.replace(/\s{2,}/g, ' ').trim();
}
