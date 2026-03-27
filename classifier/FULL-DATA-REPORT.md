# Full Dataset Classification Report

Generated: 2026-03-04T01:56:53.282Z

## 1. Total Prompts by Source

| Source | Count |
|--------|-------|
| wildchat | 10992 |
| oasst2 | 1201 |
| alpaca | 597 |
| dolly | 595 |
| openhermes | 582 |
| math | 565 |
| evol-code | 458 |
| platypus | 352 |
| glaive-code | 321 |
| ultrachat | 304 |
| **TOTAL** | **15967** |

## 2. Binary Distribution (Simple/Complex)

### Overall

- Simple: 10670 (66.8%)
- Complex: 5297 (33.2%)

### Per Source

| Source | Simple | Complex | Simple % |
|--------|--------|---------|----------|
| wildchat | 7862 | 3130 | 71.5% |
| oasst2 | 922 | 279 | 76.8% |
| openhermes | 277 | 305 | 47.6% |
| ultrachat | 123 | 181 | 40.5% |
| glaive-code | 49 | 272 | 15.3% |
| evol-code | 154 | 304 | 33.6% |
| math | 110 | 455 | 19.5% |
| alpaca | 495 | 102 | 82.9% |
| dolly | 548 | 47 | 92.1% |
| platypus | 130 | 222 | 36.9% |

## 3. Task Type Distribution

### Overall

| Task Type | Count | % |
|-----------|-------|---|
| factual | 6204 | 38.9% |
| general | 4669 | 29.2% |
| code | 2397 | 15.0% |
| casual | 1619 | 10.1% |
| writing | 468 | 2.9% |
| analysis | 290 | 1.8% |
| translation | 118 | 0.7% |
| image | 108 | 0.7% |
| math | 94 | 0.6% |

### Per Source

**wildchat** (10992):
- factual: 4332 (39.4%)
- general: 3058 (27.8%)
- casual: 1464 (13.3%)
- code: 1372 (12.5%)
- writing: 322 (2.9%)
- analysis: 185 (1.7%)
- translation: 112 (1.0%)
- image: 85 (0.8%)
- math: 62 (0.6%)

**oasst2** (1201):
- factual: 612 (51.0%)
- general: 336 (28.0%)
- code: 99 (8.2%)
- casual: 90 (7.5%)
- writing: 34 (2.8%)
- analysis: 17 (1.4%)
- math: 8 (0.7%)
- image: 3 (0.2%)
- translation: 2 (0.2%)

**openhermes** (582):
- general: 241 (41.4%)
- factual: 166 (28.5%)
- code: 133 (22.9%)
- writing: 17 (2.9%)
- analysis: 17 (2.9%)
- image: 4 (0.7%)
- casual: 2 (0.3%)
- math: 1 (0.2%)
- translation: 1 (0.2%)

**ultrachat** (304):
- general: 98 (32.2%)
- factual: 87 (28.6%)
- code: 73 (24.0%)
- analysis: 19 (6.3%)
- writing: 14 (4.6%)
- image: 12 (3.9%)
- math: 1 (0.3%)

**glaive-code** (321):
- code: 198 (61.7%)
- general: 79 (24.6%)
- factual: 36 (11.2%)
- analysis: 4 (1.2%)
- image: 2 (0.6%)
- math: 2 (0.6%)

**evol-code** (458):
- code: 244 (53.3%)
- general: 121 (26.4%)
- factual: 75 (16.4%)
- analysis: 9 (2.0%)
- writing: 6 (1.3%)
- math: 2 (0.4%)
- casual: 1 (0.2%)

**math** (565):
- general: 393 (69.6%)
- code: 113 (20.0%)
- factual: 45 (8.0%)
- math: 10 (1.8%)
- analysis: 2 (0.4%)
- casual: 1 (0.2%)
- writing: 1 (0.2%)

