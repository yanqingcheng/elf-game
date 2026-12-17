import { BOARD, at, directions } from '../shared/warehouse.mjs'

const unit = 160
const center = n => unit * (n + .5)
const sprite = { down: 0, right: 1, left: 1, up: 2, bear: 3, train: 4, sleigh: 5, red: 6, blue: 7, bell: 8 }
const giftArt = item => sprite[item.paper || item.toy]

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

function floor(canvas) {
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

export function createBoard(canvas, sprites, stations) {
  const ctx = canvas.getContext('2d')
  const ice = floor(canvas)
  function icon(sheet, index, x, y, size, flip = false, rotation = 0) {
    const columns = sheet === sprites ? 3 : 2
    const cell = sheet.naturalWidth / columns
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(rotation)
    if (flip) ctx.scale(-1, 1)
    ctx.drawImage(sheet, index % columns * cell, Math.floor(index / columns) * cell,
      cell, cell, -size / 2, -size / 2, size, size)
    ctx.restore()
  }
  function shadow(x, y, radius) {
    ctx.beginPath()
    ctx.ellipse(x, y, radius, radius * .26, 0, 0, Math.PI * 2)
    ctx.fillStyle = '#12355255'
    ctx.fill()
  }
  function burst(x, y, progress) {
    if (progress >= 1) return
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
  return function draw(view, frame, events = []) {
    const { elf, target, throwZone, gifts, sleigh } = view
    const { ms, period, pulse, lead } = frame
    if (ms < previousTime) {
      effects.clear()
      carried = null
    }
    previousTime = ms
    for (const event of events) effects.set(event.type, { ...event, start: ms, carried })
    const progress = (type, duration) => Math.min(1, (ms - (effects.get(type)?.start ?? -Infinity)) / duration)
    const light = Math.max(lead, pulse)
    ctx.drawImage(ice, 0, 0)
    const [dx, dy] = directions[elf.facing]

    if (throwZone.length) {
      ctx.save()
      ctx.setLineDash([12, 9])
      ctx.beginPath()
      ctx.arc(center(elf.x + 3 * dx), center(elf.y + 3 * dy), unit * 1.5, 0, Math.PI * 2)
      ctx.fillStyle = '#00adba20'
      ctx.fill()
      ctx.lineWidth = 5
      ctx.strokeStyle = '#08899bb0'
      ctx.stroke()
      ctx.restore()
    }

    const tx = center(target.x), ty = center(target.y)
    tile(ctx, tx, ty, 6, '#ffe48a')
    for (const point of [...BOARD.stations, BOARD.factory, BOARD.bay]) {
      const x = center(point.x), y = center(point.y)
      shadow(x, y + 58, 66)
      if (point === BOARD.factory) {
        icon(stations, 2, x, y, 174)
        // Light the chevrons on the conveyor in sequence, toward the outlet.
        const i = Math.floor(frame.progress * 3)
        ctx.beginPath()
        ctx.moveTo(x - 18 + i * 4, y + 31 - i * 20)
        ctx.lineTo(x, y + 21 - i * 20)
        ctx.lineTo(x + 18 - i * 4, y + 31 - i * 20)
        ctx.lineWidth = 6
        ctx.strokeStyle = '#fff6ad'
        ctx.stroke()
      } else if (point === BOARD.bay) {
        const delivery = effects.get('deliver')
        const load = progress('deliver', 175)
        const departure = delivery ? Math.min(1, Math.max(0, (ms - delivery.start - 175) / 440)) : 1
        tile(ctx, x, y, 15, '#19466a')
        icon(stations, 3, x, y, 164)
        if (sleigh || departure < 1) {
          const arrival = progress('arrive', 300)
          const lift = sleigh ? (1 - arrival) ** 2 : departure ** 2
          icon(sprites, sprite.sleigh, x + lift * 110, y + 20 - lift * 195 - pulse * 6, 150)
        }
        if (load < 1 && delivery.carried) {
          const parcel = delivery.carried
          icon(sprites, parcel.art, parcel.x + (x - parcel.x) * load,
            parcel.y + (y - parcel.y) * load, 102 - 58 * load)
        }
        if (view.score && departure > .4) icon(sprites, sprite.bell, x, y + 18, 89, false, pulse * .25)
        if (load === 1) burst(x, y, departure)
      } else {
        icon(stations, point.paper === 'red' ? 0 : 1, x, y - 5, 165)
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
      const drop = at(target)(gift) ? Math.sin(progress('place', 205) * Math.PI) : 0
      icon(sprites, giftArt(gift), x, y - drop * 24, 128)
    }

    const reject = Math.min(progress('blocked', 180), progress('reject', 270))
    const bump = Math.sin(reject * Math.PI)
    tile(ctx, tx, ty, 8, reject < 1 ? '#d5163a' : '#ab5d08', 12)
    tile(ctx, tx, ty, 8, light > .5 ? '#fffce5' : '#ffcf29', 6 + 3 * light)

    const step = progress('move', 170)
    const offset = -unit * (1 - step) ** 2 + bump * 13
    const x = center(elf.x) + dx * offset, y = center(elf.y) + dy * offset
    const hop = Math.sin(step * Math.PI)
    const lift = hop * 24 + pulse * 7
    shadow(x, y + 59, 56 - hop * 15)
    icon(sprites, sprite[elf.facing], x, y - lift, 156, elf.facing === 'left', hop * .13)

    carried = null
    if (elf.held) {
      const pickup = progress('pickup', 180)
      const turn = Math.min(progress('wrap', 260), progress('unwrap', 260))
      const side = elf.x === 0 ? 1 : elf.x === BOARD.width - 1 ? -1 : -dx || 1
      const gx = x + (elf.facing === 'up' || elf.y === 0 ? side * 65 : 0)
      const gy = Math.max(50, y - lift - 99)
      const scale = 102 + Math.sin(turn * Math.PI) * 27
      carried = { x: tx + (gx - tx) * pickup, y: ty + (gy - ty) * pickup, art: giftArt(elf.held) }
      icon(sprites, carried.art, carried.x, carried.y, scale, false, bump * .3)
      burst(gx, gy, turn)
    }
    if (airborne) {
      const { from, to } = thrown
      const origin = thrown.carried ?? { x: center(from.x), y: center(from.y) - 99 }
      const gx = origin.x + (center(to.x) - origin.x) * flight
      const gy = origin.y + (center(to.y) - origin.y) * flight
      shadow(gx, gy + 49, 35)
      icon(sprites, giftArt(airborne), gx, Math.max(58, gy - 140 * Math.sin(flight * Math.PI)),
        114, false, Math.PI * 2 * flight)
    }
  }
}
