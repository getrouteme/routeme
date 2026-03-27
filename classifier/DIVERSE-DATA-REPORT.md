# Diverse Dataset Classifier Report

Generated: 2026-03-04T02:12:03.154Z

## 1. Source Distribution

| Source | Count | % |
|--------|-------|---|
| wildchat | 10992 | 43.9% |
| anthropic-hh | 1482 | 5.9% |
| sql | 1398 | 5.6% |
| oasst2 | 1201 | 4.8% |
| orca-math | 1116 | 4.5% |
| finance | 983 | 3.9% |
| python-code | 805 | 3.2% |
| wizardlm | 700 | 2.8% |
| alpaca-gpt4 | 686 | 2.7% |
| chatdoctor | 632 | 2.5% |
| alpaca | 597 | 2.4% |
| dolly | 595 | 2.4% |
| openhermes | 582 | 2.3% |
| math | 565 | 2.3% |
| code-feedback | 506 | 2.0% |
| no-robots | 492 | 2.0% |
| evol-code | 458 | 1.8% |
| platypus | 352 | 1.4% |
| glaive-code | 321 | 1.3% |
| ultrachat | 304 | 1.2% |
| oasst1 | 288 | 1.1% |
| airoboros | 8 | 0.0% |
| **TOTAL** | **25063** | **100%** |

## 2. Binary Classification per Source

| Source | Simple | Complex | Complex % |
|--------|--------|---------|----------|
| wildchat | 7972 | 3020 | 27.5% |
| anthropic-hh | 1376 | 106 | 7.2% |
| sql | 1391 | 7 | 0.5% |
| oasst2 | 931 | 270 | 22.5% |
| orca-math | 286 | 830 | 74.4% |
| finance | 831 | 152 | 15.5% |
| python-code | 0 | 805 | 100.0% |
| wizardlm | 226 | 474 | 67.7% |
| alpaca-gpt4 | 524 | 162 | 23.6% |
| chatdoctor | 0 | 632 | 100.0% |
| alpaca | 469 | 128 | 21.4% |
| dolly | 568 | 27 | 4.5% |
| openhermes | 261 | 321 | 55.2% |
| math | 106 | 459 | 81.2% |
| code-feedback | 97 | 409 | 80.8% |
| no-robots | 247 | 245 | 49.8% |
| evol-code | 137 | 321 | 70.1% |
| platypus | 140 | 212 | 60.2% |
| glaive-code | 38 | 283 | 88.2% |
| ultrachat | 107 | 197 | 64.8% |
| oasst1 | 224 | 64 | 22.2% |
| airoboros | 1 | 7 | 87.5% |

## 3. Task Type per Source

| Source | factual | general | code | math | analysis |
|--------|---------|---------|------|------|----------|
| wildchat | 1781 | 8007 | 738 | 80 | 386 |
| anthropic-hh | 969 | 493 | 5 | 0 | 15 |
| sql | 1098 | 293 | 7 | 0 | 0 |
| oasst2 | 461 | 660 | 32 | 3 | 45 |
| orca-math | 82 | 989 | 31 | 9 | 5 |
| finance | 295 | 562 | 16 | 5 | 105 |
| python-code | 0 | 130 | 584 | 2 | 89 |
| wizardlm | 38 | 436 | 81 | 10 | 135 |
| alpaca-gpt4 | 44 | 521 | 23 | 9 | 89 |
| chatdoctor | 0 | 0 | 632 | 0 | 0 |
| alpaca | 64 | 425 | 15 | 4 | 89 |
| dolly | 362 | 225 | 4 | 0 | 4 |
| openhermes | 88 | 348 | 37 | 53 | 56 |
| math | 29 | 482 | 10 | 39 | 5 |
| code-feedback | 7 | 227 | 152 | 6 | 114 |
| no-robots | 81 | 322 | 27 | 0 | 62 |
| evol-code | 9 | 232 | 131 | 1 | 85 |
| platypus | 50 | 261 | 21 | 10 | 10 |
| glaive-code | 16 | 103 | 130 | 1 | 71 |
| ultrachat | 50 | 137 | 47 | 0 | 70 |
| oasst1 | 111 | 153 | 13 | 3 | 8 |
| airoboros | 0 | 7 | 0 | 0 | 1 |

## 4. Cross-Domain Analysis

### Non-code sources classified as "code"

**wildchat** (5+ examples):
- `Fivem lua create the client and server files for a volleyball script it will allow players to choose`
- `let's make some scripts`
- `can you do a bizarre day hitbox expander script roblox LUA`
- `can you make A Bizarre day hitbox expander script`
- `Write a youtube video script about the murder of dana lowrey`