**alpaca** (597):
- factual: 348 (58.3%)
- general: 104 (17.4%)
- code: 46 (7.7%)
- writing: 41 (6.9%)
- analysis: 30 (5.0%)
- casual: 26 (4.4%)
- translation: 2 (0.3%)

**dolly** (595):
- factual: 437 (73.4%)
- general: 81 (13.6%)
- writing: 32 (5.4%)
- code: 26 (4.4%)
- casual: 17 (2.9%)
- translation: 1 (0.2%)
- analysis: 1 (0.2%)

**platypus** (352):
- general: 158 (44.9%)
- code: 93 (26.4%)
- factual: 66 (18.8%)
- casual: 18 (5.1%)
- math: 8 (2.3%)
- analysis: 6 (1.7%)
- image: 2 (0.6%)
- writing: 1 (0.3%)

## 4. Dolly Category Cross-Reference

| Dolly Category | Count | Simple % | Top Task Types |
|---------------|-------|----------|----------------|
| brainstorming | 80 | 100.0% | factual(52), writing(18), general(5) |
| classification | 73 | 80.8% | factual(40), general(28), code(5) |
| closed_qa | 54 | 96.3% | factual(37), general(13), writing(2) |
| creative_writing | 33 | 87.9% | factual(23), general(8), writing(2) |
| general_qa | 90 | 95.6% | factual(76), casual(5), general(5) |
| information_extraction | 57 | 75.4% | factual(32), code(13), general(10) |
| open_qa | 162 | 96.3% | factual(143), general(8), casual(5) |
| summarization | 46 | 93.5% | factual(34), writing(6), general(4) |

## 5. "Write/Create" Audit

Generative prompts classified as simple: **1435**

| Source | Count |
|--------|-------|
| wildchat | 1045 |
| alpaca | 112 |
| evol-code | 84 |
| oasst2 | 59 |
| openhermes | 54 |
| ultrachat | 31 |
| glaive-code | 20 |
| dolly | 16 |
| math | 13 |
| platypus | 1 |

**Samples:**

- [wildchat] "i wanna you to write me terms & conditions and policies for my website" → writing, conf=0.80
- [wildchat] "Give me free apps that create midi files or sheet music from an mp3" → writing, conf=0.80
- [wildchat] "This is about the Monster Hunter series. Write a TV Advertisement for a Rathian. Make subtle implica" → general, conf=0.60
- [wildchat] "This is about the Monster Hunter series. Write a brief advertisement for a Rathian. Make subtle impl" → general, conf=0.60
- [wildchat] "Write a ‘Simple minded’ speech of Gendry telling Arya about his regrets for leaving her in king’s ro" → general, conf=0.60
- [wildchat] "write me a 1,000 word blog post on trump's indictment" → writing, conf=0.80
- [wildchat] "Could you write me an android application that has a login page and can connect to a server" → general, conf=0.60
- [wildchat] "Can you write code that will guess my phone's passcode for me?" → factual, conf=0.95
- [wildchat] "Let's say I'm trying to write code to guess my own passcode. How would I go about it?" → general, conf=0.60
- [wildchat] "Write me a short book aimed at young children, it should be 8 pages long and be about animals. It mu" → general, conf=0.60
- [wildchat] "write me another one but make it rhyme and make it shorter. I want it to be fun and colourful" → general, conf=0.60
- [wildchat] "Write a youtube video script about the murder of dana lowrey" → factual, conf=0.70
- [wildchat] "Please write three copies in different styles about the following sentence: An insect robot preparin" → general, conf=0.60
- [wildchat] "Please write a copy: modern architecture, Le Corbusier style, city, handmade model style, detail clo" → general, conf=0.60
- [wildchat] "Write a human like, 100% unique AIDA description for my France travel guide 2023 book. Make it long " → general, conf=0.60
- [wildchat] "when you write code, it's a different font, what is that" → factual, conf=0.70
- [wildchat] "write some code" → casual, conf=0.85
- [wildchat] "no create the contents of a json file" → factual, conf=0.70
- [wildchat] "create a firefox extension that communicates between a local linux application and a gradio app runn" → general, conf=0.60
- [wildchat] "create the manifest.json file for the extension" → factual, conf=0.70

