# Brainrot

An [Agent Skill](https://agentskills.io) that turns a question into a 15-35 second video. Your agent writes the explanation. A local renderer adds narration, animated captions, and an orange with somewhere to be.

## Brainrot explains brain rot

<a href="https://github.com/BranonConor/brainrot/releases/download/v0.1.0/Brainrot-explains-Brainrot.mp4"><img align="right" src="demo/brainrot.png" width="144" alt="Download the narrated demo featuring the orange runner"></a>

**Answer.** brain rot is slang for mindless internet content, or how fried you feel after scrolling through it.

**Because.** this skill borrows that format to sneak in a real answer. your agent writes it, a voice reads it, and an orange runs for its life.

**For example.** say you ask why the pizza app still shows yesterday's prices. it might reuse a saved menu instead of fetching a fresh one. that's caching.

**So.** the menu loads faster, but the prices can be stale. the orange is just here for cardio.

**[Download the demo with sound (MP4)](https://github.com/BranonConor/brainrot/releases/download/v0.1.0/Brainrot-explains-Brainrot.mp4)** &middot; [Read the script](demo/brainrot.txt)

<br clear="right">

Every video follows those four beats. The first sentence has to answer your actual question. If you take out the jokes, the explanation still has to work. Here's [another example about rate limits](skills/brainrot/example.txt).

## Install

You'll need **Node.js 20+ and npm**. With a recent [GitHub CLI](https://cli.github.com/) that supports `gh skill`, run:

```sh
gh skill install BranonConor/brainrot brainrot --agent github-copilot --scope user
```

For Claude Code or Codex, replace `github-copilot` with `claude-code` or `codex`.

**Or give your agent this prompt:**

> Install the Brainrot skill from https://github.com/BranonConor/brainrot. Copy the entire `skills/brainrot/` folder into your personal skills directory. Don't overwrite an existing skill. Tell me where you put it and how to reload it.

**By hand:** [Download the source](https://github.com/BranonConor/brainrot/archive/refs/tags/v0.1.0.zip), unzip it, and copy [the whole skill folder](skills/brainrot/) into your agent's skills directory. For example, if it supports `~/.agents/skills/`, you should end up with `~/.agents/skills/brainrot/SKILL.md`, `scripts/`, and both package files together. `SKILL.md` alone can't render a video.

## Ask a question

Start a fresh chat with an agent that can read files and run commands. Try:

> brainrot: why did my script get a 429 if the server is still up?

> Make a Brainrot video explaining why these two edits caused a merge conflict. Use the diff I attached.

You'll get a portrait MP4 and its plain-text script. A normal "explain this simply" or ELI5 request stays text-only. See the [skill instructions](skills/brainrot/SKILL.md) for how the agent checks its answer.

The first run installs dependencies, including FFmpeg, and downloads a speech model (about 92 MB). Allow roughly 600 MB of disk space. The renderer processes the script and media locally without a voice API key. Your agent's own data settings still apply when it reads context and writes the script.

## Render without an agent

The renderer takes a **script**, not a question. From the root of the downloaded repository:

```sh
cd skills/brainrot
npm ci --no-fund --no-audit
node scripts/render.mjs example.txt rate-limit.mp4
node scripts/render.mjs ../../demo/brainrot.txt brainrot.mp4
```

For your own script, put one short English sentence per line in `input.txt`. Use an unused output name in an existing directory. The renderer won't overwrite a file.

```sh
node scripts/render.mjs input.txt my-video.mp4
```

Add `--background your-video.mp4` to replace **Citrus Express**, the original runner, with a local video you have permission to use. The renderer center-crops it to portrait, loops it if needed, and discards the clip's audio.

Output is 720 x 1280 H.264/AAC at 30 fps. Captions follow each spoken sentence, with individual word highlights estimated from the audio.

## Credits and license

The runner and pickup sounds are generated from scratch. No game footage or music is downloaded. The synthetic narrator uses [Kokoro](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) with the `am_michael` preset.

The original project files use the [Zero-Clause BSD license](LICENSE). Third-party packages, [Lilita One](https://fontsource.org/fonts/lilita-one), the speech model, and [FFmpeg binaries](https://github.com/eugeneware/ffmpeg-static) retain their own licenses and are not bundled in the source.
