export const EPOCH_LAYOUT = {
  1: { base: 0.5, sideY: 0.92, roadY: 0.76, riverTop: null, riverH: 0, pole: 78 },
  2: { base: 0.42, sideY: 0.85, roadY: 0.64, riverTop: 0.44, riverH: 0.1, pole: 70 },
}

export const STREET = { bump: 0.58, lamp: 0.78, stop: 0.5 }

function rr(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function layer(ctx, look, depth, draw) {
  const ax = (look?.x || 0) * 8
  const ay = (look?.y || 0) * 4
  ctx.save()
  ctx.translate(ax * depth, ay * depth)
  draw()
  ctx.restore()
}

function cloud(ctx, x, y, s, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(x, y, 38 * s, 14 * s, 0, 0, Math.PI * 2)
  ctx.ellipse(x + 24 * s, y + 4 * s, 26 * s, 12 * s, 0, 0, Math.PI * 2)
  ctx.ellipse(x - 22 * s, y + 5 * s, 22 * s, 11 * s, 0, 0, Math.PI * 2)
  ctx.fill()
}

function windows(ctx, x, y, bw, bh, cols, rows, hole) {
  const winW = bw * 0.09
  const winH = bh * 0.038
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const wx = x + bw * 0.14 + col * (bw * 0.78 / cols)
      const wy = y + bh * 0.1 + row * ((bh * 0.78) / rows)
      if (hole) {
        const dx = wx + winW / 2 - hole.x
        const dy = wy + winH / 2 - hole.y
        if (dx * dx + dy * dy < hole.r * hole.r) continue
      }
      const lit = (row * 3 + col) % 7 === 0
      ctx.fillStyle = lit ? '#f6e2b0' : '#3d5166'
      ctx.fillRect(wx, wy, winW, winH)
      ctx.fillStyle = 'rgba(255,244,226,0.85)'
      ctx.fillRect(wx - 1, wy + winH, winW + 2, Math.max(1, bh * 0.008))
    }
  }
}

function clockFace(ctx, cx, cy, r, time) {
  ctx.fillStyle = 'rgba(90, 60, 30, 0.25)'
  ctx.beginPath()
  ctx.arc(cx + 3, cy + 4, r, 0, Math.PI * 2)
  ctx.fill()
  const rim = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.2, cx, cy, r)
  rim.addColorStop(0, '#f8e7b0')
  rim.addColorStop(0.55, '#d4a84a')
  rim.addColorStop(1, '#8a6230')
  ctx.fillStyle = rim
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#fbf6ea'
  ctx.beginPath()
  ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#6a4a28'
  ctx.lineWidth = Math.max(1, r * 0.035)
  ctx.beginPath()
  ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2)
  ctx.stroke()
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2
    ctx.strokeStyle = '#3a2a1c'
    ctx.lineWidth = i % 3 === 0 ? r * 0.06 : r * 0.03
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62)
    ctx.lineTo(cx + Math.cos(a) * r * 0.76, cy + Math.sin(a) * r * 0.76)
    ctx.stroke()
  }
  const now = new Date()
  const sec = now.getSeconds() + now.getMilliseconds() / 1000
  const minute = now.getMinutes() + sec / 60
  const hour = (now.getHours() % 12) + minute / 60
  const hand = (angle, len, width, color) => {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(cx + Math.cos(angle) * len, cy + Math.sin(angle) * len)
    ctx.stroke()
  }
  hand((hour / 12) * Math.PI * 2 - Math.PI / 2, r * 0.42, Math.max(2, r * 0.07), '#c9962e')
  hand((minute / 60) * Math.PI * 2 - Math.PI / 2, r * 0.62, Math.max(1.5, r * 0.045), '#e6c56a')
  hand((sec / 60) * Math.PI * 2 - Math.PI / 2, r * 0.68, Math.max(1, r * 0.02), '#8d2a24')
  ctx.fillStyle = '#c9962e'
  ctx.beginPath()
  ctx.arc(cx, cy, r * 0.06, 0, Math.PI * 2)
  ctx.fill()
  void time
}

