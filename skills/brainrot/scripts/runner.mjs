// Citrus Express. Positions along the road are measured in seconds until pickup.
// The camera, citrus courier, gates and sound effects all use the same clock.
const {sin, cos, floor, ceil, PI} = Math
const tau = PI * 2
const ink = '#16204e'
const beat = 1.12
const lanes = [0, -1, 0, 1, 1, 0, -1, -1, 0, 1, 0, 0, -1, 0, 1, 0]
const jumps = new Set([1, 4, 7, 11, 14])
const mod = (a, b) => ((a % b) + b) % b
const clamp = x => Math.max(0, Math.min(1, x))
const mix = (a, b, k) => a + k * (b - a)
const ease = x => x * x * (3 - 2 * x)
const lane = i => lanes[mod(i, lanes.length)]
const gateTime = i => 0.68 + beat * i
export const pickup = beat / 4

function position(t) {
  const f = (t - gateTime(0)) / beat
  const i = floor(f)
  const path = mix(lane(i), lane(i + 1), ease(clamp((f - i - 0.24) / 0.52)))
  const jump = jumps.has(mod(Math.round(f), lanes.length))
    ? clamp(1 - ((f - Math.round(f)) / 0.37) ** 2)
    : 0
  return {x: 190 * path, jump}
}

function shape(g, color, points, stroke = 0, edge = ink) {
  g.beginPath()
  g.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1])
  g.closePath()
  paint(g, color, stroke, edge)
}

function paint(g, color, stroke, edge = ink) {
  g.fillStyle = color
  g.fill()
  if (stroke) {
    g.strokeStyle = edge
    g.lineWidth = stroke
    g.stroke()
  }
}

function oval(g, x, y, rx, ry, color, stroke = 0, rot = 0) {
  g.beginPath()
  g.ellipse(x, y, rx, ry, rot, 0, tau)
  paint(g, color, stroke)
}

function box(g, x, y, w, h, r, color, stroke = 0) {
  g.beginPath()
  g.roundRect(x, y, w, h, r)
  paint(g, color, stroke)
}

function gradient(g, y, end, ...colors) {
  const fill = g.createLinearGradient(0, y, 0, end)
  colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color))
  return fill
}

function sparkle(g, x, y, r) {
  shape(g, '#fffceb', [x, y - r, x + r * .21, y - r * .21, x + r * .73, y,
    x + r * .21, y + r * .21, x, y + r, x - r * .21, y + r * .21,
    x - r * .73, y, x - r * .21, y - r * .21])
}

function sky(g, t) {
  g.fillStyle = gradient(g, 0, 720, '#2281f3', '#57ceff', '#ffefb1')
  g.fillRect(0, 0, 720, 720)
  g.fillStyle = gradient(g, 720, 1280, '#ffefb1', '#ff9692', '#a553c0')
  g.fillRect(0, 720, 720, 560)
  const sun = 516 + 70 * sin(t * .45)
  for (const r of [193, 127, 88, 69]) oval(g, sun, 199, r, r, r === 69 ? '#fffcc3' : '#fff9c52c')
  for (let i = 0; i < 14; ++i) {
    const x = mod(i * 347 - 16 * t - 65 * sin(t * .45), 1220) - 250
    const y = 123 + mod(i * 157, 405)
    const r = 20 + 17 * (i % 3)
    oval(g, x, y, 3.3 * r, .49 * r, '#e8f9ff')
    for (let j = -1; j <= 1; ++j) {
      oval(g, x + j * 1.37 * r, y - .32 * r, 1.27 * r, (j ? .8 : 1.45) * r, '#fffcf1')
    }
  }
  for (let i = 0; i < 2; ++i) {
    g.save()
    g.translate(mod(82 + 521 * i - 17 * t + 25 * cos(t * .7), 998) - 83,
      (i ? 172 : 310) + 19 * sin(t + i))
    const s = i ? .67 : .97
    g.scale(s, s)
    g.rotate(sin(t) * .08)
    shape(g, '#7c3665', [-23, 34, 23, 34, 9, 67, -9, 67])
    shape(g, '#ffda88', [-20, 30, 20, 30, 8, 62, -8, 62])
    box(g, -12, 63, 24, 16, 3, '#ae5174')
    oval(g, 0, 0, 45, 47, i ? '#8640d4' : '#fa4764')
    oval(g, 0, 0, 29, 47, '#fff8cf')
    oval(g, 0, 0, 13, 47, i ? '#bb76fa' : '#ff7955')
    oval(g, -22, -25, 7, 12, '#ffffff94', 0, .7)
    g.restore()
  }
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 9; i++) {
      const x = mod(i * 169 - 66 * (layer + 1) * sin(t * .5) - t * 13, 1521) - 400
      const y = 471 + layer * 73 + 81 * sin(i * 122 + layer)
      const w = 160 + 26 * sin(i)
      shape(g, ['#82bdea', '#7394df', '#736ac8'][layer],
        [x - w, y + 215, x - .25 * w, y + 21, x, y, x + .24 * w, y + 34, x + w, y + 240])
      shape(g, '#ffffff33', [x - w, y + 215, x - .25 * w, y + 21, x, y, x - 15, y + 220])
    }
  }
  for (let i = 0; i < 11; ++i) {
    const x = mod(i * 257 - t * 25, 1170) - 230
    const y = 759 + sin(i * 139) * 65
    oval(g, x, y, 168, 74, '#ffe7df')
    oval(g, x + 46, y - 44, 81, 78, '#fff3de')
  }
}

