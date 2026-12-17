import { snowPiano } from './snow-piano.mjs'
import { onRug, entersDoor, drawRug } from './entrance.mjs'
import { arrivals, clamp, floorPoint, landmarks, moveOnFloor, normalise, position, side, spawn } from './plaza.mjs'
import { drawSign, drawSignOnMap, drawSnow, hitSign, signPost } from './sign.mjs'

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
    const point = moveOnFloor(actor, dx * travel / distance, dy * travel / distance)
    actor.x = point.x
    actor.y = point.y
    actor.distance += travel
  }
  if (distance <= travel && Math.hypot(actor.x - x, actor.y - y) < .01) {
    actor.target = null
    return spot
  }
}

export async function lodge(floor, interact, jingle, { solo = false } = {}) {
  const piano = snowPiano(jingle)
  const ctx = floor.querySelector('canvas').getContext('2d')
  const tag = floor.querySelector('#you')
  const sheets = await Promise.all([
    image('../assets/sprites.webp'), image('art/tailor.webp'),
    image('art/walk.webp'), image('art/plum.webp'), image('art/snow.webp'),
  ])
  const art = await image('art/square.webp')
  const map = floor.querySelector('#map')
  const dismiss = floor.querySelector('#closeMap')
  let cursor
  const mini = map.querySelector('canvas').getContext('2d')
  const me = elf(1500, 1530)
  const guests = new Map()
  let previous = 0, jingled = -Infinity, train = -Infinity, reward = -Infinity
  let cameraX = 1000, cameraY = 905, self, lastMap = -Infinity
  let moved = false
  const canvas = ctx.canvas
  const resize = () => {
    if (!floor.clientHeight) return
    canvas.width = Math.round(1250 * floor.clientWidth / floor.clientHeight)
  }
  new ResizeObserver(resize).observe(floor)
  resize()

  function go(x, y, spot) {
    moved = true
    me.target = { ...floorPoint(x, y), spot }
  }

  function closeMap() {
    if (dismiss.hidden) return
    if (document.activeElement === dismiss) map.focus()
    dismiss.hidden = true
    cursor = null
    map.classList.remove('big')
    map.setAttribute('aria-expanded', 'false')
    map.setAttribute('aria-label', 'Open map')
    lastMap = -Infinity
  }

  floor.onclick = event => {
    if (event.target.closest('#noticeBanner')) return
    const id = event.target.closest('button')?.id
    if (id === 'closeMap') return closeMap()
    if (id === 'map') {
      if (!map.classList.contains('big')) {
        dismiss.hidden = false
        held.clear()
        if (!event.detail) cursor = floorPoint(me.x, me.y)
        map.classList.add('big')
        map.setAttribute('aria-expanded', 'true')
        map.setAttribute('aria-label', 'Choose a destination. Move with arrows, Enter to walk, Escape to close.')
        lastMap = -Infinity
        return
      } else if (cursor) go(cursor.x, cursor.y)
      if (event.detail) {
        const rect = map.getBoundingClientRect()
        go((event.clientX - rect.left) * side / rect.width, (event.clientY - rect.top) * side / rect.height)
      }
      closeMap()
      return
    }
    closeMap()
    if (id === 'door') return door()
    if (id) return go(...landmarks[id], id)
    const rect = floor.getBoundingClientRect()
    const x = cameraX + (event.clientX - rect.left) * canvas.width / rect.width
    const y = cameraY + (event.clientY - rect.top) * canvas.height / rect.height
    if (y < 510 && Math.abs(x - 1500) < 245 || onRug({x, y})) return door()
    if (x < 550 && y < 920) {
      const spot = y < 720 ? 'tree' : 'presents'
      return go(...landmarks[spot], spot)
    }
    if (x > 2350 && y < 935) return go(...landmarks.shop, 'shop')
    if (solo && hitSign(x, y)) return go(...landmarks.sign, 'sign')
    go(x, y)
  }

  function door() {
    go(...landmarks.door, 'doorTap')
    interact('door')
  }

  const held = new Map()
  const directions = new Map([
    ['ArrowLeft', [-1, 0]], ['ArrowRight', [1, 0]], ['ArrowUp', [0, -1]], ['ArrowDown', [0, 1]],
    ['a', [-1, 0]], ['d', [1, 0]], ['w', [0, -1]], ['s', [0, 1]],
  ])
  const keyOf = e => e.key.length === 1 ? e.key.toLowerCase() : e.key
  window.addEventListener('keydown', event => {
    const key = keyOf(event)
    if (key === 'Escape' && !dismiss.hidden) return closeMap()
    if (!directions.has(key) || event.altKey || event.ctrlKey || event.metaKey ||
        floor.hidden || floor.inert || document.querySelector('dialog[open]')) return
    event.preventDefault()
    if (!dismiss.hidden) {
      const [dx, dy] = directions.get(key)
      const point = cursor || me
      cursor = floorPoint(point.x + dx * 160, point.y + dy * 160)
      map.focus()
      lastMap = -Infinity
      return
    }
    if (event.repeat) return
    held.set(key, directions.get(key))
    steer()
  })
  window.addEventListener('keyup', event => held.delete(keyOf(event)))
  window.addEventListener('blur', () => held.clear())
  document.addEventListener('pointerdown', () => held.clear())
  map.addEventListener('focusout', event => {
    if (event.relatedTarget !== dismiss) closeMap()
  })
  dismiss.addEventListener('focusout', event => {
    if (event.relatedTarget !== map) closeMap()
  })

  function steer() {
    if (!held.size) return
    let x = 0, y = 0
    for (const [dx, dy] of held.values()) { x += dx; y += dy }
    const d = Math.hypot(x, y) || 1
    const to = moveOnFloor(me, x * 68 / d, y * 68 / d)
    go(to.x, to.y)
  }

  function sync(view) {
    const people = view.live ? view.elves || [] : view.guests.map((id, i) => {
      const slot = view.crowd ? Number(id.slice(4)) : i
      return { id, look: (slot + 1) % 3, slot: view.crowd ? slot * 37 : slot }
    })
    const newcomers = view.live && arrivals(people)
    const seen = new Set()
    people.forEach((person, i) => {
      if (person?.id == null || seen.has(person.id)) return
      const located = Number.isFinite(person.x) && Number.isFinite(person.y)
      const at = located ? position(person.x, person.y) : view.live ? newcomers.get(person.id) : spawn(person.slot)
      if (person.id === view.self) {
        if (self !== view.self && !moved) Object.assign(me, at)
        self = view.self
        return
      }
      seen.add(person.id)
      let guest = guests.get(person.id)
      if (!guest) {
        const pt = !view.live && people.length < 4 ? { x: 1245 + i * 505, y: 1480 + i * 195 } : at
        guest = { ...elf(pt.x, pt.y), home: pt, seed: i }
        guests.set(person.id, guest)
      }
      guest.look = [0, 1, 2].includes(person.look) ? person.look : 0
      if (located && (guest.x !== at.x || guest.y !== at.y)) guest.target = at
    })
    for (const id of guests.keys()) if (!seen.has(id)) guests.delete(id)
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
    ctx.fillStyle = '#152d6059'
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
    const size = actor === me ? 163 : 121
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

  function drawMap(ms) {
    const big = map.classList.contains('big')
    if (ms - lastMap < (big ? 70 : 160)) return
    lastMap = ms
    const size = big ? 800 : 200
    if (mini.canvas.width !== size) mini.canvas.width = mini.canvas.height = size
    mini.setTransform(size / side, 0, 0, size / side, 0, 0)
    mini.drawImage(art, 0, 0, side, side)
    piano.map(mini)
    if (solo) drawSignOnMap(mini)
    for (const actor of [...guests.values(), me]) {
      const mine = actor === me
      mini.beginPath()
      mini.arc(actor.x, actor.y, mine ? 82 : 37, 0, Math.PI * 2)
      mini.fillStyle = mine ? '#ffce2b' : '#103e78'
      mini.fill()
      mini.lineWidth = mine ? 25 : 10
      mini.strokeStyle = mine ? '#60101c' : '#fff'
      mini.stroke()
    }
    mini.lineWidth = 29
    mini.strokeStyle = '#092349'
    mini.strokeRect(cameraX, cameraY, canvas.width, 1250)
    if (cursor) {
      mini.beginPath()
      mini.arc(cursor.x, cursor.y, 115, 0, Math.PI * 2)
      mini.strokeStyle = '#fff'
      mini.lineWidth = 52
      mini.stroke()
      mini.strokeStyle = '#ba163b'
      mini.lineWidth = 30
      mini.stroke()
    }
  }

  function express(elapsed, reduced) {
    // Each carriage appears on the snow under the tree, clear of the fence.
    const engine = reduced ? 745 : Math.min(745, 325 + elapsed * .38) + Math.max(0, elapsed - 4400) * 1.45
    for (let i = 3; i >= 0; i--) {
      const x = engine - i * 116
      if (x < 322 || x > 2670) continue
      ctx.save()
      ctx.globalAlpha = reduced ? 1 : Math.min(1, (x - 322) / 80, (2670 - x) / 130)
      shadow(x, 1150, i ? 96 : 132)
      icon(0, !i ? 4 : i % 2 ? 6 : 7, x, 1150, i ? 85 : 113)
      ctx.restore()
    }
  }

  function draw(ms, outfit, mouth, reduced, room, view) {
    const dt = Math.min(60, ms - previous)
    previous = ms
    steer()
    const target = me.target
    const inside = onRug(me)
    const spot = walk(me, dt, 1.04)
    if (entersDoor(inside, me, target)) interact('door')
    if (spot && spot !== 'doorTap') {
      if (spot === 'tree') jingled = ms
      if (spot === 'presents') train = ms
      interact(spot)
    }
    if (view.live && self) room.walk(...normalise(me), outfit)
    cameraX = Math.round(clamp(me.x - canvas.width / 2, 0, side - canvas.width))
    cameraY = Math.round(clamp(me.y - 695, 0, side - 1250))
    ctx.setTransform(1, 0, 0, 1, -cameraX, -cameraY)
    ctx.drawImage(art, 0, 0, side, side)
    drawRug(ctx, view.state === 'queued', me, view.solo ? '↑  PLAY  ↑' : '↑  JOIN  ↑')
    piano.draw(ctx, ms, me, reduced, guests)
    shadow(2580, 915, 205)
    icon(1, mouth, 2580, 915, 205)
    ctx.font = '900 64px Nunito, sans-serif'
    ctx.fillStyle = '#fff6ad'
    ctx.strokeStyle = '#512916'
    ctx.lineWidth = 9
    const noteY = reduced ? 760 : 822 - ms % 1200 * .08
    ctx.strokeText('♪', 2455, noteY)
    ctx.fillText('♪', 2455, noteY)
    icon(0, 8, 267, 638, 162)
    if (me.target) {
      const { x, y } = me.target
      ctx.beginPath()
      ctx.ellipse(x, y, 43, 14, 0, 0, 2 * Math.PI)
      ctx.strokeStyle = '#155196'
      ctx.lineWidth = 6
      ctx.stroke()
    }
    const visible = [me]
    for (const guest of guests.values()) {
      const i = guest.seed
      const cycle = Math.floor((ms + i * 731) / 4050)
      if (!view.live && !reduced && cycle !== guest.cycle) {
        guest.cycle = cycle
        const angle = i * 5.1 + cycle * 1.85
        guest.target = floorPoint(guest.home.x + 136 * Math.sin(angle), guest.home.y + 139 * Math.cos(angle))
      }
      if (guest.target) walk(guest, dt, view.live ? 1.08 : .33)
      if (guest.x > cameraX - 120 && guest.x < cameraX + canvas.width + 120 &&
          guest.y > cameraY - 10 && guest.y < cameraY + 1400) visible.push(guest)
    }
    const elapsed = ms - train
    const passing = elapsed >= 0 && elapsed < 6100 ? { y: 1150 } : null
    if (passing) visible.push(passing)
    const signProp = view.solo ? { y: signPost.y } : null
    if (signProp) visible.push(signProp)
    for (const actor of visible.sort((a, b) => a.y - b.y)) {
      if (actor === passing) {
        express(elapsed, reduced)
        continue
      }
      if (actor === signProp) {
        drawSign(ctx, ms, reduced)
        continue
      }
      drawElf(actor, actor === me ? outfit : actor.look, (ms + ((actor.seed ?? 0) + 2) * 1466) % 4950 < 145, reduced)
    }
    tag.style.left = (me.x - cameraX) * 100 / canvas.width + '%'
    tag.style.top = (me.y - cameraY - 185) / 12.5 + '%'
    sparks(270, 520, ms - jingled, reduced)
    sparks(me.x, me.y - 115, ms - reward, reduced)
    if (view.solo) drawSnow(ctx, ms, canvas.width, 1250, reduced)
    drawMap(ms)
  }

  return {
    draw, me, sync,
    stop() {
      closeMap()
      held.clear()
      me.target = null
    },
    reset() {
      piano.reset()
      closeMap()
      held.clear()
      Object.assign(me, elf(1500, 1530))
      moved = false
      self = null
      jingled = train = reward = -Infinity
    },
    faceFront() { me.facing = 0; me.flip = false },
    celebrate() { reward = performance.now() },
  }
}