function emblem(ctx, cx, cy, r, time) {
  const flag = (x, dir) => {
    ctx.strokeStyle = '#5c4634'
    ctx.lineWidth = Math.max(1.2, r * 0.06)
    ctx.beginPath()
    ctx.moveTo(x, cy + r * 0.15)
    ctx.lineTo(x, cy - r * 1.15)
    ctx.stroke()
    const wave = Math.sin(time * 3 + x) * r * 0.08
    ctx.fillStyle = '#b42318'
    ctx.beginPath()
    ctx.moveTo(x, cy - r * 1.15)
    ctx.quadraticCurveTo(x + dir * r * 0.45, cy - r * 0.95 + wave, x + dir * r * 0.85, cy - r * 0.72)
    ctx.lineTo(x + dir * r * 0.75, cy - r * 0.42)
    ctx.quadraticCurveTo(x + dir * r * 0.35, cy - r * 0.55 - wave, x, cy - r * 0.48)
    ctx.fill()
  }
  flag(cx - r * 0.95, -1)
  flag(cx + r * 0.95, 1)
  ctx.fillStyle = '#e6c56a'
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#9d1f24'
  ctx.beginPath()
  ctx.arc(cx, cy, r * 0.82, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#f0d78a'
  ctx.lineWidth = Math.max(1, r * 0.06)
  ctx.beginPath()
  ctx.arc(cx, cy, r * 0.7, Math.PI * 0.15, Math.PI * 0.85)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(cx, cy, r * 0.7, Math.PI * 1.15, Math.PI * 1.85)
  ctx.stroke()
  ctx.fillStyle = '#f4d56a'
  ctx.beginPath()
  ctx.arc(cx, cy + r * 0.08, r * 0.28, Math.PI, 0)
  ctx.fill()
  ctx.fillStyle = '#f8e7a0'
  ctx.beginPath()
  const star = (sx, sy, sr) => {
    ctx.beginPath()
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5
      const b = a + Math.PI / 5
      ctx.lineTo(sx + Math.cos(a) * sr, sy + Math.sin(a) * sr)
      ctx.lineTo(sx + Math.cos(b) * sr * 0.42, sy + Math.sin(b) * sr * 0.42)
    }
    ctx.closePath()
    ctx.fill()
  }
  star(cx, cy - r * 0.28, r * 0.28)
  ctx.strokeStyle = '#f0d78a'
  ctx.lineWidth = Math.max(1, r * 0.05)
  ctx.beginPath()
  ctx.moveTo(cx - r * 0.16, cy + r * 0.22)
  ctx.lineTo(cx + r * 0.05, cy + r * 0.05)
  ctx.lineTo(cx + r * 0.2, cy + r * 0.28)
  ctx.stroke()
}

function turret(ctx, x, top, u) {
  ctx.fillStyle = '#d7c09a'
  ctx.fillRect(x, top, u * 9, u * 26)
  ctx.fillStyle = '#8d3830'
  ctx.beginPath()
  ctx.moveTo(x - u * 2, top)
  ctx.lineTo(x + u * 4.5, top - u * 16)
  ctx.lineTo(x + u * 11, top)
  ctx.fill()
  ctx.strokeStyle = '#5a4030'
  ctx.lineWidth = Math.max(1, u)
  ctx.beginPath()
  ctx.moveTo(x + u * 4.5, top - u * 16)
  ctx.lineTo(x + u * 4.5, top - u * 30)
  ctx.stroke()
  ctx.fillStyle = '#e6c56a'
  ctx.beginPath()
  ctx.arc(x + u * 4.5, top - u * 30, u * 1.6, 0, Math.PI * 2)
  ctx.fill()
}