function island(g, t, id) {
  shape(g, '#423895', [-220, 0, 183, 0, 117, 149, 23, 197, -81, 137])
  shape(g, '#8153be', [-220, 0, -33, 9, 23, 197, -81, 137])
  shape(g, '#ff9270', [-220, -6, 187, -6, 168, 58, 39, 43, -79, 75, -182, 46])
  if (id % 2 === 0) {
    shape(g, gradient(g, 8, 590, '#dcffff', '#00ccff', '#67ceff00'),
      [-86, 0, -7, 0, 39, 598, -122, 598])
    for (let i = 0; i < 5; i++) {
      const y = mod(t * 321 + i * 107, 470)
      oval(g, -65 + i * 11, y + 28, 4, 36, '#ffffff87')
    }
  }
  oval(g, -16, -10, 204, 38, '#199c90')
  oval(g, -16, -25, 204, 35, '#a3ec45')
  oval(g, -60, -38, 114, 17, '#f9fa77')
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * 104
    const h = 88 + 91 * (j === 1) + 33 * sin(id + j)
    box(g, x - 13, -h - 24, 26, h, 9, '#814472')
    oval(g, x, -h - 62, 79, 93, '#088b88')
    oval(g, x - 11, -h - 77, 72, 73, '#24d98f')
    oval(g, x - 25, -h - 109, 44, 33, '#c2fc63', 0, -.45)
    for (let k = 0; k < 4; ++k) {
      oval(g, x + 47 * sin(11 * k + j), -h - 37 - 34 * k % 63, 12, 12, '#ffab20')
    }
  }
}

function road(g, t, project) {
  const step = beat / 6
  for (let i = ceil((t + 7) / step); i >= floor((t - .32) / step); i--) {
    const near = project(Math.max(t - .34, i * step))
    const far = project((i + 1) * step)
    const band = (left, right, color, h = 0) => {
      const y1 = near.y - near.s * h + 1
      const y2 = far.y - far.s * h - 1
      shape(g, color, [near.x + left * near.s, y1, near.x + right * near.s, y1,
        far.x + right * far.s, y2, far.x + left * far.s, y2])
    }
    band(-339, 339, '#383589', -49)
    band(-338, 338, '#173776')
    band(-303, 303, i % 2 ? '#33bdd3' : '#2ab5cd')
    band(-96, 96, i % 2 ? '#48d3dd' : '#43cddd')
    for (const k of [-1, 1]) {
      band(279 * k, 301 * k, '#197ea9')
      band(267 * k, 277 * k, '#c5fcfc')
      band(304 * k, 331 * k, i % 2 ? '#ff694e' : '#fff5d0', 14)
      band(304 * k, 331 * k, i % 2 ? '#ffbb42' : '#ffffff', 25)
      band(93 * k, 98 * k, i % 3 === 1 ? '#f5ffce' : '#078da542')
    }
    if (i % 5 === 0) {
      for (let j = -1; j <= 1; ++j) {
        const x = near.x + near.s * 189 * j
        const y = near.y
        const s = near.s
        shape(g, '#d4fff66e', [x - 58 * s, y, x, y - 30 * s, x + 58 * s, y,
          x + 58 * s, y - 17 * s, x, y - 47 * s, x - 58 * s, y - 17 * s])
      }
    }
  }
}

