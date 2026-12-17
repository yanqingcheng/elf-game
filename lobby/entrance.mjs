// Only the local elf's own step onto the rug counts. Spawning, standing on
// the rug after cancelling, and paths to a different landmark never opt in.
export const onRug = p => Math.abs(p.x - 1500) <= 180 && p.y <= 595
export function entersDoor(wasInside, me, target) {
  return Boolean(target && !target.spot && !wasInside && onRug(me) && onRug(target))
}

export function canJoin({ state, pending, playing }) {
  return (state === 'idle' || state === 'returned') && !pending && !playing
}

export function drawRug(ctx, queued, me, label = '↑  JOIN  ↑') {
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(1320, 510, 360, 88, 24)
  ctx.fillStyle = queued ? '#174675' : '#05714b'
  ctx.strokeStyle = '#6c3522'
  ctx.lineWidth = 16
  ctx.stroke()
  ctx.fill()
  ctx.lineWidth = 7
  ctx.strokeStyle = '#ffe490'
  ctx.stroke()
  ctx.fillStyle = '#fffae5'
  ctx.font = '1000 47px Nunito, sans-serif'
  ctx.textAlign = 'center'
  if (onRug(me)) {
    for (const x of [1376, 1624]) ctx.fillText(queued ? '✓' : '↑', x, 571)
  } else ctx.fillText(queued ? '✓ IN LINE' : label, 1500, 571)
  ctx.restore()
}
