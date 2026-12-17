import { createBoard } from '../../single-player/board.mjs'
import { ahead, directions, obstruction } from '../../shared/warehouse.mjs'

const colours = ['#b3272c','#1557a2','#982082','#16715b','#6c36a1','#a95006','#097485','#784830']
const center = n => (n+.5)*160
const art = { down:0, left:1, right:1, up:2, bear:3, train:4, red:6, blue:7 }

export function crew(canvas, sprites, stations, poses) {
  const floor = createBoard(canvas, sprites, stations, poses)
  const ctx = canvas.getContext('2d')
  const motion = new Map()
  const parcels = new Map()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let events = [], view
  function sprite(sheet, i, x, y, size, flip) {
    const w = sheet.naturalWidth / 3
    ctx.save()
    ctx.translate(x,y)
    if (flip) ctx.scale(-1,1)
    ctx.drawImage(sheet, i%3*w, Math.floor(i/3)*w, w,w, -size/2,-size/2,size,size)
    ctx.restore()
  }
  function predict({seat,action}) {
    const elf = view?.elves.find(e => e.seat === seat)
    if (!elf || !Object.hasOwn(directions, action)) return
    elf.facing = action
    const to = ahead(elf)
    if (!obstruction(view,to)) {
      motion.set(seat,{ x:elf.x,y:elf.y,at:performance.now() })
      Object.assign(elf,to)
      if (seat === view.elf.seat) events.push({ type:'move' })
    }
    if (seat === view.elf.seat) view.target = ahead(elf)
  }
  function confirm(state, changes = []) {
    view = structuredClone(state)
    view.elf = view.elves.find(e => e.seat === state.elf.seat)
    for (const e of changes) {
      if (e.type === 'bump') motion.delete(e.seat)
      if (e.type === 'move') continue
      if (e.type === 'deliver' && e.seat !== view.elf.seat) {
        events.push({ ...e, carried: parcels.get(e.seat) })
      } else if (e.seat === undefined || e.seat === view.elf.seat) {
        events.push(e.type === 'bump' ? {type:'blocked'} : e)
      }
    }
  }
  function draw(frame) {
    floor(view, frame, events)
    events = []
    parcels.clear()
    const now = performance.now()
    for (const elf of view.elves) {
      const self = elf.seat === view.elf.seat
      const move = motion.get(elf.seat)
      const t = !move || reduced ? 1 : Math.min(1,(now-move.at)/195)
      const x = center(elf.x + ((move?.x ?? elf.x)-elf.x)*(1-t)**2)
      const y = center(elf.y + ((move?.y ?? elf.y)-elf.y)*(1-t)**2)
      const lift = Math.sin(t*Math.PI) * 16
      ctx.save()
      if (!self) {
        ctx.beginPath()
        ctx.ellipse(x,y+56,63,19,0,0,2*Math.PI)
        ctx.strokeStyle = colours[elf.seat]
        ctx.lineWidth = 8
        ctx.stroke()
        const running = t < .8
        const pose = elf.held ? (running ? 6 : 3) : 0
        const size = elf.held && y<125 ? 99 : 140
        sprite(running || elf.held ? poses : sprites, pose+art[elf.facing],x,y+62-size*.47-lift,size,elf.facing==='left')
        if (elf.held) {
          const parcel = { art:elf.held.paper || elf.held.toy, x, y:Math.max(38,y-85-lift) }
          parcels.set(elf.seat, parcel)
          sprite(sprites,art[parcel.art],parcel.x,parcel.y,92)
        }
      }
      ctx.beginPath()
      ctx.roundRect(x-76,y+15,self ? 74 : 45,44,18)
      ctx.fillStyle = self ? '#fff29d' : colours[elf.seat]
      ctx.fill()
      ctx.strokeStyle = self ? '#ad5202' : '#fff'
      ctx.lineWidth = 4
      ctx.stroke()
      ctx.fillStyle = self ? '#572a0b' : '#fff'
      ctx.font = '1000 29px Nunito,sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(self ? 'YOU' : elf.seat+1,x-(self?39:54),y+47)
      ctx.restore()
    }
  }
  return { draw, confirm, predict }
}