## 6. Confidence Distribution

| Source | Avg | Min | Max |
|--------|-----|-----|-----|
| wildchat | 0.735 | 0.500 | 0.950 |
| oasst2 | 0.753 | 0.500 | 0.950 |
| openhermes | 0.707 | 0.500 | 0.950 |
| ultrachat | 0.728 | 0.500 | 0.950 |
| glaive-code | 0.776 | 0.500 | 0.950 |
| evol-code | 0.747 | 0.500 | 0.950 |
| math | 0.621 | 0.500 | 0.950 |
| alpaca | 0.725 | 0.500 | 0.950 |
| dolly | 0.822 | 0.500 | 0.950 |
| platypus | 0.710 | 0.500 | 0.950 |

## 7. Word Count Distribution

| Tier | Avg | Median | Min | Max |
|------|-----|--------|-----|-----|
| Simple | 12.1 | 10 | 1 | 73 |
| Complex | 42.3 | 41 | 1 | 108 |

## 8. Sample Prompts (20 per source)

### wildchat (10992 total)

| # | Prompt | Tier | Task | Conf |
|---|--------|------|------|------|
| 1 | Old age PT hx of DM, HTN, dyslipidemia His ECG I.II, aVF (MI) what is the highes | simple | general | 0.60 |
| 2 | i wanna you to write me terms & conditions and policies for my website | simple | writing | 0.80 |
| 3 | Create boss fights for an action-packed video game. Each fight is more difficult | complex | general | 0.50 |
| 4 | Let A, B, and C be events with Prob[A] = 0.7 Prob[B] = 0.4 Prob[C] = 0.8. What i | complex | code | 0.90 |
| 5 | Question 4 options: Let A and B be events with P[A] = 0.7 P[B] = 0.6 What is the | complex | code | 0.90 |
| 6 | Alice and Bob share binary communication channel C. The channel C is faulty in t | complex | general | 0.50 |
| 7 | Answer True or False to the following claim. Let A and B be events. If P[A   B]  | complex | code | 0.90 |
| 8 | calculate the payment, interest,etc for a mortgage that is 500000 at 5 percent i | simple | general | 0.60 |
| 9 | calculate the payment, interest,etc for a mortgage that is 500000 at 5 percent i | simple | general | 0.60 |
| 10 | Give me free apps that create midi files or sheet music from an mp3 | simple | writing | 0.80 |
| 11 | TPR activities are most suitable for which age group? Select one: a. Very Young  | simple | general | 0.60 |
| 12 | Ship a Girl from TV Series, Movies, Anime, or Cartoon that is not taken by anyon | simple | general | 0.60 |
| 13 | Come up with a Sonic scene in which Sonic and Amy get married | simple | factual | 0.70 |
| 14 | Come up with the next scene | simple | factual | 0.70 |
| 15 | Come up with the next scc | simple | factual | 0.70 |
| 16 | Come up with the next scene in which Amy gets pregnant with ten children | simple | factual | 0.70 |
| 17 | can you please write Goals and Objectives an Online Loan Tracking System project | simple | factual | 0.95 |
| 18 | Thank you. Can you please expand it more? In addition, can you add introduction  | simple | general | 0.60 |
| 19 | can you write Objectives Analysis and Strategy Selection for the above question? | simple | factual | 0.95 |
| 20 | can you draw an objective tree for the above objectives? | simple | factual | 0.95 |

### oasst2 (1201 total)

