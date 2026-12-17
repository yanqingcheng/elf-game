import { createBoard, createBoardArt, stepMs } from '../../single-player/board.mjs'
import * as warehouse from '../../shared/warehouse.mjs'
import * as full from '../../shared/full.mjs'

const { ahead, directions } = warehouse
const colours = ['#b3272c','#1557a2','#982082','#16715b','#6c36a1','#a95006','#097485','#784830']
const center = n => (n+.5)*160
function inside(cell, delta, count) {
  const next = cell + Math.sign(delta)
  return next < 0 || next >= count ? 0 : delta
}

export function crew(canvas, sprites, stations, poses, { length = 'short', extras } = {}) {
  const { BOARD, obstruction } = length === 'full' ? full : warehouse
  const floor = createBoard(canvas, sprites, stations, poses, { board: BOARD, extras })
  const ctx = canvas.getContext('2d')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const { giftIcon, elfIcon } = createBoardArt(ctx, { sprites, stations, poses, extras, reduced })
  const motion = new Map()
  const parcels = new Map()
  let events = [], view
  function apply(elf, intent) {
    const { action } = intent
    if (!Object.hasOwn(directions, action)) return
    elf.facing = action
    const to = ahead(elf)
    intent.to = obstruction(view,to) ? null : to
    if (intent.to) Object.assign(elf,to)
    if (elf === view.elf) view.target = ahead(elf)
  }
  function predict({seat,action,beat}) {
    const elf = view?.elves.find(e => e.seat === seat)
    if (!elf || (beat != null && (beat <= view.beat || motion.get(seat)?.beat >= beat))) return
    const intent = { beat, action }
    apply(elf, intent)
    motion.set(seat, intent)
  }
  function reject(state, beat) {
    if (motion.get(state.elf.seat)?.beat !== beat) return
    motion.delete(state.elf.seat)
    confirm(state)
  }
  function confirm(state, changes = []) {
    view = structuredClone(state)
    view.elf = view.elves.find(e => e.seat === state.elf.seat)
    // A snapshot can cross a tap in flight. Reapply the unconfirmed step
    // without restarting its animation. A confirmed step can finish gliding.
    for (const [seat, intent] of motion) {
      const elf = view.elves.find(e => e.seat === seat)
      if (elf && intent.beat > view.beat) apply(elf, intent)
      else if (!elf || !intent.to || !warehouse.at(intent.to)(elf) || intent.beat !== view.beat) motion.delete(seat)
    }
    for (const e of changes) {
      if (e.type === 'move') continue
      if (e.type === 'deliver' && e.seat !== view.elf.seat) {
        events.push({ ...e, carried: parcels.get(e.seat) })
      } else if (e.seat === undefined || e.seat === view.elf.seat) {
        events.push(e.type === 'bump' ? {type:'blocked'} : e)
      }
    }
  }
  function pose(elf, ms) {
    const intent = motion.get(elf.seat)
    if (!intent) return
    intent.start ??= ms - 12
    const age = Math.max(0, ms - intent.start)
    if (intent.to) return { step:reduced.matches ? 1 : Math.min(1,age/stepMs) }
    if (Object.hasOwn(directions, intent.action)) return
    // Reach, wind up or lift the box while waiting. Only a room decision
    // can move a gift, reveal a toy, choose a landing tile or ring a bell.
    const amount = reduced.matches ? 0 : Math.sin(Math.min(1,age/210)*Math.PI)
    const [dx,dy] = directions[elf.facing]
    const lift = intent.action === 'unwrap'
    const reach = amount * (intent.action === 'throw' ? -18 : 26)
    const x = lift ? 0 : dx*reach, y = lift ? -18*amount : dy*reach
    // Preserve the tucked parcel at the eaves and keep edge gestures on screen.
    return { step:1, reaching:true, x:inside(elf.x,x,BOARD.width), y:inside(elf.y,y,BOARD.height) }
  }
  function draw(frame) {
    const here = floor(view, frame, events, pose(view.elf, frame.ms))
    events = []
    parcels.clear()
    for (const elf of view.elves) {
      const self = elf.seat === view.elf.seat
      let { x, y } = here
      ctx.save()
      if (!self) {
        const gesture = pose(elf, frame.ms)
        const t = gesture?.step ?? 1
        const [dx,dy] = directions[elf.facing]
        x = center(elf.x - dx*(1-t)**2) + (gesture?.x ?? 0)
        y = center(elf.y - dy*(1-t)**2) + (gesture?.y ?? 0)
        const lift = Math.sin(t*Math.PI) * 16
        ctx.beginPath()
        ctx.ellipse(x,y+56,63,19,0,0,2*Math.PI)
        ctx.strokeStyle = colours[elf.seat]
        ctx.lineWidth = 8
        ctx.stroke()
        const tuck = elf.held ? Math.max(0, (180-y)/100) : 0
        const size = 140 - 41*tuck
        elfIcon(elf,t < .8 || gesture?.reaching,x,y+62-size*.47-lift,size)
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
  return { draw, confirm, predict, reject }
}
