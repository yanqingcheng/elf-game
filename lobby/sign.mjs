// Festive wooden notice board thanking Codex Shipmas players, drawn in the
// same painted ink-and-gold style as square.webp.
export const signPost = { x: 1830, y: 1355 }
export const signStand = { x: 1830, y: 1425 }

export function hitSign(x, y) {
  return Math.abs(x - signPost.x) <= 155 && y >= signPost.y - 215 && y <= signPost.y + 18
}

export function drawSign(ctx, ms, reduced) {
  const { x, y } = signPost
  ctx.save()
  ctx.translate(x, y)

  // Soft snow shadow beneath the post.
  ctx.beginPath()
  ctx.ellipse(0, 6, 98, 22, 0, 0, Math.PI * 2)
  ctx.fillStyle = '#152d6059'
  ctx.fill()

  // Two sturdy wooden legs.
  for (const px of [-68, 68]) {
    ctx.beginPath()
    ctx.roundRect(px - 15, -72, 30, 82, 8)
    ctx.fillStyle = '#5c2c16'
    ctx.strokeStyle = '#2d120a'
    ctx.lineWidth = 8
    ctx.stroke()
    ctx.fill()
    ctx.fillStyle = '#7e3f21'
    ctx.fillRect(px - 7, -64, 9, 64)
  }

  // Main signboard plaque.
  const w = 276, h = 132, top = -196
  ctx.beginPath()
  ctx.roundRect(-w / 2, top, w, h, 24)
  const wood = ctx.createLinearGradient(0, top, 0, top + h)
  wood.addColorStop(0, '#8d4724')
  wood.addColorStop(.5, '#6e3218')
  wood.addColorStop(1, '#532210')
  ctx.fillStyle = wood
  ctx.strokeStyle = '#2d120a'
  ctx.lineWidth = 10
  ctx.stroke()
  ctx.fill()

  // Inner golden trim.
  ctx.beginPath()
  ctx.roundRect(-w / 2 + 11, top + 11, w - 22, h - 22, 16)
  ctx.strokeStyle = '#ffd978'
  ctx.lineWidth = 5
  ctx.stroke()

  // Corner rivets.
  ctx.fillStyle = '#ffe9a6'
  for (const rx of [-w / 2 + 23, w / 2 - 23]) {
    for (const ry of [top + 23, top + h - 23]) {
      ctx.beginPath()
      ctx.arc(rx, ry, 4.5, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Snow cap pillowing over the top edge.
  ctx.beginPath()
  ctx.moveTo(-w / 2 + 12, top + 16)
  ctx.quadraticCurveTo(-w / 2 + 5, top - 16, -w / 2 + 58, top - 12)
  ctx.quadraticCurveTo(-w / 2 + 95, top - 24, -18, top - 12)
  ctx.quadraticCurveTo(38, top - 28, 92, top - 12)
  ctx.quadraticCurveTo(w / 2 - 8, top - 16, w / 2 - 12, top + 16)
  ctx.quadraticCurveTo(w / 2 - 32, top + 30, w / 2 - 66, top + 14)
  ctx.quadraticCurveTo(28, top + 28, -28, top + 14)
  ctx.quadraticCurveTo(-84, top + 28, -w / 2 + 12, top + 16)
  ctx.fillStyle = '#f3fbff'
  ctx.strokeStyle = '#7eaed3'
  ctx.lineWidth = 4
  ctx.fill()
  ctx.stroke()

  // Little holly sprig on the top-left corner.
  ctx.save()
  ctx.translate(-w / 2 + 34, top + 4)
  ctx.fillStyle = '#1d7a46'
  for (const angle of [-.65, .55]) {
    ctx.save()
    ctx.rotate(angle)
    ctx.beginPath()
    ctx.ellipse(0, 0, 16, 7, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  ctx.fillStyle = '#d9223f'
  for (const [bx, by] of [[-5, 3], [5, 3], [0, -4]]) {
    ctx.beginPath()
    ctx.arc(bx, by, 5, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()

  // Crisp painted lettering.
  ctx.textAlign = 'center'
  ctx.font = '1000 32px Nunito, sans-serif'
  ctx.fillStyle = '#2d120a'
  ctx.fillText('THANK YOU', 0, top + 66)
  ctx.fillStyle = '#fff5c2'
  ctx.fillText('THANK YOU', 0, top + 62)

  ctx.font = '900 26px Nunito, sans-serif'
  ctx.fillStyle = '#2d120a'
  ctx.fillText('CODEX SHIPMAS!', 0, top + 100)
  ctx.fillStyle = '#ffd978'
  ctx.fillText('CODEX SHIPMAS!', 0, top + 97)

  // Gentle inviting twinkle above the board.
  if (!reduced) {
    const pulse = .55 + .45 * Math.sin(ms / 420)
    ctx.globalAlpha = pulse
    ctx.font = '900 34px Nunito, sans-serif'
    ctx.fillStyle = '#fff6b0'
    ctx.fillText('✦', w / 2 - 12, top - 16)
  }

  ctx.restore()
}

export function drawSignOnMap(ctx) {
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(signPost.x - 52, signPost.y - 38, 104, 62, 16)
  ctx.fillStyle = '#7e3f21'
  ctx.strokeStyle = '#ffe18a'
  ctx.lineWidth = 14
  ctx.stroke()
  ctx.fill()
  ctx.restore()
}

const flakes = Array.from({ length: 38 }, (_, i) => ({
  x: (i * 197.3) % 1,
  y: (i * 311.7) % 1,
  r: 4 + (i % 4) * 2.2,
  speed: .028 + (i % 5) * .009,
  drift: .35 + (i % 3) * .25,
  phase: i * 1.7,
  alpha: .35 + (i % 4) * .13,
}))

export function drawSnow(ctx, ms, width, height, reduced) {
  if (reduced) return
  const t = ms / 1000
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = '#ffffff'
  for (const f of flakes) {
    const x = ((f.x * width + Math.sin(t * f.drift + f.phase) * 34 + t * 14) % (width + 20) + width + 20) % (width + 20) - 10
    const y = ((f.y * height + t * f.speed * height) % (height + 20)) - 10
    ctx.globalAlpha = f.alpha
    ctx.beginPath()
    ctx.arc(x, y, f.r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}
