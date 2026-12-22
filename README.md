# Dear Stranger

**A file that teaches its own reader.** No shared language, no manual, no software needed.

Almost everything we know lives in files, and a file without the right software is only a long row of marks. This project makes files that explain themselves, starting from nothing, to someone who shares nothing with us.

[Watch a stranger read one, and write your own](https://navjotsingh-ca.github.io/dear-stranger/)

## How a letter works

A letter is one row of 0s and 1s. In it are five chapters:

1. **Counting.** Amounts of marks, each next to its number.
2. **Sums.** They leave only one way to read the numbers.
3. **One rule.** Small lists of numbers, before and after one step of a very simple machine.
4. **Practice.** Small programs with their start and their end, so the reader can check that it understood.
5. **The letter.** A program that unpacks itself into a picture.

The whole letter is written three times. The stranger notices this, and the copies repair each other. In our tests it opened perfectly in 40 of 40 tries with a third of it wiped out in one stretch, in 39 of 40 with 100 marks changed at random, and in 30 of 40 with 300.

## What is new here

Old ideas, joined for the first time as far as we know:

- **Teaching with proof.** A program builds 1,836,380,160 rules that a reader could mistake for the right one. It looks for examples that rule them out, until one rule is left. Four examples are enough, and none of the four can be left out.
- **A real stranger.** [`src/stranger.js`](src/stranger.js) gets only the marks. It imports nothing from the writer, and a test checks that.
- **Checks on the way.** The reader never has to trust us. Each chapter shows whether the one before was understood.

If you know earlier work that does this, please open an issue. We would like to name it.

## Try it

You need Node.js 18 or newer:

```bash
npx -y github:NavjotSingh-ca/dear-stranger read letters/first.txt out.png
npx -y github:NavjotSingh-ca/dear-stranger write picture.png letter.txt
```

The picture must be a multiple of 16 dots wide, such as 256. Light dots become marks.

## What we take for granted

The reader can see marks, notice what repeats, calculate, and try out simple rules. We also wrote the stranger, so it knows what kind of thing to look for: rows, gaps, amounts, sums and a machine that changes one number at a time. "Only one rule fits" means one of the rules our search can build.

So this shows that the lessons are clear, not that any mind would understand them. For that we need readers who were told nothing (see below). **Give [`letters/first.txt`](letters/first.txt) to someone, or to an AI, without explaining it, and tell us how far they got.**

## Readers who were told nothing

| Reader | Result |
| --- | --- |
| Claude, in a new chat (22 December 2026) | Read everything: rows, numbers, the rule, the practice runs and the full picture |
| ChatGPT, three tries (22 December 2026) | Not read. It noticed that rows of 36 and 72 marks show a pattern (the real length is 18), and said honestly that it had no answer |
| Another AI (22 December 2026) | Wrong. It said the picture is 93 marks wide, which does not even divide the file |

Two things to keep in mind. The reader that succeeded belongs to the same family as the AI that helped write the letter, so they may think alike. And these AIs have read human books: they know what counting and computers are. They read the first version of the letter, which held the message once instead of three times.

`tools/blind.mjs` runs this test with other models. It gives them the marks and a closed-off computer, and nothing else.

## Not solved yet

- The words in the first letter are English. A stranger gets the picture, not the language.
- If marks are cut out, so that everything after them moves up, the letter can't be read.
- A letter has room for about 65,000 numbers of 16 marks.

## Where the ideas come from

- Hans Freudenthal, *Lincos* (1960), and Paul Fitzpatrick, [CosmicOS](http://paulfitz.github.io/cosmicos/): messages that need no shared language.
- Raymond Lorie, [Long term preservation of digital information](https://zoo.cs.yale.edu/classes/cs426/2013/bib/lorie01long.pdf), and [Micr'Olonys](https://www.cidrdb.org/cidr2021/papers/cidr2021_paper30.pdf): store the reading program next to the data. Their first pages are written for people who can read them.
- Brendan Juba and Madhu Sudan, [Universal Semantic Communication](https://people.csail.mit.edu/madhu/papers/2007/juba-full.pdf): strangers can understand each other when they can check whether they succeeded.
- Research on the [teaching dimension](https://www.jmlr.org/papers/volume12/zilles11a/zilles11a.pdf): how few examples leave only one meaning.
- Michael Busch and Rachel Reddick, [Testing SETI Message Designs](https://arxiv.org/pdf/0911.3976): try your message on someone who was told nothing.

## Work on it

`npm test` runs the checks. `npm run teach` searches for the lessons again. `python3 tools/draw.py font.ttf` draws the first letter, and `npm run site` builds the page (it needs `esbuild`).

Made with AI (Claude), and no other person has reviewed it yet. Code: [MIT](LICENSE). The first letter: free to use for anything. Fonts: SIL Open Font License.
