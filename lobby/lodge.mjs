const destinations = {
  tree: [277, 645],
  presents: [165, 646],
  door: [500, 537],
  shop: [719, 685],
}

// Each row has a different baseline. Anchor the feet and the centre of the
// face, leaving room behind a walking sprite for the flying scarf.
const rows = [
  [[16, 409, 209, 621, 1030], [450, 807, 208, 614, 1040], [866, 1230, 207, 621, 1047]],
  [[9, 407, 220, 624, 1023], [422, 800, 210, 623, 1017], [816, 1233, 214, 617, 1018]],
  [[14, 401, 216, 620, 1036], [435, 816, 242, 624, 1033], [846, 1230, 224, 618, 1032]],
  [[7, 386, 225, 618, 1010], [427, 796, 239, 634, 1031], [836, 1225, 231, 621, 1016]],
  [[9, 394, 220, 615, 1012], [418, 790, 238, 625, 1027], [814, 1218, 224, 622, 1022]],
]

function image(src) {
  const img = new Image()
  img.src = src
  return img.decode().then(() => img)
}

function elf(x, y) {
  return { x, y, facing: 0, flip: false, distance: 0, target: null }
}

function walk(actor, dt, speed) {
  if (!actor.target) return
  const { x, y, spot } = actor.target
  const dx = x - actor.x, dy = y - actor.y
  const distance = Math.hypot(dx, dy)
  const travel = Math.min(dt * speed, distance)
  if (distance > 0) {
    actor.facing = Math.abs(dx) > Math.abs(dy) ? 1 : dy < 0 ? 2 : 0
    actor.flip = actor.facing === 1 && dx < 0
    actor.x += dx * travel / distance
    actor.y += dy * travel / distance
    actor.distance += travel
  }
  if (distance <= travel) {
    actor.target = null
    return spot
  }
}

