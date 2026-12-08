export function createAudio() {
  const mobile = window.matchMedia('(pointer: coarse)').matches
    || navigator.maxTouchPoints > 0
    || window.matchMedia('(max-width: 820px)').matches
  const phone = { bed: null, shots: new Map(), urls: new Map(), started: false, timerEpoch: -1, timers: [] }
  const engine = {
    ctx: null,
    master: null,
    ambient: null,
    bed: null,
    tone: null,
    muted: false,
    epoch: 0,
    timers: [],
    last: {},
    dead: false,
    mobile,
    level: mobile ? 1.7 : 0.9,
    boost: mobile ? 1.75 : 1,
    needsBed: false,
    queued: null,
  }

  try {
    engine.muted = localStorage.getItem('minsk-muted') === '1'
  } catch {
    engine.muted = false
  }

  function ensure() {
    if (engine.dead || engine.ctx) return
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) {
      engine.dead = true
      return
    }
    const ctx = new Ctx()
    const master = ctx.createGain()
    master.gain.value = engine.muted ? 0 : engine.level
    master.connect(ctx.destination)
    const ambient = ctx.createGain()
    ambient.gain.value = 1
    ambient.connect(master)
    engine.ctx = ctx
    engine.master = master
    engine.ambient = ambient
    ctx.onstatechange = () => wake()
  }

  function prime() {
    const ctx = engine.ctx
    if (!ctx) return
    try {
      const buffer = ctx.createBuffer(1, 8, ctx.sampleRate)
      const src = ctx.createBufferSource()
      src.buffer = buffer
      src.connect(ctx.destination)
      src.start(0)
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      gain.gain.value = 0.0008
      osc.frequency.value = 440
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.03)
    } catch {
      /* the session is already open */
    }
  }

  function wake() {
    const ctx = engine.ctx
    if (!ctx || ctx.state !== 'running' || engine.waking) return
    engine.waking = true
    try {
      if (engine.queued) {
        const job = engine.queued
        engine.queued = null
        play(job.name, job.gain)
      }
    } finally {
      engine.waking = false
    }
  }

  function resume() {
    const ctx = engine.ctx
    if (!ctx || ctx.state === 'running') return
    prime()
    ctx.resume().then(wake).catch(() => {})
  }

  function envGain(t, attack, peak, release) {
    const g = engine.ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + release)
    return g
  }

  function tone(freq, type, attack, release, peak, dest) {
    const t = engine.ctx.currentTime
    const o = engine.ctx.createOscillator()
    const g = envGain(t, attack, peak, release)
    o.type = type
    o.frequency.setValueAtTime(freq, t)
    o.connect(g)
    g.connect(dest || engine.master)
    o.start(t)
    o.stop(t + attack + release + 0.02)
  }

  function noiseBurst(duration, freq, q, peak, dest) {
    const ctx = engine.ctx
    const t = ctx.currentTime
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration))
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let last = 0
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1
      last = last * 0.96 + white * 0.04
      data[i] = white * 0.7 + last * 2
    }
    const src = ctx.createBufferSource()
    src.buffer = buffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = freq
    filter.Q.value = q
    const g = envGain(t, 0.005, peak, Math.max(0.02, duration))
    src.connect(filter)
    filter.connect(g)
    g.connect(dest || engine.master)
    src.start(t)
    src.stop(t + duration + 0.05)
  }

  function play(name, gain = 1) {
    if (engine.dead || engine.muted) return
    if (engine.mobile) {
      if (!phone.started) return
      playPhone(name, gain)
      return
    }
    if (!engine.ctx) return
    if (engine.ctx.state !== 'running') {
      engine.queued = { name, gain }
      resume()
      return
    }
    try {
      playNow(name, gain * engine.boost)
    } catch {
      /* a single envelope must not mute the rest of the page */
    }
  }

  function playNow(name, gain = 1) {
    const now = performance.now()
    const gap = { hoof: 120, engine: 180, bell: 400, horn: 250, notify: 300, neigh: 280, meow: 220, bark: 180, trolley: 260, ring: 160, oy: 200 }[name] || 0
    if (gap && engine.last[name] && now - engine.last[name] < gap) return
    engine.last[name] = now
    const peak = (v) => v * gain

    if (name === 'ui') tone(620, 'sine', 0.005, 0.07, peak(0.08))
    else if (name === 'ink') noiseBurst(0.09, 900, 0.7, peak(0.12))
    else if (name === 'key') {
      noiseBurst(0.03, 1800, 0.8, peak(0.16))
      tone(1800 + Math.random() * 400, 'square', 0.001, 0.02, peak(0.03))
    } else if (name === 'seal') {
      tone(110, 'sine', 0.01, 0.28, peak(0.22))
      noiseBurst(0.12, 240, 0.6, peak(0.2))
    } else if (name === 'stamp') {
      noiseBurst(0.08, 400, 0.5, peak(0.22))
      tone(180, 'triangle', 0.005, 0.12, peak(0.12))
    } else if (name === 'sign') {
      tone(880, 'sine', 0.005, 0.08, peak(0.06))
      tone(1320, 'sine', 0.01, 0.12, peak(0.04))
    } else if (name === 'correct') {
      ;[523, 659, 784, 1046].forEach((f, i) => {
        const t = engine.ctx.currentTime + i * 0.07
        const o = engine.ctx.createOscillator()
        const g = engine.ctx.createGain()
        o.type = 'sine'
        o.frequency.value = f
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(peak(0.09), t + 0.02)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22)
        o.connect(g)
        g.connect(engine.master)
        o.start(t)
        o.stop(t + 0.24)
      })
    } else if (name === 'wrong') {
      tone(220, 'triangle', 0.01, 0.16, peak(0.06))
      setTimeout(() => tone(160, 'triangle', 0.01, 0.2, peak(0.05)), 90)
    } else if (name === 'bonus') {
      tone(784, 'sine', 0.005, 0.09, peak(0.07))
      setTimeout(() => tone(1174, 'sine', 0.005, 0.14, peak(0.06)), 70)
    } else if (name === 'hoof') {
      noiseBurst(0.04, 700, 1.2, peak(0.1))
      setTimeout(() => noiseBurst(0.035, 500, 1, peak(0.08)), 110)
    } else if (name === 'bell') {
      const t = engine.ctx.currentTime
      ;[784, 1176, 1568].forEach((f, i) => {
        const o = engine.ctx.createOscillator()
        const g = engine.ctx.createGain()
        o.type = 'sine'
        o.frequency.setValueAtTime(f, t)
        o.frequency.exponentialRampToValueAtTime(f * 0.72, t + 1.4)
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(peak(0.05 / (i + 1)), t + 0.02)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6)
        o.connect(g)
        g.connect(engine.ambient)
        o.start(t)
        o.stop(t + 1.65)
      })
    } else if (name === 'horn') {
      const t = engine.ctx.currentTime
      ;[349, 440].forEach((f) => {
        const o = engine.ctx.createOscillator()
        const g = engine.ctx.createGain()
        const filter = engine.ctx.createBiquadFilter()
        o.type = 'sawtooth'
        o.frequency.value = f
        filter.type = 'lowpass'
        filter.frequency.value = 1200
        g.gain.setValueAtTime(0.0001, t)
        g.gain.exponentialRampToValueAtTime(peak(0.045), t + 0.03)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38)
        o.connect(filter)
        filter.connect(g)
        g.connect(engine.master)
        o.start(t)
        o.stop(t + 0.4)
      })
    } else if (name === 'engine') noiseBurst(0.18, 180, 0.7, peak(0.05), engine.ambient)
    else if (name === 'notify') {
      tone(1568, 'sine', 0.005, 0.07, peak(0.035), engine.ambient)
      setTimeout(() => tone(1975, 'sine', 0.005, 0.1, peak(0.03), engine.ambient), 90)
    } else if (name === 'neigh') {
      const t = engine.ctx.currentTime
      const o = engine.ctx.createOscillator()
      const g = engine.ctx.createGain()
      const filter = engine.ctx.createBiquadFilter()
      o.type = 'sawtooth'
      o.frequency.setValueAtTime(190, t)
      o.frequency.linearRampToValueAtTime(440, t + 0.16)
      o.frequency.linearRampToValueAtTime(150, t + 0.55)
      filter.type = 'lowpass'
      filter.frequency.value = 900
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(peak(0.07), t + 0.04)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.58)
      o.connect(filter)
      filter.connect(g)
      g.connect(engine.master)
      o.start(t)
      o.stop(t + 0.62)
      noiseBurst(0.12, 480, 0.7, peak(0.04))
    } else if (name === 'meow') {
      const t = engine.ctx.currentTime
      const o = engine.ctx.createOscillator()
      const g = engine.ctx.createGain()
      o.type = 'triangle'
      o.frequency.setValueAtTime(680, t)
      o.frequency.exponentialRampToValueAtTime(1460, t + 0.12)
      o.frequency.exponentialRampToValueAtTime(480, t + 0.4)
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(peak(0.07), t + 0.03)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42)
      o.connect(g)
      g.connect(engine.master)
      o.start(t)
      o.stop(t + 0.45)
    } else if (name === 'bark') {
      noiseBurst(0.07, 420, 0.8, peak(0.15))
      tone(210, 'square', 0.004, 0.05, peak(0.03))
      setTimeout(() => noiseBurst(0.06, 360, 0.8, peak(0.11)), 130)
    } else if (name === 'trolley') {
      tone(880, 'sine', 0.004, 0.22, peak(0.07))
      setTimeout(() => tone(1175, 'sine', 0.004, 0.28, peak(0.06)), 170)
    } else if (name === 'ring') {
      tone(1568, 'sine', 0.002, 0.1, peak(0.055))
      setTimeout(() => tone(1760, 'sine', 0.002, 0.14, peak(0.045)), 110)
    } else if (name === 'oy') {
      const t = engine.ctx.currentTime
      const o = engine.ctx.createOscillator()
      const g = engine.ctx.createGain()
      o.type = 'triangle'
      o.frequency.setValueAtTime(540, t)
      o.frequency.exponentialRampToValueAtTime(170, t + 0.22)
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(peak(0.08), t + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26)
      o.connect(g)
      g.connect(engine.master)
      o.start(t)
      o.stop(t + 0.28)
    } else if (name === 'teleport') {
      const t = engine.ctx.currentTime
      const o = engine.ctx.createOscillator()
      const g = engine.ctx.createGain()
      o.type = 'sine'
      o.frequency.setValueAtTime(140, t)
      o.frequency.exponentialRampToValueAtTime(1800, t + 0.7)
      o.frequency.exponentialRampToValueAtTime(80, t + 1.5)
      g.gain.setValueAtTime(0.0001, t)
      g.gain.exponentialRampToValueAtTime(peak(0.12), t + 0.08)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.55)
      o.connect(g)
      g.connect(engine.master)
      o.start(t)
      o.stop(t + 1.6)
      noiseBurst(0.8, 900, 0.4, peak(0.08))
    }
  }

  function stopBed() {
    engine.timers.forEach((id) => clearInterval(id))
    engine.timers = []
    if (engine.bed) {
      try {
        engine.bed.src.stop()
      } catch {
        /* already stopped */
      }
      engine.bed = null
    }
    if (engine.tone) {
      try {
        engine.tone.osc.stop()
      } catch {
        /* already stopped */
      }
      engine.tone = null
    }
  }

  function startBed(profile) {
    const ctx = engine.ctx
    const len = ctx.sampleRate * 2
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let brown = 0
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1
      brown = (brown + 0.02 * white) / 1.02
      data[i] = brown * 3.2
    }
    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = profile.noise
    filter.Q.value = 0.7
    const gain = ctx.createGain()
    gain.gain.value = profile.noiseGain
    src.connect(filter)
    filter.connect(gain)
    gain.connect(engine.ambient)
    const mid = engine.ctx.createBiquadFilter()
    mid.type = 'bandpass'
    mid.frequency.value = 880
    mid.Q.value = 0.7
    const midGain = engine.ctx.createGain()
    midGain.gain.value = profile.noiseGain * (engine.mobile ? 2.4 : 0.35)
    src.connect(mid)
    mid.connect(midGain)
    midGain.connect(engine.ambient)
    src.start()
    engine.bed = { src, filter, gain }

    if (profile.osc) {
      const osc = ctx.createOscillator()
      const og = ctx.createGain()
      const of = ctx.createBiquadFilter()
      osc.type = profile.osc.type
      osc.frequency.value = profile.osc.freq
      of.type = 'lowpass'
      of.frequency.value = profile.osc.cut
      og.gain.value = profile.osc.gain
      osc.connect(of)
      of.connect(og)
      og.connect(engine.ambient)
      osc.start()
      engine.tone = { osc, gain: og }
    }
  }

  function startEpochBed() {
    if (!engine.ctx || engine.ctx.state !== 'running') {
      engine.needsBed = true
      return
    }
    engine.needsBed = false
    stopBed()
    const profiles = [
      { noise: 480, noiseGain: 0.045, osc: null, every: ['bell', 13000, 0.7] },
      {
        noise: 320,
        noiseGain: 0.04,
        osc: { type: 'sawtooth', freq: 52, cut: 220, gain: 0.012 },
        every: ['horn', 15000, 0.22],
      },
      {
        noise: 980,
        noiseGain: 0.03,
        osc: { type: 'sine', freq: 196, cut: 800, gain: 0.012 },
        every: ['notify', 11000, 0.8],
      },
    ]
    const profile = profiles[engine.epoch] || profiles[0]
    startBed(profile)
    if (profile.osc && engine.epoch === 2) {
      const ctx = engine.ctx
      const osc2 = ctx.createOscillator()
      const g2 = ctx.createGain()
      osc2.type = 'sine'
      osc2.frequency.value = 247
      g2.gain.value = 0.008
      osc2.connect(g2)
      g2.connect(engine.ambient)
      osc2.start()
      const prev = engine.tone
      engine.tone = {
        osc: {
          stop() {
            prev?.osc.stop()
            osc2.stop()
          },
        },
      }
    }
    const [sound, ms, vol] = profile.every
    engine.timers.push(setInterval(() => play(sound, vol), ms))
  }

  const SR = 22050

  function wavUrl(samples) {
    const n = samples.length
    const buffer = new ArrayBuffer(44 + n * 2)
    const view = new DataView(buffer)
    const write = (offset, text) => {
      for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i))
    }
    write(0, 'RIFF')
    view.setUint32(4, 36 + n * 2, true)
    write(8, 'WAVE')
    write(12, 'fmt ')
    view.setUint32(16, 16, true)
    view.setUint16(20, 1, true)
    view.setUint16(22, 1, true)
    view.setUint32(24, SR, true)
    view.setUint32(28, SR * 2, true)
    view.setUint16(32, 2, true)
    view.setUint16(34, 16, true)
    write(36, 'data')
    view.setUint32(40, n * 2, true)
    for (let i = 0; i < n; i++) {
      const s = Math.max(-1, Math.min(1, samples[i]))
      view.setInt16(44 + i * 2, (s < 0 ? s * 0x8000 : s * 0x7fff) | 0, true)
    }
    const bytes = new Uint8Array(buffer)
    let binary = ''
    const chunk = 8192
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk))
    }
    return `data:audio/wav;base64,${btoa(binary)}`
  }

  function clip(key, render) {
    let url = phone.urls.get(key)
    if (!url) {
      url = wavUrl(render())
      phone.urls.set(key, url)
    }
    return url
  }

  function toneSamples(freq, dur, gain, slide = 1) {
    const n = Math.max(1, Math.floor(SR * dur))
    const out = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      const t = i / SR
      const f = freq * (1 + (slide - 1) * (t / dur))
      const attack = Math.min(1, t / 0.012)
      const decay = Math.exp(-3.2 * t / dur)
      out[i] = Math.sin(2 * Math.PI * f * t) * attack * decay * gain
    }
    return out
  }

  function noiseSamples(dur, gain) {
    const n = Math.max(1, Math.floor(SR * dur))
    const out = new Float32Array(n)
    let brown = 0
    for (let i = 0; i < n; i++) {
      brown = brown * 0.94 + (Math.random() * 2 - 1) * 0.06
      out[i] = brown * Math.exp(-6 * i / n) * gain * 0.28
    }
    return out
  }

  function mixAt(parts) {
    const n = parts.reduce((max, part) => Math.max(max, part.at + part.data.length), 1)
    const out = new Float32Array(n)
    for (const part of parts) {
      for (let i = 0; i < part.data.length; i++) out[part.at + i] += part.data[i]
    }
    let peak = 0
    for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(out[i]))
    if (peak > 0.82) {
      const scale = 0.82 / peak
      for (let i = 0; i < n; i++) out[i] *= scale
    }
    return out
  }

  function at(data, when) {
    return { data, at: Math.floor(when * SR) }
  }

  function renderClip(name) {
    if (name === 'ui') return toneSamples(880, 0.09, 0.34)
    if (name === 'ink') return noiseSamples(0.1, 0.7)
    if (name === 'key') return noiseSamples(0.04, 0.85)
    if (name === 'seal') return mixAt([at(toneSamples(140, 0.28, 0.7), 0), at(noiseSamples(0.12, 0.55), 0)])
    if (name === 'stamp') return mixAt([at(noiseSamples(0.09, 0.8), 0), at(toneSamples(180, 0.12, 0.45), 0)])
    if (name === 'sign') return mixAt([at(toneSamples(880, 0.1, 0.45), 0), at(toneSamples(1320, 0.14, 0.4), 0.04)])
    if (name === 'correct') return mixAt([523, 659, 784, 1046].map((freq, i) => at(toneSamples(freq, 0.18, 0.55), i * 0.07)))
    if (name === 'wrong') return mixAt([at(toneSamples(220, 0.16, 0.55), 0), at(toneSamples(150, 0.22, 0.5), 0.09)])
    if (name === 'bonus') return mixAt([at(toneSamples(784, 0.1, 0.55), 0), at(toneSamples(1174, 0.16, 0.5), 0.07)])
    if (name === 'hoof') return mixAt([at(toneSamples(170, 0.05, 0.22), 0), at(toneSamples(120, 0.05, 0.16), 0.12)])
    if (name === 'bell') return mixAt([784, 1176, 1568].map((freq, i) => at(toneSamples(freq, 0.7, 0.28 / (i + 1)), 0)))
    if (name === 'horn') return mixAt([at(toneSamples(349, 0.36, 0.4), 0), at(toneSamples(440, 0.36, 0.35), 0)])
    if (name === 'engine') return toneSamples(96, 0.16, 0.12)
    if (name === 'notify') return mixAt([at(toneSamples(1568, 0.08, 0.4), 0), at(toneSamples(1975, 0.12, 0.35), 0.09)])
    if (name === 'neigh') return toneSamples(190, 0.55, 0.55, 2.2)
    if (name === 'meow') return toneSamples(700, 0.4, 0.55, 0.7)
    if (name === 'bark') return mixAt([at(noiseSamples(0.08, 0.8), 0), at(noiseSamples(0.07, 0.65), 0.13)])
    if (name === 'trolley') return mixAt([at(toneSamples(880, 0.24, 0.5), 0), at(toneSamples(1175, 0.3, 0.4), 0.16)])
    if (name === 'ring') return mixAt([at(toneSamples(1568, 0.12, 0.45), 0), at(toneSamples(1760, 0.16, 0.4), 0.1)])
    if (name === 'oy') return toneSamples(540, 0.26, 0.6, 0.35)
    if (name === 'teleport') return toneSamples(160, 1.3, 0.55, 8)
    return toneSamples(660, 0.08, 0.5)
  }

  const AMBIENCE = ['ambience-1885.mp3', 'ambience-1965.mp3', 'ambience-2026.mp3']
  const CAVE_FILE = 'ambience-cave.mp3'
  const amb = { el: null, epoch: -1, on: false, cave: false }

  function ambienceSrc() {
    const file = amb.cave ? CAVE_FILE : AMBIENCE[engine.epoch] || AMBIENCE[0]
    return `${import.meta.env.BASE_URL}assets/${file}`
  }

  function ensureAmb() {
    if (amb.el) return amb.el
    const el = new Audio()
    el.loop = true
    el.preload = 'auto'
    el.volume = 1
    el.setAttribute('playsinline', '')
    el.setAttribute('webkit-playsinline', 'true')
    el.setAttribute('aria-hidden', 'true')
    el.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0;pointer-events:none'
    document.body.appendChild(el)
    amb.el = el
    return el
  }

  function syncAmbience(forcePlay) {
    const el = ensureAmb()
    const key = amb.cave ? 'cave' : engine.epoch
    if (amb.epoch !== key) {
      amb.epoch = key
      el.src = ambienceSrc()
      el.load()
    }
    if (forcePlay && !engine.muted) el.play().catch(() => {})
  }

  const SOVIET_EVERY = 20000
  const soviet = { el: null, timer: 0 }

  function sovietOn() {
    return amb.on && !engine.muted && !amb.cave && engine.epoch === 1
  }

  function ensureSoviet() {
    if (soviet.el) return soviet.el
    const el = new Audio(`${import.meta.env.BASE_URL}assets/soviet-1965.mp3`)
    el.preload = 'auto'
    el.loop = false
    el.volume = 1
    el.setAttribute('playsinline', '')
    el.setAttribute('webkit-playsinline', 'true')
    el.setAttribute('aria-hidden', 'true')
    el.style.cssText = 'position:absolute;width:1px;height:1px;opacity:0;pointer-events:none'
    document.body.appendChild(el)
    soviet.el = el
    return el
  }

  function stopSoviet() {
    if (soviet.timer) {
      window.clearInterval(soviet.timer)
      soviet.timer = 0
    }
    if (!soviet.el) return
    soviet.el.pause()
    try { soviet.el.currentTime = 0 } catch { /* not seekable yet */ }
  }

  function playSoviet() {
    if (!sovietOn()) return
    const el = ensureSoviet()
    try { el.currentTime = 0 } catch { /* not seekable yet */ }
    el.volume = 1
    el.play().catch(() => {})
  }

  function syncSoviet() {
    if (!sovietOn()) {
      stopSoviet()
      return
    }
    if (soviet.timer) return
    playSoviet()
    soviet.timer = window.setInterval(playSoviet, SOVIET_EVERY)
  }

  function armSoviet() {
    const el = ensureSoviet()
    if (el.dataset.armed === '1') return
    el.dataset.armed = '1'
    const run = el.play()
    const release = () => {
      if (sovietOn()) return
      el.pause()
      try { el.currentTime = 0 } catch { /* not seekable yet */ }
    }
    if (run && typeof run.then === 'function') run.then(release, () => {})
    else release()
  }

  function playPhone(name) {
    const now = performance.now()
    const gap = { hoof: 900, engine: 2200, bell: 400, horn: 250, notify: 300, neigh: 280, meow: 220, bark: 180, trolley: 260, ring: 160, oy: 200 }[name] || 90
    if (engine.last[name] && now - engine.last[name] < gap) return
    engine.last[name] = now
    let el = phone.shots.get(name)
    if (!el) {
      el = new Audio(clip(name, () => renderClip(name)))
      el.preload = 'auto'
      el.setAttribute('playsinline', '')
      phone.shots.set(name, el)
    }
    try { el.currentTime = 0 } catch { /* not seekable yet */ }
    el.volume = 0.55
    el.play().catch(() => {})
  }

  syncAmbience(false)

  return {
    get muted() {
      return engine.muted
    },
    get started() {
      return !!engine.ctx || phone.started
    },
    unlock() {
      if (engine.mobile) phone.started = true
      else {
        const first = !engine.ctx
        ensure()
        if (first && !engine.muted && !engine.queued) engine.queued = { name: 'ui', gain: 1.3 }
        resume()
        if (engine.ctx?.state === 'running') wake()
      }
      amb.on = true
      syncAmbience(true)
      armSoviet()
      syncSoviet()
    },
    toggleMute() {
      engine.muted = !engine.muted
      try {
        localStorage.setItem('minsk-muted', engine.muted ? '1' : '0')
      } catch {
        /* ignore */
      }
      if (engine.master && engine.ctx) {
        const t = engine.ctx.currentTime
        engine.master.gain.cancelScheduledValues(t)
        engine.master.gain.setValueAtTime(engine.master.gain.value, t)
        engine.master.gain.linearRampToValueAtTime(engine.muted ? 0 : engine.level, t + 0.05)
      }
      if (amb.el) {
        if (engine.muted) amb.el.pause()
        else if (amb.on) amb.el.play().catch(() => {})
      }
      syncSoviet()
      return engine.muted
    },
    setEpoch(index) {
      engine.epoch = index
      amb.cave = false
      if (amb.el) syncAmbience(amb.on)
      syncSoviet()
    },
    playCave() {
      amb.cave = true
      amb.on = true
      syncAmbience(true)
      syncSoviet()
    },
    play,
  }
}
