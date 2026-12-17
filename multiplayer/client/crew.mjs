import { createBoard, createBoardArt } from '../../single-player/board.mjs'
import * as warehouse from '../../shared/warehouse.mjs'
import * as full from '../../shared/full.mjs'

const { ahead, directions } = warehouse
const colours = ['#b3272c','#1557a2','#982082','#16715b','#6c36a1','#a95006','#097485','#784830']
const center = n => (n+.5)*160

export function crew(canvas, sprites, stations, poses, { length = 'short', extras } = {}) {
  const { BOARD, obstruction } = length === 'full' ? full : warehouse
  const floor = createBoard(canvas, sprites, stations, poses, { board: BOARD, extras })
  const ctx = canvas.getContext('2d')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const { giftIcon, elfIcon } = createBoardArt(ctx, { sprites, stations, poses, extras, reduced })
  const motion = new Map()
  const parcels = new Map()
  let events = [], view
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
      const t = !move || reduced.matches ? 1 : Math.min(1,(now-move.at)/195)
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
        const tuck = elf.held ? Math.max(0, (180-y)/100) : 0
        const size = 140 - 41*tuck
        elfIcon(elf,t < .8,x,y+62-size*.47-lift,size)
        if (elf.held) {
          const box = 92 - 16*tuck
          const parcel = { art:elf.held.paper || elf.held.toy, x, y:Math.max(box/2,y-85-lift) }
          parcels.set(elf.seat, parcel)
          giftIcon(parcel.art,parcel.x,parcel.y,box)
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