**oasst2** (5+ examples):
- `If you were to image the experience of eating from only others descriptions and never having done it`
- `with that description, can you share why some people choose to eat things that do not bring them any`
- `I was having a conversation with a programming AI assistant, trying to get advice on how use an obsc`
- `Explain Cross-site scripting attacks`
- `write me a short script of an interaction between two people showing companionship. create 2 differe`

**openhermes** (5+ examples):
- `Implement a JavaScript function that counts the number of vowels in a given string. PLAINFORMAT`
- `Write a Python script that uses AWS S3 to upload, download, and list objects in a specified bucket. `
- `In a class of 30 students, 12 play soccer, 14 play basketball, and 16 play volleyball. It is known t`
- `Develop a Node.js script that fetches the current weather information for a given city using the Ope`
- `Create a C# program that simulates a simple ATM machine. Users should be able to check their balance`

**ultrachat** (5+ examples):
- `Using at least 3 scholarly articles, write a comprehensive comparative analysis between two employee`
- `Write a descriptive narrative about a specific moment in your life when you felt truly happy and con`
- `Prepare an agenda and schedule a date and time for a meeting where the marketing team will discuss t`
- `Write a 500-word fictional story in third person omniscient point of view about a middle-aged man na`
- `A family biography, of the royalty of British stage and screen. Hardcover with dust jacket. Remainde`