function tower(ctx, x, y, bw, bh, u, time, kind) {
  ctx.fillStyle = 'rgba(70, 46, 28, 0.16)'
  ctx.fillRect(x + 6, y + bh - 2, bw, u * 8)
  const body = ctx.createLinearGradient(x, y, x + bw, y)
  body.addColorStop(0, '#c9a67c')
  body.addColorStop(0.45, '#f0d7b4')
  body.addColorStop(1, '#b89268')
  ctx.fillStyle = body
  ctx.fillRect(x, y, bw, bh)
  const rustTop = y + bh * 0.72
  ctx.strokeStyle = 'rgba(110, 74, 42, 0.35)'
  ctx.lineWidth = Math.max(1, u * 0.6)
  for (let i = 0; i < 8; i++) {
    const yy = rustTop + i * ((bh * 0.28) / 8)
    ctx.beginPath()
    ctx.moveTo(x + u, yy)
    ctx.lineTo(x + bw - u, yy)
    ctx.stroke()
  }
  ctx.fillStyle = 'rgba(255, 236, 214, 0.38)'
  const pilaster = Math.max(2, bw * 0.045)
  for (const px of [0.06, 0.32, 0.62, 0.9]) ctx.fillRect(x + bw * px, y + bh * 0.08, pilaster, bh * 0.84)
  const focus = kind === 'clock'
    ? { x: x + bw * 0.5, y: y + bh * 0.28, r: bw * 0.3 }
    : { x: x + bw * 0.5, y: y + bh * 0.3, r: bw * 0.34 }
  windows(ctx, x, y, bw, bh, 4, 11, focus)
  ctx.fillStyle = '#f4e6cf'
  ctx.fillRect(x - u * 3, y + u * 2, bw + u * 6, u * 4)
  ctx.fillRect(x - u * 5, y + bh - u * 3, bw + u * 10, u * 5)
  ctx.fillStyle = '#efe0c8'
  ctx.fillRect(x - u * 2, y - u * 7, bw + u * 4, u * 2.4)
  for (let i = 0; i < 16; i++) ctx.fillRect(x + i * (bw / 16) + 1, y - u * 7, u * 1.7, u * 7)
  turret(ctx, x - u * 2, y - u * 8, u)
  turret(ctx, x + bw - u * 7, y - u * 8, u)
  if (kind === 'clock') clockFace(ctx, focus.x, focus.y, bw * 0.25, time)
  else emblem(ctx, focus.x, focus.y, bw * 0.2, time)
}

