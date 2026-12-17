// Only fetch game artwork when someone chooses to watch. Keep the read-only
// camera independent of the game clock, input handling and player predictions.
import { createBoard, createBoardArt } from '../single-player/board.mjs'
import { BOARD as tutorial } from '../shared/warehouse.mjs'
import { BOARD as full } from '../shared/full.mjs'

async function sheet(name) {
  const img = new Image()
  img.src = '../assets/' + name + '.webp'
  await img.decode()
  return img
}

export async function watchBoard(canvas) {
  const [sprites, stations, poses, extras] = await Promise.all(['sprites','stations','poses','workshop'].map(sheet))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const ctx = canvas.getContext('2d')
  const { elfIcon, giftIcon } = createBoardArt(ctx, {sprites, stations, poses, extras, reduced})
  // The shared player renderer draws a local elf and a target. Keep both
  // outside its viewport so every visible elf receives the same treatment.
  const offstage = {x:-2, y:-2, facing:'down'}
  let length, floor, previous, animation
  function draw(frame) {
    cancelAnimationFrame(animation)
    if (length !== frame.length) {
      length = frame.length
      const board = length === 'full' ? full : tutorial
      floor = createBoard(canvas, sprites, stations, poses, {board, extras})
      previous = null
    }
    const view = {
      elf:offstage, target:offstage, throwZone:[],
      gifts:frame.gifts.map(({x,y,art}) => ({x,y,toy:art})),
      sleigh:frame.sleigh && {bay:frame.sleigh},
    }
    const from = previous?.elves.length === frame.elves.length && previous.beat + 1 === frame.beat ? previous.elves : []
    previous = frame
    const start = performance.now()
    function paint(ms) {
      const t = reduced.matches ? 1 : Math.max(0, Math.min(1, (ms - start) / 185))
      floor(view, { ms, period:400, progress:((frame.beat + 3) % 3) / 3, lead:0, pulse:0 })
      let moving = false
      for (const [i, elf] of frame.elves.entries()) {
        const old = from[i] ?? elf
        const step = old.x !== elf.x || old.y !== elf.y
        const x = (elf.x + .5 + (old.x - elf.x) * (1 - t) ** 2) * 160
        const y = (elf.y + .5 + (old.y - elf.y) * (1 - t) ** 2) * 160
        const lift = step ? 15 * Math.sin(Math.PI * t) : 0
        const tuck = elf.held && y < 160 ? 1 : 0
        ctx.fillStyle = '#0a355980'
        ctx.beginPath()
        ctx.ellipse(x, y + 55, 52, 15, 0, 0, Math.PI * 2)
        ctx.fill()
        elfIcon(elf, step && t < .8, x, y - 4 - lift + tuck * 20, 144 - tuck * 40)
        if (elf.held) giftIcon(elf.held, x, Math.max(40, y - 89 - lift), 96 - tuck * 18)
        moving ||= step
      }
      if (moving && t < 1) animation = requestAnimationFrame(paint)
    }
    paint(start)
  }
  return { draw, stop() { cancelAnimationFrame(animation); previous = null } }
}
