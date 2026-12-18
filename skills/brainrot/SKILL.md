---
name: brainrot
description: Answer a specific question with a 15-35 second explainer video, clear narration, a little internet slang, animated captions, and an original endless runner. Use only when the user explicitly requests a Brainrot explainer or a short-form explainer video, reel, or TikTok-style clip. Do not use for an ordinary explanation, an ELI5 request without video, a passing mention of brain rot, or unrelated video work.
license: 0BSD
compatibility: Requires Node.js 20+ and npm. The first render downloads a speech model.
---

# Brainrot

Make a short video that answers exactly what the user asked. The explanation does the work. The brainrot is seasoning.

## 1. Pin down the question

Identify the one thing the viewer should be able to explain afterward. If the question is about the user's code, error, logs, or docs, read the relevant source first. Explain their specific case, not the whole subject. For "why does my old photo still show?", lead with the reason the old photo appears, not a definition of browsers.

Check shaky facts or cut them. Distinguish a possible cause from a confirmed one. Don't invent details to make a story work. If you need hypothetical numbers, signal them with "say the limit is sixty a minute". Keep private details and secrets out of the video and transcript.

## 2. Write it in four beats

Use this order every time. The labels are for planning, not narration.

1. **Answer** (1 line): answer the exact question in the first sentence. If they asked why or how, say why or how. No meme intro.
2. **Because** (1-3 lines): show the cause and effect in plain words. Define necessary terms as you go. If you use an analogy, connect it to what actually happens.
3. **For example** (1-3 lines): walk through one concrete case. End on the result the viewer can now predict.
4. **So** (1-2 lines): give one useful action or takeaway, then a quick joke that calls back to the example.

In [example.txt](example.txt), the viewer asks "Why did I get error 429?" Line 1 answers, lines 2-3 explain the limit, lines 4-5 show what happens to a hundred requests, and lines 6-7 say when to try again.

- Aim for 15-35 seconds out loud, roughly 40-85 words. Use conversational English and mostly lowercase text.
- Write one short spoken sentence per line, under 180 characters. No timestamps, emoji, markdown, hashtags, or stage directions.
- Write what the narrator should say: "error four twenty-nine", not "429"; "for real", not "fr". Turn code, URLs, and long words into short spoken phrases so the captions fit.
- Use a couple of playful touches, not a wall of slang. A viewer who doesn't know the meme still needs to understand the point. Roast the situation, never the user or a group.
- Skip crude, sexual, or hateful slang. For sensitive topics like health, grief, or safety, offer a plain explanation instead.

**Before rendering, take out the jokes and read it back.** Does it still answer the specific question correctly? Could someone explain why the example turned out that way? If not, fix the explanation before adding the jokes back.

## 3. Render and deliver

Save the script as a `.txt` file where the user can find it. Run these from this skill's folder (the one with this file), using absolute paths for the script and the video.

The first time, or if `node_modules` is missing, set up with Node.js 20+:

```sh
npm ci --no-fund --no-audit
```

Then render:

```sh
node scripts/render.mjs /path/to/input.txt /path/to/output.mp4
```

Use a new output filename in an existing directory. The result is a vertical 720 x 1280 MP4 with a generic synthesized male voice, animated captions, and an original endless-runner background. Setup downloads dependencies including FFmpeg; the first render downloads the speech model. The renderer processes the script and media locally.

If the user hands you their own background video that they have the right to use, add `--background /path/to/their-video`. Never download game footage, music, or other people's videos, and never clone a real person's voice.

Confirm the MP4 is playable with narration and readable captions. Check the reported duration and tighten the script if it runs too long. Deliver the video and the script. If rendering fails, say so plainly, share the error and the script, and don't claim a video exists.