function wing(ctx, x, y, bw, bh, u, flip) {
  const g = ctx.createLinearGradient(x, y, x, y + bh)
  g.addColorStop(0, '#e7d3b4')
  g.addColorStop(1, '#c6a480')
  ctx.fillStyle = g
  ctx.fillRect(x, y, bw, bh)
  ctx.fillStyle = 'rgba(255,244,230,0.45)'
  for (let i = 0; i < 6; i++) ctx.fillRect(x + bw * (0.08 + i * 0.15), y + bh * 0.08, u * 3, bh * 0.7)
  const floors = 5
  for (let row = 0; row < floors; row++) {
    for (let col = 0; col < 7; col++) {
      const wx = x + bw * 0.08 + col * bw * 0.12
      const wy = y + bh * 0.1 + row * bh * 0.15
      ctx.fillStyle = (row + col) % 4 === 0 ? '#f4e2b4' : '#31465c'
      ctx.fillRect(wx, wy, bw * 0.07, bh * 0.08)
    }
  }
  const arches = 4
  for (let i = 0; i < arches; i++) {
    const ax = x + bw * 0.1 + i * bw * 0.22
    const ay = y + bh * 0.72
    ctx.fillStyle = '#6d5340'
    ctx.beginPath()
    ctx.moveTo(ax, y + bh)
    ctx.lineTo(ax, ay + bh * 0.08)
    ctx.quadraticCurveTo(ax + bw * 0.07, ay - bh * 0.02, ax + bw * 0.14, ay + bh * 0.08)
    ctx.lineTo(ax + bw * 0.14, y + bh)
    ctx.fill()
    ctx.fillStyle = '#f6ead8'
    ctx.fillRect(ax + bw * 0.055, ay, u * 3, bh * 0.28)
  }
  ctx.fillStyle = '#d8c4a4'
  for (let i = 0; i < 5; i++) {
    const sx = x + bw * (0.12 + i * 0.16)
    ctx.beginPath()
    ctx.moveTo(sx, y)
    ctx.lineTo(sx + u * 3, y - u * 14)
    ctx.lineTo(sx + u * 8, y)
    ctx.fill()
    ctx.fillStyle = '#efe6d8'
    ctx.beginPath()
    ctx.arc(sx + u * 4, y - u * 16, u * 2.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#d8c4a4'
  }
  if (flip) {
    ctx.fillStyle = 'rgba(120, 80, 40, 0.12)'
    ctx.fillRect(x + bw - u * 8, y, u * 8, bh)
  }
}

function kirova(ctx, x, y, bw, bh, u) {
  const g = ctx.createLinearGradient(x, y, x, y + bh)
  g.addColorStop(0, '#8ea0b0')
  g.addColorStop(1, '#5d6c7c')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(x + bw * 0.28, y)
  ctx.lineTo(x + bw * 0.72, y)
  ctx.lineTo(x + bw, y + bh)
  ctx.lineTo(x, y + bh)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = '#d7c3a4'
  ctx.beginPath()
  ctx.moveTo(x + bw * 0.18, y + bh)
  ctx.lineTo(x + bw * 0.34, y + bh * 0.15)
  ctx.lineTo(x + bw * 0.46, y + bh * 0.15)
  ctx.lineTo(x + bw * 0.34, y + bh)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(x + bw * 0.66, y + bh)
  ctx.lineTo(x + bw * 0.54, y + bh * 0.15)
  ctx.lineTo(x + bw * 0.66, y + bh * 0.15)
  ctx.lineTo(x + bw * 0.82, y + bh)
  ctx.fill()
  ctx.fillStyle = '#243240'
  for (let row = 0; row < 6; row++) {
    ctx.fillRect(x + bw * 0.4, y + bh * 0.22 + row * bh * 0.1, bw * 0.04, bh * 0.05)
    ctx.fillRect(x + bw * 0.56, y + bh * 0.22 + row * bh * 0.1, bw * 0.04, bh * 0.05)
  }
  ctx.strokeStyle = 'rgba(40,40,40,0.35)'
  ctx.lineWidth = Math.max(1, u * 0.4)
  ctx.beginPath()
  ctx.moveTo(x + bw * 0.42, y + bh * 0.2)
  ctx.lineTo(x + bw * 0.36, y + bh)
  ctx.moveTo(x + bw * 0.58, y + bh * 0.2)
  ctx.lineTo(x + bw * 0.64, y + bh)
  ctx.stroke()
}

export function drawEpoch1965(ctx, w, h, time, look) {
  const u = h / 400
  const L = EPOCH_LAYOUT[1]
  layer(ctx, look, 1.6, () => {
    const sky = ctx.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#8eafd0')
    sky.addColorStop(0.45, '#d5e2ee')
    sky.addColorStop(1, '#f3e2c8')
    ctx.fillStyle = sky
    ctx.fillRect(-40, -20, w + 80, h + 40)
    const sunX = w * 0.8
    const sunY = h * 0.14
    const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 70 * u)
    glow.addColorStop(0, 'rgba(255,244,210,0.95)')
    glow.addColorStop(1, 'rgba(255,244,210,0)')
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(sunX, sunY, 70 * u, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#fff6dc'
    ctx.beginPath()
    ctx.arc(sunX, sunY, 16 * u, 0, Math.PI * 2)
    ctx.fill()
    for (let i = 0; i < 4; i++) {
      const drift = ((time * (8 + i * 3) + i * 180) % (w + 200)) - 100
      cloud(ctx, drift, h * (0.08 + i * 0.05), 0.7 + i * 0.15, 'rgba(255,255,255,0.78)')
    }
  })
  layer(ctx, look, 1.05, () => {
    const gapX = w * 0.4
    const gapW = w * 0.2
    kirova(ctx, gapX, h * 0.16, gapW, h * 0.34, u)
  })
  layer(ctx, look, 0.55, () => {
    wing(ctx, -u * 10, h * 0.24, w * 0.28, h * 0.26, u, false)
    wing(ctx, w * 0.74, h * 0.24, w * 0.28 + u * 10, h * 0.26, u, true)
    const tw = w * 0.2
    const th = h * 0.4
    const top = h * 0.08
    tower(ctx, w * 0.2, top, tw, th, u, time, 'emblem')
    tower(ctx, w * 0.6, top, tw, th, u, time, 'clock')
  })
  layer(ctx, look, 0, () => {
    const squareTop = h * L.base
    ctx.fillStyle = '#cbb79a'
    ctx.fillRect(-10, squareTop, w + 20, h * 0.18)
    ctx.fillStyle = '#b7a488'
    for (let i = 0; i < 8; i++) ctx.fillRect(0, squareTop + i * h * 0.022, w, 1)
    ctx.fillStyle = '#6ea15a'
    ctx.beginPath()
    ctx.ellipse(w * 0.5, squareTop + h * 0.07, 34 * u, 12 * u, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#e8e0d2'
    ctx.beginPath()
    ctx.arc(w * 0.5, squareTop + h * 0.055, 7 * u, 0, Math.PI * 2)
    ctx.fill()
    const roadTop = h * (L.roadY - 0.075)
    const roadBot = h * 0.86
    ctx.fillStyle = '#3c434c'
    ctx.fillRect(-10, roadTop, w + 20, roadBot - roadTop)
    ctx.fillStyle = 'rgba(255,255,255,0.05)'
    for (let i = 0; i < 40; i++) ctx.fillRect((i * 97) % w, roadTop + ((i * 37) % (roadBot - roadTop)), 2, 1)
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'
    ctx.setLineDash([16 * u, 12 * u])
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(0, h * L.roadY)
    ctx.lineTo(w, h * L.roadY)
    ctx.stroke()
    ctx.setLineDash([])
    const zebraX = w * STREET.stop
    ctx.fillStyle = '#f4f1ea'
    for (let i = 0; i < 8; i++) ctx.fillRect(zebraX - 28 * u, roadTop + 4 + i * ((roadBot - roadTop - 8) / 8), 56 * u, 4 * u)
    const wireY = h * L.roadY - L.pole * u
    ctx.strokeStyle = 'rgba(40,40,44,0.55)'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(0, wireY)
    ctx.lineTo(w, wireY)
    ctx.moveTo(0, wireY + 5 * u)
    ctx.lineTo(w, wireY + 5 * u)
    ctx.stroke()
    ctx.fillStyle = '#d9cbb8'
    ctx.fillRect(-10, roadBot, w + 20, h - roadBot + 10)
    ctx.fillStyle = '#cfc3b0'
    for (let i = 0; i < w; i += 28 * u) ctx.fillRect(i, roadBot, 1, h - roadBot)
  })
}

function house(ctx, x, y, bw, bh, wall, u) {
  ctx.fillStyle = wall
  ctx.fillRect(x, y + bh * 0.28, bw, bh * 0.72)
  ctx.fillStyle = '#c44832'
  ctx.beginPath()
  ctx.moveTo(x - u * 2, y + bh * 0.32)
  ctx.lineTo(x + bw / 2, y)
  ctx.lineTo(x + bw + u * 2, y + bh * 0.32)
  ctx.fill()
  ctx.strokeStyle = 'rgba(120, 40, 28, 0.35)'
  ctx.lineWidth = 1
  for (let i = 0; i < 4; i++) {
    ctx.beginPath()
    const yy = y + bh * 0.1 + i * bh * 0.05
    ctx.moveTo(x + bw * 0.15, yy)
    ctx.lineTo(x + bw * 0.85, yy + bh * 0.04)
    ctx.stroke()
  }
  ctx.fillStyle = '#f7f4ef'
  ctx.fillRect(x + bw * 0.18, y + bh * 0.48, bw * 0.22, bh * 0.16)
  ctx.fillRect(x + bw * 0.58, y + bh * 0.48, bw * 0.22, bh * 0.16)
  ctx.fillRect(x + bw * 0.38, y + bh * 0.74, bw * 0.22, bh * 0.2)
  ctx.fillStyle = '#6a5344'
  ctx.fillRect(x + bw * 0.7, y + bh * 0.16, u * 3, bh * 0.16)
}

function cathedral(ctx, x, base, u) {
  const bw = 92 * u
  const left = x - bw / 2
  ctx.fillStyle = '#f7f5f1'
  ctx.fillRect(left + 16 * u, base - 78 * u, bw - 32 * u, 78 * u)
  ctx.fillStyle = '#fbfaf7'
  ctx.beginPath()
  ctx.moveTo(left + 18 * u, base - 78 * u)
  ctx.quadraticCurveTo(x, base - 118 * u, left + bw - 18 * u, base - 78 * u)
  ctx.fill()
  ctx.fillStyle = '#2f5878'
  rr(ctx, x - 7 * u, base - 58 * u, 14 * u, 22 * u, 7 * u)
  ctx.fill()
  const spire = (sx) => {
    ctx.fillStyle = '#f7f5f1'
    ctx.fillRect(sx - 11 * u, base - 96 * u, 22 * u, 46 * u)
    ctx.fillStyle = '#243646'
    ctx.beginPath()
    ctx.moveTo(sx - 13 * u, base - 96 * u)
    ctx.lineTo(sx, base - 128 * u)
    ctx.lineTo(sx + 13 * u, base - 96 * u)
    ctx.fill()
    ctx.strokeStyle = '#c9a24a'
    ctx.lineWidth = Math.max(1.4, u * 1.3)
    ctx.beginPath()
    ctx.moveTo(sx, base - 128 * u)
    ctx.lineTo(sx, base - 140 * u)
    ctx.moveTo(sx - 6 * u, base - 134 * u)
    ctx.lineTo(sx + 6 * u, base - 134 * u)
    ctx.stroke()
    ctx.fillStyle = '#d7ecf6'
    ctx.fillRect(sx - 4 * u, base - 96 * u, 8 * u, 14 * u)
    ctx.fillRect(sx - 4 * u, base - 74 * u, 8 * u, 12 * u)
  }
  spire(left + 11 * u)
  spire(left + bw - 11 * u)
  ctx.fillStyle = '#efe8dc'
  ctx.fillRect(x - 8 * u, base - 28 * u, 16 * u, 28 * u)
}

function wallHouse(ctx, x, base, bw, u) {
  const steps = [
    { h: 78, c: '#f4f1ec' },
    { h: 108, c: '#c45a3a' },
    { h: 92, c: '#f7f4ef' },
    { h: 124, c: '#b84d34' },
    { h: 86, c: '#f3efe8' },
    { h: 112, c: '#d7d2cb' },
  ]
  const slice = bw / steps.length
  steps.forEach((step, i) => {
    const sx = x + i * slice
    const top = base - step.h * u
    ctx.fillStyle = step.c
    ctx.fillRect(sx, top, slice + 1, step.h * u)
    ctx.fillStyle = i % 2 === 0 ? 'rgba(180,70,50,0.18)' : 'rgba(255,255,255,0.18)'
    ctx.fillRect(sx, top, slice, 4 * u)
    const rows = Math.max(4, Math.round(step.h / 16))
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < 3; col++) {
        ctx.fillStyle = (row + col + i) % 5 === 0 ? '#f6e7b8' : '#243446'
        ctx.fillRect(sx + 6 * u + col * slice * 0.28, top + 8 * u + row * step.h * u * 0.16, slice * 0.16, 5 * u)
      }
    }
  })
}