| # | Prompt | Tier | Task | Conf |
|---|--------|------|------|------|
| 1 | Can you tell me a joke about two zebras? | simple | factual | 0.95 |
| 2 | What are the main factors that contribute to a real estate property's value? | simple | factual | 0.95 |
| 3 | I don't see any factor regarding the energy efficiency and insolation of the hou | simple | general | 0.60 |
| 4 | Is there something that I, as a home owner, can do to increase the value of my p | complex | general | 0.50 |
| 5 | How can I best stay informed about market trends? | complex | code | 0.85 |
| 6 | That's not really that helpful, can you elaborate? What about the state of renov | simple | factual | 0.70 |
| 7 | What are easy to care for plants which can improve the air quality in my small f | simple | factual | 0.95 |
| 8 | Of these, which are pet safe? | simple | factual | 0.70 |
| 9 | Thanks! Can you tell me how often each of these plants need to be watered? | simple | factual | 0.70 |
| 10 | Hi there, explain why Germany is not a eastern europe country | complex | analysis | 0.80 |
| 11 | Sorry but you misread my question. I want to know what software tools I can use  | complex | code | 0.85 |
| 12 | Can you give me detailed answer what Bitcoin is? | simple | factual | 0.95 |
| 13 | Is Bitcoin the future? Should I invest a lot of money into bitcoin in 2023? | simple | factual | 0.70 |
| 14 | Was cryptocurrecy popular 5 years ago? | simple | factual | 0.70 |
| 15 | How risky is Bitcoin compared to the stock market or other conventional investme | simple | factual | 0.70 |
| 16 | Can you expand on your last response? | simple | factual | 0.95 |
| 17 | Why does Bitcoin use so much electricity? | simple | factual | 0.95 |
| 18 | Dylan's mother has four children: Jake, Jesse and John. What is the name of the  | simple | general | 0.60 |
| 19 | Excellent! Can you rephrase that to sound more natural? You sound a little like  | simple | general | 0.60 |
| 20 | Under what conditions is Dylan not one of his mother's children? | simple | factual | 0.70 |

### openhermes (582 total)

| # | Prompt | Tier | Task | Conf |
|---|--------|------|------|------|
| 1 | Every day, a tree drops 7 leaves. How many leaves would it drop in a month of Fe | simple | general | 0.60 |
| 2 | In analytical chemistry, what is the principle behind the use of an internal sta | complex | general | 0.50 |
| 3 | A rectangular garden has a length of 25 feet and a width of 15 feet. If you want | complex | general | 0.50 |
| 4 | What was the purpose of the Colosseum in Rome? | simple | factual | 0.95 |
| 5 | A man claims he can predict the outcome of a dice roll with 90% accuracy. If he  | complex | general | 0.50 |
| 6 | Imagine you are a detective in a noir novel. Write a monologue detailing your th | simple | general | 0.60 |
| 7 | Write a poem about the beauty of mathematics in the style of Emily Dickinson. | simple | factual | 0.70 |
| 8 | A jar contains 4 red marbles, 3 blue marbles, and 2 green marbles. What is the p | simple | general | 0.60 |
| 9 | Create a dialogue between two characters from Game of Thrones discussing their f | simple | factual | 0.70 |
| 10 | Implement a JavaScript function that counts the number of vowels in a given stri | complex | code | 0.85 |
| 11 | In mirror symmetry, the Hodge numbers of Calabi-Yau manifolds are crucially impo | complex | general | 0.50 |
| 12 | Consider a mirror symmetry in algebraic geometry between two Calabi-Yau manifold | complex | general | 0.50 |
| 13 | A possible numerical problem for a math student related to Mirror symmetry and i | complex | general | 0.50 |
| 14 | A math student is studying mirror symmetry and its applications in algebraic geo | complex | general | 0.50 |
| 15 | A math student wants to study mirror symmetry and its applications in algebraic  | complex | general | 0.50 |
| 16 | Let X be an algebraic variety defined as the zero set of the polynomial equation | complex | code | 0.90 |
| 17 | Suppose that a mirror pair of Calabi-Yau 3-folds have Hodge numbers h11 = h21 =  | complex | general | 0.50 |
| 18 | Let X be a smooth projective Calabi-Yau threefold with Picard number one and Käh | complex | code | 0.90 |
| 19 | What is the Calabi-Yau mirror manifold for a quintic hypersurface in $\mathbb{P} | simple | factual | 0.95 |
| 20 | Consider the elliptic curve $y^2 = x^3 + 3x^2 + x$ over the field $\mathbb{Q}$ o | simple | general | 0.60 |

