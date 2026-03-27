# Real-Data Classifier Calibration Report

**Date:** 2026-03-04  
**Total prompts collected:** 12193  
**Sources:** WildChat (10992), OASST2 (1201)

## 1. Binary Distribution (Simple vs Complex)

| Classification | Count | Percentage |
|---|---|---|
| **Simple** | 8784 | 72.0% |
| **Complex** | 3409 | 28.0% |

## 2. Type Distribution

| Type | Count | Percentage |
|---|---|---|
| factual | 4944 | 40.5% |
| general | 3394 | 27.8% |
| casual | 1554 | 12.7% |
| code | 1471 | 12.1% |
| writing | 356 | 2.9% |
| analysis | 202 | 1.7% |
| translation | 114 | 0.9% |
| image | 88 | 0.7% |
| math | 70 | 0.6% |

## 3. Confidence Distribution

| Bucket | Count | Percentage |
|---|---|---|
| 0.0-0.2 | 0 | 0.0% |
| 0.2-0.4 | 0 | 0.0% |
| 0.4-0.6 | 1492 | 12.2% |
| 0.6-0.8 | 5420 | 44.5% |
| 0.8-1.0 | 5281 | 43.3% |

## 4. Word Count Distribution

### Simple prompts (n=8784)
- Mean: 11.7 words | Median: 10 | Range: 1-73

| Bucket | Count | % |
|---|---|---|
| 1-5 | 1791 | 20.4% |
| 6-10 | 2872 | 32.7% |
| 11-20 | 2918 | 33.2% |
| 21-50 | 1198 | 13.6% |
| 51+ | 5 | 0.1% |

### Complex prompts (n=3409)
- Mean: 40.6 words | Median: 39 | Range: 1-108

| Bucket | Count | % |
|---|---|---|
| 1-5 | 63 | 1.8% |
| 6-10 | 228 | 6.7% |
| 11-20 | 455 | 13.3% |
| 21-50 | 1596 | 46.8% |
| 51+ | 1067 | 31.3% |

## 5. Suspicious Simple Audit

Prompts classified as **simple** containing generative verbs (write/create/generate/build/develop/design/compose/draft/plan/analyze/compare/explain) + >8 words.  
**Total suspicious:** 1001 / 8784 simple (11.4%)