function galleria(ctx, x, base, bw, u) {
  const top = base - 96 * u
  const glass = ctx.createLinearGradient(x, top, x + bw, base)
  glass.addColorStop(0, '#d7f3f6')
  glass.addColorStop(0.5, '#8fd0d6')
  glass.addColorStop(1, '#4f8f9a')
  ctx.fillStyle = glass
  rr(ctx, x, top + 16 * u, bw, base - top - 16 * u, 6 * u)
  ctx.fill()
  ctx.fillStyle = '#e8eef0'
  ctx.beginPath()
  ctx.moveTo(x - 4 * u, top + 22 * u)
  ctx.quadraticCurveTo(x + bw * 0.5, top - 8 * u, x + bw + 4 * u, top + 22 * u)
  ctx.lineTo(x + bw, top + 30 * u)
  ctx.quadraticCurveTo(x + bw * 0.5, top + 6 * u, x, top + 30 * u)
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'
  ctx.lineWidth = 1
  for (let i = 1; i < 6; i++) {
    ctx.beginPath()
    ctx.moveTo(x + (bw / 6) * i, top + 20 * u)
    ctx.lineTo(x + (bw / 6) * i, base)
    ctx.stroke()
  }
  for (let i = 1; i < 5; i++) {
    ctx.beginPath()
    ctx.moveTo(x, top + 20 * u + i * 16 * u)
    ctx.lineTo(x + bw, top + 20 * u + i * 16 * u)
    ctx.stroke()
  }
}