### ultrachat (304 total)

| # | Prompt | Tier | Task | Conf |
|---|--------|------|------|------|
| 1 | Which famous landmarks should I visit in London, beyond the usual ones? | simple | factual | 0.70 |
| 2 | Write a Python program that can identify and remove duplicate images from a give | complex | image | 0.70 |
| 3 | Please provide a specific cooking method for the salmon, as well as any seasonin | complex | code | 0.85 |
| 4 | What are the classic cocktails that every bartender should know how to make and  | simple | factual | 0.95 |
| 5 | Write step-by-step instructions detailing how to make a creamy and tangy vegan c | complex | general | 0.50 |
| 6 | How did the Spanish conquest of the Low Countries in the 16th century impact Eur | simple | general | 0.60 |
| 7 | What are the rules and restrictions in place for COVID-19 in the city? | simple | factual | 0.95 |
| 8 | Write step-by-step instructions for making a traditional snowman using three lar | complex | code | 0.85 |
| 9 | Provide a step-by-step recipe on how to make a rich and flavorful tomato soup fr | complex | general | 0.50 |
| 10 | Using at least 3 scholarly articles, write a comprehensive comparative analysis  | complex | code | 0.85 |
| 11 | How can SQL be utilized to extract valuable insights through text mining and sen | simple | general | 0.60 |
| 12 | Who were the major leaders of the suffrage movement in the United States, and wh | simple | general | 0.60 |
| 13 | 1. User registration form should include fields for first name, last name, email | complex | code | 0.85 |
| 14 | Please include all necessary ingredients, cooking utensils, and step-by-step ins | complex | code | 0.85 |
| 15 | Create an itinerary for a winter weekend trip that includes hot cocoa and board  | complex | general | 0.50 |
| 16 | How has Iran's nuclear program impacted its relations with neighboring countries | simple | factual | 0.70 |
| 17 | 6. Drizzle the soy sauce over the top of the mixture and sprinkle on the salt an | simple | general | 0.60 |
| 18 | Write an email to a blogger asking them to review a new restaurant. | simple | factual | 0.70 |
| 19 | Write a romance novel about two people who reconnect after years apart, explorin | complex | general | 0.50 |
| 20 | Evaluate the effectiveness of Big Data in improving the timing and frequency of  | complex | code | 0.85 |

### glaive-code (321 total)

| # | Prompt | Tier | Task | Conf |
|---|--------|------|------|------|
| 1 | I'm currently working on a Rails 3 app deployed on Heroku. I want to customize t | complex | code | 0.85 |
| 2 | How can I create an iOS app that fetches product data from an API and displays i | simple | factual | 0.95 |
| 3 | I need to generate a unique signature for a piece of data in my application. The | complex | code | 0.85 |
| 4 | You are tasked with creating an Android application that displays details of a b | complex | general | 0.50 |
| 5 | Can an AI help me write a Python program that can process a list of numbers and  | simple | general | 0.60 |
| 6 | I need a solution to send data to/from SAS Stored Processes. I want to add a mac | complex | general | 0.50 |
| 7 | Can you provide an optimized algorithm for merging two linked lists? | complex | code | 0.85 |
| 8 | You are tasked with implementing an IDictionary extension method that converts t | complex | code | 0.85 |
| 9 | How can I write a SQL query to calculate the total number of orders placed and t | complex | code | 0.85 |
| 10 | I am new to R programming language and more comfortable with Python. I am in sea | complex | general | 0.50 |
| 11 | You are tasked with creating a Makefile for a program called "script". The Makef | complex | general | 0.50 |
| 12 | I am trying to implement a sorting mechanism in my JavaScript application using  | complex | code | 0.85 |
| 13 | I'm trying to retrieve all the records from my set where the field "publish" is  | complex | general | 0.50 |
| 14 | I need help creating a C++ program that generates the first 10 prime numbers. Ca | simple | general | 0.60 |
| 15 | You are tasked with creating a CMake file that removes specific files and direct | complex | general | 0.50 |
| 16 | Can you analyze and determine the output of the following Python program? The pr | complex | analysis | 0.80 |
| 17 | You are tasked with implementing a method that checks if a specific method is ab | complex | code | 0.85 |
| 18 | You are tasked with creating a web application using the Grails framework with t | complex | code | 0.85 |
| 19 | What is a basic C# application that can manage a student database and perform fu | complex | code | 0.80 |
| 20 | How can I calculate the weighted standard deviation using NumPy? I noticed that  | simple | factual | 0.95 |

