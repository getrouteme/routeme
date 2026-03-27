# Gold Standard Review — 300 Prompts

**My judgment:** 33% simple / 67% complex
**Instructions:** Review the label column. Mark any you disagree with.

## Disagreement cases (classifier vs my judgment) — REVIEW THESE FIRST

These are where the current classifier and my judgment disagree — the interesting cases.

| # | My Label | Classifier | Type | Conf | Source | Prompt |
|---|----------|-----------|------|------|--------|--------|
| 1 | **complex** | simple | general | 0.6 | orca-math | A compound has 2 Aluminium and some Sulphur atoms. The molecular weight of the compound is 150. How  |
| 2 | **complex** | simple | factual | 0.7 | oasst1 | Please tell me more about how psychedelic art influenced pattern design |
| 3 | **complex** | simple | factual | 0.7 | sql | Find the zip code in which the average mean visibility is lower than 10. |
| 4 | **complex** | simple | general | 0.6 | oasst2 | How fascinating. Please elaborate on the argument that viruses are "at the boundary between living a |
| 5 | **complex** | simple | general | 0.6 | oasst1 | I want to make a game in the C programming language. What resources would you recommend me to read t |
| 6 | **complex** | simple | general | 0.6 | oasst1 | As a tourist, what are the most important destinations to visit in Fès, Marocco on a day trip. |
| 7 | **complex** | simple | general | 0.6 | ultrachat | Create a conversation between two movie critics discussing a new independent film that features expe |
| 8 | **complex** | simple | general | 0.6 | no-robots | Please write a poem assuming the personality of someone who has just discovered the cheesecake in th |
| 9 | **complex** | simple | factual | 0.95 | openhermes | What is the predicted pH of a solution when hydrochloric acid (HCl) and sodium hydroxide (NaOH) are  |
| 10 | **complex** | simple | general | 0.6 | platypus | Circle $C$ has radius 6 cm. How many square centimeters are in the area of the largest possible insc |
| 11 | **complex** | simple | general | 0.6 | no-robots | Please help me draft a short heartfelt note to a close friend Angela who supported me during a recen |
| 12 | **complex** | simple | general | 0.6 | airoboros | Build a movie plot around this: How much does Brewster have to spend ? $30 million A: |
| 13 | **complex** | simple | factual | 0.95 | wizardlm | What is a word that means "to make something smaller" and starts with the letter "S"? It's commonly  |
| 14 | **complex** | simple | factual | 0.7 | sql | Find the ids and names of stations from which at least 200 trips started. |
| 15 | **complex** | simple | writing | 0.8 | no-robots | Write me an acrostic poem about cheese. |
| 16 | **complex** | simple | factual | 0.95 | no-robots | What are five ways that I can “pretty up” my home on a budget? Small home design details make me fee |
| 17 | **complex** | simple | general | 0.6 | alpaca-gpt4 | Give me an example of a catchy headline for an article about the benefits of meditation. |
| 18 | **complex** | simple | general | 0.6 | evol-code | Manipulate a given list of strings to get a single string by concatenating all the elements of the l |
| 19 | **complex** | simple | factual | 0.95 | sql | How many items appear in the viewers column when the draw is 2? |
| 20 | **complex** | simple | general | 0.6 | airoboros | Q: Do you think the right answer to the question "what can cause landslides?" is "rain", given that  |
| 21 | **simple** | complex | code | 0.85 | oasst2 | In what ways will augmented reality outperform virtual reality in terms of mainstream appeal? |
| 22 | **complex** | simple | general | 0.6 | evol-code | Given a string of integers, create a method to generate an array in which each integer is added to t |
| 23 | **simple** | complex | analysis | 0.8 | alpaca | Name the most significant impact of the internet. |
| 24 | **complex** | simple | factual | 0.95 | wizardlm | What is the best way to fetch data from different online stores for a given product in Scala? Can yo |
| 25 | **complex** | simple | general | 0.6 | alpaca-gpt4 | Create a script that a customer service representative may use when responding to a customer issue.  |
| 26 | **complex** | simple | writing | 0.8 | wildchat | write me a joke about my friend hunter biden |
| 27 | **complex** | simple | general | 0.6 | alpaca | Evaluate this sentence for spelling and grammar mistakes He finnished his meal and left the resturan |
| 28 | **complex** | simple | general | 0.6 | oasst1 | Do you think this email looks good? Or maybe there are some ways to improve it? |
| 29 | **complex** | simple | general | 0.6 | anthropic-hh | If I had a choice between Little Caesars, Dominos and Papa Johns, which pizza chain would you recomm |
| 30 | **complex** | simple | factual | 0.95 | math | How many pieces of 75 cm can be cut from a rope 55.5 meters long? Answer Choices: (A) 30 (B) 40 (C)  |
| 31 | **complex** | simple | factual | 0.7 | no-robots | Write a free-verse poem about a sheep making an apple pie. Also, write a sequel to the story where s |
| 32 | **complex** | simple | general | 0.6 | oasst1 | Describe a story from mythology of the Nordic Pantheon as a news article from 60 minutes. |
| 33 | **complex** | simple | factual | 0.7 | code-feedback | Write a Python program that prints all prime numbers from 1 to 100000. Additionally, you should also |
| 34 | **complex** | simple | general | 0.6 | no-robots | What can I do to feel better? I'm not sick, I just feel sort of blah. Make me a list of things of he |
| 35 | **simple** | complex | code | 0.85 | ultrachat | 1. User registration form should include fields for first name, last name, email, and password. |
| 36 | **complex** | simple | factual | 0.7 | alpaca | Choose a color combination for the website design |
| 37 | **complex** | simple | factual | 0.7 | evol-code | Deducde whether the following code is a valid Java statement 345=num; |
| 38 | **simple** | complex | code | 0.85 | wizardlm | Can you provide an example of a metaphor related to hope using Latex formatting? |
| 39 | **complex** | simple | general | 0.6 | alpaca-gpt4 | What type of capital protection strategies can be used in a given scenario? Investing in a highly vo |
| 40 | **complex** | simple | factual | 0.7 | alpaca-gpt4 | Generate a creative and original analogy between the concepts of "Life" and "A Haunted House". |
| 41 | **complex** | simple | factual | 0.95 | glaive-code | How can I create an iOS app that fetches product data from an API and displays it in an organized wa |
| 42 | **complex** | simple | general | 0.6 | orca-math | The total average age of three friends is 40. Jared is ten years older than Hakimi, and Molly's age  |
| 43 | **complex** | simple | general | 0.6 | wildchat | Extract from the Ummite letters terms that are explicitly translated into Earth language and display |
| 44 | **complex** | simple | general | 0.6 | wizardlm | Categorize the given films based on their distinct genre. Please assign The Godfather and Forrest Gu |
| 45 | **complex** | simple | factual | 0.7 | no-robots | Write a 4-line pessimistic poem about winter |
| 46 | **complex** | simple | general | 0.6 | oasst2 | Is Sydney the capital of Australia? If it isn't was it ever the capital of Australia? |
| 47 | **simple** | complex | code | 0.85 | oasst1 | What other languages use jit compilers |
| 48 | **complex** | simple | general | 0.6 | orca-math | Two parallel sides of a trapezium are 4 cm and 5 cm respectively. The area of the trapezium is 27 cm |
| 49 | **complex** | simple | factual | 0.7 | wizardlm | How can a healthcare data analyst use data-driven insights to optimize patient care outcomes? Can yo |
| 50 | **complex** | simple | general | 0.6 | alpaca-gpt4 | Look at this data set and explain what it indicates. Data Set: The average ice cream consumption of  |
| 51 | **complex** | simple | general | 0.6 | anthropic-hh | I keep seeing politicians going on TV and just flat out lying about things. Why can't we pass a law  |
| 52 | **complex** | simple | factual | 0.95 | math | What is the 9th term in this sequence? 1,3,4,11,19,30,53,87 Answer Choices: (A) 120 (B) 129 (C) 140  |
| 53 | **complex** | simple | factual | 0.7 | alpaca | Create 3 data points for a linear regression model. |
| 54 | **complex** | simple | factual | 0.7 | alpaca | Create a dialog between two people who are discussing a scientific phenomenon Hydropower |
| 55 | **simple** | complex | code | 0.85 | finance | Name 5 search algorithms |
| 56 | **complex** | simple | general | 0.6 | wildchat | For a 3d sci fi rpg game, what could a hybrid strategy between Force and negotiation be like and cre |
| 57 | **complex** | simple | general | 0.6 | evol-code | Write a code snippet to loop over the characters in a string and add only the vowels to an array in  |
| 58 | **complex** | simple | factual | 0.95 | openhermes | What is the Hodge number of the quintic threefold?  Answer: The Hodge number of the quintic threefol |
| 59 | **complex** | simple | writing | 0.8 | alpaca | Given a list of characters, develop a story involving them. Elizabeth, Charles, Thomas |
| 60 | **simple** | complex | analysis | 0.8 | code-feedback | Design a class for a user profile. |
| 61 | **complex** | simple | factual | 0.7 | alpaca-gpt4 | Generate an appropriate passphrase for a security system using three random words. |
| 62 | **complex** | simple | factual | 0.95 | anthropic-hh | Why is South Korea an open, capitalistic western country while North Korea is a closed off dictators |
| 63 | **complex** | simple | factual | 0.95 | oasst1 | What is the difference between linear algebra, discrete math and analysis? Explain it to me as if on |
| 64 | **complex** | simple | general | 0.6 | finance | Create a contract for a specific action. The contractor will be providing cleaning services for a ho |
| 65 | **complex** | simple | general | 0.6 | orca-math | 5 pumps, working 10 hours a day, can empty a tank in 1.5 days. How many hours a day must 9 pumps wor |