function library(ctx, cx, base, u, time) {
  const rw = 34 * u
  const top = base - 118 * u
  const mid = base - 62 * u
  const face = ctx.createLinearGradient(cx - rw, top, cx + rw, base)
  face.addColorStop(0, '#d9fbff')
  face.addColorStop(0.45, '#3ec6d4')
  face.addColorStop(1, '#146a86')
  ctx.fillStyle = face
  ctx.beginPath()
  ctx.moveTo(cx, top)
  ctx.lineTo(cx + rw, mid)
  ctx.lineTo(cx, base - 8 * u)
  ctx.lineTo(cx - rw, mid)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = 'rgba(10, 40, 60, 0.18)'
  ctx.beginPath()
  ctx.moveTo(cx, top + 8 * u)
  ctx.lineTo(cx + rw * 0.72, mid)
  ctx.lineTo(cx, base - 16 * u)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'
  ctx.lineWidth = 1
  for (let i = 0; i < 5; i++) {
    const t = (i + 1) / 6
    ctx.beginPath()
    ctx.moveTo(cx - rw * t, mid - (mid - top) * (1 - t) * 0.15)
    ctx.lineTo(cx + rw * t, mid + (base - mid) * (t - 0.5) * 0.15)
    ctx.stroke()
  }
  const blink = 0.45 + Math.sin(time * 2) * 0.15
  ctx.fillStyle = `rgba(255, 244, 200, ${blink})`
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      if ((row + col) % 2) continue
      ctx.fillRect(cx - 8 * u + col * 7 * u, mid - 16 * u + row * 10 * u, 3 * u, 3 * u)
    }
  }
  ctx.fillStyle = '#dfe7ea'
  ctx.fillRect(cx - 16 * u, base - 10 * u, 32 * u, 10 * u)
}

