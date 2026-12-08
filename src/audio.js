export function createAudio() {
  const mobile = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0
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
    let ctx
    try {
      ctx = new Ctx({ latencyHint: 'interactive' })
    } catch {
      ctx = new Ctx()
    }
    const master = ctx.createGain()
    master.gain.value = engine.muted ? 0 : engine.level
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -16
    comp.knee.value = 18
    comp.ratio.value = 2.4
    comp.attack.value = 0.003
    comp.release.value = 0.18
    master.connect(comp)
    comp.connect(ctx.destination)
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
      if (engine.needsBed || !engine.bed) startEpochBed()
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
    if (engine.dead || engine.muted || !engine.ctx) return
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

  return {
    get muted() {
      return engine.muted
    },
    get started() {
      return !!engine.ctx
    },
    unlock() {
      const first = !engine.ctx
      ensure()
      if (first && !engine.muted && !engine.queued) engine.queued = { name: 'ui', gain: 1.3 }
      resume()
      if (engine.ctx?.state === 'running') wake()
    },
    toggleMute() {
      engine.muted = !engine.muted
      try {
        localStorage.setItem('minsk-muted', engine.muted ? '1' : '0')
      } catch {
        /* ignore */
      }
      if (engine.master) {
        const t = engine.ctx.currentTime
        engine.master.gain.cancelScheduledValues(t)
        engine.master.gain.setValueAtTime(engine.master.gain.value, t)
        engine.master.gain.linearRampToValueAtTime(engine.muted ? 0 : engine.level, t + 0.05)
      }
      return engine.muted
    },
    setEpoch(index) {
      engine.epoch = index
      if (engine.ctx) startEpochBed()
    },
    play,
  }
}