function star(g, x, y, size, turn = 0) {
  g.save()
  g.translate(x, y)
  g.scale(size * (.32 + .68 * Math.abs(cos(turn))), size)
  g.rotate(.12 * sin(turn))
  const points = []
  for (let i = 0; i < 10; i++) {
    const a = i * PI / 5
    const r = i % 2 ? .57 : 1
    points.push(r * sin(a), -r * cos(a))
  }
  g.translate(0, .12)
  shape(g, '#fc670d', points, .17, '#b34510')
  g.translate(0, -.12)
  shape(g, gradient(g, -.8, .8, '#ffff91', '#ffd31c', '#ff9911'), points, .083, '#fffbd7')
  g.scale(.62, .62)
  shape(g, '#ffb609', points)
  g.restore()
  sparkle(g, x - .29 * size, y - .38 * size, .38 * size)
}

function block(g, low) {
  const h = low ? 86 : 148
  oval(g, 0, 0, 94, 19, '#342f8359')
  box(g, -84, -h, 168, h, 17, '#a52363', 6)
  box(g, -84, -h, 168, h - 15, 17, '#ff505c')
  box(g, -77, -h + 4, 154, 16, 8, '#ffaca0')
  const middle = -(h + 2) / 2
  box(g, -69, middle - 21, 138, 41, 8, '#8a2253')
  for (let j = -2; j <= 2; j++) {
    const x = j * 25
    shape(g, '#fff4c2', [x - 13, middle + 16, x - 1, middle - 16,
      x + 13, middle - 16, x + 1, middle + 16])
  }
}

function courier(g, t, turn, jump) {
  const stride = sin(t * tau * 3.1)
  oval(g, 0, 2, 82 - jump * 26, 19 - jump * 5, '#16357062')
  for (const k of [-1, 1]) {
    const offset = mod(t * 730, 130)
    shape(g, '#ecffffba', [k * 52, 9, k * (52 + offset * .5), offset * 2 + 29, k * 29, 3])
  }
  g.translate(0, -11 - jump * 181 - (1 - jump) * Math.abs(stride) * 9)
  g.rotate(.22 * turn + jump * .11 * sin(7 * t))
  for (const k of [-1, 1]) {
    const kick = .5 + .5 * k * stride
    const shoe = -12 - 42 * kick - jump * 13
    const x = k * (29 + jump * 21)
    box(g, x - 13, -77, 26, 64, 11, ink, 6)
    box(g, x - 20, shoe - 26, 40, 38, 13, '#ff4465', 6)
    box(g, x - 20, shoe - 11 * kick, 40, 12 + kick * 13, 7, '#fffcea', 4)
    if (kick > .23) box(g, x - 13, shoe + 1, 26, 5, 3, '#7fcce7')
    g.save()
    g.translate(k * 40, -101)
    g.rotate(-k * (.35 + jump * .87 + .4 * kick))
    box(g, -14, 0, 29, 51, 12, '#473f9b', 6)
    oval(g, 1, 41, 18, 19, '#fcfbeb', 6)
    g.restore()
  }
  box(g, -44, -126, 88, 76, 27, '#4746cb', 7)
  // The ends of the scarf lag behind the turns.
  for (const k of [1, -1]) {
    const wave = 12 * sin(t * 17 + k)
    const end = -97 - 39 * turn + k * 18
    shape(g, k < 0 ? '#ff3355' : '#ce244f',
      [-19, -131, -65, -117 + wave, end, -114 + 15 * k, end + 4, -87 + k * 15,
        -64, -92 + wave, -15, -104], 5)
  }
  box(g, -52, -138, 104, 38, 16, '#ff345c', 6)
  box(g, -35, -112, 70, 60, 17, '#7f8af9', 6)
  box(g, -29, -103, 58, 40, 12, '#202353', 3)
  for (const k of [-1, 1]) {
    oval(g, k * 11, -84, 4, 8, '#64fff3')
  }
  g.translate(0, -172)
  g.rotate(-.08 * turn + .045 * sin(10 * t))
  oval(g, 0, 0, 74, 66, gradient(g, -62, 57, '#ffea77', '#ff9914', '#ed481d'), 7)
  oval(g, -29, -34, 22, 10, '#fff397', 0, -.55)
  oval(g, -51, -11, 6, 5, '#ffed8d')
  for (const k of [-1, 1]) {
    oval(g, k * 66, 9, 14, 24, '#fffce0', 6)
    oval(g, k * 68, 10, 7, 14, '#70ddff', 3)
  }
  g.translate(0, -58)
  g.rotate(.18 * sin(9 * t) - .35 * turn)
  shape(g, '#498452', [-4, 5, -15, -19, -7, -24, 5, 1], 4)
  oval(g, 17, -17, 34, 14, '#9fec36', 5, -.45)
  oval(g, -24, -12, 23, 9, '#2ed983', 5, .35)
}