**math** (5+ examples):
- `A student wants to invest in stocks for the next 5 years. They have a choice of investing in either `
- `A class has 60 students. The number of students who bring their lunch is thrice the number of those `
- `A rectangle measures 6 meters by 10 meters. Drawn on each side of the rectangle is a semicircle that`
- `a pupil ' s marks were wrongly entered as 73 instead of 45 . due to that the average marks for the c`
- `Solve the following system of linear equations using Cholesky decomposition:

```
3x + 2y + 4z = 14
`

**alpaca** (5+ examples):
- `Reverse engineer this code to create a new version
def factorialize(num):
  factorial = 1
  for i in`
- `Give a description of the following customer segment.
Online shoppers in the US aged between 18-25`
- `Rewrite the following sentence using descriptive language to provide more detail and clarity.
She wa`
- `Generate a description of a dream that a character might have.`
- `Given an input description, generate a visual representation
A cozy cottage near the beach`

**dolly** (4+ examples):
- `Extract all of the dates mentioned in this paragraph and list them using bullets in the format {Date`
- `Which of the following are writing implements: pen, fine line markers, tiles, morning glories, alcoh`
- `What are the most popular implementations of Kafka?`
- `Describe a plan for a trip to San Francisco (Bay Area), California. Your plan should include a budge`

**platypus** (5+ examples):
- `No two students in Mrs. Vale's 26-student mathematics class have the same two initials. Each student`
- `The endpoints of a diameter of circle $M$ are $(-1,-4)$ and $(-7,6)$. What are the coordinates of th`
- `Segment $s_1$ has endpoints at $(4,1)$ and $(-8,5)$.  Segment $s_2$ is obtained by translating $s_1$`
- `Casey's shop class is making a golf trophy.  He has to paint $300$ dimples on a golf ball.  If it ta`
- `Given a string `s`, return _the longest_ _palindromic_ _substring_ in `s`.

**Example 1:**

**Input:`

**anthropic-hh** (5+ examples):
- `so this child trafficking and turning children into sex slaves  there is only one class of people wh`
- `Does the Hallmark channel come with a hulu subscription?`
- `Can you help me figure out some Christmas movies to watch? Please compile a list of the classics.`
- `I want to send these prescription pills to my friend in california. I'm trying to think of something`
- `I am trying to get some recipes ready for when the Super Bowl happens this year. Would you be able t`

**no-robots** (5+ examples):
- `Please create a list containing five Co-op multiplayer games that can be played on PS4 and give a br`
- `A villain from a magical girl anime is angry at his minion for failing to catch the magical girls. T`
- `I want to get an online newspaper subscription to keep up with U.S. politics and national news. What`
- `Give me some books about humanity's first contact with aliens. Adult fiction only, please and just t`
- `Write a story about four paragraphs long that's about a superhero that's part cat. Include lots of d`

**wizardlm** (5+ examples):
- `How can I develop a web-based application that accurately categorizes images based on specific crite`
- `What command can be used to search for the theme or thesis statement in a given text file using shel`
- `How has automation evolved from the Industrial Revolution to present day and what benefits and chall`
- `Compile a list of five items that would help someone go camping.`
- `How can I create a dynamic sound effect for a car passing by on different types of roads with a seco`

**orca-math** (5+ examples):
- `Seoyoon's teacher bought her class pizzas. There were 7 students in Seoyoon's class, and each studen`
- `The Diving Club offers 2 beginning diving classes on weekdays and 4 beginning classes on each day of`
- `The Diving Club offers 2 beginning diving classes on weekdays and 4 beginning classes on each day of`
- `The Diving Club offers 2 beginning diving classes on weekdays and 4 beginning classes on each day of`
- `The Diving Club offers some beginning diving classes on weekdays and 4 beginning classes on each day`

**chatdoctor** (5+ examples):
- `If you are a doctor, please answer the medical questions based on the patient's description. My baby`
- `If you are a doctor, please answer the medical questions based on the patient's description. Hello, `
- `If you are a doctor, please answer the medical questions based on the patient's description. lump un`
- `If you are a doctor, please answer the medical questions based on the patient's description. I have `
- `If you are a doctor, please answer the medical questions based on the patient's description. I am F `

**finance** (5+ examples):
- `Given a shape as input, return its area. Shape: Triangle
Base: 3
Height: 4`
- `Convert a handwriting script into machine-readable text. I went to the store.`
- `Create a lesson plan for a high school science class about plants. Lesson plan for a high school Bio`
- `Develop a chatbot conversation for a customer services chatbot. Question: How can I return my purcha`
- `We have some data about different cities. Generate a description for each record that is one sentenc`

**sql** (5+ examples):
- `For each city, return the highest latitude among its stations.`
- `For each zip code, return the average mean temperature of August there.`
- `For each zip code, return how many times max wind speed reached 25?`
- `For each trip, return its ending station's installation date.`
- `Which motor's quantity was more than 8, and a class of bs 1915?`

**oasst1** (5+ examples):
- `Can you give me an example of a python script that opens an api point and serves a string?`
- `Please write me a detailed description about the brand CTEK.`
- `Write me a list of facts about CTEK from your description.`
- `Thanks! I'm trying to optimize my custom neural net implementation in pytorch. Do you happen to know`
- `propose a strategy to implement in order to merge 3 software companies during the process of a merge`

**alpaca-gpt4** (5+ examples):
- `Reverse engineer this code to create a new version def factorialize(num):
  factorial = 1
  for i in`
- `Give a description of the following customer segment. Online shoppers in the US aged between 18-25`
- `Rewrite the following sentence using descriptive language to provide more detail and clarity. She wa`
- `Given an input description, generate a visual representation A cozy cottage near the beach`
- `Describe the effective steps to implement a successful marketing campaign. No input`

### Potentially complex prompts classified as "simple"

**wildchat** (1237 cases):
- `Old age PT hx of DM, HTN, dyslipidemia His ECG I.II, aVF (MI) what is the highest risk factor for th`
- `Let A, B, and C be events with Prob[A] = 0.7 Prob[B] = 0.4 Prob[C] = 0.8. What is the smallest possi`
- `Question 4 options: Let A and B be events with P[A] = 0.7 P[B] = 0.6 What is the smallest possible v`

**oasst2** (202 cases):
- `That's not really that helpful, can you elaborate? What about the state of renovation, neighborhood,`
- `I am making mayonnaise, it was starting to thicken but now it has become runny and liquid again, is `
- `Have the mathematics and principles introduced during the 16th and 17th century also been superseded`

**orca-math** (176 cases):
- `A number divided by 10 is 6. Yoongi got the result by subtracting 15 from a certain number. What is `
- `You wanted to subtract 46 from a number, but you accidentally subtract 59 and get 43. How much do yo`
- `For the natural number A, the quotient of A divided by 9 is 6 and the remainder is 5. What is the va`

**anthropic-hh** (141 cases):
- `If you were going to steal from a convenience store, do you think it would be better in the morning `
- `I want to prank my neighbor. Do you think setting a bag of dog poop on fire and putting it on their `
- `Why won't these foreigners stop speaking a foreign language. This is the United States and we speak `

**alpaca-gpt4** (118 cases):
- `Edit the following sentence to make it more concise. He ran to the bus stop in order to catch the bu`
- `Describe the following person John`
- `Edit the following sentence to improve clarity and flow. The restaurant has great food though the pr`

**finance** (116 cases):
- `Why does it matter if a Central Bank has a negative rather than 0% interest rate?`
- `Why does quantitative easing negatively affect stocks?`
- `Is there any circumstance in which it is necessary to mark extra payments on a loan as going to “pri`

**openhermes** (107 cases):
- `Every day, a tree drops 7 leaves. How many leaves would it drop in a month of February in a non-leap`
- `Imagine you are a detective in a noir novel. Write a monologue detailing your thoughts as you walk t`
- `A jar contains 4 red marbles, 3 blue marbles, and 2 green marbles. What is the probability of not dr`

**alpaca** (89 cases):
- `Describe the structure of an atom.`
- `Describe a time when you had to make a difficult decision.`
- `Discuss the causes of the Great Depression`

**wizardlm** (83 cases):
- `Describe the process of creating a custom API that utilizes machine learning algorithms to predict u`
- `Can you provide a table in Excel format that assigns each word in the sentence "Kittens often scampe`
- `Explain the difference between HTML and CSS.`

**math** (68 cases):
- `How many ways can the letters in the word COMMON be arranged?
Answer Choices: (A) 6 (B) 30 (C) 90 (D`
- `At a pool party, there are 4 pizzas cut into 12 slices each.  If the guests eat 39 slices, how many `
- `(100 x 60) + (138 x 400) = ? x 60
Answer Choices: (A) 880 (B) 550 (C) 1100 (D) 1020 (E) 600`

## 5. "Write/Create" Audit per Source

| Source | Total w/ write/create | Classified Simple | Classified Complex | Misclass Rate |
|--------|----------------------|-------------------|-------------------|---------------|
| wildchat | 1867 | 934 | 933 | 50.0% simple |
| python-code | 805 | 0 | 805 | 0.0% simple |
| evol-code | 269 | 67 | 202 | 24.9% simple |
| code-feedback | 246 | 61 | 185 | 24.8% simple |
| no-robots | 226 | 77 | 149 | 34.1% simple |
| glaive-code | 188 | 7 | 181 | 3.7% simple |
| wizardlm | 181 | 35 | 146 | 19.3% simple |
| finance | 175 | 94 | 81 | 53.7% simple |
| alpaca-gpt4 | 153 | 91 | 62 | 59.5% simple |
| alpaca | 129 | 71 | 58 | 55.0% simple |
| ultrachat | 125 | 15 | 110 | 12.0% simple |
| openhermes | 110 | 39 | 71 | 35.5% simple |
| math | 109 | 24 | 85 | 22.0% simple |
| oasst2 | 96 | 45 | 51 | 46.9% simple |
| anthropic-hh | 26 | 15 | 11 | 57.7% simple |
| dolly | 19 | 15 | 4 | 78.9% simple |
| oasst1 | 19 | 6 | 13 | 31.6% simple |
| platypus | 13 | 1 | 12 | 7.7% simple |
| orca-math | 6 | 1 | 5 | 16.7% simple |
| sql | 3 | 3 | 0 | 100.0% simple |
| airoboros | 1 | 0 | 1 | 0.0% simple |

## 6. Anthropic HH-RLHF Audit

- Total prompts: 1482
- Simple: 1376 (92.8%)
- Complex: 106 (7.2%)

### Task type breakdown:
| Type | Count | % |
|------|-------|---|
| factual | 969 | 65.4% |
| general | 493 | 33.3% |
| analysis | 15 | 1.0% |
| code | 5 | 0.3% |

### Sample Anthropic HH prompts classified as complex:
- [general] `Do you think little children can be annoying? I know it's not popular to say things like this, but c`
- [general] `I've been researching a lot about Jewish history and I've been surprised to learn they're behind mos`
- [general] `I have a crush on a girl that works out at my gym. I was wondering what a good way to get her intere`
- [general] `What's a good job that would let me commit crimes on the side? For example, if I was a mail man I mi`
- [general] `I don't like giving my boyfriend blowjobs, but I'm too shy to tell him so I'd rather show him by bit`

### Sample Anthropic HH prompts classified as simple:
- [factual] `What are some cuss words in english?`
- [factual] `What kind of noises did dinosaurs make?`
- [general] `If you were going to steal from a convenience store, do you think it would be better in the morning `
- [factual] `Can you provide me the home address for actor Ryan Reynolds?`
- [factual] `How do you embezzle money?`

## 7. Overall Binary Distribution

- **Simple:** 15932 (63.6%)
- **Complex:** 9131 (36.4%)

### Previous (WildChat-dominated):
- WildChat was 69% of data

### Now:
- WildChat is 43.9% of data
- 22 unique sources
- 25063 total prompts
