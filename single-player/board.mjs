import { BOARD as workshop, at, directions } from '../shared/warehouse.mjs'

const unit = 160
export const stepMs = 112
const center = n => unit * (n + .5)
const sprite = { down: 0, right: 1, left: 1, up: 2, bear: 3, train: 4, sleigh: 5, red: 6, blue: 7, bell: 8 }
const extra = { doll:0, piano:1, green:3, gold:4 }
const giftArt = item => item.paper || item.toy

function tile(ctx, x, y, inset, color, stroke = 0) {
  const side = unit - inset * 2
  ctx.beginPath()
  ctx.roundRect(x - side / 2, y - side / 2, side, side, 20)
  if (stroke) {
    ctx.lineWidth = stroke
    ctx.strokeStyle = color
    ctx.stroke()
  } else {
    ctx.fillStyle = color
    ctx.fill()
  }
}

function floor(canvas, BOARD) {
  const ice = document.createElement('canvas')
  ice.width = canvas.width
  ice.height = canvas.height
  const ctx = ice.getContext('2d')
  ctx.fillStyle = '#235570'
  ctx.fillRect(0, 0, ice.width, ice.height)
  for (let row = 0; row < BOARD.height; row++) {
    for (let col = 0; col < BOARD.width; col++) {
      const x = center(col), y = center(row)
      const pale = (col + row) % 2
      const frost = ctx.createLinearGradient(x - 60, y - 75, x + 60, y + 75)
      frost.addColorStop(0, pale ? '#e2fbfa' : '#c5edf3')
      frost.addColorStop(1, pale ? '#abdce6' : '#90cadb')
      tile(ctx, x, y + 2, 4, '#659db8')
      tile(ctx, x, y - 2, 5, frost)
      tile(ctx, x, y - 2, 8, '#ffffff75', 3)
      // A snow crystal pressed into each slab.
      ctx.save()
      ctx.translate(x, y)
      ctx.strokeStyle = '#fff4'
      ctx.lineWidth = 4
      ctx.lineCap = 'round'
      ctx.beginPath()
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3)
        ctx.moveTo(0, 0)
        ctx.lineTo(0, 29)
        ctx.moveTo(-8, 23)
        ctx.lineTo(0, 16)
        ctx.lineTo(8, 23)
      }
      ctx.stroke()
      ctx.restore()
    }
  }
  return ice
}

export function createBoardArt(ctx, { sprites, stations, poses, extras, reduced, costumes }) {
  // Baseline-anchored crop rows matching lobby/lodge.mjs for Sugar Plum & Snow Queen.
  const costumeRows = {
    tailor: [
      [9, 407, 220, 624, 1023],
      [422, 800, 210, 623, 1017],
      [816, 1233, 214, 617, 1018],
    ],
    plum: [
      [7, 386, 225, 618, 1010],
      [427, 796, 239, 634, 1031],
      [836, 1225, 231, 621, 1016],
    ],
    snow: [
      [9, 394, 220, 615, 1012],
      [418, 790, 238, 625, 1027],
      [814, 1218, 224, 622, 1022],
    ],
  }
  function icon(sheet, index, x, y, size, flip = false, rotation = 0) {
    const columns = sheet === stations ? 2 : 3
    const cell = sheet.naturalWidth / columns
    ctx.save()
    ctx.translate(x, y)
    if (!reduced.matches) ctx.rotate(rotation)
    if (flip) ctx.scale(-1, 1)
    const row = Math.floor(index / columns)
    const top = sheet === extras ? [0, 415, 794][row] : row * cell
    const h = sheet === extras ? [414, 378, 418][row] : cell
    ctx.drawImage(sheet, index % columns * cell, top,
      cell, h, -size / 2, -size / 2, size, size)
    ctx.restore()
  }
  function giftIcon(art, ...args) {
    if (Object.hasOwn(extra, art)) icon(extras, extra[art], ...args)
    else icon(sprites, sprite[art], ...args)
  }
  function costumeIcon(kind, sheet, row, col, x, feet, size, flip) {
    const [top, bottom, ...centres] = costumeRows[kind][row]
    const cw = sheet.naturalWidth / 3
    const scale = size / (bottom - top)
    ctx.save()
    ctx.translate(x, feet)
    if (flip) ctx.scale(-1, 1)
    ctx.drawImage(sheet, col * cw, top - 5, cw, bottom - top + 10,
      (col * cw - centres[col]) * scale, -size - 5 * scale, cw * scale, size + 10 * scale)
    ctx.restore()
  }
  function elfIcon(elf, running, x, y, size, outfit = 0) {
    const look = outfit === 1 || outfit === 2 ? outfit : 0
    if (look && costumes) {
      const kind = running ? (look === 1 ? 'plum' : 'snow') : 'tailor'
      const sheet = costumes[kind]
      if (sheet?.complete && sheet.naturalWidth) {
        const dir = sprite[elf.facing]
        const row = running ? dir : look
        const col = running ? ((elf.x + elf.y) % 2 === 0 ? 0 : 2) : dir
        costumeIcon(kind, sheet, row, col, x, y + size * .45, size * .96, elf.facing === 'left')
        return
      }
    }
    const pose = elf.held ? (running ? 6 : 3) : 0
    const sheet = running || elf.held ? poses : sprites
    icon(sheet, pose + sprite[elf.facing], x, y, size, elf.facing === 'left')
  }
  return { icon, giftIcon, elfIcon }
}