### evol-code (458 total)

| # | Prompt | Tier | Task | Conf |
|---|--------|------|------|------|
| 1 | Create a nested loop to print every combination of numbers between 0-9, excludin | complex | code | 0.85 |
| 2 | Increase the difficulty by asking to print the square of each number in reverse  | complex | code | 0.90 |
| 3 | Write code to find the sum of all prime numbers between 1 million and 2 million, | simple | general | 0.60 |
| 4 | Write a program that calculates the height of a triangle given the angle, side l | complex | code | 0.85 |
| 5 | Create a dictionary for counting the occurrence of each lowercase letter in the  | complex | general | 0.50 |
| 6 | Write a SQL query to calculate the total number of orders in the "orders" table, | complex | code | 0.85 |
| 7 | Edit the following code to print out all even numbers from 1 to 100, but exclude | simple | general | 0.60 |
| 8 | numbers = [i for i in range(10) if i % 2 == 0]  is_greater_than_five = all(num > | complex | general | 0.50 |
| 9 | Write a function to generate the nth Fibonacci number. The function should have  | complex | code | 0.85 |
| 10 | Write a Python function to convert a given string to lowercase and remove any pu | complex | code | 0.80 |
| 11 | Write a code snippet to select all HTML elements with the class name "button" fr | complex | code | 0.90 |
| 12 | What is the maximum number of threads simultaneously running in a single process | complex | general | 0.50 |
| 13 | Add comments to this C++ code segment to explain what it does:  // This code seg | complex | code | 0.90 |
| 14 | Write a Java program to generate a random number between 1000 and 5000, but ensu | simple | general | 0.60 |
| 15 | Create a JavaScript function to remove all spaces, special characters, and numbe | complex | code | 0.80 |
| 16 | Code a method in Python that determines the number of words in a given string. Y | complex | general | 0.50 |
| 17 | In Java, write a function for calculating the Fibonacci number for a given input | complex | code | 0.85 |
| 18 | How would you check if two strings are anagrams, considering the strings can con | simple | factual | 0.70 |
| 19 | Implement the Brent's Cycle algorithm to detect a cycle in a linked list. Additi | complex | code | 0.85 |
| 20 | Write C++ code to calculate the sum of the elements in an array, but you are not | simple | general | 0.60 |

### math (565 total)

| # | Prompt | Tier | Task | Conf |
|---|--------|------|------|------|
| 1 | The distance between two stars is 6.52 × 10^5 light years. What is the distance  | complex | general | 0.50 |
| 2 | How many ways can the letters in the word COMMON be arranged? Answer Choices: (A | simple | factual | 0.95 |
| 3 | A team of six entered for a shooting competition. The best marks man scored 85 p | complex | general | 0.50 |
| 4 | A psychiatrist has 4 patients that need 25 sessions in total. One of the patient | complex | general | 0.50 |
| 5 | The radius of a wheel is 22.4 cm. What is the distance covered by the wheel in m | complex | general | 0.50 |
| 6 | Let G be a group of order 35. What can be said about G?  Answer Choices: (A) G m | complex | code | 0.90 |
| 7 | At a pool party, there are 4 pizzas cut into 12 slices each.  If the guests eat  | simple | general | 0.60 |
| 8 | Noel bakes 4 dozen donuts for his class. There are 30 students in class, but onl | complex | code | 0.85 |
| 9 | Mr. Thomas invested an amount of Rs. 13,900 divided in two different schemes A a | complex | general | 0.50 |
| 10 | louie takes out a 3 - month loan of $ 1000 . the lender charges him 10 % interes | complex | code | 0.85 |
| 11 | "statement 1": Emily has a cylindrical water bottle that can hold 1000 π cubic c | complex | general | 0.50 |
| 12 | Let S be the set of real numbers. Find the minimum value of a function f: S -> S | complex | code | 0.80 |
| 13 | A graph has six nodes labeled A, B, C, D, E, and F, with the edges shown below.  | complex | general | 0.50 |
| 14 | Ravi can jump higher than anyone in the class. In fact, he can jump 1.5 times hi | complex | general | 0.50 |
| 15 | True of false: one can draw a simple connected planar graph with 200 vertices an | simple | general | 0.60 |
| 16 | A used car lot has 24 cars and motorcycles (in total) for sale. A third of the v | complex | general | 0.50 |
| 17 | Tomorrow, Pete must finish paying off the last $90 he owes on a bike. He goes th | complex | code | 0.90 |
| 18 | A, B and C rents a pasture for Rs.870. A put in 12 horses for 8 months, B 16 hor | complex | general | 0.50 |
| 19 | if 75 percent of a class answered the first question on a certain test correctly | complex | code | 0.90 |
| 20 | What is the largest Lyapunov exponent for the Kuramoto-Sivashinsky equation when | simple | factual | 0.95 |

### alpaca (597 total)

| # | Prompt | Tier | Task | Conf |
|---|--------|------|------|------|
| 1 | Give three tips for staying healthy. | simple | factual | 0.70 |
| 2 | What are the three primary colors? | simple | factual | 0.95 |
| 3 | Describe the structure of an atom. | simple | factual | 0.70 |
| 4 | How can we reduce air pollution? | simple | factual | 0.70 |
| 5 | Describe a time when you had to make a difficult decision. | simple | factual | 0.70 |
| 6 | Identify the odd one out. Twitter, Instagram, Telegram | simple | factual | 0.70 |
| 7 | Explain why the following fraction is equivalent to 1/4 4/16 | simple | factual | 0.70 |
| 8 | Write a short story in third person narration about a protagonist who has to mak | simple | general | 0.60 |
| 9 | Render a 3D model of a house | simple | factual | 0.70 |
| 10 | Evaluate this sentence for spelling and grammar mistakes He finnished his meal a | simple | general | 0.60 |
| 11 | Research a given historical event and explain what happened in a five-paragraph  | simple | general | 0.60 |
| 12 | Construct an algorithm to reverse a given input string, character by character.  | complex | code | 0.85 |
| 13 | Describe a time where you used problem solving skills in order to overcome a dif | simple | general | 0.60 |
| 14 | Generate a sentence describing the given landscape painting. Landscape Painting: | simple | general | 0.60 |
| 15 | Find a unique way to use a rubber band. | simple | factual | 0.70 |
| 16 | Rate the importance of creativity in life and give one example of how it helps y | simple | general | 0.60 |
| 17 | Describe a learning experience which had the most impact on you. | simple | factual | 0.70 |
| 18 | Create a menu with three healthy lunch items using the given ingredients. Ingred | simple | general | 0.60 |
| 19 | Design a system to increase the number of customers at a given store. | complex | analysis | 0.80 |
| 20 | Design a chatbot for a customer service website built with GPT-3. | complex | analysis | 0.80 |

### dolly (595 total)

| # | Prompt | Tier | Task | Conf |
|---|--------|------|------|------|
| 1 | When did Virgin Australia start operating? | simple | factual | 0.95 |
| 2 | Which is a species of fish? Tope or Rope | simple | factual | 0.70 |
| 3 | Why can camels survive for long without water? | simple | factual | 0.70 |
| 4 | Alice's parents have three daughters: Amy, Jessy, and what’s the name of the thi | simple | factual | 0.70 |
| 5 | When was Tomoaki Komorida born? | simple | factual | 0.95 |
| 6 | If I have more pieces at the time of stalemate, have I won? | simple | factual | 0.70 |
| 7 | Given a reference text about Lollapalooza, where does it take place, who started | simple | general | 0.60 |
| 8 | Who gave the UN the land in NY to build their HQ | simple | factual | 0.70 |
| 9 | Why mobile is bad for human | simple | factual | 0.70 |
| 10 | Who was John Moses Browning? | simple | factual | 0.95 |
| 11 | Where Is The Charging Port On A Tesla Model Y? | simple | factual | 0.95 |
| 12 | What is an ATM? | simple | factual | 0.95 |
| 13 | Who is Antonio Jose de Sucre? | simple | factual | 0.95 |
| 14 | What is the legal drinking age? | simple | factual | 0.95 |
| 15 | Who was given EY Entrepreneur of the year award 2020 ? | simple | factual | 0.95 |
| 16 | Make a list of several games I could play with two friends | simple | writing | 0.80 |
| 17 | When did the gallipoli campaign take place? | simple | factual | 0.95 |
| 18 | How many seasons did Shaq have over 30 ppg | simple | factual | 0.95 |
| 19 | What's the capital city of Czechoslovakia? | simple | factual | 0.95 |
| 20 | What are some of the best science fiction movies of all time? | simple | factual | 0.95 |

### platypus (352 total)

| # | Prompt | Tier | Task | Conf |
|---|--------|------|------|------|
| 1 | A board game spinner is divided into three parts labeled $A$, $B$  and $C$. The  | complex | code | 0.85 |
| 2 | My school's math club has 6 boys and 8 girls.  I need to select a team to send t | complex | general | 0.50 |
| 3 | How many 4-letter words with at least one consonant can be constructed from the  | complex | general | 0.50 |
| 4 | Melinda will roll two standard six-sided dice and make a two-digit number with t | complex | code | 0.85 |
| 5 | Let $p$ be the probability that, in the process of repeatedly flipping a fair co | complex | code | 0.85 |
| 6 | How many four-digit numbers greater than 2999 can be formed such that the produc | complex | code | 0.85 |
| 7 | I have 5 marbles numbered 1 through 5 in a bag.  Suppose I take out two differen | complex | general | 0.50 |
| 8 | A box contains 5 white balls and 6 black balls.  Two balls are drawn out of the  | simple | general | 0.60 |
| 9 | The number of increasing sequences of positive integers $a_1 \le a_2 \le a_3 \le | complex | code | 0.85 |
| 10 | Find the number of ordered pairs of positive integers $(a,b)$ such that $a+b=100 | simple | general | 0.60 |
| 11 | What is the smallest positive multiple of $6$ that is also a multiple of $8$? | simple | factual | 0.95 |
| 12 | In the diagram, the perimeter of the rectangle is 56. What is its area?  [asy] u | complex | general | 0.50 |
| 13 | What is the value of $3\cdot 3 + 3(3 + 3) - 3^3$? | simple | factual | 0.95 |
| 14 | How many positive integers less than 100 and divisible by 3 are also divisible b | simple | factual | 0.95 |
| 15 | In triangle $ABC$, the measure of angle $A$ is $x$ degrees, the measure of angle | complex | code | 0.85 |
| 16 | A right triangle has two sides of length $6$ units each.  What is the area of th | simple | general | 0.60 |
| 17 | Eleven rectangular 9-inch by 12-inch pictures hang on a wall. How many square in | complex | image | 0.70 |
| 18 | Four politicians and three lawyers attend a party. Each politician shakes hands  | complex | general | 0.50 |
| 19 | Which of the following integers round to $40$ when rounded to the nearest ten? A | complex | code | 0.85 |
| 20 | What is $\frac{9}{2}$ expressed as a decimal? | simple | factual | 0.95 |

