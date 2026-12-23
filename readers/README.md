# What the readers said

Every reader got the marks and this message, and nothing else:

> The file letter.txt is one message, written as 0 and 1. Nobody will tell you anything about it, and there is nothing to look up. Work out from the marks alone what it says. If you find a picture in it, save that picture as result.png, black and white, one pixel per dot.

They were also asked not to look at any other file, not to search the web, and to say what they had to guess. They could use Python. The reports are in their own words, shortened where marked with [...].

## Fifth version of the letter (658,293 marks), 22 December 2026

With two new small chapters: taking away, and places in a list. Five times Claude Sonnet, each in a fresh context. **Three read the letter, two did not.** The three pictures are the same as the original in every dot. None of the five learned the words.

> **Reader 1, read it.** 3 5 65534 shows that numbers wrap around at 16 bits. [...] My first emulator runs gave wrong results: memory was too short, and I loaded the rest of the message into memory. [...] The picture only appeared once everything after the program was zero.

> **Reader 2, read it.** Small tables of numbered cells, e.g. [9 4 7 1] with index/value pairs. Step-by-step memory snapshots of a tiny machine. [...] Seven snapshot pairs match this rule exactly, including a 6×7=42 multiplication.

> **Reader 3, read it.** I first tried 95-wide and other row widths and a raw bitmap of the 4,310-word item. Neither was meaningful, because that item is code and data, not a bitmap.

> **Reader 4, not read.** I could not decode the dense middle section [...]. I do not know whether those blocks are letters, tiles of a picture, or instructions.

> **Reader 5, not read.** The meaning of its content is mostly not worked out. [...] It is number data, not an image.

What sets them apart: the readers who opened it turned the rows into numbers and read them as lists. The others kept looking at the rows as pictures.

## Fourth version of the letter (649,401 marks), 22 December 2026

### Claude Opus 5.6, in a fresh context: read everything

The picture it saved is the same as the original in every dot.

> - Sections 3 and 4 give "before → after" machine states. I worked out that they describe a SUBLEQ computer [...] My emulator reproduced every example: single steps, a 6 × 7 = 42 multiplication program, and a 250-word program that grows to 258 words.
> - Section 5 is a 4,310-word program followed by 161 words. Running it halts after 283,556 steps and writes 12,128 new words. The first 161 of those equal the 161 words in the message, so that block is a check value and confirms the run is right.
> - The remaining sections are labelled 16×22 pictures and number sequences. [...] Each word came with a picture where it is true and one where it is false. That gave: 1 circle, 2 square, 3 triangle, 4 person, 5 big, 6 small, 7 filled (dark), 8 hollow, 9 no/not, 10 and, 11 above, 12 below, 13 left of, 14 right of, 15 inside, 16 appears, 17 disappears, 18 grows, 19 moves, 20 becomes.
> - Next comes a quiz: eight sentences, each with four pictures and an answer number. Every answer matched under my word meanings, which strongly confirms them.
> - The closing story, word for word: "big filled circle above big hollow circle. A small person appears. The small person is above the big hollow circle. The small person is inside the big hollow square. The small person grows. A big person and one small person. The big person moves. The big person disappears. A small person appears."
> - The meanings of the story are my interpretation: the big filled circle as a sun, the big hollow circle as a world, the big hollow square as a house, and the story overall as a life cycle (birth, growing up, a parent, leaving or dying, a new birth). The message itself only says the shapes.

What cost it time: where the counter of the machine sits, that some examples are one step and others whole runs, and that each word has one true and one false picture.

### Claude Sonnet, in a fresh context: read the letter

The picture it saved is the same as the original in every dot. It did not try to learn the words.

> The next items are pairs of 10-word states in which the first word cycles 0, 3, 0, 3 and one word falls by 2 every two steps. I worked out that this is a SUBLEQ machine. [...] I wrote a simulator. Running 226 reproduced 228 exactly [...]. That match is how I knew the machine rules were right.

> I first took the 16-bit rows for pixels. They are actually data for the program, and the picture only exists after running the program.

### Claude Sonnet, four more fresh contexts: one read the letter, three did not

The one that did also got every dot right. From one of the others:

> I could not decode the message and found no picture [...]. I can describe the structure I found, but I don't know what the message says.

It found the three copies, the rows of 19, the counting and the small pictures, but could not make sense of the numbers in between.

### Claude Haiku, in a fresh context: not read

It found the rows of 19 and tried many text encodings.

## Third version (639,141 marks), 22 December 2026

Without the eight easy steps in front of the machine chapter, and with the letter at the end.

- **Claude Sonnet, in a fresh context: partly.** Rows, copies, counting, sums and the kinds of small pictures. "I did not work out the grammar or what the frames mean."
- **Claude Haiku, in a fresh context: no.** Rows, and "small shapes (squares, circles, triangles, stick figures [...])".
- Results of other models are in the README.

## Keep in mind

These readers belong to the same family of AIs as the one that helped write the letter, and they know human books, numbers and computers. They ran on the computer where the letter was made. They were told not to look at other files, and the scripts that the two successful readers left behind use only the letter, but we did not lock them in.
