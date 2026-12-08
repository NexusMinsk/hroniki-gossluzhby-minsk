export function createEffects(canvas, flashEl) {
  const ctx = canvas.getContext('2d')
  const particles = []
  let w = 1
  let h = 1

  function resize() {
    const rect = canvas.getBoundingClientRect()
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    w = Math.max(1, rect.width)
    h = Math.max(1, rect.height)
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  function local(x, y) {
    const rect = canvas.getBoundingClientRect()
    return { x: x - rect.left, y: y - rect.top }
  }

  function burst(clientX, clientY, type = 'ink') {
    const p = local(clientX, clientY)
    const palettes = {
      ink: ['#1a1740', '#2c2418', '#3d4a78', '#0e0c14'],
      seal: ['#8e2a24', '#b13a30', '#e4b15a', '#6e1c18'],
      stamp: ['#a32020', '#d24a3a', '#f2e2c0'],
      digital: ['#1aa6a0', '#d4a017', '#7ee0da', '#f4f7f8'],
      gold: ['#e4b15a', '#fff1c9', '#f2d48a'],
      dust: ['#d9c7a4', '#b7a488', '#efe2c8'],
    }
    const colors = palettes[type] || palettes.ink
    const count = type === 'seal' || type === 'stamp' ? 24 : 16
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2
      const sp = 40 + Math.random() * (type === 'digital' ? 90 : 160)
      particles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - (type === 'digital' ? 40 : 20),
        life: 0.45 + Math.random() * 0.45,
        max: 0.9,
        size: (type === 'digital' ? 2 : 2.4) + Math.random() * 3.2,
        color: colors[i % colors.length],
        g: type === 'digital' ? -40 : 280,
        square: type === 'digital' || type === 'stamp',
      })
    }
  }

  function flash() {
    if (!flashEl) return
    flashEl.classList.add('on')
    requestAnimationFrame(() => {
      requestAnimationFrame(() => flashEl.classList.remove('on'))
    })
    const rect = canvas.getBoundingClientRect()
    burst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.42, 'gold')
  }

  function update(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i]
      p.life -= dt
      p.vy += p.g * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      if (p.life <= 0) particles.splice(i, 1)
    }
  }

  function draw() {
    ctx.clearRect(0, 0, w, h)
    for (const p of particles) {
      const alpha = Math.max(0, p.life / p.max)
      ctx.globalAlpha = alpha
      ctx.fillStyle = p.color
      if (p.square) {
        ctx.fillRect(p.x, p.y, p.size, p.size)
      } else {
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1
  }

  const observer = new ResizeObserver(() => resize())
  observer.observe(canvas)
  resize()

  return { burst, flash, update, draw, resize }
}
