import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {constants, copyFile, lstat, mkdtemp, readFile, rm, rmdir, stat, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {dirname, join, resolve} from 'node:path'
import {pipeline} from 'node:stream/promises'
import {createCanvas} from '@napi-rs/canvas'
import ffmpeg from 'ffmpeg-static'
import {makeCaptions} from './captions.mjs'
import {drawRunner} from './runner.mjs'
import {narrate, rate} from './speech.mjs'

const fps = 30
const width = 720
const height = 1280

async function encode(audio, sentences, background, sound, movie) {
  await writeFile(sound, Buffer.from(audio.buffer, audio.byteOffset, audio.byteLength))
  const canvas = createCanvas(width, height)
  const g = canvas.getContext('2d')
  const captions = makeCaptions(g, sentences)
  const frames = Math.ceil(audio.length * fps / rate)
  function* video() {
    for (let i = 0; i < frames; i++) {
      if (background) g.clearRect(0, 0, width, height)
      else drawRunner(g, i / fps)
      captions(i / fps)
      // Copy each frame before the next draw mutates the shared canvas.
      yield Buffer.from(canvas.data())
    }
  }

  // Use only the local clip's picture. Loop shorter clips; stop with our captions.
  const picture = background ? [
    '-stream_loop', '-1', '-protocol_whitelist', 'file', '-i', background,
    '-filter_complex', `[2:v:0]setpts=PTS-STARTPTS,fps=${fps},scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},setsar=1[bg];[bg][0:v]overlay=shortest=1[v]`,
    '-map', '[v]',
  ] : ['-map', '0:v']
  const encoder = spawn(ffmpeg, [
    '-nostdin', '-hide_banner', '-loglevel', 'error', '-n',
    '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${width}x${height}`, '-r', `${fps}`, '-i', 'pipe:0',
    '-f', 'f32le', '-ar', `${rate}`, '-ac', '1', '-i', sound,
    ...picture, '-map', '1:a', '-map_metadata', '-1',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'fast',
    '-af', 'highpass=f=70,loudnorm=I=-16:TP=-1.8:LRA=8', '-ar', '48000', '-c:a', 'aac', '-b:a', '128k',
    '-movflags', '+faststart', movie,
  ], {stdio: ['pipe', 'ignore', 'inherit']})
  const [exit, feed] = await Promise.allSettled([once(encoder, 'close'), pipeline(video(), encoder.stdin)])
  if (exit.status === 'rejected') throw exit.reason
  const [code, signal] = exit.value
  if (code !== 0) throw new Error(`FFmpeg exited with ${signal ?? code}. See the encoder error above.`)
  if (feed.status === 'rejected') throw feed.reason
  return frames / fps
}

async function main(args) {
  const [input, output, flag, clip] = args
  if (!(args.length === 2 || (args.length === 4 && flag === '--background' && clip)) || !/\.mp4$/i.test(output)) {
    throw new Error('Usage: node scripts/render.mjs input.txt output.mp4 [--background local-video.mp4]')
  }
  if (!ffmpeg) throw new Error('No FFmpeg binary for this platform.')
  if (!(await stat(dirname(output))).isDirectory()) throw new Error('Output directory does not exist.')
  try {
    await lstat(output)
    throw new Error(`Output already exists: ${output}. Choose a new file name.`)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  const background = clip && resolve(clip)
  if (background && !(await stat(background)).isFile()) throw new Error('Expected a local video file.')
  const lines = (await readFile(input, 'utf8')).split(/\r?\n/).map(s => s.trim()).filter(Boolean)
  if (lines.length === 0 || lines.some(line => line.length > 180)) {
    throw new Error('Write one short spoken sentence per line, up to 180 characters each.')
  }
  console.log('Loading Kokoro and synthesizing speech locally...')
  const {audio, sentences} = await narrate(lines, !background)
  const dir = await mkdtemp(join(tmpdir(), 'brainrot-'))
  const sound = join(dir, 'voice.f32')
  const movie = join(dir, 'video.mp4')
  try {
    console.log(`Rendering ${lines.length} lines at ${width}x${height}, ${fps} fps...`)
    const duration = await encode(audio, sentences, background, sound, movie)
    await copyFile(movie, output, constants.COPYFILE_EXCL)
    console.log(`Saved ${resolve(output)} (${duration.toFixed(2)}s)`)
  } finally {
    await rm(sound, {force: true})
    await rm(movie, {force: true})
    await rmdir(dir)
  }
}

main(process.argv.slice(2)).catch(error => {
  console.error(`Brainrot: ${error.message}`)
  process.exitCode = 1
})
