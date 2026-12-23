# Dear Stranger

**A file that teaches its own reader.** No shared language, no manual, no software needed.

Almost everything we know lives in files, and a file without the right software is only a long row of marks. This project makes files that explain themselves, starting from nothing, to someone who shares nothing with us.

[Watch a stranger read one, and write your own](https://navjotsingh-ca.github.io/dear-stranger/)

## How a letter works

A letter is one row of 0s and 1s. In it are these chapters:

1. **Counting.** Amounts of marks, each next to its number.
2. **Sums.** They leave only one way to read the numbers.
3. **Taking away.** Down to nothing, and once below it.
4. **Places.** A small list, a place in it, and what stands there. The first place is 0.
5. **One rule.** Small lists of numbers, before and after one step of a very simple machine. First eight easy steps in a row, where one number goes 7, 5, 3, 1. Then four that settle what the easy ones leave open.
6. **Practice.** Small programs with their start and their end, so the reader can check that it understood.
7. **The letter.** A program that unpacks itself into a picture, and how that picture begins.
8. **Words.** Sentences with pictures: one picture fits, the other does not. This teaches 20 words, such as *person*, *inside*, *not* and *becomes*, and how to put them together. Then come questions to check it.
9. **Words from words.** "Child means small person." Five more words are explained with words, three of them without any picture. Then comes a short story in the new words: *sun above world. child comes. child above world. child inside house. child grows. adult and 1 child. adult goes. adult ends. child comes.*

The whole letter is written three times. The stranger notices this, and the copies repair each other. In our tests it opened perfectly in 40 of 40 tries with a third of it wiped out in one stretch, and in 40 of 40 with 100 marks changed at random. Marks can also be cut out, so that everything after them moves up: it opened in 29 of 30 tries with five small cuts, and in 25 of 30 with 30,000 marks cut out at once.

## On one sheet of paper

The whole letter, with its three copies, fits on one A4 page: [`letters/first.pdf`](letters/first.pdf). Each mark is a dot of about a quarter of a millimetre. The three copies stand at different heights, so a tear across the page does not hit the same place in all of them.

<img src="docs/sheet.png" width="420" alt="The letter as 34 columns of small dots. Between the numbers you can see small people, circles, squares and triangles">

The marks come back from a scan. We tested this with ten scans made by a computer: turned by up to 2.5 degrees, blurred, noisy, with a 6 cm hole, a 4 cm ink stain, two torn corners, and a tear across the page. All ten gave back the full picture.

A phone photo is enough too: open [the page](https://navjotsingh-ca.github.io/dear-stranger/), press "Read a photo of the page", and take it from straight above. We tested this with 24 random photos made by a computer: up to 3 degrees turned, seen at an angle, bent, badly lit, a little blurred and saved as JPEG, with 12 or 24 million dots. All 24 were read. A photo that is clearly out of focus is not.

We have not tried either with real paper yet. If you have a printer, please try it and tell us.

## What is new here

Old ideas, joined for the first time as far as we know:

- **Teaching with proof.** A program builds 1,836,380,160 rules that a reader could mistake for the right one. It looks for examples that rule them out, until one rule is left. Four examples are enough, and none of the four can be left out. Eight easier ones come before them, because a reader also has to notice what is going on.
- **The same for words.** For each word the stranger can think of 3,863 meanings (13,520 for the first word). The search adds pictures until one is left. 79 examples teach all 20 words.
- **A real stranger.** [`src/stranger.js`](src/stranger.js) and [`src/understand.js`](src/understand.js) get only the marks. They import nothing from the writer, and a test checks that.
- **Checks on the way.** The reader never has to trust us. Each chapter shows whether the one before was understood.

If you know earlier work that does this, please open an issue. We would like to name it.

## Does it really understand?

After the 79 examples we gave the stranger 20,000 random new sentences with new pictures, and 3,536 pairs of pictures where something changes. Each time it had to say whether the sentence is true. It agreed with us every time.

It can also go the other way: it reads a new sentence and draws a picture for it. You can [talk to it](https://navjotsingh-ca.github.io/dear-stranger/), or be the stranger yourself: the page shows you ten of the signs without telling you what they mean.

## Try it

You need Node.js 18 or newer:

```bash
npx -y github:NavjotSingh-ca/dear-stranger read letters/first.txt out.png
npx -y github:NavjotSingh-ca/dear-stranger write picture.png letter.txt --words
npx -y github:NavjotSingh-ca/dear-stranger print letter.txt sheet.pdf
npx -y github:NavjotSingh-ca/dear-stranger scan photo.png letter.txt
```

The picture must be a multiple of 16 dots wide, such as 256. Light dots become marks.

## What we take for granted

The reader can see marks, notice what repeats, calculate, and try out simple rules. We also wrote the stranger, so it knows what kind of thing to look for: rows, gaps, amounts, sums and a machine that changes one number at a time. "Only one rule fits" means one of the rules our search can build.

For words, it takes for granted that a sentence fits one of the two pictures, that words keep their meaning, and the kinds of things a word can be about: how a thing looks, where it is, how many there are and how it changes.

So this shows that the lessons are clear, not that any mind would understand them. For that we need readers who were told nothing (see below). **Give [`letters/first.txt`](letters/first.txt) to someone, or to an AI, without explaining it, and tell us how far they got.**

## Readers who were told nothing

**It worked, about half of the time.** On 22 December 2026 we gave the letter to twelve fresh AIs, each with nothing but the marks. Six of them opened it, and every one of those six pictures is right in every dot. One of the six also learned all 25 words, answered the questions and read the story at the end. It even said what it thinks the story means: "a life cycle (birth, growing up, a parent, leaving or dying, a new birth)". [What they said](readers/README.md) is here.

This is not proof that anyone could read it. All twelve are Claudes, the same family as the AI that helped write the letter, and AIs know human books. AIs from other makers have found the rows and the copies so far, but not the machine.

| Reader | Result |
| --- | --- |
| Claude Opus 5.6, fourth version | Read everything: the picture, 25 of 25 words, 8 of 8 questions, and the story |
| Claude Sonnet, fifth version, five tries | Three opened the letter and read the picture. Two did not. None tried the words |
| Claude Sonnet, fourth version, five tries | Two opened the letter and read the picture. Three did not |
| Claude Haiku, fourth version | Not read. It found the rows of 19 |
| Claude Sonnet, third version, told nothing (22 December 2026) | Partly. It found the rows of 19, the three copies, the counting, the sums and the small pictures. It did not see that the third chapter shows a machine, so it could not open the letter, and said so |
| Claude Haiku, third version, told nothing | It found the rows of 19 and saw circles, squares, triangles and stick figures. It got no further, and said so |
| Claude, in a new chat, first version (22 December 2026) | Read everything: rows, numbers, the rule, the practice runs and the full picture |
| ChatGPT, three tries (22 December 2026) | Not read. It noticed that rows of 36 and 72 marks show a pattern (the real length is 18), and said honestly that it had no answer |
| Another AI (22 December 2026) | Wrong. It said the picture is 93 marks wide, which does not even divide the file |
| Nemotron 3 Ultra, second version of the letter (22 December 2026) | Not read. It found the spacing of 18 marks and the three copies, then took the whole file for one picture of 729 by 810 |
| Nemotron 3.5 Lightning, second version | Not read. It took the file for a picture of 729 by 810 |
| Flint 1.1, second version | Not read. It looked at runs and row lengths, and gave up |
| Flint 1.1, third version (22 December 2026) | Not read, but closer. It found the three equal copies and measured that the marks repeat every 19. Then it sent an empty answer, and our test wrongly stopped there |
| Nemotron 3 Ultra and Nemotron 3.5 Lightning, third version | Not read. Both drew the whole file as one picture of about 799 by 799 |
| Nemotron 3 Ultra and Flint 1.1, third version, with a fairer question | Not read, but both found the right shape: three copies of 11,213 rows of 19 |
| Nemotron 3 Ultra, fourth version | Not read. It found the three copies and the shape, 11,393 by 19, but took it for a picture of small signs instead of rows of numbers |
| Flint 1.1, fourth version | Not read. It found that the marks repeat after 216,467, one copy, and then ran out of time (60 minutes) |
| Nemotron 3 Ultra, fifth version | Not read. It found the marker that starts every row of 19, but took the first lessons for a picture and the rest for noise |
| Flint 1.1, fifth version | Not read. It searched the marks for ordinary image files until its time ran out (60 minutes) |

"Claude, in a new chat", ChatGPT and the unnamed AI read the first version of the letter, without the words and with the message once instead of three times.

**What we changed because of them.** The second version was 590,490 marks long, which happens to be 729 × 810. That looks like the size of a picture, and it led two readers away. The Arecibo message of 1974 had solved this: its length is a product of two primes, so there is almost nothing to choose from. Now a row has 19 marks and a copy has a prime number of rows. The third version had 639,141 marks, which is 3 × 19 × 11,213. It helped one of three readers. The other two simply took the square root of the length. Our question had also told them to "save the result as a picture", which may have pushed them that way, so we changed that too.

Two fresh Claudes then found the rows and the copies, but both went from the sums straight to the little pictures, and did not see that the chapter in between shows a machine. So in the fourth version that chapter begins with easy steps, and the letter comes right after it, before the pictures. That letter has 649,401 marks.

Those who still got lost saw lists such as 7 6 3 8 8 0, but not that a number can stand for a place in the list. So the fifth version teaches that first, with taking away before it. Three of five Sonnets read it, instead of two of five. That is too few tries to say that it helped. The first letter now has 658,293 marks.

`tools/blind.mjs` runs this test with other models. It gives them the marks and a closed-off computer, and nothing else.

## Not solved yet

- The big letter is in English, which the stranger can't read. Its 25 words are about shapes, places and simple changes. "Why" and "hope" are far away.
- Very heavy damage, or damage to the same place in two copies.
- A letter has room for about 65,000 numbers of 16 marks.

## Where the ideas come from

- Hans Freudenthal, *Lincos* (1960), and Paul Fitzpatrick, [CosmicOS](http://paulfitz.github.io/cosmicos/): messages that need no shared language.
- Raymond Lorie, [Long term preservation of digital information](https://zoo.cs.yale.edu/classes/cs426/2013/bib/lorie01long.pdf), and [Micr'Olonys](https://www.cidrdb.org/cidr2021/papers/cidr2021_paper30.pdf): store the reading program next to the data. Their first pages are written for people who can read them.
- Brendan Juba and Madhu Sudan, [Universal Semantic Communication](https://people.csail.mit.edu/madhu/papers/2007/juba-full.pdf): strangers can understand each other when they can check whether they succeeded.
- Research on the [teaching dimension](https://www.jmlr.org/papers/volume12/zilles11a/zilles11a.pdf): how few examples leave only one meaning.
- Michael Busch and Rachel Reddick, [Testing SETI Message Designs](https://arxiv.org/pdf/0911.3976): try your message on someone who was told nothing.

## Work on it

`npm test` runs the checks. `npm run teach` and `npm run teach-words` search for the lessons again. `python3 tools/draw.py font.ttf` draws the first letter, and `npm run site` builds the page (it needs `esbuild`).

Made with AI (Claude), and no other person has reviewed it yet. Code: [MIT](LICENSE). The first letter: free to use for anything. Fonts: SIL Open Font License.