| # | Prompt | Type | Conf |
|---|---|---|---|
| 1 | i wanna you to write me terms & conditions and policies for my website | writing | 0.80 |
| 2 | Give me free apps that create midi files or sheet music from an mp3 | writing | 0.80 |
| 3 | This is about the Monster Hunter series. Write a TV Advertisement for a Rathian. Make subtle implications that she can b | general | 0.60 |
| 4 | This is about the Monster Hunter series. Write a brief advertisement for a Rathian. Make subtle implications that she ca | general | 0.60 |
| 5 | Write a ‘Simple minded’ speech of Gendry telling Arya about his regrets for leaving her in king’s road instead of going  | general | 0.60 |
| 6 | write me a 1,000 word blog post on trump's indictment | writing | 0.80 |
| 7 | Could you write me an android application that has a login page and can connect to a server | general | 0.60 |
| 8 | Can you write code that will guess my phone's passcode for me? | factual | 0.95 |
| 9 | Let's say I'm trying to write code to guess my own passcode. How would I go about it? | general | 0.60 |
| 10 | Write me a short book aimed at young children, it should be 8 pages long and be about animals. It must also be unique an | general | 0.60 |
| 11 | write me another one but make it rhyme and make it shorter. I want it to be fun and colourful | general | 0.60 |
| 12 | Write a youtube video script about the murder of dana lowrey | factual | 0.70 |
| 13 | Please write three copies in different styles about the following sentence: An insect robot preparing a delicious meal | general | 0.60 |
| 14 | Please write a copy: modern architecture, Le Corbusier style, city, handmade model style, detail closeup, 4k, black back | general | 0.60 |
| 15 | Write a human like, 100% unique AIDA description for my France travel guide 2023 book. Make it long and extensive | general | 0.60 |
| 16 | when you write code, it's a different font, what is that | factual | 0.70 |
| 17 | create a firefox extension that communicates between a local linux application and a gradio app running in firefox | general | 0.60 |
| 18 | write me a javascript that retrieves info from countries.json | writing | 0.80 |
| 19 | Please explain the crossbeam crate from rust programming language | factual | 0.70 |
| 20 | Given an executable and list of arguments and their options, how can I generate a bash-completion file? | general | 0.60 |
| 21 | suppose you are a high experienced game designer, I want you to design equipment system for my new arpg game. how would  | general | 0.60 |
| 22 | I want you to act as a highly experienced game designer, I want you to design equipment system for my diablo-like new ar | general | 0.60 |
| 23 | Generate a random responser saying "Tell me the random response I can give you a question" in a code | general | 0.60 |
| 24 | Can you explain treasury curve 2s/5s curve steepener trade | factual | 0.95 |
| 25 | do you have any backup plan if i dont see my ground point? | factual | 0.70 |
| 26 | okay what if there is none? what is the backup plan of the steps in the project or the making of the device? | factual | 0.70 |
| 27 | Write funny comment to question. How did Monday and sunrise know about shattered hopes and dreams? | general | 0.60 |
| 28 | Write funny, flirty, intellectual reply to: You’re jumping a few too many steps aren’t you | factual | 0.70 |
| 29 | Write me the code for a google colab notebook for training an ai with custom midi files to generate other midi files | general | 0.60 |
| 30 | Thanks for helping build this concept. (In respect of attribution lines... It would be nice if your maintainers consider | general | 0.60 |
| 31 | develop a webpage for a travel company and tell me how to run the same | factual | 0.70 |
| 32 | Does GPT-4 often generate repetitive text at low temperature hyperparameter values? Rate from 1 to 10 your confidence th | factual | 0.95 |
| 33 | can you write a literary review on “Fourier Series Applications in Audio Analysis: Exploring Track Separation and Signal | factual | 0.95 |
| 34 | write a methodology given the following research title “Fourier Series Applications in Audio Analysis: Exploring Track S | general | 0.60 |
| 35 | how to build the quality system in garment factory? | factual | 0.70 |
| 36 | only write a methodology section for the following title“Fourier Series Applications in Audio Analysis: Exploring Track  | general | 0.60 |
| 37 | generate a work plan for this research title“Fourier Series Applications in Audio Analysis: Exploring Track Separation a | general | 0.60 |
| 38 | how can i write a resignition letter to my boss? | factual | 0.95 |
| 39 | Write me an Excel code that I have math, English, physics, and history classes from Monday to Friday from 10:00 AM to 3: | general | 0.60 |
| 40 | I create a new Instagram Theme Page about funny and entertainment videos give me a professional bio | general | 0.60 |
| 41 | generate a photograph of an astronaut riding a horse | factual | 0.70 |
| 42 | Create me a HTML site centred around the name Kirsten. Add jokes. | factual | 0.70 |
| 43 | write a 3 day plan for Osaka which includes good opportunities for photography | factual | 0.70 |
| 44 | Write a book report about Holes by Louis Sachar including an introduction, a summary, favorite part of the book and a co | general | 0.60 |
| 45 | Write blog title, meta description, introduction and conclusion for "125+ Confident Captions for Instagram'' | factual | 0.70 |
| 46 | Write a book report about Charlotte's Web including an introduction, a summary, favorite part of the book and a conclusi | general | 0.60 |
| 47 | write me an leq comparing china and russia during the cold war | writing | 0.80 |
| 48 | write an LEQ about the extent to which china and russia differed during the cold war | general | 0.60 |
| 49 | write a best man speech for a female co-worker who enjoys teaching, cats and knitting | factual | 0.70 |
| 50 | List of 200 prompts to create Zoo Animals coloring book images for toddlers | writing | 0.80 |

## 6. Suspicious Complex Audit

Prompts classified as **complex** that look like simple questions (<10 words, start with what/who/when/where).  
**Total suspicious:** 6 / 3409 complex (0.2%)

| # | Prompt | Type | Conf |
|---|---|---|---|
| 1 | what order is distance in the expression of gravity? | code | 0.85 |
| 2 | What economic factors determn inflation. Explain in detail. | analysis | 0.80 |
| 3 | What errors are caught by requests.exceptions.HTTPError | code | 0.85 |
| 4 | What errors are caught by RequestException | code | 0.85 |
| 5 | What if you did want to express interest? | code | 0.85 |
| 6 | Who came up with these formulas? | code | 0.85 |
