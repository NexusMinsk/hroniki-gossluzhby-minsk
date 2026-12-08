import { EPOCH_LAYOUT, STREET, drawEpoch1965, drawEpoch2026 } from './minskSkyline.js'

const LINES = [
  ['Куда прешь, барин!', 'Извозчик!', 'Свежо сегодня.', 'Гербовая подорожала.', 'Посторонись!', 'Колокол бьёт.', 'Зонтик держи!'],
  ['Очередь в гастроном.', 'Свежая газета!', 'Пионер, галстук!', 'Троллейбус ждёт.', 'Авоська порвалась.', 'На Кирова прямо.', 'Гражданин, билет!'],
  ['Немига стоит.', 'Самокат, берегись!', 'Кофе остыл.', 'Корги, ко мне!', 'Мост на остров открыт.', 'Жёлтый МАЗ, садись.', 'В библиотеку наверх.'],
]

const TALKER = [
  { coat: '#1e4658', pants: '#16313d', hat: 'helm', hatColor: '#1a3038', skin: '#e8b892', extra: 'badge' },
  { coat: '#8d2e2e', pants: '#3e342c', hat: 'flatcap', hatColor: '#3a2e24', skin: '#d9a67e', extra: 'avoska' },
  { coat: '#1e3f66', pants: '#d7efe8', hat: null, skin: '#f0c29a', dress: true, extra: null },
]

const TALKER_ID = ['guard', 'boris', 'katya']

const LOOKS = [
  [
    { coat: '#2c3348', pants: '#1c2230', hat: 'top', hatColor: '#161616', skin: '#f0c29a', extra: null },
    { coat: '#7a3e52', pants: '#6a3144', hat: 'bonnet', hatColor: '#f3e6c4', skin: '#f3c7a6', dress: true, extra: 'parasol' },
    { coat: '#1e4658', pants: '#16313d', hat: 'helm', hatColor: '#1a3038', skin: '#e8b892', extra: 'badge' },
    { coat: '#5a4638', pants: '#3a2e26', hat: 'bowler', hatColor: '#241e1a', skin: '#e7b48c', extra: null },
  ],
  [
    { coat: '#5c564c', pants: '#3e3a34', hat: 'fedora', hatColor: '#322c26', skin: '#e8b892', extra: null },
    { coat: '#8a4b3c', pants: '#6e3c32', hat: 'beret', hatColor: '#6e2e2e', skin: '#f0c29a', dress: true, extra: null },
    { coat: '#f4f1ea', pants: '#2a3864', hat: 'cap', hatColor: '#d7b15a', skin: '#f3c7a6', extra: 'pioneer' },
    { coat: '#3f4a3c', pants: '#2a3128', hat: 'flatcap', hatColor: '#4a4036', skin: '#d9a67e', extra: 'avoska' },
  ],
  [
    { coat: '#243044', pants: '#1b212b', hat: null, skin: '#e8b892', extra: 'phone' },
    { coat: '#8d5b45', pants: '#2c2c2c', hat: null, skin: '#f0c29a', extra: 'coffee' },
    { coat: '#1f4d4a', pants: '#24302e', hat: null, skin: '#f3c7a6', extra: null },
    { coat: '#d2583c', pants: '#2e3a4e', hat: 'cap', hatColor: '#243044', skin: '#e7b48c', extra: 'backpack' },
  ],
]

const ROAD = [
  ['carriage', 'carriage', 'carriage'],
  ['pobeda', 'volga', 'trolley'],
  ['car', 'ebus', 'car'],
]

const CAR_COLORS = ['#d0453a', '#2f6f8f', '#e6e1d6', '#3d4a3a', '#1d1f24', '#c4553a']

function rand(a, b) {
  return a + Math.random() * (b - a)
}
function pick(arr) {
  return arr[(Math.random() * arr.length) | 0]
}
function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v))
}

function roundPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}