function tree(ctx, x, y, u, scale) {
  ctx.strokeStyle = '#5c4634'
  ctx.lineWidth = 2 * u
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x, y - 18 * u * scale)
  ctx.stroke()
  ctx.fillStyle = '#3e8a4a'
  ctx.beginPath()
  ctx.arc(x, y - 26 * u * scale, 12 * u * scale, 0, Math.PI * 2)
  ctx.arc(x - 8 * u * scale, y - 18 * u * scale, 8 * u * scale, 0, Math.PI * 2)
  ctx.arc(x + 8 * u * scale, y - 18 * u * scale, 8 * u * scale, 0, Math.PI * 2)
  ctx.fill()
}

function bridge(ctx, x, y, len, u) {
  ctx.strokeStyle = '#f7f4ef'
  ctx.lineWidth = 3 * u
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.quadraticCurveTo(x + len / 2, y - 16 * u, x + len, y)
  ctx.stroke()
  ctx.lineWidth = 1.4 * u
  ctx.beginPath()
  ctx.moveTo(x, y - 6 * u)
  ctx.quadraticCurveTo(x + len / 2, y - 22 * u, x + len, y - 6 * u)
  ctx.stroke()
  for (let i = 0; i < 6; i++) {
    const t = i / 5
    const px = x + len * t
    const py = y - Math.sin(t * Math.PI) * 16 * u
    ctx.beginPath()
    ctx.moveTo(px, py)
    ctx.lineTo(px, py - 8 * u)
    ctx.stroke()
  }
}