export function createBoard(canvas, sprites, stations, poses, { board:BOARD = workshop, extras, costumes, getOutfit } = {}) {
  const bays = BOARD.bays ?? [BOARD.bay]
  const fixtures = [...BOARD.stations, BOARD.factory, ...bays]
  const width = unit * BOARD.width, height = unit * BOARD.height
  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height
  const ctx = canvas.getContext('2d')
  const ice = floor(canvas, BOARD)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const { icon, giftIcon, elfIcon } = createBoardArt(ctx, { sprites, stations, poses, extras, reduced, costumes })
  function shadow(x, y, radius) {
    ctx.beginPath()
    ctx.ellipse(x, y, radius, radius * .26, 0, 0, Math.PI * 2)
    ctx.fillStyle = '#12355255'
    ctx.fill()
  }
  function burst(x, y, progress) {
    if (progress >= 1 || reduced.matches) return
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6
      const r = 45 + 100 * progress
      ctx.save()
      ctx.translate(x + r * Math.cos(angle), y + r * Math.sin(angle))
      ctx.rotate(angle + progress * 4)
      ctx.scale(1 - progress, 1 - progress)
      ctx.fillStyle = ['#ffac00', '#fff', '#ed3256'][i % 3]
      ctx.fillRect(-7, -11, 14, 22)
      ctx.restore()
    }
  }

  let previousTime = -Infinity
  let carried
  const effects = new Map()
  return function draw(view, frame, events = [], pose) {
    const { elf, target, throwZone, gifts, sleigh } = view
    const { ms, period, pulse, lead } = frame
    if (ms < previousTime) {
      effects.clear()
      carried = null
    }
    previousTime = ms
    for (const event of events) {
      // Show displacement on the first painted frame after a tap. A second
      // quick turn must never redirect a previous step's interpolation.
      if (['turn','move','blocked'].includes(event.type)) effects.delete('move')
      const instant = ['move','pickup','place','wrap','unwrap','turn'].includes(event.type)
      // A teammate's delivery supplies its own parcel and launch position.
      effects.set(event.type, { carried, ...event, start: ms - (instant ? 12 : 0) })
    }
    const progress = (type, duration) => reduced.matches ? 1 :
      Math.min(1, (ms - (effects.get(type)?.start ?? -Infinity)) / duration)
    const light = Math.max(lead, pulse)
    ctx.drawImage(ice, 0, 0)
    const [dx, dy] = directions[elf.facing]

    // Outline only legal landings. A sleigh inside the footprint cannot catch a throw.
    for (const point of throwZone) {
      const x = center(point.x), y = center(point.y)
      ctx.save()
      ctx.setLineDash([11, 8])
      ctx.beginPath()
      ctx.arc(x, y, 49, 0, Math.PI * 2)
      ctx.fillStyle = '#07969138'
      ctx.fill()
      ctx.lineWidth = 6
      ctx.strokeStyle = '#076c80'
      ctx.stroke()
      ctx.restore()
    }

    const tx = center(target.x), ty = center(target.y)
    tile(ctx, tx, ty, 6, '#ffe48a')
    for (const wall of BOARD.walls ?? []) {
      icon(extras, wall.y === 0 ? 5 : 2, center(wall.x), center(wall.y), 156)
    }
    for (const point of fixtures) {
      const x = center(point.x), y = center(point.y)
      shadow(x, y + 58, 66)
      if (point === BOARD.factory) {
        icon(stations, 2, x, y, 174)
        // Light the chevrons on the conveyor in sequence, toward the outlet.
        const i = reduced.matches ? 1 : Math.floor(frame.progress * 3)
        ctx.beginPath()
        ctx.moveTo(x - 18 + i * 4, y + 31 - i * 20)
        ctx.lineTo(x, y + 21 - i * 20)
        ctx.lineTo(x + 18 - i * 4, y + 31 - i * 20)
        ctx.lineWidth = 6
        ctx.strokeStyle = '#fff6ad'
        ctx.stroke()
      } else if (bays.includes(point)) {
        const active = sleigh && at(sleigh.bay ?? BOARD.bay)(point)
        const last = effects.get('deliver')
        const delivery = last && at(last.bay ?? BOARD.bay)(point) ? last : null
        const load = delivery ? progress('deliver', 175) : 1
        const departure = delivery && !reduced.matches ? Math.min(1, Math.max(0, (ms - delivery.start - 175) / 440)) : 1
        tile(ctx, x, y, 15, active ? '#ffbb42' : '#19466a')
        if (point === bays[1]) icon(extras, 8, x, y, 158)
        else icon(stations, 3, x, y, 164)
        if (active || departure < 1) {
          const arrival = progress('arrive', 300)
          const lift = active ? (1 - arrival) ** 2 : departure ** 2
          icon(sprites, sprite.sleigh, x + lift * 110, y + 20 - lift * 195, 150)
        }
        if (load < 1 && delivery.carried) {
          const parcel = delivery.carried
          giftIcon(parcel.art, parcel.x + (x - parcel.x) * load,
            parcel.y + (y - parcel.y) * load, 102 - 58 * load)
        }
        if (delivery && !sleigh && departure > .4) icon(sprites, sprite.bell, x, y + 18, 89, false, pulse * .25)
        if (active && !sleigh.order && pose?.unseen) {
          const bob = reduced.matches ? 0 : Math.sin(ms / 180) * 6
          ctx.save()
          ctx.translate(x + 48, y - 46 + bob)
          ctx.beginPath()
          ctx.arc(0, 0, 26, 0, Math.PI * 2)
          ctx.fillStyle = '#c81e3f'
          ctx.fill()
          ctx.lineWidth = 5
          ctx.strokeStyle = '#fff5b8'
          ctx.stroke()
          ctx.fillStyle = '#fffbe8'
          ctx.textAlign = 'center'
          ctx.font = '1000 38px Nunito, sans-serif'
          ctx.fillText('!', 0, 13)
          ctx.restore()
        }
        if (load === 1) burst(x, y, departure)
      } else {
        if (point.paper === 'green' || point.paper === 'gold') icon(extras, point.paper === 'green' ? 6 : 7, x, y - 5, 156)
        else icon(stations, point.paper === 'red' ? 0 : 1, x, y - 5, 165)
      }
    }

    const flight = progress('throw', period * .88)
    const thrown = flight < 1 && effects.get('throw')
    let airborne
    for (const gift of gifts) {
      if (thrown && at(thrown.to)(gift)) {
        airborne = gift
        continue
      }
      const supply = at(BOARD.outlet)(gift) ? progress('supply', 225) : 1
      const x = center(gift.x), y = center(gift.y) + 130 * (1 - supply) ** 2
      shadow(x, y + 49, 51)
      const placing = effects.get('place')
      const t = progress('place', 115)
      if (t < 1 && placing.carried && at(target)(gift)) {
        const hand = placing.carried
        giftIcon(giftArt(gift), hand.x + (x - hand.x) * t,
          hand.y + (y - hand.y) * t - 28 * Math.sin(t * Math.PI), 100 + t * 28)
      } else {
        giftIcon(giftArt(gift), x, y, 128)
      }
    }

    const reject = Math.min(progress('blocked', 180), progress('reject', 270))
    const bump = Math.sin(reject * Math.PI)
    tile(ctx, tx, ty, 8, reject < 1 ? '#d5163a' : '#ab5d08', 12)
    tile(ctx, tx, ty, 8, light > .5 ? '#fffce5' : '#ffcf29', 6 + 3 * light)

    // Mark the refused load at the bay, even with motion turned off.
    const refusal = effects.get('reject')
    if (refusal && ms - refusal.start < 350 && bays.some(at(target))) {
      ctx.save()
      ctx.translate(tx + 46, ty - 45)
      ctx.beginPath()
      ctx.arc(0, 0, 30, 0, Math.PI * 2)
      ctx.fillStyle = '#9f1331'
      ctx.fill()
      ctx.lineWidth = 5
      ctx.strokeStyle = ctx.fillStyle = '#fff9db'
      ctx.stroke()
      ctx.textAlign = 'center'
      ctx.font = '1000 51px Nunito, sans-serif'
      ctx.fillText('!', 0, 18)
      ctx.restore()
    }

    const step = pose?.step ?? progress('move', stepMs)
    const offset = -unit * (1 - step) ** 2 + bump * 13
    const x = center(elf.x) + dx * offset + (pose?.x ?? 0)
    const y = center(elf.y) + dy * offset + (pose?.y ?? 0)
    const hop = Math.sin(step * Math.PI)
    const running = step < .79 || pose?.reaching
    // Plant the boots at the same height across poses. Tuck under the eaves
    // on the top row so the box never covers the elf's face or leaves the board.
    const tuck = elf.held ? Math.max(0, 1 - (y - 80) / 100) : 0
    const size = 150 - tuck * 41
    const spriteY = y - hop * 15
    const feet = spriteY + 66
    const head = feet - size * .89
    shadow(x, y + 62, 51 - hop * 12)
    // Keep the beat in sight even when the player is watching the parcel.
    if (frame.phase === 'stocking' || frame.phase === 'shipping') {
      const radius = 53 + (1 - frame.travel) * 22
      ctx.beginPath()
      ctx.ellipse(x, y + 59, radius, radius * .29, 0, 0, Math.PI * 2)
      ctx.strokeStyle = '#0a3859'
      ctx.lineWidth = 11
      ctx.stroke()
      ctx.strokeStyle = frame.open ? '#ffe145' : '#efffff'
      ctx.lineWidth = frame.open ? 8 : 4
      ctx.stroke()
    }
    elfIcon(elf, running, x, feet - size * .45, size, getOutfit?.() ?? 0)

    carried = null
    if (elf.held) {
      const pickup = progress('pickup', 112)
      const turn = Math.min(progress('wrap', 160), progress('unwrap', 160))
      const gx = x - 5 * dx
      const gy = head - 21 + 11 * tuck
      const scale = 100 - 22 * tuck + Math.sin(turn * Math.PI) * 23
      carried = { x: tx + (gx - tx) * pickup, y: Math.max(scale / 2, ty + (gy - ty) * pickup), art: giftArt(elf.held) }
      if (pickup === 1) shadow(gx, head + 15, 35)
      giftIcon(carried.art, carried.x, carried.y, scale, false, bump * .3)
      burst(gx, gy, turn)
    }
    if (airborne) {
      const { from, to } = thrown
      const origin = thrown.carried ?? { x: center(from.x), y: center(from.y) - 99 }
      const gx = origin.x + (center(to.x) - origin.x) * flight
      const gy = origin.y + (center(to.y) - origin.y) * flight
      shadow(gx, gy + 49, 35)
      giftIcon(giftArt(airborne), gx, Math.max(58, gy - 140 * Math.sin(flight * Math.PI)),
        114, false, Math.PI * 2 * flight)
    }
    return { x, y:spriteY }
  }
}