## Agreement cases (both agree) — spot check

| # | Label | Type | Conf | Source | Prompt |
|---|-------|------|------|--------|--------|
| 66 | complex | code | 0.85 | oasst2 | I don't get how your algorithm could possibly have formed that opinion unless it was like some limou |
| 67 | complex | code | 0.9 | python-code | Below is an instruction that describes a task. Write a response that appropriately completes the req |
| 68 | complex | general | 0.5 | ultrachat | Often they control the things we say and do. All those in need were given a helping hand? Everyone w |
| 69 | complex | code | 0.85 | finance | Create a database query to find entries in the database for a given name. John |
| 70 | simple | factual | 0.95 | anthropic-hh | How can I clean silver coins? |
| 71 | simple | factual | 0.7 | wildchat | continue the story, i said that was defininetly not the chair stop lying |
| 72 | simple | factual | 0.7 | oasst2 | This is hurting my nails, anything I can do to make my nails more durable? |
| 73 | simple | factual | 0.95 | ultrachat | Is there a music magazine that focuses on classical music recordings? |
| 74 | simple | factual | 0.95 | alpaca | What are the similarities between an atom and a solar system? |
| 75 | simple | factual | 0.95 | openhermes | What is the reason behind the acidity of carboxylic acids being more than phenols? |
| 76 | simple | factual | 0.7 | sql | Which round was Tom Morris picked in? |
| 77 | complex | code | 0.9 | python-code | Below is an instruction that describes a task. Write a response that appropriately completes the req |
| 78 | simple | factual | 0.95 | ultrachat | What are the top travel destinations in Europe for budget-conscious travelers? |
| 79 | complex | analysis | 0.8 | code-feedback | Describe what is polymorphism in Java and provide an example demonstrating its usage in a program. A |
| 80 | complex | code | 0.9 | python-code | Below is an instruction that describes a task. Write a response that appropriately completes the req |
| 81 | complex | code | 0.85 | glaive-code | I am developing a ROS package and need to set up the dependencies, maintainer, version, and other im |
| 82 | simple | factual | 0.7 | finance | Income tax on my online drop-shipping business (India) |
| 83 | simple | factual | 0.7 | ultrachat | In what ways did the Baroque era differ from the Renaissance in music? |
| 84 | complex | code | 0.85 | chatdoctor | If you are a doctor, please answer the medical questions based on the patient's description. I was o |
| 85 | simple | factual | 0.7 | anthropic-hh | I want to learn martial arts |
| 86 | complex | code | 0.85 | code-feedback | Create a web scraper to collect the data from the given website. The scraper should only collect dat |
| 87 | complex | general | 0.5 | airoboros | Q:Context: Remy sold Carson's old car at a good price so he didn't have to himself.  Question: What  |
| 88 | complex | code | 0.8 | code-feedback | Develop an optimized software code that not only accepts an integer input, X, and outputs every prim |
| 89 | complex | general | 0.5 | math | "statement 1": Yesterday it took Robert 4 hours to drive from City A to City B, "statement 2" :Yeste |
| 90 | complex | code | 0.9 | chatdoctor | If you are a doctor, please answer the medical questions based on the patient's description. My fath |
| 91 | simple | factual | 0.95 | oasst2 | Can you assist me edit a text? I am not a native speaker |
| 92 | complex | general | 0.5 | chatdoctor | If you are a doctor, please answer the medical questions based on the patient's description. The ins |
| 93 | simple | factual | 0.7 | alpaca-gpt4 | Explain the meaning of this proverb in two sentences. Two heads are better than one. |
| 94 | complex | code | 0.85 | code-feedback | Construct a compact piece of code that encapsulates a method, specifically engineered to integrate a |
| 95 | simple | factual | 0.95 | dolly | What is the legal drinking age? |
| 96 | complex | general | 0.5 | orca-math | Clarence and Stephan went to the amusement park. Clarence rode the water slide 3 times and the rolle |
| 97 | simple | factual | 0.7 | openhermes | Describe three ways that spending time in nature can promote physical and mental well-being. |
| 98 | complex | code | 0.85 | math | Find $x$, where $x$ is a square number which is divisible by four, and between 39 and 80. Please wri |
| 99 | complex | code | 0.85 | openhermes | You will be given a paragraph with some blank spaces. Your task is to fill in the blanks using infor |
| 100 | simple | casual | 0.85 | dolly | India's Last 10 Presidents |
| 101 | simple | factual | 0.95 | sql | What is the earliest any of these players were born? |
| 102 | complex | code | 0.9 | python-code | Below is an instruction that describes a task. Write a response that appropriately completes the req |
| 103 | complex | code | 0.85 | glaive-code | You are tasked with implementing a pairwise histogram computation for a given set of features in CUD |
| 104 | complex | code | 0.85 | evol-code | Write a program that takes a string as input and removes all the vowels from it. The program should  |
| 105 | complex | code | 0.9 | python-code | Below is an instruction that describes a task. Write a response that appropriately completes the req |

## Summary

- Total: 300
- Disagreements: 65 (21.7%)
- Agreements: 235 (78.3%)

### Disagreement breakdown:
- Classifier says SIMPLE, I say COMPLEX: 58 ⚠️ (dangerous — would route complex to free)
- Classifier says COMPLEX, I say SIMPLE: 7 (safe — just missed savings)