export function drawRunner(g, t) {
  g.save()
  g.lineJoin = 'round'
  const player = position(t)
  const turn = (position(t + .06).x - position(t - .06).x) / 60
  const bend = a => 495 * sin(.82 * a) + 144 * sin(1.91 * a)
  const rise = a => 47 * sin(1.35 * a) + 23 * sin(2.1 * a)
  const project = (when, offset = 0) => {
    const s = .56 / (.56 + when - t)
    return {
      s,
      x: 360 + s * (bend(when) - bend(t) + offset - .32 * player.x),
      y: 494 + 12 * sin(t * 1.2) + 16 * player.jump + s * (522 + rise(t) - rise(when)),
    }
  }
  sky(g, t)
  for (let i = ceil(t + 7); i >= floor(t); --i) {
    const at = i + .3
    if (at < t - .14) continue
    const p = project(at, (i % 2 ? -1 : 1) * (619 + 62 * sin(i)))
    g.save()
    g.translate(p.x, p.y + (108 + 46 * sin(t + i)) * p.s)
    g.scale(p.s, p.s)
    island(g, t, i)
    g.restore()
  }
  road(g, t, project)
  g.fillStyle = gradient(g, 472, 650, '#f4fdff00', '#ffefe885', '#f4fdff00')
  g.fillRect(0, 472, 720, 178)
  // Draw gates and collectibles together, from the horizon toward the camera.
  const objects = []
  for (let i = Math.max(0, floor((t - .95) / beat)); gateTime(i) < t + 4.9; i++) {
    const at = gateTime(i)
    if (at < t - .25) continue
    const low = jumps.has(i % lanes.length)
    for (let l = -1; l <= 1; ++l) {
      if ((low && l === lane(i)) || (!low && l !== lane(i))) {
        objects.push({at, offset: l * 190, low})
      }
    }
  }
  const count = floor(t / pickup)
  for (let i = count + 1; i * pickup < t + 3.8; ++i) {
    const at = i * pickup
    const target = position(at)
    objects.push({at, offset: target.x, height: 102 + target.jump * 181})
  }
  for (const obj of objects.sort((a, b) => b.at - a.at)) {
    const p = project(obj.at, obj.offset)
    g.save()
    g.translate(p.x, p.y)
    g.scale(p.s, p.s)
    if (obj.height) {
      oval(g, 0, 0, 27, 8, '#415f9055')
      oval(g, 0, -obj.height, 51, 51, '#ffed7333')
      star(g, 0, -obj.height, 36, (obj.at - t) * 4.1)
    } else block(g, obj.low)
    g.restore()
  }
  const p = project(t, player.x)
  g.save()
  g.translate(p.x, p.y)
  courier(g, t, turn, player.jump)
  g.restore()
  const phase = mod(t, pickup) / pickup
  if (count > 0) {
    for (let i = 0; i < 7; ++i) {
      const angle = i * tau / 7 + count * 1.7
      const r = 55 + 91 * phase
      sparkle(g, p.x + cos(angle) * r, p.y - 103 - 181 * player.jump + sin(angle) * r, 16 * (1 - phase))
    }
  }
  box(g, 40, 70, 164, 62, 31, '#142349d6', 3)
  star(g, 69, 99, 30 + 4 * (1 - phase))
  g.font = '39px "Runner"'
  g.fillStyle = '#ffffff'
  g.textBaseline = 'middle'
  g.fillText(String(count).padStart(3, '0'), 110, 100)
  g.restore()
}
