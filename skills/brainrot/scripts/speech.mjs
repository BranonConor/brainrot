import {KokoroTTS} from 'kokoro-js'
import {pickup} from './runner.mjs'

export const rate = 24000
const samples = seconds => Math.round(seconds * rate)

// Keep the ends of consonants. The model pads short lines quite generously.
function trim(audio) {
  const audible = value => Math.abs(value) > .006
  const first = audio.findIndex(audible)
  if (first < 0 || !audio.every(Number.isFinite)) throw new Error('Speech synthesis returned invalid audio.')
  return audio.subarray(Math.max(0, first - samples(.035)), audio.findLastIndex(audible) + samples(.065))
}

// Kokoro gives us the waveform, not forced alignment. Estimate word onsets
// within each measured utterance and snap them to nearby gaps in the voice.
function timeWords(line, audio, start) {
  const words = line.split(/\s+/)
  const weights = words.map(w => {
    const letters = w.replace(/\W/g, '')
    const spelling = /^[A-Z]{2,4}$/.test(letters) ? 2.5 : 1
    const pause = /[,:;]$/.test(w) ? 4 : /[.!?]$/.test(w) ? 1.5 : 0
    return 1.5 + letters.length * spelling + pause
  })
  const unit = audio.length / weights.reduce((a, b) => a + b)
  let cursor = 0
  return words.map((word, i) => {
    let onset = Math.round(cursor)
    if (i > 0) {
      const radius = Math.round(Math.min(samples(.085), .38 * unit * Math.min(weights[i], weights[i - 1])))
      let best = Infinity
      for (let d = -radius; d <= radius; d += samples(.005)) {
        const at = Math.round(cursor) + d
        let score = .035 * (d / radius) ** 2
        for (let j = Math.max(0, at - samples(.016)); j < at; j += 8) score += audio[j] ** 2
        if (score < best) {
          best = score
          onset = at
        }
      }
    }
    cursor += weights[i] * unit
    return {text: word.toUpperCase(), start: (start + onset) / rate}
  })
}

function chimes(audio) {
  // Soft original pickup sounds, well below the narrator.
  const notes = [523.25, 659.25, 783.99, 1046.5, 880, 783.99, 659.25, 587.33]
  for (let i = 1; samples(i * pickup) < audio.length; i++) {
    const offset = samples(i * pickup)
    const hz = notes[i % notes.length]
    const volume = i % 4 === 0 ? .034 : .013
    for (let j = 0; j < samples(.12) && j + offset < audio.length; ++j) {
      const t = j / rate
      const envelope = Math.min(1, t * 350) * Math.exp(-46 * t)
      audio[j + offset] += volume * envelope * Math.sin(2 * Math.PI * hz * t)
    }
  }
}

export async function narrate(lines, withRunner) {
  const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', {
    dtype: 'q8', device: 'cpu',
  })
  const sentences = []
  const clips = []
  let offset = samples(.07)
  for (const line of lines) {
    const clip = await tts.generate(line, {voice: 'am_michael', speed: 1.11})
    if (clip.sampling_rate !== rate) throw new Error(`Unexpected speech sample rate: ${clip.sampling_rate}`)
    const audio = trim(clip.audio)
    const words = timeWords(line, audio, offset)
    sentences.push(words)
    clips.push({audio, offset})
    offset += audio.length + samples(words.length < 4 || /[?!]$/.test(line) ? .16 : .075)
  }
  const audio = new Float32Array(offset + samples(.24))
  for (const clip of clips) audio.set(clip.audio, clip.offset)
  if (withRunner) chimes(audio)
  return {audio, sentences}
}