export function createCityScene(canvas, hooks = {}) {
  const ctx = canvas.getContext('2d')
  let epoch = 0
  let w = 320
  let h = 200
  let scale = 1
  let time = 0
  let caveOn = false
  let gagIn = rand(10, 15)
  let animalIn = rand(4, 8)
  let birdIn = rand(3, 6)
  let hoofIn = 0
  let paused = false
  const people = []
  const vehicles = []
  const animals = []
  const birds = []
  const props = []
  const dust = []
  const bgs = [null, null, null]
  const bgOk = [false, false, false]
  const stars = Array.from({ length: 36 }, () => ({
    x: Math.random(),
    y: Math.random() * 0.42,
    r: Math.random() * 1.3 + 0.3,
    tw: Math.random() * Math.PI * 2,
  }))
  const clouds = Array.from({ length: 5 }, (_, i) => ({
    x: Math.random(),
    y: 0.08 + Math.random() * 0.18,
    s: 0.7 + Math.random() * 0.8,
    v: 0.004 + i * 0.001,
  }))
  let light = { phase: 'green', t: 0, step: 0 }
  const lightCycle = [
    ['green', 4.4],
    ['yellow', 0.7],
    ['red', 3.6],
    ['yellow', 0.7],
  ]
  let cobble = null
  let asphalt = null
  let videoOn = false
  let look = { x: 0, y: 0 }
  let lookTarget = { x: 0, y: 0 }
  let ambientCool = 0
  let lightCool = 0
  let lineIn = rand(3, 5)
  let signalBoxes = []
  let lightNote = null

  function layout() {
    scale = h / 400
    const s = scale
    if (epoch === 1 || epoch === 2) {
      const ratio = EPOCH_LAYOUT[epoch]
      return {
        s,
        base: h * ratio.base,
        sideY: h * ratio.sideY,
        roadY: h * ratio.roadY,
        riverTop: ratio.riverTop == null ? null : h * ratio.riverTop,
        riverH: h * ratio.riverH,
      }
    }
    return { s, base: h * 0.6, sideY: h * 0.76, roadY: h * 0.9, riverTop: null, riverH: 0 }
  }

  function resize() {
    const rect = canvas.getBoundingClientRect()
    if (rect.width < 40 || rect.height < 40) return
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const nextW = rect.width
    const nextH = rect.height
    const jumped = people.length === 0 || Math.abs(nextW - w) > 80 || Math.abs(nextH - h) > 60
    w = nextW
    h = nextH
    const bw = Math.round(w * dpr)
    const bh = Math.round(h * dpr)
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw
      canvas.height = bh
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    if (jumped) populate()
  }

  function tryBg(index) {
    if (bgOk[index]) return
    const img = new Image()
    img.onload = () => {
      if (img.naturalWidth > 0) {
        bgs[index] = img
        bgOk[index] = true
      }
    }
    img.onerror = () => {
      bgs[index] = null
    }
    img.src = `/assets/bg_epoch_${index + 1}.png`
  }

  function nextGagWait() {
    return epoch === 0 ? rand(10, 15) : rand(8, 12)
  }

  let scooterArm = 0.45

  function setEpoch(index) {
    caveOn = false
    epoch = index
    if (index === 0) tryBg(0)
    light = { phase: 'green', t: 0, step: 0 }
    gagIn = nextGagWait()
    if (index === 2) scooterArm = 0.45
    lightNote = null
    if (w > 40) populate()
  }

  function setVideo(on) {
    const next = !!on
    if (next === videoOn) return
    videoOn = next
    if (epoch === 0 && w > 40) populate()
  }

  function setLook(x, y) {
    lookTarget.x = clamp(x, -1, 1)
    lookTarget.y = clamp(y, -1, 1)
  }

  function setPaused(v) {
    paused = v
  }

  function setCave(on) {
    caveOn = !!on
  }

  function makePerson(atEdge) {
    const { s, sideY } = layout()
    const look = { ...pick(LOOKS[epoch]) }
    const dir = Math.random() < 0.5 ? 1 : -1
    const depth = rand(0.88, 1.08)
    return {
      kind: 'person',
      look,
      dir,
      depth,
      x: atEdge ? (dir > 0 ? -30 * s : w + 30 * s) : rand(20, w - 20),
      y: sideY + (1 - depth) * 8 * s,
      cruise: rand(26, 46) * s * depth,
      speed: 0,
      phase: rand(0, Math.PI * 2),
      state: 'walk',
      stateT: 0,
      slide: 0,
      hop: 0,
      hatless: false,
      bonused: false,
      bubble: null,
      box: null,
    }
  }

  function makeVehicle(atEdge, kind) {
    const { s, roadY } = layout()
    const dir = Math.random() < 0.55 ? 1 : -1
    const lane = dir > 0 ? 0 : 1
    const chosen = kind || pick(ROAD[epoch])
    const cruise =
      (chosen === 'trolley' || chosen === 'ebus' ? rand(38, 55) : chosen === 'carriage' ? rand(32, 48) : rand(55, 88)) * s
    let color = pick(CAR_COLORS)
    if (chosen === 'pobeda') color = Math.random() < 0.5 ? '#2d4a34' : '#e4d5b4'
    if (chosen === 'volga') color = Math.random() < 0.5 ? '#1b1d22' : '#c9c4b4'
    if (chosen === 'ebus') color = '#f0c31a'
    return {
      kind: 'vehicle',
      model: chosen,
      dir,
      lane,
      x: atEdge ? (dir > 0 ? -80 * s : w + 80 * s) : rand(0, w),
      y: roadY + lane * 16 * s,
      cruise,
      speed: cruise,
      speedTarget: cruise,
      phase: rand(0, 10),
      hop: 0,
      brake: false,
      color,
      bubble: null,
      cool: 0,
      box: null,
    }
  }

  function makeCatamaran(atEdge) {
    const { s } = layout()
    const L = layout()
    const dir = Math.random() < 0.5 ? 1 : -1
    return {
      kind: 'vehicle',
      model: 'catamaran',
      dir,
      lane: 2,
      x: atEdge ? (dir > 0 ? -40 : w + 40) : rand(w * 0.15, w * 0.8),
      y: L.riverTop + L.riverH * 0.62,
      cruise: rand(16, 26) * s,
      speed: rand(16, 26) * s,
      speedTarget: rand(16, 26) * s,
      phase: 0,
      hop: 0,
      brake: false,
      color: '#f4f7f2',
      bubble: null,
      cool: 0,
      box: null,
    }
  }

  function makeAnimal(species, x, dir, speed) {
    const { s, sideY } = layout()
    return {
      kind: 'animal',
      species,
      dir: dir || (Math.random() < 0.5 ? 1 : -1),
      x: x ?? -20,
      y: sideY + 4 * s,
      baseY: sideY + 4 * s,
      vy: 0,
      speed: speed || rand(40, 70) * s,
      phase: rand(0, 6),
      color: species === 'cat' ? pick(['#d07a32', '#8a8d93', '#2b2b2b', '#f2efe6']) : pick(['#8a5a32', '#d9c39a', '#4a3a2a']),
      bubble: null,
      cool: 0,
      box: null,
      flee: species === 'cat' && speed > 80,
    }
  }

  function makeDuck() {
    const L = layout()
    const dir = Math.random() < 0.5 ? 1 : -1
    return {
      kind: 'animal',
      species: 'duck',
      dir,
      x: rand(0, w),
      y: L.riverTop + rand(8, L.riverH - 8),
      baseY: 0,
      vy: 0,
      speed: rand(12, 24) * L.s,
      phase: rand(0, 5),
      color: pick(['#6a8f3a', '#c4a15a']),
      bubble: null,
      cool: 0,
      box: null,
    }
  }

  function crowdSize() {
    if (videoOn && epoch === 0) return w < 720 ? 2 : 3
    return w < 720 ? 4 : 6
  }

  function populate() {
    people.length = 0
    vehicles.length = 0
    animals.length = 0
    birds.length = 0
    props.length = 0
    dust.length = 0
    const crowd = crowdSize()
    for (let i = 0; i < crowd; i++) {
      const p = makePerson(false)
      p.x = (w / (crowd + 1)) * (i + 1)
      p.dir = i % 2 === 0 ? 1 : -1
      p.speed = p.cruise
      people.push(p)
    }
    const talker = makePerson(false)
    talker.talker = true
    talker.talkId = TALKER_ID[epoch]
    talker.look = { ...TALKER[epoch] }
    talker.x = w * 0.34
    talker.dir = 1
    talker.cruise *= 0.62
    talker.speed = talker.cruise
    talker.depth = 1.05
    people.push(talker)
    const lineup = ROAD[epoch]
    lineup.forEach((model, i) => {
      const v = makeVehicle(false, model)
      v.x = (w / (lineup.length + 1)) * (i + 1)
      v.dir = i % 2 === 0 ? 1 : -1
      v.lane = v.dir > 0 ? 0 : 1
      v.y = layout().roadY + v.lane * 16 * scale
      vehicles.push(v)
    })
    if (epoch === 2) {
      vehicles.push(makeCatamaran(false))
      for (let i = 0; i < 3; i++) animals.push(makeDuck())
    }
    spawnBirds()
  }

  function edgeClear(dir, lane) {
    return !vehicles.some((v) => v.dir === dir && v.lane === lane && (dir > 0 ? v.x < 90 * scale : v.x > w - 90 * scale))
  }

  function spawnPerson() {
    const dir = Math.random() < 0.5 ? 1 : -1
    const blocked = people.some((p) => p.dir === dir && (dir > 0 ? p.x < 24 : p.x > w - 24))
    if (blocked) return
    const p = makePerson(true)
    p.dir = dir
    p.x = dir > 0 ? -28 * scale : w + 28 * scale
    p.speed = p.cruise
    people.push(p)
  }

  function spawnRoad() {
    const dir = Math.random() < 0.5 ? 1 : -1
    const lane = dir > 0 ? 0 : 1
    if (!edgeClear(dir, lane)) return
    const v = makeVehicle(true)
    v.dir = dir
    v.lane = lane
    v.x = dir > 0 ? -90 * scale : w + 90 * scale
    v.y = layout().roadY + lane * 16 * scale
    vehicles.push(v)
  }

  function spawnWalkerAnimal() {
    const species = Math.random() < 0.55 ? 'cat' : 'dog'
    const dir = Math.random() < 0.5 ? 1 : -1
    const a = makeAnimal(species, dir > 0 ? -20 : w + 20, dir, rand(36, 64) * scale)
    animals.push(a)
  }

  function spawnBirds() {
    const n = 3 + ((Math.random() * 3) | 0)
    const y = rand(h * 0.08, h * 0.28)
    const dir = Math.random() < 0.5 ? 1 : -1
    const x0 = dir > 0 ? -20 : w + 20
    for (let i = 0; i < n; i++) {
      birds.push({
        x: x0 - dir * i * rand(14, 26),
        y: y + rand(-10, 10),
        dir,
        speed: rand(46, 78) * scale,
        phase: rand(0, 6),
        hop: 0,
        cool: 0,
        gone: false,
        box: null,
      })
    }
  }

  function puff(x, y) {
    for (let i = 0; i < 8; i++) {
      dust.push({
        x,
        y,
        vx: rand(-30, 30) * scale,
        vy: rand(-50, -10) * scale,
        life: rand(0.35, 0.7),
        r: rand(3, 7) * scale,
      })
    }
  }

  function say(entity, text, t = 1.3) {
    entity.bubble = { text, t }
  }

  function gagBusy() {
    return people.some((p) => ['spill', 'gather', 'chase', 'ride', 'tangle', 'scroll', 'bonk'].includes(p.state))
  }

  function walkerOr(look) {
    const found = people.find((p) => p.state === 'walk' && !p.talker && (!look || p.look.extra === look.extra))
    if (found && look) found.look = { ...look }
    if (found) return found
    const made = makePerson(false)
    made.look = { ...(look || pick(LOOKS[epoch])) }
    made.x = rand(w * 0.28, w * 0.7)
    made.y = layout().sideY
    made.speed = made.cruise
    people.push(made)
    return made
  }

  function gagOranges() {
    const p = walkerOr({ coat: '#3f4a3c', pants: '#2a3128', hat: 'flatcap', hatColor: '#4a4036', skin: '#d9a67e', extra: 'avoska' })
    if (p.talker) return
    p.state = 'spill'
    p.stateT = 0
    p.speed = 0
    p.bonused = false
    p.oranges = Array.from({ length: 7 }, () => ({
      x: p.x + rand(-8, 8),
      y: p.y - 36 * scale,
      vx: rand(-180, 180) * scale,
      vy: rand(-90, -20) * scale,
      got: false,
    }))
    say(p, 'Апельсины!')
  }

  function gagPaper() {
    const p = walkerOr({ coat: '#5c564c', pants: '#3e3a34', hat: 'fedora', hatColor: '#322c26', skin: '#e8b892', extra: null })
    const paper = {
      kind: 'gazette',
      x: p.x,
      y: p.y - 46 * scale,
      vx: rand(150, 230) * scale * (Math.random() < 0.5 ? -1 : 1),
      vy: -rand(70, 120) * scale,
      rot: 0,
      life: 6.5,
      color: '#f7f4ea',
    }
    props.push(paper)
    p.state = 'chase'
    p.stateT = 0
    p.goal = paper
    p.bonused = false
    p.speed = p.cruise * 1.7
    say(p, 'Газета!')
  }

  function gagDogPigeon() {
    const dir = Math.random() < 0.5 ? 1 : -1
    const x = dir > 0 ? 20 : w - 20
    birds.push({
      x,
      y: layout().sideY - 34 * scale,
      dir,
      speed: rand(78, 100) * scale,
      phase: rand(0, 4),
      hop: 0,
      cool: 0,
      low: true,
      box: null,
    })
    const dog = makeAnimal('dog', x - dir * 48 * scale, dir, 108 * scale)
    dog.chase = true
    animals.push(dog)
    const pioneers = people.filter((p) => p.state === 'walk' && !p.talker).slice(0, 2)
    for (const p of pioneers) {
      p.look = { coat: '#f4f1ea', pants: '#2a3864', hat: 'cap', hatColor: '#d7b15a', skin: '#f3c7a6', extra: 'pioneer' }
      say(p, 'Голубь!')
    }
  }

  let scooterKnocks = Math.random() < 0.5

  function gagScooter() {
    const knocks = scooterKnocks
    scooterKnocks = !scooterKnocks
    const p = makePerson(true)
    p.look = { coat: '#f2c14e', pants: '#243044', hat: 'cap', hatColor: '#243044', skin: '#f0c29a', extra: 'scooter' }
    p.dir = 1
    p.x = -36 * scale
    p.y = layout().sideY
    p.state = 'ride'
    p.rideKind = knocks ? 'granny' : 'fall'
    p.cruise = 92 * scale
    p.speed = p.cruise
    p.bumpX = knocks ? w * 0.62 : w * STREET.bump
    p.bonused = false
    people.push(p)
    if (!knocks) return
    const granny = makePerson(false)
    granny.look = {
      coat: '#7a3d48',
      pants: '#4a3030',
      hat: 'kerchief',
      hatColor: '#c4494a',
      skin: '#e8c2a4',
      dress: true,
      extra: null,
    }
    granny.dir = -1
    granny.x = p.bumpX
    granny.y = layout().sideY
    granny.cruise = 18 * scale
    granny.speed = granny.cruise
    granny.cry = 'Ой, самокат!'
    granny.bonused = false
    p.target = granny
    people.push(granny)
  }

  function gagCorgi() {
    const p = makePerson(false)
    p.look = { coat: '#f7f1ea', pants: '#c4556a', hat: null, skin: '#f3c7a6', dress: true, extra: 'coffee' }
    p.x = rand(w * 0.32, w * 0.62)
    p.y = layout().sideY
    p.state = 'tangle'
    p.stateT = 0
    p.speed = 0
    p.bonused = false
    people.push(p)
    for (let i = 0; i < 2; i++) {
      const dog = makeAnimal('corgi', p.x, 1, 0)
      dog.color = i ? '#e08a3c' : '#d9782f'
      dog.host = p
      dog.orbit = i * Math.PI
      dog.baseY = layout().sideY
      animals.push(dog)
    }
    say(p, 'Поводок!')
  }

  function gagPhone() {
    const p = makePerson(true)
    p.look = { coat: '#243044', pants: '#1b212b', hat: null, skin: '#e8b892', extra: 'phone' }
    p.dir = 1
    p.x = w * STREET.lamp - w * 0.16
    p.y = layout().sideY
    p.state = 'scroll'
    p.lamp = w * STREET.lamp
    p.speed = p.cruise
    p.bonused = false
    people.push(p)
    say(p, 'Секунду...')
  }

  function triggerGag(force) {
    if (epoch > 0) {
      if (force == null && gagBusy()) return
      const gags = epoch === 1 ? [gagOranges, gagPaper, gagDogPigeon] : [gagScooter, gagCorgi, gagPhone]
      const index = typeof force === 'number' ? force % 3 : (Math.random() * 3) | 0
      gags[index]()
      return
    }
    const roll = Math.random()
    const walkers = people.filter((p) => p.state === 'walk' && !p.talker)
    if (roll < 0.45 && walkers.length) {
      const p = pick(walkers)
      p.state = 'fall'
      p.stateT = 0
      p.slide = p.dir * rand(50, 90) * scale
      p.bonused = false
      p.speed = 0
      return
    }
    if (roll < 0.72) {
      const dir = Math.random() < 0.5 ? 1 : -1
      const x = dir > 0 ? 30 : w - 30
      const cat = makeAnimal('cat', x, dir, 100 * scale)
      cat.flee = true
      const dog = makeAnimal('dog', x - dir * 46 * scale, dir, 118 * scale)
      dog.chase = true
      animals.push(cat, dog)
      return
    }
    if (walkers.length) {
      const p = pick(walkers)
      const kind = p.look.hat && !p.hatless && Math.random() < 0.6 ? 'hat' : 'paper'
      if (kind === 'hat') p.hatless = true
      props.push({
        kind,
        x: p.x,
        y: p.y - 58 * scale,
        vx: rand(70, 130) * scale * (Math.random() < 0.5 ? 1 : -1),
        vy: -rand(30, 70) * scale,
        rot: 0,
        life: 3.2,
        color: kind === 'hat' ? p.look.hatColor || '#222' : '#f7f3e8',
        hat: p.look.hat || 'bowler',
      })
      say(p, kind === 'hat' ? 'Шляпа!' : 'Газета!')
      p.state = 'react'
      p.stateT = 0
      p.speed = 0
    }
  }

  function fallAngle(p) {
    if (p.state === 'fall') return clamp(p.stateT / 0.42, 0, 1) * 1.15
    if (p.state === 'down') return 1.15
    if (p.state === 'getup') return (1 - clamp(p.stateT / 0.42, 0, 1)) * 1.15
    return 0
  }

  function updateLight(dt) {
    if (epoch === 0) return
    light.t += dt
    const span = lightCycle[light.step][1]
    if (light.t >= span) {
      light.t = 0
      light.step = (light.step + 1) % lightCycle.length
      light.phase = lightCycle[light.step][0]
    }
  }

  function updateOranges(dt) {
    const floor = layout().sideY
    for (const p of people) {
      if (!p.oranges) continue
      for (const orange of p.oranges) {
        if (orange.got) continue
        orange.vy += 520 * scale * dt
        orange.x += orange.vx * dt
        orange.y += orange.vy * dt
        if (orange.y > floor) {
          orange.y = floor
          orange.vy *= -0.28
          orange.vx *= 0.86
        }
        if (orange.x < 10 || orange.x > w - 10) {
          orange.vx *= -0.7
          orange.x = clamp(orange.x, 10, w - 10)
        }
      }
    }
  }

  function updatePeople(dt) {
    for (const p of people) {
      const stepping = p.state === 'walk' || p.state === 'chase' || p.state === 'gather' || p.state === 'ride' || p.state === 'scroll'
      p.phase += dt * (stepping ? 8 : 2)
      p.stateT += dt
      if (p.bubble) {
        p.bubble.t -= dt
        if (p.bubble.t <= 0) p.bubble = null
      }
      if (p.hop > 0) p.hop -= dt
      if (p.state === 'walk') {
        p.speed = p.cruise
        if (p.talker) {
          if (p.x < 48) p.dir = 1
          if (p.x > w - 48) p.dir = -1
        }
        p.x += p.dir * p.speed * dt
      } else if (p.state === 'spill') {
        if (p.stateT > 0.45) {
          p.state = 'gather'
          p.stateT = 0
        }
      } else if (p.state === 'gather') {
        const loose = (p.oranges || []).filter((orange) => !orange.got)
        if (!loose.length || p.stateT > 8) {
          for (const orange of p.oranges || []) orange.got = true
          p.state = 'walk'
          p.oranges = null
          say(p, 'Собрал!')
        } else {
          const target = loose.reduce((best, orange) => (Math.abs(orange.x - p.x) < Math.abs(best.x - p.x) ? orange : best))
          p.dir = target.x >= p.x ? 1 : -1
          p.speed = p.cruise * 1.7
          p.x += p.dir * p.speed * dt
          if (p.stateT > 0.7 && Math.abs(target.x - p.x) < 18 * scale) {
            target.got = true
            say(p, 'Мой!')
          }
        }
      } else if (p.state === 'chase') {
        const goal = p.goal
        if (!goal || goal.life <= 0) {
          p.state = 'walk'
          p.goal = null
        } else {
          p.dir = goal.x >= p.x ? 1 : -1
          p.speed = p.cruise * 1.8
          p.x += p.dir * p.speed * dt
          if (p.stateT > 1.1 && Math.abs(goal.x - p.x) < 22 * scale) {
            goal.life = 0
            p.goal = null
            p.state = 'react'
            p.stateT = 0
            say(p, 'Поймал!')
          }
        }
      } else if (p.state === 'ride') {
        p.speed = p.cruise * 1.25
        p.x += p.dir * p.speed * dt
        const granny = p.rideKind === 'granny' ? p.target : null
        if (granny && granny.state === 'walk') {
          const gap = (granny.x - p.x) * p.dir
          if (gap < 18 * scale) {
            granny.state = 'fall'
            granny.stateT = 0
            granny.slide = p.dir * 78 * scale
            granny.speed = 0
            granny.bonused = false
            say(granny, 'Ой!')
            say(p, 'Бабуля!')
            p.hop = 0.28
            p.rideKind = 'past'
            puff(granny.x, granny.y - 8 * scale)
          }
        } else if (p.rideKind === 'fall') {
          const reached = p.dir > 0 ? p.x >= p.bumpX : p.x <= p.bumpX
          if (reached) {
            p.state = 'fall'
            p.stateT = 0
            p.slide = p.dir * 84 * scale
            p.speed = 0
            p.bonused = false
            props.push({
              kind: 'scooter',
              x: p.x + p.dir * 18 * scale,
              y: p.y - 12 * scale,
              vx: p.dir * 120 * scale,
              vy: -70 * scale,
              rot: 0,
              life: 2.8,
              color: '#f2c14e',
            })
            p.look = { ...p.look, extra: null }
            say(p, 'Ой!')
          }
        }
      } else if (p.state === 'scroll') {
        p.speed = p.cruise * 0.9
        p.x += p.dir * p.speed * dt
        if (p.dir > 0 && p.x >= p.lamp - 8 * scale) {
          p.state = 'bonk'
          p.stateT = 0
          p.dir = -1
          p.slide = -110 * scale
          p.speed = 0
          p.bonused = false
          say(p, 'Ай, столб!')
          puff(p.lamp, p.y - 28 * scale)
        }
      } else if (p.state === 'bonk') {
        p.x += p.slide * dt
        p.slide *= Math.pow(0.05, dt)
        if (p.stateT > 0.6) {
          p.state = 'walk'
          p.speed = p.cruise
        }
      } else if (p.state === 'tangle') {
        if (p.stateT > 4.8) {
          p.state = 'walk'
          p.speed = p.cruise
          say(p, 'Ну и ну')
          for (const animal of animals) if (animal.host === p) animal.host = null
        }
      } else if (p.state === 'fall') {
        p.x += p.slide * dt
        p.slide *= Math.pow(0.05, dt)
        if (p.stateT > 0.42) {
          p.state = 'down'
          p.stateT = 0
          say(p, p.cry || (Math.random() < 0.5 ? 'Ой!' : 'Эх!'))
          puff(p.x, p.y)
        }
      } else if (p.state === 'down') {
        if (p.stateT > 1.25) {
          p.state = 'getup'
          p.stateT = 0
        }
      } else if (p.state === 'getup') {
        if (p.stateT > 0.42) {
          p.state = 'walk'
          p.stateT = 0
        }
      } else if (p.state === 'react') {
        if (p.stateT > 0.85) {
          p.state = 'walk'
          p.stateT = 0
        }
      }
    }
  }

  function updateVehicles(dt) {
    const L = layout()
    const lightX = w * STREET.stop
    for (const v of vehicles) {
      if (v.bubble) {
        v.bubble.t -= dt
        if (v.bubble.t <= 0) v.bubble = null
      }
      if (v.cool > 0) v.cool -= dt
      if (v.hop > 0) v.hop -= dt
      v.speedTarget = v.cruise
      v.brake = false
      if (epoch > 0 && v.model !== 'catamaran') {
        const stop = v.dir > 0 ? lightX - 50 * L.s : lightX + 50 * L.s
        const dist = (stop - v.x) * v.dir
        if ((light.phase === 'red' || light.phase === 'yellow') && dist > 0 && dist < 130 * L.s) {
          v.brake = true
          v.speedTarget = dist < 20 * L.s ? 0 : v.cruise * (dist / (130 * L.s)) * 0.35
        }
      }
    }
    for (const v of vehicles) {
      if (v.model === 'catamaran') continue
      let limit = v.speedTarget
      for (const o of vehicles) {
        if (o === v || o.lane !== v.lane || o.dir !== v.dir || o.model === 'catamaran') continue
        const gap = (o.x - v.x) * v.dir
        const need = (v.model === 'trolley' || v.model === 'ebus' ? 130 : 92) * L.s
        if (gap > 0 && gap < need) limit = Math.min(limit, o.speed * (gap / need))
      }
      v.speed += (limit - v.speed) * Math.min(1, dt * 3.2)
      if (v.speed < 1) v.speed = 0
      v.x += v.dir * v.speed * dt
      v.phase += v.speed * dt * 0.08
    }
    for (const v of vehicles) {
      if (v.model !== 'catamaran') continue
      v.speed = v.cruise
      v.x += v.dir * v.speed * dt
      v.phase += dt * 2
    }
  }

  function updateAnimals(dt) {
    for (const a of animals) {
      if (a.bubble) {
        a.bubble.t -= dt
        if (a.bubble.t <= 0) a.bubble = null
      }
      if (a.cool > 0) a.cool -= dt
      if (a.host) {
        a.orbit = (a.orbit || 0) + dt * 2.8
        const rad = (24 + Math.sin(time * 3 + a.orbit) * 12) * scale
        a.x = a.host.x + Math.cos(a.orbit) * rad
        a.y = a.host.baseY || a.baseY
        a.phase += dt * 14
        if (a.host.state !== 'tangle') a.host = null
        continue
      }
      if (a.species !== 'duck') {
        a.vy += 700 * scale * dt
        a.y += a.vy * dt
        if (a.y > a.baseY) {
          a.y = a.baseY
          a.vy = 0
        }
      } else {
        a.y += Math.sin(time * 2 + a.phase) * 4 * dt
      }
      a.phase += dt * 10
      a.x += a.dir * a.speed * dt
    }
  }

  function updateBirds(dt) {
    for (const b of birds) {
      if (b.cool > 0) b.cool -= dt
      b.phase += dt * 16
      b.x += b.dir * b.speed * dt
      b.y += Math.sin(time * 3 + b.phase) * 10 * dt
      if (b.hop > 0) {
        b.hop -= dt
        b.y -= 30 * dt
      }
    }
  }

  function updateProps(dt) {
    const floor = layout().sideY
    for (const p of props) {
      p.life -= dt
      if (p.kind === 'gazette') {
        p.vy += 26 * scale * dt
        p.vx += Math.sin(time * 5 + p.x * 0.01) * 36 * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.rot = Math.sin(time * 7) * 0.45
        const paperFloor = floor - 20 * scale
        if (p.y > paperFloor) {
          p.y = paperFloor
          p.vy = -Math.abs(p.vy) * 0.45 - 8
          p.vx *= 0.94
        }
        continue
      }
      if (p.kind === 'scooter') {
        p.vy += 90 * scale * dt
        p.x += p.vx * dt
        p.y += p.vy * dt
        p.rot += dt * 6
        if (p.y > floor - 4 * scale) {
          p.y = floor - 4 * scale
          p.vy *= -0.25
          p.vx *= 0.8
        }
        continue
      }
      p.vy += 90 * scale * dt
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.rot += dt * 6
    }
    for (let i = props.length - 1; i >= 0; i--) if (props[i].life <= 0) props.splice(i, 1)
    for (const d of dust) {
      d.life -= dt
      d.x += d.vx * dt
      d.y += d.vy * dt
      d.vy += 40 * dt
    }
    for (let i = dust.length - 1; i >= 0; i--) if (dust[i].life <= 0) dust.splice(i, 1)
  }

  function cull() {
    for (let i = people.length - 1; i >= 0; i--) {
      const p = people[i]
      if (p.talker) continue
      if (p.state === 'walk' && (p.x < -80 || p.x > w + 80)) people.splice(i, 1)
    }
    for (let i = vehicles.length - 1; i >= 0; i--) {
      const v = vehicles[i]
      if (v.x < -180 || v.x > w + 180) vehicles.splice(i, 1)
    }
    for (let i = animals.length - 1; i >= 0; i--) {
      const a = animals[i]
      if (a.x < -80 || a.x > w + 80) animals.splice(i, 1)
    }
    for (let i = birds.length - 1; i >= 0; i--) {
      const b = birds[i]
      if (b.x < -60 || b.x > w + 60) birds.splice(i, 1)
    }
  }

  function boxes() {
    const s = scale
    for (const p of people) {
      const ang = fallAngle(p)
      if (ang > 0.4) p.box = { x: p.x - 46 * s, y: p.y - 30 * s, w: 92 * s, h: 36 * s }
      else p.box = { x: p.x - 16 * s, y: p.y - 70 * s, w: 32 * s, h: 72 * s }
    }
    for (const v of vehicles) {
      const wide = v.model === 'trolley' || v.model === 'ebus' ? 78 : v.model === 'carriage' ? 74 : v.model === 'catamaran' ? 48 : 42
      v.box = { x: v.x - wide * s, y: v.y - 48 * s, w: wide * 2 * s, h: 52 * s }
    }
    for (const a of animals) {
      const ww = a.species === 'duck' ? 16 : 18
      a.box = { x: a.x - ww * s, y: a.y - 22 * s, w: ww * 2 * s, h: 26 * s }
    }
    for (const b of birds) b.box = { x: b.x - 12 * s, y: b.y - 10 * s, w: 24 * s, h: 18 * s }
  }

  function update(dt) {
    if (caveOn) {
      time += dt
      return
    }
    if (paused) return
    if (w < 40) return
    time += dt
    look.x += (lookTarget.x - look.x) * Math.min(1, dt * 3)
    look.y += (lookTarget.y - look.y) * Math.min(1, dt * 3)
    if (ambientCool > 0) ambientCool -= dt
    if (lightCool > 0) lightCool -= dt
    if (lightNote) {
      lightNote.t -= dt
      if (lightNote.t <= 0) lightNote = null
    }
    for (const c of clouds) {
      c.x += c.v * dt
      if (c.x > 1.3) c.x = -0.3
    }
    updateLight(dt)
    updatePeople(dt)
    updateVehicles(dt)
    updateAnimals(dt)
    updateBirds(dt)
    updateProps(dt)
    updateOranges(dt)
    cull()

    const crowd = crowdSize()
    if (people.filter((p) => !p.talker && p.x > -40 && p.x < w + 40).length < crowd) spawnPerson()
    const roads = vehicles.filter((v) => v.model !== 'catamaran')
    if (roads.length < ROAD[epoch].length) spawnRoad()
    if (epoch === 2) {
      if (!vehicles.some((v) => v.model === 'catamaran')) vehicles.push(makeCatamaran(true))
      if (animals.filter((a) => a.species === 'duck').length < 3) animals.push(makeDuck())
    }

    animalIn -= dt
    if (animalIn <= 0) {
      animalIn = rand(7, 12)
      if (animals.filter((a) => a.species === 'cat' || a.species === 'dog').length < 2) spawnWalkerAnimal()
    }
    birdIn -= dt
    if (birdIn <= 0) {
      birdIn = rand(8, 13)
      spawnBirds()
    }
    if (scooterArm > 0) {
      scooterArm -= dt
      if (scooterArm <= 0) {
        scooterArm = 0
        const riding = people.some((p) => p.state === 'ride' && p.look.extra === 'scooter')
        if (!riding) gagScooter()
      }
    }
    gagIn -= dt
    if (gagIn <= 0) {
      gagIn = nextGagWait()
      triggerGag()
    }
    lineIn -= dt
    if (lineIn <= 0) {
      lineIn = rand(4.2, 7)
      const talker = people.find((p) => p.talker && !p.bubble && p.state === 'walk')
      if (talker && Math.random() < 0.4) say(talker, 'Есть минута?', 2.2)
      else {
        const pool = people.filter((p) => p.state === 'walk' && !p.bubble && !p.talker)
        if (pool.length) say(pick(pool), pick(LINES[epoch]), 2.1)
      }
    }

    if (epoch === 0) {
      hoofIn -= dt
      const carriage = vehicles.some((v) => v.model === 'carriage' && v.x > -40 && v.x < w + 40 && v.speed > 8)
      if (carriage && hoofIn <= 0) {
        hoofIn = 0.42
        hooks.sound?.('hoof', 0.55)
      }
    } else {
      hoofIn -= dt
      const moving = vehicles.some((v) => v.model !== 'catamaran' && v.speed > 20 && v.x > 0 && v.x < w)
      if (moving && hoofIn <= 0) {
        hoofIn = epoch === 1 ? 1.6 : 2.4
        hooks.sound?.('engine', epoch === 1 ? 0.7 : 0.45)
      }
    }
    boxes()
  }

  function inside(box, x, y) {
    return box && x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h
  }

  function markFor() {
    return epoch === 0 ? '📜' : '⚖️'
  }

  function pointer(x, y) {
    if (caveOn) return null
    const hits = []
    for (const p of people) if (inside(p.box, x, y)) hits.push(p)
    for (const v of vehicles) if (inside(v.box, x, y)) hits.push(v)
    for (const a of animals) if (inside(a.box, x, y)) hits.push(a)
    for (const b of birds) if (inside(b.box, x, y)) hits.push({ ...b, kind: 'bird', ref: b })
    hits.sort((a, b) => (b.y || 0) - (a.y || 0))
    const hit = hits[0]
    if (!hit) {
      for (const box of signalBoxes) {
        if (!inside(box, x, y)) continue
        if (lightCool > 0) return { xp: 0, x, y }
        lightCool = 1.2
        const text = light.phase === 'red' ? 'Стой!' : light.phase === 'yellow' ? 'Жди!' : 'Иди!'
        lightNote = { text, t: 1.5, x: box.x + box.w / 2, y: box.y }
        return { xp: 5, mark: '⚖️', x: box.x + box.w / 2, y: box.y, sound: epoch === 1 ? 'bell' : 'notify' }
      }
      if (videoOn && epoch === 0) {
        if (ambientCool > 0) return { xp: 0, x, y }
        ambientCool = 1.05
        return { xp: 5, mark: '📜', x, y, sound: pick(['bell', 'neigh', 'meow']) }
      }
      return null
    }
    if (hit.kind === 'bird') {
      const b = hit.ref
      if (b.cool > 0) return { xp: 0, x: b.x, y: b.y }
      b.cool = 2.5
      b.hop = 0.8
      b.speed *= 1.3
      return { xp: 5, mark: markFor(), x: b.x, y: b.y, sound: 'bonus' }
    }
    if (hit.kind === 'person') {
      if (hit.talker) {
        say(hit, 'Слушаю.')
        return { talk: hit.talkId, x: hit.x, y: hit.y - 70 * scale, sound: 'ui', xp: 0 }
      }
      const event = ['fall', 'down', 'spill', 'gather', 'chase', 'bonk', 'tangle', 'ride'].includes(hit.state)
      if (hit.state === 'ride' || hit.look.extra === 'scooter') {
        hit.hop = 0.3
        say(hit, 'Дзинь!')
        if (!hit.bonused) {
          hit.bonused = true
          return { xp: 5, mark: '⚖️', x: hit.x, y: hit.y - 60 * scale, sound: 'ring' }
        }
        return { xp: 0, x: hit.x, y: hit.y, sound: 'ring' }
      }
      if (event && !hit.bonused) {
        hit.bonused = true
        if (hit.state === 'fall' || hit.state === 'down') {
          hit.state = 'react'
          hit.stateT = 0
        }
        hit.hop = 0.35
        say(hit, 'Ой!')
        puff(hit.x, hit.y - 10)
        return { xp: 5, mark: markFor(), x: hit.x, y: hit.y - 60 * scale, sound: 'oy' }
      }
      if (hit.state === 'walk') {
        hit.state = 'react'
        hit.stateT = 0
        hit.speed = 0
        say(hit, pick(LINES[epoch]))
        return { xp: 0, x: hit.x, y: hit.y }
      }
      return { xp: 0, x: hit.x, y: hit.y }
    }
    if (hit.kind === 'animal') {
      if (hit.cool > 0) return { xp: 0, x: hit.x, y: hit.y }
      hit.cool = 2.5
      if (hit.species !== 'duck') hit.vy = -160 * scale
      const sound = hit.species === 'cat' ? 'meow' : hit.species === 'duck' ? 'bonus' : 'bark'
      say(hit, hit.species === 'cat' ? 'Мяу!' : hit.species === 'duck' ? 'Кря!' : 'Гав!')
      return { xp: 5, mark: markFor(), x: hit.x, y: hit.y - 24 * scale, sound }
    }
    if (hit.kind === 'vehicle') {
      if (hit.cool > 0) return { xp: 0, x: hit.x, y: hit.y }
      hit.cool = 2.5
      hit.hop = 0.35
      const lines = {
        carriage: 'Но-о!',
        trolley: 'Дзинь!',
        ebus: 'Бип!',
        catamaran: 'Эй, берег!',
        pobeda: 'Посторонись!',
        volga: 'Бип!',
        car: 'Бип!',
      }
      const sounds = {
        carriage: 'neigh',
        trolley: 'trolley',
        ebus: 'horn',
        catamaran: 'ui',
        pobeda: 'horn',
        volga: 'horn',
        car: 'horn',
      }
      say(hit, lines[hit.model] || 'Бип!')
      return { xp: 5, mark: markFor(), x: hit.x, y: hit.y - 40 * scale, sound: sounds[hit.model] || 'horn' }
    }
    return null
  }

  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, h)
    if (epoch === 0) {
      g.addColorStop(0, '#141a2e')
      g.addColorStop(0.45, '#3a3a58')
      g.addColorStop(0.78, '#e7a36a')
      g.addColorStop(1, '#f0c48a')
    } else if (epoch === 1) {
      g.addColorStop(0, '#8ea4bc')
      g.addColorStop(0.55, '#d5c7b4')
      g.addColorStop(1, '#efe2cf')
    } else {
      g.addColorStop(0, '#79c4ea')
      g.addColorStop(0.62, '#d7ecf6')
      g.addColorStop(1, '#f6ead4')
    }
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
    if (epoch === 0) {
      for (const star of stars) {
        const a = 0.35 + Math.sin(time * 2 + star.tw) * 0.35
        ctx.globalAlpha = a
        ctx.fillStyle = '#fff6df'
        ctx.beginPath()
        ctx.arc(star.x * w, star.y * h, star.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      const mx = w * 0.82
      const my = h * 0.16
      const moon = ctx.createRadialGradient(mx, my, 2, mx, my, 28 * scale)
      moon.addColorStop(0, 'rgba(255, 244, 214, 0.95)')
      moon.addColorStop(1, 'rgba(255, 244, 214, 0)')
      ctx.fillStyle = moon
      ctx.beginPath()
      ctx.arc(mx, my, 28 * scale, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#f6e7c2'
      ctx.beginPath()
      ctx.arc(mx, my, 13 * scale, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
    } else {
      const sx = epoch === 1 ? w * 0.78 : w * 0.16
      const sy = h * 0.16
      const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 50 * scale)
      glow.addColorStop(0, 'rgba(255,244,210,0.95)')
      glow.addColorStop(1, 'rgba(255,244,210,0)')
      ctx.fillStyle = glow
      ctx.beginPath()
      ctx.arc(sx, sy, 50 * scale, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#fff8e8'
      ctx.beginPath()
      ctx.arc(sx, sy, 14 * scale, 0, Math.PI * 2)
      ctx.fill()
    }
    for (const c of clouds) {
      const cx = c.x * w
      const cy = c.y * h
      ctx.fillStyle = epoch === 0 ? 'rgba(255,236,214,0.18)' : 'rgba(255,255,255,0.72)'
      ctx.beginPath()
      ctx.ellipse(cx, cy, 36 * c.s * scale, 14 * c.s * scale, 0, 0, Math.PI * 2)
      ctx.ellipse(cx + 22 * scale, cy + 4, 24 * c.s * scale, 12 * c.s * scale, 0, 0, Math.PI * 2)
      ctx.ellipse(cx - 20 * scale, cy + 6, 20 * c.s * scale, 10 * c.s * scale, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  function pattern(kind) {
    if (kind === 'cobble' && cobble) return cobble
    if (kind === 'asphalt' && asphalt) return asphalt
    const c = document.createElement('canvas')
    c.width = 96
    c.height = 48
    const g = c.getContext('2d')
    if (kind === 'cobble') {
      g.fillStyle = '#6d6458'
      g.fillRect(0, 0, 96, 48)
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 6; col++) {
          const x = col * 16 + (row % 2 ? 8 : 0)
          g.fillStyle = `hsl(28, ${8 + (col % 3)}%, ${38 + ((col + row) % 5) * 3}%)`
          roundPath(g, x + 1, row * 12 + 1, 13, 9, 2)
          g.fill()
        }
      }
      cobble = c
    } else {
      g.fillStyle = '#3a4048'
      g.fillRect(0, 0, 96, 48)
      g.fillStyle = 'rgba(255,255,255,0.04)'
      for (let i = 0; i < 18; i++) g.fillRect(Math.random() * 96, Math.random() * 48, 2, 1)
      asphalt = c
    }
    return c
  }

  function drawCover(img) {
    const ir = img.width / img.height
    const cr = w / h
    let dw
    let dh
    let dx
    let dy
    if (ir > cr) {
      dh = h
      dw = h * ir
      dx = (w - dw) / 2
      dy = 0
    } else {
      dw = w
      dh = w / ir
      dx = 0
      dy = (h - dh) * 0.25
    }
    ctx.drawImage(img, dx, dy, dw, dh)
    const fade = ctx.createLinearGradient(0, h * 0.52, 0, h)
    fade.addColorStop(0, 'rgba(0,0,0,0)')
    fade.addColorStop(1, epoch === 2 ? 'rgba(20,40,48,0.28)' : 'rgba(20,16,12,0.38)')
    ctx.fillStyle = fade
    ctx.fillRect(0, h * 0.52, w, h * 0.48)
  }

  function windows(x, y, cols, rows, ww, hh, gap, lit) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const seed = c * 5 + r * 3 + cols
        const on = lit && Math.sin(time * 0.6 + seed) > -0.15 && seed % 5 !== 0
        ctx.fillStyle = on ? (epoch === 0 ? '#ffd27a' : epoch === 1 ? '#ffe1a8' : '#d7f4ff') : 'rgba(24,20,18,0.45)'
        ctx.fillRect(x + c * (ww + gap), y + r * (hh + gap), ww, hh)
      }
    }
  }

  function drawBlocks(base) {
    const s = scale
    const palettes = [
      ['#cbb892', '#b7a27a', '#d8c6a4', '#a89078'],
      ['#c3b5a6', '#d8cec2', '#b7a898', '#e4d8c8'],
      ['#d5e2ea', '#c3d0d8', '#e7eef2', '#b7c6d0'],
    ]
    const pal = palettes[epoch]
    let x = -10
    let i = 0
    while (x < w + 20) {
      const bw = (46 + ((i * 37) % 34)) * s
      const bh = (54 + ((i * 53) % 80)) * s
      ctx.fillStyle = pal[i % pal.length]
      ctx.fillRect(x, base - bh, bw - 3 * s, bh)
      if (epoch === 1 && i % 2 === 0) {
        ctx.fillStyle = '#a89888'
        ctx.fillRect(x, base - bh, bw - 3 * s, 6 * s)
      }
      const lit = epoch !== 2 || Math.sin(time + i) > -0.2
      windows(x + 6 * s, base - bh + 10 * s, 3, Math.max(2, Math.floor(bh / (16 * s)) - 1), 6 * s, 8 * s, 4 * s, epoch === 0 || lit)
      if (epoch === 0 && i % 4 === 0) {
        ctx.fillStyle = '#7a3b38'
        ctx.beginPath()
        ctx.moveTo(x - 2 * s, base - bh)
        ctx.lineTo(x + bw * 0.5, base - bh - 22 * s)
        ctx.lineTo(x + bw, base - bh)
        ctx.fill()
      }
      x += bw
      i++
    }
  }

  function drawClock(x, y, r) {
    ctx.save()
    ctx.fillStyle = '#f7f1e2'
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#2a241c'
    ctx.lineWidth = Math.max(1, r * 0.08)
    ctx.stroke()
    const now = new Date()
    const angH = ((now.getHours() % 12) + now.getMinutes() / 60) * (Math.PI / 6) - Math.PI / 2
    const angM = now.getMinutes() * (Math.PI / 30) - Math.PI / 2
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(angH) * r * 0.5, y + Math.sin(angH) * r * 0.5)
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(angM) * r * 0.75, y + Math.sin(angM) * r * 0.75)
    ctx.stroke()
    ctx.restore()
  }

  function drawRatusha(base) {
    const s = scale
    const cx = w * 0.5
    ctx.fillStyle = '#efe6d4'
    roundPath(ctx, cx - 78 * s, base - 92 * s, 156 * s, 92 * s, 4 * s)
    ctx.fill()
    ctx.fillStyle = '#8d3d38'
    ctx.fillRect(cx - 86 * s, base - 100 * s, 172 * s, 12 * s)
    ctx.fillStyle = '#7a342f'
    ctx.beginPath()
    ctx.moveTo(cx - 90 * s, base - 100 * s)
    ctx.lineTo(cx, base - 132 * s)
    ctx.lineTo(cx + 90 * s, base - 100 * s)
    ctx.fill()
    windows(cx - 64 * s, base - 78 * s, 5, 2, 12 * s, 16 * s, 10 * s, true)
    ctx.fillStyle = '#5c4638'
    roundPath(ctx, cx - 12 * s, base - 36 * s, 24 * s, 36 * s, 10 * s)
    ctx.fill()
    ctx.fillStyle = '#f4ecdc'
    ctx.fillRect(cx - 28 * s, base - 168 * s, 56 * s, 70 * s)
    ctx.fillStyle = '#8d3d38'
    ctx.beginPath()
    ctx.moveTo(cx - 36 * s, base - 168 * s)
    ctx.lineTo(cx, base - 210 * s)
    ctx.lineTo(cx + 36 * s, base - 168 * s)
    ctx.fill()
    ctx.fillStyle = '#e8c56a'
    ctx.beginPath()
    ctx.moveTo(cx, base - 228 * s)
    ctx.lineTo(cx + 4 * s, base - 210 * s)
    ctx.lineTo(cx - 4 * s, base - 210 * s)
    ctx.fill()
    drawClock(cx, base - 146 * s, 12 * s)
    windows(cx - 16 * s, base - 128 * s, 2, 2, 8 * s, 12 * s, 8 * s, true)
    ctx.fillStyle = '#2f6a45'
    ctx.beginPath()
    ctx.arc(cx - 120 * s, base - 8 * s, 18 * s, Math.PI, 0)
    ctx.fill()
    ctx.fillRect(cx - 123 * s, base - 18 * s, 5 * s, 18 * s)
    ctx.beginPath()
    ctx.arc(cx + 124 * s, base - 6 * s, 14 * s, Math.PI, 0)
    ctx.fill()
  }

  function drawTower(x, base, flip) {
    const s = scale
    ctx.save()
    ctx.translate(x, base)
    ctx.scale(flip, 1)
    ctx.fillStyle = '#e7dcc8'
    ctx.fillRect(-34 * s, -168 * s, 68 * s, 168 * s)
    ctx.fillStyle = '#c9b89a'
    ctx.fillRect(-40 * s, -78 * s, 80 * s, 16 * s)
    ctx.fillRect(-38 * s, -150 * s, 76 * s, 10 * s)
    windows(-22 * s, -140 * s, 3, 6, 8 * s, 12 * s, 6 * s, true)
    ctx.fillStyle = '#6e8f78'
    ctx.beginPath()
    ctx.moveTo(-40 * s, -168 * s)
    ctx.lineTo(0, -214 * s)
    ctx.lineTo(40 * s, -168 * s)
    ctx.fill()
    ctx.fillStyle = '#a32020'
    star(0, -206 * s, 7 * s)
    ctx.fill()
    drawClock(0, -158 * s, 9 * s)
    ctx.restore()
  }

  function star(x, y, r) {
    ctx.beginPath()
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5
      const b = a + Math.PI / 5
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
      ctx.lineTo(x + Math.cos(b) * r * 0.45, y + Math.sin(b) * r * 0.45)
    }
    ctx.closePath()
  }

  function drawGates(base) {
    const s = scale
    const cx = w * 0.5
    ctx.fillStyle = '#d9cbb6'
    roundPath(ctx, cx - 70 * s, base - 46 * s, 140 * s, 46 * s, 4)
    ctx.fill()
    ctx.fillStyle = '#b7a48c'
    ctx.beginPath()
    ctx.moveTo(cx - 50 * s, base - 46 * s)
    ctx.lineTo(cx, base - 78 * s)
    ctx.lineTo(cx + 50 * s, base - 46 * s)
    ctx.fill()
    drawTower(cx - w * 0.18, base, 1)
    drawTower(cx + w * 0.18, base, -1)
    ctx.fillStyle = 'rgba(40, 30, 24, 0.18)'
    ctx.fillRect(cx - 16 * s, base - 70 * s, 32 * s, 70 * s)
  }

  function drawLibrary(base) {
    const s = scale
    const cx = w * 0.62
    const top = base - 188 * s
    const neck = base - 128 * s
    const belly = base - 58 * s
    const foot = base - 6 * s
    const hue = (time * 28) % 360
    ctx.save()
    const glow = ctx.createRadialGradient(cx, base - 90 * s, 10, cx, base - 90 * s, 150 * s)
    glow.addColorStop(0, `hsla(${hue}, 85%, 64%, 0.42)`)
    glow.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(cx, base - 90 * s, 150 * s, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#d5dee6'
    ctx.beginPath()
    ctx.ellipse(cx, base - 2 * s, 96 * s, 12 * s, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(cx, top)
    ctx.lineTo(cx + 46 * s, neck)
    ctx.lineTo(cx + 78 * s, belly)
    ctx.lineTo(cx + 42 * s, foot)
    ctx.lineTo(cx - 42 * s, foot)
    ctx.lineTo(cx - 78 * s, belly)
    ctx.lineTo(cx - 46 * s, neck)
    ctx.closePath()
    ctx.fillStyle = '#eef3f7'
    ctx.fill()
    ctx.strokeStyle = `hsl(${hue}, 78%, 58%)`
    ctx.lineWidth = 3.5 * s
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(cx, top)
    ctx.lineTo(cx, neck + 8 * s)
    ctx.moveTo(cx - 46 * s, neck)
    ctx.lineTo(cx + 46 * s, neck)
    ctx.moveTo(cx - 78 * s, belly)
    ctx.lineTo(cx + 78 * s, belly)
    ctx.stroke()
    ctx.fillStyle = '#d5e2ea'
    roundPath(ctx, cx - 26 * s, neck + 6 * s, 52 * s, belly - neck - 14 * s, 2)
    ctx.fill()
    const rows = 5
    const cols = 4
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = `hsl(${(hue + r * 28 + c * 12) % 360}, 70%, ${62 + (r % 2) * 8}%)`
        ctx.fillRect(cx - 20 * s + c * 11 * s, neck + 12 * s + r * 10 * s, 8 * s, 7 * s)
      }
    }
    ctx.restore()
  }

  function drawBackdrop() {
    if (epoch === 1) {
      drawEpoch1965(ctx, w, h, time, look)
      return
    }
    if (epoch === 2) {
      drawEpoch2026(ctx, w, h, time, look)
      return
    }
    const L = layout()
    if (bgOk[0] && bgs[0]) {
      drawCover(bgs[0])
      return
    }
    drawSky()
    drawBlocks(L.base)
    drawRatusha(L.base)
  }

  function drawGround() {
    if (epoch > 0) return
    const L = layout()
    if (epoch === 2 && L.riverTop != null) {
      const y = L.riverTop
      const grd = ctx.createLinearGradient(0, y, 0, y + L.riverH)
      grd.addColorStop(0, '#3f86b0')
      grd.addColorStop(1, '#24556f')
      ctx.fillStyle = grd
      ctx.fillRect(0, y, w, L.riverH)
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'
      ctx.lineWidth = 1
      for (let i = 0; i < 4; i++) {
        ctx.beginPath()
        const yy = y + 6 + i * (L.riverH / 4)
        for (let x = 0; x <= w; x += 8) {
          const dy = Math.sin(x * 0.04 + time * 1.6 + i) * 2
          if (x === 0) ctx.moveTo(x, yy + dy)
          else ctx.lineTo(x, yy + dy)
        }
        ctx.stroke()
      }
    }
    const walkTop = epoch === 2 ? h * 0.74 : h * 0.68
    ctx.fillStyle = epoch === 0 ? '#8d7b68' : epoch === 1 ? '#b7aa9c' : '#d9d3c8'
    ctx.fillRect(0, walkTop, w, h - walkTop)
    const roadTop = L.roadY - 18 * L.s
    if (epoch === 0) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, roadTop, w, h - roadTop)
      ctx.clip()
      const pat = ctx.createPattern(pattern('cobble'), 'repeat')
      ctx.fillStyle = pat
      ctx.fillRect(0, roadTop, w, h - roadTop)
      ctx.restore()
    } else {
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, roadTop, w, h - roadTop)
      ctx.clip()
      const pat = ctx.createPattern(pattern('asphalt'), 'repeat')
      ctx.fillStyle = pat
      ctx.fillRect(0, roadTop, w, h - roadTop)
      ctx.restore()
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'
      ctx.setLineDash([14 * scale, 12 * scale])
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(0, L.roadY + 8 * scale)
      ctx.lineTo(w, L.roadY + 8 * scale)
      ctx.stroke()
      ctx.setLineDash([])
      if (epoch > 0) {
        ctx.fillStyle = '#f2f2f2'
        for (let i = 0; i < 6; i++) ctx.fillRect(w * 0.63 - 16 * scale + i * 7 * scale, roadTop - 2, 4 * scale, 8 * scale)
      }
    }
  }

  function drawLamps() {
    if (epoch !== 0) return
    const L = layout()
    const spots = [0.12, 0.32, 0.7, 0.88]
    for (let i = 0; i < spots.length; i++) {
      const x = w * spots[i]
      const y = L.sideY
      const flick = 0.78 + 0.22 * Math.sin(time * 9 + i * 2.2) * Math.sin(time * 2.1 + i)
      ctx.strokeStyle = '#2a241c'
      ctx.lineWidth = 2.4 * scale
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x, y - 64 * scale)
      ctx.stroke()
      const g = ctx.createRadialGradient(x, y - 70 * scale, 2, x, y - 70 * scale, 34 * scale)
      g.addColorStop(0, `rgba(255, 198, 96, ${0.55 * flick})`)
      g.addColorStop(1, 'rgba(255, 198, 96, 0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(x, y - 70 * scale, 34 * scale, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = `rgba(255, 220, 150, ${0.7 + flick * 0.3})`
      roundPath(ctx, x - 5 * scale, y - 80 * scale, 10 * scale, 14 * scale, 2)
      ctx.fill()
    }
  }

  function drawSignal() {
    signalBoxes = []
    if (epoch === 0) return
    const L = layout()
    const s = scale
    for (const spot of [0.36, 0.64]) {
      const x = w * spot
      const y = L.roadY
      ctx.strokeStyle = '#2a2e32'
      ctx.lineWidth = 3 * s
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x, y - 78 * s)
      ctx.stroke()
      ctx.fillStyle = epoch === 1 ? '#2c3034' : '#121418'
      roundPath(ctx, x - 8 * s, y - 92 * s, 16 * s, 40 * s, 3 * s)
      ctx.fill()
      const colors = [
        ['red', '#ff4b3e'],
        ['yellow', '#ffd15c'],
        ['green', '#3dff86'],
      ]
      colors.forEach((c, i) => {
        const on = light.phase === c[0]
        const cy = y - 84 * s + i * 12 * s
        ctx.fillStyle = on ? c[1] : '#3a3a3a'
        if (epoch === 1) {
          ctx.beginPath()
          ctx.arc(x, cy, 4.2 * s, 0, Math.PI * 2)
          ctx.fill()
          if (on) {
            ctx.fillStyle = c[1]
            ctx.globalAlpha = 0.35
            ctx.beginPath()
            ctx.arc(x, cy, 9 * s, 0, Math.PI * 2)
            ctx.fill()
            ctx.globalAlpha = 1
          }
        } else {
          roundPath(ctx, x - 5 * s, cy - 3.5 * s, 10 * s, 6 * s, 1.5 * s)
          ctx.fill()
          if (on) {
            ctx.globalAlpha = 0.28
            ctx.fillStyle = c[1]
            ctx.fillRect(x - 8 * s, cy - 5 * s, 16 * s, 9 * s)
            ctx.globalAlpha = 1
          }
        }
      })
      signalBoxes.push({ x: x - 14 * s, y: y - 100 * s, w: 28 * s, h: 104 * s })
    }
  }

  function drawPerson(p) {
    const s = scale * p.depth
    const ang = p.state === 'tangle'
      ? Math.sin(time * 8) * 0.22
      : p.state === 'bonk'
        ? Math.sin(Math.min(1, p.stateT / 0.35) * Math.PI) * -0.6
        : fallAngle(p)
    const hop = p.hop > 0 ? Math.sin((p.hop / 0.35) * Math.PI) * 8 * s : 0
    ctx.save()
    ctx.translate(p.x, p.y - hop)
    ellipseShadow(18 * s, ang > 0.2 ? 0.15 : 0.28)
    ctx.rotate(ang)
    ctx.scale(p.dir, 1)
    const swing = p.state === 'walk' ? Math.sin(p.phase) : 0
    const skin = p.look.skin
    ctx.strokeStyle = '#241c16'
    ctx.lineWidth = 2 * s
    ctx.lineCap = 'round'
    if (!p.look.dress) {
      ctx.beginPath()
      ctx.moveTo(-3 * s, -22 * s)
      ctx.lineTo(-3 * s + swing * 7 * s, -2 * s)
      ctx.moveTo(3 * s, -22 * s)
      ctx.lineTo(3 * s - swing * 7 * s, -2 * s)
      ctx.stroke()
    }
    ctx.fillStyle = p.look.pants
    if (p.look.dress) {
      ctx.beginPath()
      ctx.moveTo(-12 * s, -36 * s)
      ctx.lineTo(12 * s, -36 * s)
      ctx.lineTo(16 * s, -4 * s)
      ctx.lineTo(-16 * s, -4 * s)
      ctx.fill()
    } else {
      ctx.fillRect(-7 * s, -24 * s, 6 * s, 16 * s)
      ctx.fillRect(1 * s, -24 * s, 6 * s, 16 * s)
    }
    ctx.fillStyle = p.look.coat
    roundPath(ctx, -11 * s, -46 * s, 22 * s, 26 * s, 6 * s)
    ctx.fill()
    if (p.look.extra === 'pioneer') {
      ctx.fillStyle = '#c42828'
      ctx.beginPath()
      ctx.moveTo(0, -44 * s)
      ctx.lineTo(6 * s, -30 * s)
      ctx.lineTo(-6 * s, -30 * s)
      ctx.fill()
    }
    ctx.strokeStyle = skin
    ctx.beginPath()
    ctx.moveTo(-8 * s, -40 * s)
    ctx.lineTo(-14 * s, -28 * s + swing * 6 * s)
    const wave = p.state === 'react'
    ctx.moveTo(8 * s, -40 * s)
    if (wave) ctx.lineTo(16 * s, -56 * s)
    else ctx.lineTo(14 * s, -28 * s - swing * 6 * s)
    ctx.stroke()
    ctx.fillStyle = skin
    ctx.beginPath()
    ctx.arc(0, -56 * s, 8 * s, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#2a211c'
    ctx.beginPath()
    ctx.arc(0, -59 * s, 8 * s, Math.PI, 0)
    ctx.fill()
    if (!p.hatless) drawHat(p.look.hat, p.look.hatColor, s)
    if (p.look.extra === 'parasol') {
      ctx.strokeStyle = '#5a3a28'
      ctx.beginPath()
      ctx.moveTo(12 * s, -30 * s)
      ctx.lineTo(18 * s, -52 * s)
      ctx.stroke()
      ctx.fillStyle = '#c4494a'
      ctx.beginPath()
      ctx.arc(18 * s, -52 * s, 10 * s, Math.PI, 0)
      ctx.fill()
    } else if (p.look.extra === 'avoska') {
      ctx.strokeStyle = '#6b5a40'
      ctx.strokeRect(12 * s, -26 * s, 8 * s, 10 * s)
    } else if (p.look.extra === 'phone') {
      ctx.fillStyle = '#111'
      ctx.fillRect(12 * s, -34 * s, 5 * s, 8 * s)
      ctx.fillStyle = '#7ee0ff'
      ctx.fillRect(13 * s, -33 * s, 3 * s, 5 * s)
    } else if (p.look.extra === 'coffee') {
      ctx.fillStyle = '#f4f7f4'
      ctx.fillRect(12 * s, -32 * s, 5 * s, 7 * s)
      ctx.fillStyle = '#6b3a22'
      ctx.fillRect(12.5 * s, -32 * s, 4 * s, 2 * s)
    } else if (p.look.extra === 'backpack') {
      ctx.fillStyle = '#2a3142'
      roundPath(ctx, -16 * s, -42 * s, 8 * s, 12 * s, 2 * s)
      ctx.fill()
    } else if (p.look.extra === 'badge') {
      ctx.fillStyle = '#e4b15a'
      ctx.beginPath()
      ctx.arc(-6 * s, -38 * s, 2 * s, 0, Math.PI * 2)
      ctx.fill()
    }
    if (p.look.extra === 'scooter' && (p.state === 'ride' || p.state === 'walk')) {
      ctx.fillStyle = '#f2c14e'
      roundPath(ctx, -10 * s, -8 * s, 24 * s, 5 * s, 2 * s)
      ctx.fill()
      ctx.fillStyle = '#1c140e'
      ctx.fillRect(6 * s, -8 * s, 8 * s, 3 * s)
      ctx.strokeStyle = '#222'
      ctx.lineWidth = 1.6 * s
      ctx.beginPath()
      ctx.moveTo(8 * s, -8 * s)
      ctx.lineTo(10 * s, -28 * s)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(-4 * s, -4 * s, 3.2 * s, 0, Math.PI * 2)
      ctx.arc(12 * s, -4 * s, 3.2 * s, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
    if (p.bubble) bubble(headX(p), headY(p) - 14 * scale, p.bubble.text)
    else if (p.talker) {
      const hx = headX(p)
      const hy = headY(p) - 18 * scale
      const pulse = 0.8 + Math.sin(time * 4) * 0.2
      ctx.save()
      ctx.globalAlpha = pulse
      ctx.fillStyle = '#e4b15a'
      roundPath(ctx, hx - 22 * scale, hy - 9 * scale, 44 * scale, 16 * scale, 8 * scale)
      ctx.fill()
      ctx.fillStyle = '#1c140e'
      ctx.font = `700 ${Math.round(9 * Math.max(0.8, scale))}px Manrope, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('привет', hx, hy)
      ctx.restore()
    }
  }

  function headX(p) {
    const ang = fallAngle(p)
    return p.x + Math.sin(ang) * 58 * scale
  }
  function headY(p) {
    const ang = fallAngle(p)
    const hop = p.hop > 0 ? Math.sin((p.hop / 0.35) * Math.PI) * 8 * scale : 0
    return p.y - hop - Math.cos(ang) * 58 * scale
  }

  function drawHat(type, color, s) {
    if (!type) return
    ctx.fillStyle = color || '#222'
    if (type === 'top') {
      ctx.fillRect(-6 * s, -74 * s, 12 * s, 10 * s)
      ctx.fillRect(-9 * s, -64 * s, 18 * s, 3 * s)
    } else if (type === 'bonnet') {
      ctx.beginPath()
      ctx.arc(0, -62 * s, 9 * s, Math.PI, 0)
      ctx.fill()
      ctx.fillRect(-12 * s, -62 * s, 20 * s, 3 * s)
    } else if (type === 'helm') {
      ctx.beginPath()
      ctx.arc(0, -62 * s, 9 * s, Math.PI, 0)
      ctx.fill()
      ctx.fillRect(-10 * s, -62 * s, 20 * s, 3 * s)
    } else if (type === 'bowler' || type === 'fedora' || type === 'flatcap') {
      ctx.beginPath()
      ctx.ellipse(0, -66 * s, 7 * s, 5 * s, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillRect(-10 * s, -64 * s, 20 * s, 2.5 * s)
    } else if (type === 'beret' || type === 'cap') {
      ctx.beginPath()
      ctx.ellipse(0, -66 * s, 8 * s, 4 * s, 0, 0, Math.PI * 2)
      ctx.fill()
    } else if (type === 'kerchief') {
      ctx.beginPath()
      ctx.arc(0, -58 * s, 10 * s, Math.PI * 1.08, Math.PI * 1.92)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(-8 * s, -56 * s)
      ctx.quadraticCurveTo(-12 * s, -44 * s, -4 * s, -42 * s)
      ctx.lineTo(-2 * s, -50 * s)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(8 * s, -56 * s)
      ctx.quadraticCurveTo(12 * s, -44 * s, 4 * s, -42 * s)
      ctx.lineTo(2 * s, -50 * s)
      ctx.fill()
    }
  }

  function ellipseShadow(rx, a) {
    ctx.save()
    ctx.fillStyle = `rgba(20,16,12,${a})`
    ctx.beginPath()
    ctx.ellipse(0, 2, rx, rx * 0.28, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  function bubble(x, y, text) {
    ctx.save()
    ctx.font = `700 ${Math.round(12 * Math.max(0.8, scale))}px Manrope, sans-serif`
    const pad = 8
    const tw = ctx.measureText(text).width
    const bw = tw + pad * 2
    const bh = 18 * Math.max(0.85, scale)
    ctx.fillStyle = 'rgba(255,250,242,0.95)'
    roundPath(ctx, x - bw / 2, y - bh, bw, bh, 8)
    ctx.fill()
    ctx.fillStyle = '#2a211c'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, x, y - bh / 2)
    ctx.restore()
  }

  function wheel(x, y, r, spin) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(spin)
    ctx.strokeStyle = '#241c16'
    ctx.lineWidth = Math.max(1.5, r * 0.18)
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(-r, 0)
    ctx.lineTo(r, 0)
    ctx.moveTo(0, -r)
    ctx.lineTo(0, r)
    ctx.stroke()
    ctx.restore()
  }

  function drawVehicle(v) {
    const s = scale
    const hop = v.hop > 0 ? Math.sin((v.hop / 0.35) * Math.PI) * 8 * s : 0
    ctx.save()
    ctx.translate(v.x, v.y - hop)
    if (v.model === 'catamaran') {
      drawCatamaran(s, v)
      ctx.restore()
      if (v.bubble) bubble(v.x, v.y - 36 * s, v.bubble.text)
      return
    }
    ellipseShadow(v.model === 'trolley' || v.model === 'ebus' ? 50 * s : 34 * s, 0.22)
    ctx.scale(v.dir, 1)
    if (v.model === 'carriage') drawCarriage(s, v.phase)
    else if (v.model === 'trolley') drawTrolley(s, v)
    else if (v.model === 'ebus') drawBus(s, v, true)
    else drawCar(s, v)
    ctx.restore()
    if (v.bubble) bubble(v.x, v.y - 52 * s, v.bubble.text)
  }

  function drawCarriage(s, phase) {
    const leg = Math.sin(phase * 2) * 5 * s
    ctx.fillStyle = '#1c3328'
    roundPath(ctx, -62 * s, -40 * s, 50 * s, 26 * s, 3 * s)
    ctx.fill()
    ctx.strokeStyle = '#e4b15a'
    ctx.lineWidth = 1.4 * s
    ctx.stroke()
    ctx.fillStyle = '#f3d48a'
    ctx.fillRect(-50 * s, -34 * s, 16 * s, 11 * s)
    wheel(-40 * s, -6 * s, 11 * s, phase)
    wheel(4 * s, -6 * s, 11 * s, phase)
    ctx.fillStyle = '#8a5430'
    roundPath(ctx, 14 * s, -30 * s, 34 * s, 14 * s, 7 * s)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(42 * s, -26 * s)
    ctx.lineTo(58 * s, -48 * s)
    ctx.lineTo(46 * s, -22 * s)
    ctx.closePath()
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(62 * s, -50 * s, 9 * s, 5 * s, 0.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(56 * s, -54 * s)
    ctx.lineTo(58 * s, -62 * s)
    ctx.lineTo(64 * s, -52 * s)
    ctx.fill()
    ctx.strokeStyle = '#5c381c'
    ctx.lineWidth = 2.2 * s
    ctx.beginPath()
    ctx.moveTo(22 * s, -16 * s)
    ctx.lineTo(18 * s + leg, -1 * s)
    ctx.moveTo(38 * s, -16 * s)
    ctx.lineTo(42 * s - leg, -1 * s)
    ctx.stroke()
    ctx.strokeStyle = '#3a2a1c'
    ctx.lineWidth = 1.2 * s
    ctx.beginPath()
    ctx.moveTo(14 * s, -22 * s)
    ctx.lineTo(-10 * s, -28 * s)
    ctx.stroke()
  }

  function drawCar(s, v) {
    const long = v.model === 'volga' ? 46 : 36
    ctx.fillStyle = v.color
    roundPath(ctx, -long * s, -28 * s, long * 2 * s, 18 * s, 6 * s)
    ctx.fill()
    ctx.fillStyle = v.model === 'pobeda' ? '#1e2a24' : v.color
    roundPath(ctx, -16 * s, -40 * s, 28 * s, 14 * s, 4 * s)
    ctx.fill()
    ctx.fillStyle = '#d7eef8'
    ctx.fillRect(-12 * s, -36 * s, 10 * s, 8 * s)
    ctx.fillRect(2 * s, -36 * s, 8 * s, 8 * s)
    wheel(-20 * s, -8 * s, 6.5 * s, v.phase)
    wheel(18 * s, -8 * s, 6.5 * s, v.phase)
    if (v.brake) {
      ctx.fillStyle = '#ff5a4a'
      ctx.fillRect(-long * s, -20 * s, 4 * s, 4 * s)
      ctx.fillRect(-long * s, -14 * s, 4 * s, 3 * s)
    }
    if (v.model === 'volga') {
      ctx.fillStyle = '#e8e8e8'
      ctx.fillRect(-long * s + 4 * s, -16 * s, long * 2 * s - 8 * s, 2 * s)
    }
  }

  function drawTrolley(s, v) {
    const wire = -78 * s
    ctx.strokeStyle = '#2c2c2c'
    ctx.lineWidth = 1.5 * s
    ctx.beginPath()
    ctx.moveTo(6 * s, -40 * s)
    ctx.lineTo(-4 * s, wire)
    ctx.moveTo(22 * s, -40 * s)
    ctx.lineTo(32 * s, wire)
    ctx.stroke()
    ctx.fillStyle = '#1d4e86'
    roundPath(ctx, -54 * s, -40 * s, 108 * s, 30 * s, 6 * s)
    ctx.fill()
    ctx.fillStyle = '#2f7d46'
    ctx.fillRect(-54 * s, -22 * s, 108 * s, 4 * s)
    ctx.fillStyle = '#f0c14a'
    ctx.fillRect(-54 * s, -18 * s, 108 * s, 8 * s)
    ctx.fillStyle = '#d5eef8'
    for (let i = 0; i < 5; i++) ctx.fillRect(-46 * s + i * 20 * s, -36 * s, 14 * s, 10 * s)
    ctx.fillStyle = '#f7f1e4'
    ctx.fillRect(-50 * s, -40 * s, 14 * s, 7 * s)
    ctx.fillStyle = '#1c140e'
    ctx.font = `700 ${5 * s}px Manrope, sans-serif`
    ctx.textAlign = 'center'
    ctx.fillText('1', -43 * s, -35 * s)
    wheel(-32 * s, -8 * s, 6.5 * s, v.phase)
    wheel(32 * s, -8 * s, 6.5 * s, v.phase)
    if (Math.sin(time * 18) > 0.9) {
      ctx.fillStyle = '#ffe08a'
      ctx.beginPath()
      ctx.arc(-4 * s, wire, 2.4 * s, 0, Math.PI * 2)
      ctx.fill()
    }
    if (v.brake) {
      ctx.fillStyle = '#ff5a4a'
      ctx.fillRect(-54 * s, -16 * s, 6 * s, 4 * s)
    }
  }

  function drawBus(s, v, electric) {
    ctx.fillStyle = electric ? '#ffd21f' : v.color
    roundPath(ctx, -58 * s, -40 * s, 116 * s, 30 * s, 7 * s)
    ctx.fill()
    ctx.fillStyle = electric ? '#1a1c20' : '#333'
    ctx.fillRect(-58 * s, -24 * s, 116 * s, 5 * s)
    ctx.fillStyle = electric ? '#16324a' : '#d5f0ea'
    for (let i = 0; i < 5; i++) ctx.fillRect(-48 * s + i * 20 * s, -36 * s, 14 * s, 10 * s)
    wheel(-32 * s, -8 * s, 6.5 * s, v.phase)
    wheel(34 * s, -8 * s, 6.5 * s, v.phase)
    if (electric) {
      ctx.fillStyle = '#1a1c20'
      ctx.font = `700 ${8 * s}px Manrope, sans-serif`
      ctx.textAlign = 'center'
      ctx.fillText('МАЗ', 34 * s, -14 * s)
    }
    if (v.brake) {
      ctx.fillStyle = '#ff5a4a'
      ctx.fillRect(-58 * s, -16 * s, 5 * s, 4 * s)
    }
  }

  function drawCatamaran(s, v) {
    const bob = Math.sin(v.phase) * 2 * s
    ctx.fillStyle = 'rgba(20,40,50,0.2)'
    ctx.beginPath()
    ctx.ellipse(0, 8 * s, 34 * s, 5 * s, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#f7f4ea'
    roundPath(ctx, -30 * s, -4 * s + bob, 26 * s, 7 * s, 3)
    ctx.fill()
    roundPath(ctx, 4 * s, -4 * s + bob, 26 * s, 7 * s, 3)
    ctx.fill()
    ctx.fillStyle = '#e07a3d'
    roundPath(ctx, -16 * s, -10 * s + bob, 32 * s, 7 * s, 2)
    ctx.fill()
    ctx.fillStyle = '#243044'
    roundPath(ctx, -4 * s, -22 * s + bob, 8 * s, 12 * s, 2)
    ctx.fill()
    ctx.fillStyle = '#f0c29a'
    ctx.beginPath()
    ctx.arc(0, -26 * s + bob, 4 * s, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#6b3a22'
    ctx.lineWidth = 1.5 * s
    ctx.beginPath()
    ctx.moveTo(8 * s, -16 * s + bob)
    ctx.lineTo(18 * s, -2 * s + bob)
    ctx.stroke()
  }

  function drawAnimal(a) {
    const s = scale
    ctx.save()
    ctx.translate(a.x, a.y)
    ctx.scale(a.dir, 1)
    ellipseShadow(10 * s, 0.2)
    if (a.species === 'duck') {
      ctx.fillStyle = a.color
      ctx.beginPath()
      ctx.ellipse(0, -4 * s, 8 * s, 4 * s, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(7 * s, -7 * s, 3 * s, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#e2a03a'
      ctx.fillRect(9 * s, -7 * s, 4 * s, 2 * s)
    } else if (a.species === 'corgi') {
      const leg = Math.sin(a.phase) * 2 * s
      ctx.strokeStyle = '#6a3a1c'
      ctx.lineWidth = 1.6 * s
      ctx.beginPath()
      ctx.moveTo(-6 * s, -2 * s)
      ctx.lineTo(-7 * s, 2 * s + leg)
      ctx.moveTo(6 * s, -2 * s)
      ctx.lineTo(7 * s, 2 * s - leg)
      ctx.stroke()
      ctx.fillStyle = a.color
      ctx.beginPath()
      ctx.ellipse(0, -7 * s, 12 * s, 5.2 * s, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.ellipse(10 * s, -11 * s, 4.2 * s, 3.4 * s, 0.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(7 * s, -13 * s)
      ctx.lineTo(8 * s, -18 * s)
      ctx.lineTo(11 * s, -12 * s)
      ctx.moveTo(12 * s, -12 * s)
      ctx.lineTo(15 * s, -17 * s)
      ctx.lineTo(14 * s, -11 * s)
      ctx.fill()
      ctx.fillStyle = '#f4efe6'
      ctx.beginPath()
      ctx.ellipse(-1 * s, -6 * s, 5 * s, 3 * s, 0, 0, Math.PI * 2)
      ctx.fill()
    } else {
      const leg = Math.sin(a.phase) * 3 * s
      ctx.strokeStyle = '#3a2a22'
      ctx.lineWidth = 1.5 * s
      ctx.beginPath()
      ctx.moveTo(-4 * s, -2 * s)
      ctx.lineTo(-6 * s, 2 * s + leg)
      ctx.moveTo(4 * s, -2 * s)
      ctx.lineTo(6 * s, 2 * s - leg)
      ctx.stroke()
      ctx.fillStyle = a.color
      ctx.beginPath()
      ctx.ellipse(0, -8 * s, a.species === 'dog' ? 11 * s : 9 * s, 5 * s, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(8 * s, -12 * s, a.species === 'dog' ? 4.5 * s : 3.6 * s, 0, Math.PI * 2)
      ctx.fill()
      if (a.species === 'cat') {
        ctx.beginPath()
        ctx.moveTo(5 * s, -15 * s)
        ctx.lineTo(7 * s, -19 * s)
        ctx.lineTo(9 * s, -14 * s)
        ctx.moveTo(10 * s, -14 * s)
        ctx.lineTo(13 * s, -18 * s)
        ctx.lineTo(12 * s, -13 * s)
        ctx.fill()
      } else {
        ctx.beginPath()
        ctx.ellipse(6 * s, -16 * s, 2 * s, 3 * s, -0.4, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.strokeStyle = a.color
      ctx.beginPath()
      ctx.moveTo(-8 * s, -8 * s)
      ctx.quadraticCurveTo(-14 * s, -14 * s + Math.sin(time * 8) * 3 * s, -12 * s, -4 * s)
      ctx.stroke()
    }
    ctx.restore()
    if (a.bubble) bubble(a.x, a.y - 28 * s, a.bubble.text)
  }

  function drawBird(b) {
    const s = scale
    const wing = Math.sin(b.phase) * 7 * s
    ctx.save()
    ctx.translate(b.x, b.y)
    ctx.fillStyle = '#d9d3cc'
    ctx.beginPath()
    ctx.ellipse(0, 0, 6 * s, 3 * s, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#8d8880'
    ctx.lineWidth = 1.4 * s
    ctx.beginPath()
    ctx.moveTo(-1 * s, 0)
    ctx.lineTo(-8 * s, -wing)
    ctx.moveTo(1 * s, 0)
    ctx.lineTo(8 * s, wing)
    ctx.stroke()
    ctx.restore()
  }

  function drawProp(p) {
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(p.rot)
    if (p.kind === 'gazette') {
      ctx.fillStyle = '#f7f4ea'
      ctx.fillRect(-18 * scale, -12 * scale, 36 * scale, 24 * scale)
      ctx.fillStyle = '#a32020'
      ctx.fillRect(-18 * scale, -12 * scale, 36 * scale, 7 * scale)
      ctx.fillStyle = '#fff'
      ctx.font = `700 ${Math.max(6, 4.2 * scale)}px Manrope, sans-serif`
      ctx.textAlign = 'center'
      ctx.fillText('СОВ. БЕЛОРУССИЯ', 0, -7 * scale)
      ctx.fillStyle = '#1c140e'
      ctx.fillRect(-14 * scale, -2 * scale, 28 * scale, 1)
      ctx.fillRect(-14 * scale, 2 * scale, 20 * scale, 1)
      ctx.fillRect(-14 * scale, 6 * scale, 24 * scale, 1)
    } else if (p.kind === 'paper') {
      ctx.fillStyle = p.color
      ctx.fillRect(-7 * scale, -5 * scale, 14 * scale, 10 * scale)
      ctx.strokeStyle = '#c9c2b4'
      ctx.strokeRect(-7 * scale, -5 * scale, 14 * scale, 10 * scale)
    } else if (p.kind === 'scooter') {
      ctx.fillStyle = '#f2c14e'
      ctx.fillRect(-12 * scale, -2 * scale, 22 * scale, 4 * scale)
      ctx.strokeStyle = '#222'
      ctx.lineWidth = 1.5 * scale
      ctx.beginPath()
      ctx.moveTo(4 * scale, -2 * scale)
      ctx.lineTo(8 * scale, -14 * scale)
      ctx.stroke()
      ctx.fillStyle = '#1c140e'
      ctx.beginPath()
      ctx.arc(-8 * scale, 2 * scale, 3 * scale, 0, Math.PI * 2)
      ctx.arc(8 * scale, 2 * scale, 3 * scale, 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.fillStyle = p.color || '#222'
      ctx.fillRect(-6 * scale, -8 * scale, 12 * scale, 8 * scale)
      ctx.fillRect(-9 * scale, 0, 18 * scale, 3 * scale)
    }
    ctx.restore()
  }

  function drawDust() {
    for (const d of dust) {
      ctx.globalAlpha = Math.max(0, d.life)
      ctx.fillStyle = '#e6d7bf'
      ctx.beginPath()
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }

  function drawOranges() {
    for (const person of people) {
      if (!person.oranges) continue
      for (const orange of person.oranges) {
        if (orange.got) continue
        ctx.fillStyle = '#f08a1a'
        ctx.beginPath()
        ctx.arc(orange.x, orange.y, 7.2 * scale, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#3f6e2e'
        ctx.fillRect(orange.x - 0.8 * scale, orange.y - 7 * scale, 1.6 * scale, 3 * scale)
      }
    }
  }

  function drawLeashes() {
    ctx.strokeStyle = '#c4553a'
    ctx.lineWidth = 1.2 * scale
    for (const animal of animals) {
      if (!animal.host) continue
      ctx.beginPath()
      ctx.moveTo(animal.host.x, animal.host.y - 28 * scale)
      ctx.quadraticCurveTo((animal.host.x + animal.x) / 2, animal.y - 36 * scale, animal.x, animal.y - 8 * scale)
      ctx.stroke()
    }
  }

  function drawCave() {
    const s = Math.max(0.75, Math.min(w, h) / 340)
    const sky = ctx.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#100c10')
    sky.addColorStop(0.62, '#2c1c16')
    sky.addColorStop(1, '#4a2c1c')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, h)

    ctx.fillStyle = '#16110f'
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(0, h * 0.34)
    for (let x = 0; x <= w + 40; x += 42) {
      const dip = 18 + ((x / 42) % 3) * 16
      ctx.lineTo(x, h * 0.22 + dip)
    }
    ctx.lineTo(w, 0)
    ctx.fill()

    ctx.fillStyle = '#241816'
    for (let x = 18; x < w; x += 54) {
      const len = (22 + (x % 7) * 7) * s
      ctx.beginPath()
      ctx.moveTo(x - 7 * s, h * 0.2)
      ctx.lineTo(x, h * 0.2 + len)
      ctx.lineTo(x + 7 * s, h * 0.2)
      ctx.fill()
    }

    const ground = h * 0.74
    ctx.fillStyle = '#5a3a28'
    ctx.beginPath()
    ctx.moveTo(0, ground + 10)
    ctx.quadraticCurveTo(w * 0.4, ground - 16, w, ground + 6)
    ctx.lineTo(w, h)
    ctx.lineTo(0, h)
    ctx.fill()

    const fx = w * 0.58
    const fy = h * 0.8
    const flick = 0.82 + Math.sin(time * 14) * 0.12 + Math.sin(time * 23) * 0.06
    const glow = ctx.createRadialGradient(fx, fy, 4, fx, fy, 110 * s)
    glow.addColorStop(0, `rgba(255, 176, 64, ${0.62 * flick})`)
    glow.addColorStop(1, 'rgba(255, 120, 20, 0)')
    ctx.fillStyle = glow
    ctx.beginPath()
    ctx.arc(fx, fy, 110 * s, 0, Math.PI * 2)
    ctx.fill()

    ctx.strokeStyle = '#3a2414'
    ctx.lineWidth = 5 * s
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(fx - 22 * s, fy + 8 * s)
    ctx.lineTo(fx + 18 * s, fy - 2 * s)
    ctx.moveTo(fx - 14 * s, fy - 4 * s)
    ctx.lineTo(fx + 20 * s, fy + 8 * s)
    ctx.stroke()

    ctx.fillStyle = '#ffb03a'
    ctx.beginPath()
    ctx.moveTo(fx, fy - 30 * s * flick)
    ctx.quadraticCurveTo(fx + 16 * s, fy - 6 * s, fx + 6 * s, fy + 6 * s)
    ctx.quadraticCurveTo(fx, fy - 2 * s, fx - 8 * s, fy + 6 * s)
    ctx.quadraticCurveTo(fx - 16 * s, fy - 8 * s, fx, fy - 30 * s * flick)
    ctx.fill()
    ctx.fillStyle = '#fff1c4'
    ctx.beginPath()
    ctx.moveTo(fx, fy - 16 * s * flick)
    ctx.quadraticCurveTo(fx + 6 * s, fy - 4 * s, fx, fy + 2 * s)
    ctx.quadraticCurveTo(fx - 6 * s, fy - 4 * s, fx, fy - 16 * s * flick)
    ctx.fill()

    drawCaveman(w * 0.24, h * 0.8, 1, s)
    drawCaveman(w * 0.4, h * 0.83, -1, s * 0.92)
    drawMammoth(w * 0.8, h * 0.7, s)
  }

  function drawCaveman(x, y, dir, s) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(dir, 1)
    ctx.fillStyle = '#e7b48c'
    ctx.beginPath()
    ctx.arc(0, -48 * s, 8 * s, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#2a211c'
    ctx.beginPath()
    ctx.arc(0, -52 * s, 8 * s, Math.PI, 0)
    ctx.fill()
    ctx.fillStyle = '#6a4630'
    ctx.beginPath()
    ctx.moveTo(-12 * s, -38 * s)
    ctx.lineTo(12 * s, -38 * s)
    ctx.lineTo(16 * s, -8 * s)
    ctx.lineTo(-16 * s, -8 * s)
    ctx.fill()
    ctx.fillStyle = '#3a2a22'
    ctx.fillRect(12 * s, -46 * s, 4 * s, 30 * s)
    ctx.beginPath()
    ctx.arc(14 * s, -48 * s, 7 * s, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  function drawMammoth(x, y, s) {
    ctx.save()
    ctx.translate(x, y)
    ctx.fillStyle = '#241910'
    ctx.beginPath()
    ctx.ellipse(0, 0, 48 * s, 26 * s, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(-32 * s, -16 * s, 16 * s, 13 * s, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#ead8b8'
    ctx.lineWidth = 3 * s
    ctx.beginPath()
    ctx.moveTo(-42 * s, -6 * s)
    ctx.quadraticCurveTo(-58 * s, 10 * s, -36 * s, 12 * s)
    ctx.stroke()
    ctx.fillStyle = '#241910'
    ;[-26, -8, 12, 26].forEach((px) => ctx.fillRect(px * s, 16 * s, 8 * s, 22 * s))
    ctx.restore()
  }

  function draw() {
    if (caveOn) {
      ctx.clearRect(0, 0, w, h)
      drawCave()
      return
    }
    ctx.clearRect(0, 0, w, h)
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    const film = videoOn && epoch === 0
    if (!film) {
      drawBackdrop()
      if (epoch === 0) {
        drawGround()
        drawLamps()
      }
    }
    if (epoch > 0) drawSignal()
    const order = [
      ...animals.map((a) => ({ y: a.y, draw: () => drawAnimal(a) })),
      ...people.map((p) => ({ y: p.y, draw: () => drawPerson(p) })),
      ...vehicles.map((v) => ({ y: v.y, draw: () => drawVehicle(v) })),
    ].sort((a, b) => a.y - b.y)
    for (const item of order) item.draw()
    for (const b of birds) drawBird(b)
    for (const p of props) drawProp(p)
    drawOranges()
    drawLeashes()
    drawDust()
    if (lightNote) bubble(lightNote.x, lightNote.y - 8 * scale, lightNote.text)
  }

  const observer = new ResizeObserver(() => resize())
  observer.observe(canvas)
  resize()
  tryBg(0)
  tryBg(1)
  tryBg(2)

  return { setEpoch, resize, update, draw, pointer, setPaused, setVideo, setLook, setCave, playGag: (index) => triggerGag(index) }
}
