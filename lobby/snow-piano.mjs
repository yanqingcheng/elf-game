// The five chimes sit on the south rim of the snowflake. A G major
// pentatonic scale lets even a zigzag fit the lodge waltz.
const keys = [
  [1220, 1770, 79, '#ce2351'],
  [1360, 1850, 81, '#df6016'],
  [1500, 1895, 83, '#008969'],
  [1640, 1850, 86, '#1469ca'],
  [1780, 1770, 88, '#8638b3'],
]

function underfoot(elf, playing = false) {
  // Start on a real tile, then allow a straight run across the curved row.
  if (elf.y < 1705 || elf.y > 1960) return
  const key = keys[Math.floor((elf.x - 1150) / 140)]
  if (key && (playing || Math.abs(key[1] - elf.y) <= 65)) return key
}

function tile(ctx, [x, y, , colour], lit, pressed) {
  ctx.save()
  ctx.translate(x, y)
  function layer(top, inset, fill) {
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.roundRect(-65 + inset, top - 54 + inset, 130 - inset * 2, 108 - inset * 2, 26 - inset)
    ctx.fill()
  }
  layer(13, 0, '#3f5da959')
  layer(8, 0, '#1d2750')
  if (pressed) ctx.translate(0, 6)
  layer(0, 0, '#1d2750')
  layer(0, 5, lit ? '#ffc632' : '#fff3cb')
  const enamel = ctx.createLinearGradient(0, -42, 0, 42)
  enamel.addColorStop(0, '#ffffff')
  enamel.addColorStop(.18, colour)
  enamel.addColorStop(1, colour)
  layer(0, 11, enamel)
  ctx.font = 'bold 79px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#2b144b99'
  ctx.fillText(lit ? '★' : '♪', 0, 32)
  ctx.fillStyle = lit ? '#ffff8c' : '#fff9ed'
  ctx.fillText(lit ? '★' : '♪', 0, 27)
  ctx.restore()
}

export function snowPiano(jingle = () => {}) {
  const lit = new Set()
  let last, finale = -Infinity

  function reset() {
    lit.clear()
    last = undefined
    finale = -Infinity
  }

  function step(ms, me) {
    if (lit.size === keys.length && ms - finale >= 1500) lit.clear()
    const key = underfoot(me, Boolean(last))
    if (last === key) return
    last = key
    if (!key) return
    const note = key[2]
    const fresh = !lit.has(key)
    lit.add(key)
    if (fresh && lit.size === keys.length) {
      finale = ms
      jingle(note, 79, 83, 86, 91)
    } else jingle(note)
  }

  function draw(ctx, ms, me, reduced, guests) {
    step(ms, me)
    // Guests can depress a tile too, but only your feet play on your speakers.
    const pressed = new Set([last])
    for (const guest of guests.values()) pressed.add(underfoot(guest))
    for (const key of keys) tile(ctx, key, lit.has(key), pressed.has(key))
    const t = (ms - finale) / 1500
    if (t >= 1) return
    ctx.save()
    ctx.globalAlpha = Math.min(1, 3 * (1 - t))
    ctx.textAlign = 'center'
    ctx.font = 'bold 65px sans-serif'
    ctx.lineWidth = 7
    ctx.strokeStyle = '#9c3c15'
    ctx.fillStyle = '#fff271'
    for (const [x, y] of keys) {
      const lift = reduced ? 125 : 80 + 680 * t * (1 - t)
      const left = reduced ? x : x + 37 * Math.sin(t * 6 + x)
      ctx.strokeText('✦', left, y - lift)
      ctx.fillText('✦', left, y - lift)
    }
    ctx.restore()
  }

  function map(ctx) {
    for (const key of keys) tile(ctx, key, lit.has(key), false)
  }
  return { draw, map, step, reset }
}