export function drawEpoch2026(ctx, w, h, time, look) {
  const u = h / 400
  const L = EPOCH_LAYOUT[2]
  const riverY = h * L.riverTop
  const riverH = h * L.riverH
  layer(ctx, look, 1.7, () => {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.5)
    sky.addColorStop(0, '#79c7ee')
    sky.addColorStop(1, '#e7f4fb')
    ctx.fillStyle = sky
    ctx.fillRect(-40, -20, w + 80, h * 0.62)
    const sunX = w * 0.14
    const sunY = h * 0.12
    const glow = ctx.createRadialGradient(sunX, sunY, 2, sunX, sunY, 54 * u)
    glow.addColorStop(0, 'rgba(255,248,220,0.95)')
    glow.addColorStop(1, 'rgba(255,248,220,0)')
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(sunX, sunY, 54 * u, 0, Math.PI * 2)
    ctx.fill()
    for (let i = 0; i < 4; i++) {
      const drift = ((time * (10 + i * 4) + i * 220) % (w + 240)) - 120
      cloud(ctx, drift, h * (0.06 + (i % 3) * 0.06), 0.65 + (i % 3) * 0.2, 'rgba(255,255,255,0.85)')
    }
  })
  layer(ctx, look, 0.7, () => {
    const ground = h * 0.42
    ctx.fillStyle = '#8fbe78'
    ctx.fillRect(-20, ground - 8 * u, w + 40, riverY - ground + 14 * u)
    const colors = ['#f6e27a', '#f7c3d0', '#fbf8f3', '#f3d2a4', '#f8d8cc']
    colors.forEach((color, i) => {
      house(ctx, w * 0.26 + i * w * 0.042, ground - 58 * u, w * 0.04, 58 * u, color, u)
    })
    cathedral(ctx, w * 0.2, ground, u)
    wallHouse(ctx, w * 0.42, ground, w * 0.3, u)
    galleria(ctx, w * 0.66, ground, w * 0.16, u)
    library(ctx, w * 0.9, ground - 4 * u, u, time)
  })
  layer(ctx, look, 0.25, () => {
    const water = ctx.createLinearGradient(0, riverY, 0, riverY + riverH)
    water.addColorStop(0, '#7ec8ea')
    water.addColorStop(1, '#2f78a8')
    ctx.fillStyle = water
    ctx.fillRect(-20, riverY, w + 40, riverH)
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'
    ctx.lineWidth = 1.2
    for (let i = 0; i < 3; i++) {
      ctx.beginPath()
      const yy = riverY + riverH * (0.3 + i * 0.22)
      for (let x = 0; x <= w; x += 8) {
        const dy = Math.sin(x * 0.03 + time * 1.4 + i) * 2
        if (x === 0) ctx.moveTo(x, yy + dy)
        else ctx.lineTo(x, yy + dy)
      }
      ctx.stroke()
    }
    bridge(ctx, w * 0.08, riverY + riverH * 0.72, w * 0.16, u)
    ctx.fillStyle = '#7aaa62'
    ctx.beginPath()
    ctx.ellipse(w * 0.22, riverY + riverH * 0.55, 18 * u, 8 * u, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#f7f4ef'
    ctx.fillRect(w * 0.21, riverY + riverH * 0.28, 8 * u, 16 * u)
    ctx.beginPath()
    ctx.moveTo(w * 0.2, riverY + riverH * 0.28)
    ctx.lineTo(w * 0.25, riverY + riverH * 0.16)
    ctx.lineTo(w * 0.3, riverY + riverH * 0.28)
    ctx.fill()
    for (let i = 0; i < 5; i++) tree(ctx, w * (0.04 + i * 0.045), riverY + 2 * u, u, 0.7)
  })
  layer(ctx, look, 0, () => {
    const roadTop = h * 0.56
    const roadBot = h * 0.74
    ctx.fillStyle = '#5f9a62'
    ctx.fillRect(-10, riverY + riverH, w + 20, roadTop - (riverY + riverH))
    for (let i = 0; i < 6; i++) tree(ctx, w * (0.08 + i * 0.12), roadTop, u, 0.85)
    ctx.fillStyle = '#343a42'
    ctx.fillRect(-10, roadTop, w + 20, roadBot - roadTop)
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'
    ctx.setLineDash([18 * u, 14 * u])
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(0, roadTop + (roadBot - roadTop) * 0.33)
    ctx.lineTo(w, roadTop + (roadBot - roadTop) * 0.33)
    ctx.moveTo(0, roadTop + (roadBot - roadTop) * 0.66)
    ctx.lineTo(w, roadTop + (roadBot - roadTop) * 0.66)
    ctx.stroke()
    ctx.setLineDash([])
    const zebra = w * STREET.stop
    ctx.fillStyle = '#f7f7f7'
    for (let i = 0; i < 7; i++) ctx.fillRect(zebra - 22 * u, roadTop + 3 + i * ((roadBot - roadTop - 6) / 7), 44 * u, 3.2 * u)
    ctx.fillStyle = '#d5c7b0'
    ctx.fillRect(-10, roadBot, w + 20, h * 0.08)
    ctx.fillStyle = '#c4474a'
    ctx.fillRect(-10, h * 0.82, w + 20, h * 0.06)
    ctx.setLineDash([8 * u, 8 * u])
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'
    ctx.beginPath()
    ctx.moveTo(0, h * 0.85)
    ctx.lineTo(w, h * 0.85)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = '#b7d7a4'
    ctx.fillRect(-10, h * 0.88, w + 20, h)
    const bumpX = w * STREET.bump
    ctx.fillStyle = '#8d9a78'
    ctx.beginPath()
    ctx.ellipse(bumpX, h * L.sideY - 2 * u, 14 * u, 4 * u, 0, 0, Math.PI * 2)
    ctx.fill()
    const lamps = [0.18, 0.42, STREET.lamp]
    for (const spot of lamps) {
      const lx = w * spot
      const ly = h * L.sideY
      ctx.strokeStyle = '#2a3138'
      ctx.lineWidth = 2.2 * u
      ctx.beginPath()
      ctx.moveTo(lx, ly)
      ctx.lineTo(lx, ly - 46 * u)
      ctx.lineTo(lx + 10 * u, ly - 46 * u)
      ctx.stroke()
      ctx.fillStyle = '#f4f7f8'
      rr(ctx, lx + 4 * u, ly - 52 * u, 14 * u, 6 * u, 2 * u)
      ctx.fill()
    }
    for (let i = 0; i < 7; i++) tree(ctx, w * (0.06 + i * 0.14), h * 0.98, u, 1.05)
  })
}
