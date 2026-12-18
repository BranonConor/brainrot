import {GlobalFonts} from '@napi-rs/canvas'
import {createRequire} from 'node:module'

const require = createRequire(import.meta.url)
const font = require.resolve('@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2')
if (!GlobalFonts.registerFromPath(font, 'Runner')) throw new Error('Could not load Lilita One.')

const weakEnd = /^(A|AN|THE|MY|YOUR|HIS|HER|THEIR|OF|TO|AT|IN|ON|BY|FOR|CAN|JUST|AND|IS|WITH)$/

// Prefer a pause over an awkward break like "to / his desk". Keep the page
// still while the highlight moves; the next page gets its own pop.
function pages(words) {
  const length = group => group.map(w => w.text).join(' ').length
  if (words.length === 1 || (words.length <= 6 && length(words) <= 27)) return [words]
  let best = Infinity
  let split = 1
  for (let i = 1; i < words.length; i++) {
    const last = words[i - 1].text
    const imbalance = Math.abs(length(words.slice(0, i)) - length(words.slice(i)))
    const cost = imbalance + (weakEnd.test(last) ? 9 : 0) - (/[,:;]$/.test(last) ? 8 : 0)
    if (cost < best) {
      split = i
      best = cost
    }
  }
  return [...pages(words.slice(0, split)), ...pages(words.slice(split))]
}

function layout(g, words) {
  g.font = '100px "Runner"'
  const tokens = words.map(word => ({...word, width: g.measureText(word.text).width}))
  const width = row => row.reduce((sum, w) => sum + w.width, 0) + 24 * (row.length - 1)
  let rows = [tokens]
  if (width(tokens) > 650 && tokens.length > 1) {
    let best = Infinity
    for (let i = 1; i < tokens.length; i++) {
      const pair = [tokens.slice(0, i), tokens.slice(i)]
      const cost = Math.max(...pair.map(width)) + (weakEnd.test(tokens[i - 1].text) ? 70 : 0)
      if (cost < best) {
        rows = pair
        best = cost
      }
    }
  }
  const scale = Math.min(tokens.length < 3 ? 1.08 : .93, 566 / Math.max(...rows.map(width)))
  if (scale < .46) throw new Error('A caption is too wide. Rewrite long words as short spoken phrases.')
  rows.forEach((row, i) => {
    let x = -width(row) / 2
    for (const word of row) {
      word.x = x + word.width / 2
      word.y = 34 + 98 * (i - (rows.length - 1) / 2)
      x += word.width + 24
    }
  })
  return {tokens, scale, start: words[0].start}
}

export function makeCaptions(g, sentences) {
  const cards = sentences.flatMap(pages).map(words => layout(g, words))
  return t => {
    const index = Math.max(0, cards.findLastIndex(card => card.start <= t))
    const card = cards[index]
    const active = card.tokens.findLast(w => w.start <= t) ?? card.tokens[0]
    const age = Math.max(0, t - card.start)
    const pop = card.scale * (1 - .11 * Math.cos(age * 35) * Math.exp(-age * 19))
    g.save()
    g.translate(360, 355 + Math.max(0, 10 - age * 100))
    g.rotate(index % 2 ? .015 : -.015)
    g.scale(pop, pop)
    g.font = '100px "Runner"'
    g.textAlign = 'center'
    g.textBaseline = 'alphabetic'
    g.lineJoin = 'round'
    g.strokeStyle = '#130f26'
    g.lineWidth = 15
    for (const w of card.tokens) {
      const hot = w === active
      const pulse = hot ? Math.sin(Math.PI * Math.min(1, Math.max(0, t - w.start) / .14)) : 0
      g.save()
      g.translate(w.x, w.y - 3 * pulse)
      g.scale(1 + .03 * pulse, 1 + .08 * pulse)
      g.strokeText(w.text, 0, 7)
      g.strokeText(w.text, 0, 0)
      g.fillStyle = hot ? '#ffed25' : '#fffefe'
      g.fillText(w.text, 0, 0)
      g.restore()
    }
    g.restore()
  }
}