export async function lodge(floor, interact) {
  const ctx = floor.querySelector('canvas').getContext('2d')
  const tag = floor.querySelector('#you')
  const sheets = await Promise.all([
    image('../assets/sprites.webp'), image('art/tailor.webp'),
    image('art/walk.webp'), image('art/plum.webp'), image('art/snow.webp'),
  ])
  const me = elf(500, 850)
  const guests = [elf(188, 810), elf(813, 941)]
  let previous = 0, jingled = -Infinity, train = -Infinity, reward = -Infinity

  function go(x, y, spot) {
    x = Math.max(96, Math.min(904, x))
    y = Math.max(x < 315 ? 620 : x > 675 ? 675 : 525, Math.min(1060, y))
    me.target = { x, y, spot }
  }

  floor.onclick = event => {
    const id = event.target.closest('button')?.id
    if (id) return go(...destinations[id], id)
    const rect = floor.getBoundingClientRect()
    go((event.clientX - rect.left) * 1000 / rect.width, (event.clientY - rect.top) * 1250 / rect.height)
  }

  function step(key) {
    const [dx, dy] = { ArrowLeft: [-110, 0], ArrowRight: [110, 0], ArrowUp: [0, -100], ArrowDown: [0, 100] }[key]
    go(me.x + dx, me.y + dy)
  }

  function icon(sheet, frame, x, y, size, flip = false) {
    const col = frame % 3
    const [top, bottom, ...centres] = rows[sheet][Math.floor(frame / 3)]
    const scale = size / (bottom - top)
    ctx.save()
    ctx.translate(x, y)
    if (flip) ctx.scale(-1, 1)
    ctx.drawImage(sheets[sheet], col * 418, top - 5, 418, bottom - top + 10,
      (col * 418 - centres[col]) * scale, -size - 5 * scale, 418 * scale, size + 10 * scale)
    ctx.restore()
  }

  function shadow(x, y, size, selected = false) {
    ctx.beginPath()
    ctx.ellipse(x, y, size * .365, size * .09, 0, 0, 2 * Math.PI)
    ctx.fillStyle = '#24091780'
    ctx.fill()
    if (selected) {
      ctx.strokeStyle = '#ffffab'
      ctx.lineWidth = 7
      ctx.shadowColor = '#ffbe21'
      ctx.shadowBlur = 16
      ctx.stroke()
      ctx.shadowBlur = 0
    }
  }

  function drawElf(actor, look, blink, reduced) {
    const { x, y, facing, distance, flip, target } = actor
    const size = actor === me ? 204 : 160
    const stride = Math.floor(distance / (size * .32)) % 4
    const standing = look ? 1 : 0
    ctx.save()
    if (actor !== me && y > me.y && Math.abs(x - me.x) < 112 && y - me.y < 145) ctx.globalAlpha = .52
    shadow(x, y, size, actor === me)
    if (target && (facing !== 0 || !(stride % 2))) {
      const lift = reduced ? 0 : 6 * Math.sin((distance / (size * .32) % 1) * Math.PI)
      icon(look + 2, facing * 3 + [0, 1, 2, 1][stride], x, y - lift, size, flip)
    } else if (!reduced && !target && facing === 0 && blink) {
      icon(look + 2, 1, x, y, size)
    } else {
      icon(standing, look * 3 + facing, x, y, size, flip)
    }
    ctx.restore()
  }

  function sparks(x, y, elapsed, reduced) {
    if (elapsed < 0 || elapsed > 1500) return
    const t = elapsed / 1500
    ctx.save()
    ctx.globalAlpha = Math.min(1, (1 - t) * 2)
    ctx.font = '900 42px Nunito, sans-serif'
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4, radius = reduced ? 90 : (i % 4 * 65 + 180) * t
      ctx.fillStyle = ['#fffac4', '#ffdb56', '#c6ffff'][i % 3]
      ctx.fillText('✦', x + Math.cos(a) * radius, y + Math.sin(a) * radius + (reduced ? 0 : 300 * t * t))
    }
    ctx.restore()
  }

  function draw(ms, outfit, mouth, reduced) {
    const dt = Math.min(60, ms - previous)
    previous = ms
    const spot = walk(me, dt, 1)
    if (spot) {
      if (spot === 'tree') jingled = ms
      if (spot === 'presents') train = ms
      interact(spot)
    }
    ctx.clearRect(0, 0, 1000, 1250)
    shadow(852, 566, 231)
    icon(1, mouth, 852, 566, 231)
    ctx.font = '900 54px Nunito, sans-serif'
    ctx.fillStyle = '#fff6ad'
    ctx.strokeStyle = '#512916'
    ctx.lineWidth = 9
    const noteY = reduced ? 380 : 406 - ms % 1200 * .08
    ctx.strokeText('♪', 730, noteY)
    ctx.fillText('♪', 730, noteY)
    if (me.target) {
      const { x, y } = me.target
      ctx.beginPath()
      ctx.ellipse(x, y, 43, 14, 0, 0, 2 * Math.PI)
      ctx.strokeStyle = '#fffaca'
      ctx.lineWidth = 5
      ctx.stroke()
    }
    for (const [i, guest] of guests.entries()) {
      const cycle = Math.floor((ms + i * 1900) / 4800)
      if (cycle !== guest.cycle) {
        guest.cycle = cycle
        const [x, y] = (i ? [[813, 941], [668, 986], [779, 835]] : [[188, 810], [304, 969], [153, 881]])[cycle % 3]
        guest.target = reduced || !cycle ? null : { x, y }
      }
      if (guest.target) {
        walk(guest, dt, .39)
        if (!guest.target) guest.facing = 0
      }
    }
    for (const actor of [me, ...guests].sort((a, b) => a.y - b.y)) {
      const i = guests.indexOf(actor)
      drawElf(actor, i < 0 ? outfit : i + 1, (ms + (i + 2) * 1466) % 4950 < 145, reduced)
    }
    tag.classList.toggle('below', me.y < 621)
    tag.style.left = me.x / 10 + '%'
    tag.style.top = (me.y + (me.y < 621 ? 40 : -234)) / 12.5 + '%'
    sparks(120, 290, ms - jingled, reduced)
    sparks(me.x, me.y - 155, ms - reward, reduced)
    const elapsed = ms - train
    if (elapsed >= 0 && elapsed < 6100) {
      // Stop on the rug long enough to spot the little train and its cargo.
      const x = reduced ? 485 : Math.min(655, -90 + elapsed * .45) + Math.max(0, elapsed - 4400) * .48
      const y = 1105
      shadow(x, y, 132)
      icon(0, 4, x, y, 113)
      for (let i = 1; i <= 3; i++) icon(0, i % 2 ? 6 : 7, x - i * 116, y, 85)
    }
  }

  return {
    draw, step, me,
    reset() {
      Object.assign(me, elf(500, 850))
      jingled = train = reward = -Infinity
    },
    faceFront() { me.facing = 0; me.flip = false },
    celebrate() { reward = performance.now() },
  }
}
