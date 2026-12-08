import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/600.css'
import '@fontsource/cormorant-garamond/700.css'
import '@fontsource/cormorant-garamond/600-italic.css'
import '@fontsource/manrope/400.css'
import '@fontsource/manrope/500.css'
import '@fontsource/manrope/600.css'
import '@fontsource/manrope/700.css'
import './style.css'
import { CHAIN, EPOCHS, HERO, evolutionRows } from './epochs.js'
import { DIALOGUES } from './dialogues.js'
import { createAudio } from './audio.js'
import { createCityScene } from './cityScene.js'
import { createEffects } from './effects.js'

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
if (reduce) document.documentElement.classList.add('reduce')

const desk = document.querySelector('#desk')
const city = document.querySelector('#city')
const ui = {
  portrait: document.querySelector('#portrait'),
  role: document.querySelector('#role'),
  year: document.querySelector('#year'),
  place: document.querySelector('#place'),
  xp: document.querySelector('#xp-num'),
  mute: document.querySelector('#mute'),
  warp: document.querySelector('#warp'),
  warpYear: document.querySelector('#warp-year'),
  status: document.querySelector('#status'),
}

const audio = createAudio()
const effects = createEffects(document.querySelector('#fx'), document.querySelector('#flash'))
const scene = createCityScene(city, {
  sound: (name, gain) => audio.play(name, gain),
})

const state = {
  epoch: 0,
  phase: 'title',
  step: 0,
  xp: 0,
  mood: 'neutral',
  moodTimer: 0,
  busy: false,
  stamped: false,
  quizLocked: false,
  quizFirst: true,
  quizPicked: null,
  fixed: [],
  repairOrder: [],
  home: null,
  cave: false,
  quizOptions: [],
  hint: '',
  chain: [null, null, null],
  pool: [],
  shake: false,
  talk: null,
  talkSeen: {},
}

const soundIcon = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 4V5L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4.03v8.06A4.5 4.5 0 0 0 16.5 12zM14 3.23v2.06a7 7 0 0 1 0 13.42v2.06a9 9 0 0 0 0-17.54z"/></svg>`
const muteIcon = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 4V5L7 9H3zm13.1 3 2.4-2.4 1.4 1.4L17.5 13.4l2.4 2.4-1.4 1.4-2.4-2.4-2.4 2.4-1.4-1.4 2.4-2.4-2.4-2.4 1.4-1.4z"/></svg>`

function esc(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

const REPAIR = [
  { id: 'cell', name: 'Батарея', verb: 'Вставить батарею' },
  { id: 'wire', name: 'Провод', verb: 'Прижать провод' },
  { id: 'lamp', name: 'Лампа', verb: 'Вкрутить лампу' },
  { id: 'screw', name: 'Винт', verb: 'Затянуть винт' },
]

const HOMES = [
  { epoch: 0, year: 1885, title: '1885, губернский Минск', text: 'Сургуч, пролётка и вечер, в котором никто не требует токен.' },
  { epoch: 1, year: 1965, title: '1965, Ворота Минска', text: 'Троллейбус, газета и площадь, где часы ещё золотые.' },
  { epoch: 2, year: 2026, title: '2026, Немига', text: 'Набережная, кофе и подпись, которая ставится с телефона.' },
]

function shuffle(list) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

function chainById(id) {
  return CHAIN.find((item) => item.id === id)
}

function paintMute() {
  const muted = audio.muted
  ui.mute.setAttribute('aria-pressed', String(muted))
  ui.mute.setAttribute('aria-label', muted ? 'Включить звук' : 'Выключить звук')
  ui.mute.innerHTML = muted ? muteIcon : soundIcon
}

function setMood(mood, seconds = 0) {
  state.mood = mood
  state.moodTimer = seconds
  ui.portrait.className = `portrait costume-${state.epoch + 1} mood-${mood}`
}

function applyEpoch(index) {
  state.epoch = index
  const epoch = EPOCHS[index]
  document.body.dataset.epoch = String(index + 1)
  ui.year.textContent = String(epoch.year)
  ui.place.textContent = epoch.place
  ui.role.textContent = epoch.profession
  city.setAttribute('aria-label', `${epoch.place}, ${epoch.year} год`)
  const theme = ['#1c140e', '#3d2a28', '#12343a'][index]
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme)
  ui.portrait.className = `portrait costume-${index + 1} mood-${state.mood}`
  scene.setEpoch(index)
  audio.setEpoch(index)
}

function grant(amount, x, y, mark = '📜') {
  if (!amount) return
  state.xp += amount
  ui.xp.textContent = String(state.xp)
  if (x == null) return
  const floater = document.createElement('div')
  floater.className = 'floater'
  floater.textContent = `+${amount} ${mark}`
  floater.style.left = `${x}px`
  floater.style.top = `${y}px`
  document.body.appendChild(floater)
  setTimeout(() => floater.remove(), 900)
}

function pointOf(element) {
  const rect = element.getBoundingClientRect()
  return { x: rect.left + rect.width / 2, y: rect.top + 8 }
}

function statusFor() {
  const epoch = EPOCHS[state.epoch]
  if (state.phase === 'title') return 'Начало. Хроники госслужбы, Минск.'
  if (state.phase === 'intro') return `${epoch.chapter}. ${epoch.profession}.`
  if (state.phase === 'work' || state.phase === 'seal') return `${epoch.work.docTitle}. ${state.step} из ${epoch.work.steps}.`
  if (state.phase === 'quiz') return 'Мини-дело. Выберите ответ.'
  if (state.phase === 'remote') return 'Найден пульт времени.'
  if (state.phase === 'chain') return 'Соберите цепочку профессии.'
  if (state.phase === 'repair') return 'Починка пульта. Узлы строго по порядку.'
  if (state.phase === 'choose') return 'Выберите, в какой эпохе остаться.'
  if (state.phase === 'stay') return `Минск, ${state.home?.year}. Кажется, получилось.`
  if (state.phase === 'cave') return 'Пещера. Пульт отправил Адама до всяких кодексов.'
  return 'Карточка эволюции юриста.'
}

function docMarkup(epoch) {
  if (epoch.work.kind === 'sign') {
    const items = epoch.work.lines
      .map((line, index) => {
        const done = index < state.step
        return `<li class="${done ? 'done' : ''}"><span>${done ? '✓' : '○'}</span>${esc(line)}</li>`
      })
      .join('')
    return `<ul class="files">${items}</ul>`
  }
  if (state.step === 0) {
    return `<p class="empty-doc">${epoch.work.kind === 'type' ? 'Чистый лист в каретке.' : 'Чистый гербовый лист.'}</p>`
  }
  return `<div class="doc-body">${esc(epoch.work.lines.slice(0, state.step).join('\n'))}</div>`
}

function markMarkup(epoch) {
  if (state.phase !== 'seal' && !state.stamped) return ''
  const kind = epoch.work.kind
  const label = kind === 'ink' ? 'АН' : kind === 'type' ? 'ЮРКОНС' : 'ЭЦП'
  return `<div class="mark kind-${kind} ${state.stamped ? 'show' : ''}"><span>${label}</span></div>`
}

function render() {
  const epoch = EPOCHS[state.epoch]
  desk.innerHTML = view(epoch)
  desk.scrollTop = 0
  ui.status.textContent = statusFor()
}

function view(epoch) {
  if (state.phase === 'title') return titleView()
  if (state.phase === 'intro') return introView(epoch)
  if (state.phase === 'work' || state.phase === 'seal') return workView(epoch)
  if (state.phase === 'quiz') return quizView(epoch)
  if (state.phase === 'remote') return remoteView(epoch)
  if (state.phase === 'chain') return chainView(epoch)
  if (state.phase === 'repair') return repairView()
  if (state.phase === 'choose') return chooseView()
  if (state.phase === 'stay') return stayView()
  if (state.phase === 'cave') return caveView()
  return cardView()
}

function titleView() {
  return `
    <div class="panel solo">
      <p class="kicker">Минск · три эпохи права</p>
      <h1>Хроники Госслужбы</h1>
      <p class="lede">${esc(HERO.name)} находит в шкафу пульт, которого не должно быть в 1885 году, и проваливается сквозь имена своей профессии: империя, БССР, республика.</p>
      <button type="button" class="act" data-action="start" data-primary>Начать службу</button>
      <p class="tip">Пробел — основное действие. Звук включается с первого клика, кнопка в углу его глушит.</p>
    </div>`
}

function introView(epoch) {
  return `
    <div class="panel solo">
      <p class="kicker">${esc(epoch.chapter)} из III · ${esc(epoch.place)}</p>
      <h1>${esc(epoch.introTitle)}</h1>
      <p class="lede">${esc(epoch.intro)}</p>
      <p class="role-line">${esc(epoch.profession)}</p>
      <button type="button" class="act" data-action="begin" data-primary>К делу</button>
    </div>`
}

function workView(epoch) {
  const total = epoch.work.steps
  const sealing = state.phase === 'seal'
  const progress = Math.round((state.step / total) * 100)
  return `
    <div class="panel">
      <div class="panel-inner">
        <article class="doc doc-${epoch.work.kind}">
          <header>
            <span class="kicker">${esc(epoch.chapter)}</span>
            <h2>${esc(epoch.work.docTitle)}</h2>
          </header>
          ${docMarkup(epoch)}
          ${markMarkup(epoch)}
        </article>
        <div class="side">
          <p class="narr">${esc(sealing ? epoch.work.doneNarration : epoch.work.narration)}</p>
          <div class="bar" aria-hidden="true"><div style="width:${progress}%"></div></div>
          <p class="count">${state.step} / ${total}</p>
          <button type="button" class="act" data-action="${sealing ? 'seal' : 'work'}" data-primary>${esc(sealing ? epoch.work.sealAction : epoch.work.action)}</button>
          <p class="tip">${esc(epoch.tip)}</p>
        </div>
      </div>
    </div>`
}

function quizView(epoch) {
  const quiz = epoch.quiz
  const options = state.quizOptions
    .map((option, index) => {
      const picked = state.quizPicked === option
      const klass = picked ? (option.correct ? 'is-right' : 'is-wrong') : state.quizLocked && option.correct ? 'is-right' : ''
      return `<button type="button" class="choice ${klass}" data-action="quiz" data-i="${index}" ${state.quizLocked ? 'disabled' : ''}>${esc(option.text)}</button>`
    })
    .join('')
  const extra = state.quizLocked
    ? `<p class="explain">${esc(quiz.explain)}</p><button type="button" class="act" data-action="next" data-primary>Дальше</button>`
    : state.hint
      ? `<p class="hint">${esc(state.hint)}</p>`
      : ''
  return `
    <div class="panel solo">
      <p class="kicker">${esc(epoch.chapter)} · мини-дело</p>
      <h1>Вопрос по эпохе</h1>
      <p class="lede">${esc(quiz.question)}</p>
      <div class="choices ${state.shake ? 'shake' : ''}">${options}</div>
      ${extra}
    </div>`
}

function remoteView(epoch) {
  return `
    <div class="panel solo">
      <p class="kicker">${esc(epoch.remote.kicker)}</p>
      <svg class="remote" viewBox="0 0 160 86" aria-hidden="true">
        <rect x="6" y="12" width="148" height="62" rx="14" fill="#c4964e" stroke="#6d521f" stroke-width="3"/>
        <circle cx="46" cy="43" r="16" fill="#7a221c"/>
        <circle cx="46" cy="43" r="7" fill="#e4b15a"/>
        <rect x="78" y="28" width="58" height="30" rx="6" fill="#1c140e"/>
        <text x="107" y="48" text-anchor="middle" fill="#e4b15a" font-size="14" font-family="Cormorant Garamond, Georgia, serif">${epoch.year}</text>
      </svg>
      <p class="lede">${esc(epoch.remote.text)}</p>
      <button type="button" class="act" data-action="remote" data-primary>${esc(epoch.remote.action)}</button>
    </div>`
}

function chainView(epoch) {
  const slots = state.chain
    .map((id, index) => {
      const item = id ? chainById(id) : null
      if (!item) {
        return `<div class="slot empty"><em>${index + 1}</em><span>${['сначала', 'затем', 'теперь'][index]}</span></div>`
      }
      return `<button type="button" class="slot filled" data-action="unplace" data-i="${index}"><em>${item.year}</em><strong>${esc(item.title)}</strong><span>${esc(item.note)}</span></button>`
    })
    .join('')
  const pool = state.pool
    .map((id) => {
      const item = chainById(id)
      return `<button type="button" class="token" data-action="place" data-id="${item.id}"><b>${esc(item.year)}</b> ${esc(item.title)}</button>`
    })
    .join('')
  const ready = state.chain.every(Boolean)
  return `
    <div class="panel solo">
      <p class="kicker">${esc(epoch.chapter)} · финальное дело</p>
      <h1>Цепочка профессии</h1>
      <p class="lede">${esc(epoch.chainIntro)}</p>
      <div class="slots ${state.shake ? 'shake' : ''}">${slots}</div>
      <div class="pool">${pool || '<p class="tip">Все карточки разложены.</p>'}</div>
      ${state.hint ? `<p class="hint">${esc(state.hint)}</p>` : ''}
      <button type="button" class="act" data-action="check" data-primary ${ready ? '' : 'disabled'}>Стабилизировать время</button>
    </div>`
}

function cardView() {
  const rows = evolutionRows()
    .map(
      (row) => `
      <tr>
        <td data-label="Эпоха">${esc(row.epoch)}</td>
        <td data-label="Профессия">${esc(row.profession)}</td>
        <td data-label="Источник права">${esc(row.source)}</td>
        <td data-label="Главный документ">${esc(row.document)}</td>
      </tr>`,
    )
    .join('')
  const line = CHAIN.map((item) => item.title).join(' → ')
  return `
    <div class="panel solo certificate">
      <p class="kicker">Время стабилизировано</p>
      <h1>Карточка эволюции юриста</h1>
      <p class="lede">${esc(HERO.name)} пронёс одну работу сквозь три имени. ${esc(line)}.</p>
      <div class="table-wrap">
        <table class="evo">
          <thead>
            <tr>
              <th>Эпоха</th>
              <th>Профессия</th>
              <th>Источник права</th>
              <th>Главный документ</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <p class="xp-line">Опыт службы: <strong>${state.xp} 📜</strong></p>
      <p class="tip">Учебная зарисовка для студентов юрфака, не справочник по действующему праву. Пульт при этом всё ещё тёплый.</p>
      <button type="button" class="act" data-action="repair" data-primary>Починить пульт</button>
      <button type="button" class="act quiet" data-action="replay">Пройти заново</button>
    </div>`
}

function enterPhase(phase) {
  state.phase = phase
  state.stamped = false
  state.shake = false
  state.hint = ''
  if (phase === 'work') state.step = 0
  if (phase === 'quiz') {
    state.quizLocked = false
    state.quizPicked = null
    state.quizFirst = true
    state.quizOptions = shuffle(EPOCHS[state.epoch].quiz.options)
  }
  if (phase === 'chain') {
    state.chain = [null, null, null]
    state.pool = shuffle(CHAIN.map((item) => item.id))
  }
  if (phase === 'repair') {
    state.fixed = []
    state.repairOrder = shuffle(REPAIR.map((part) => part.id))
    state.hint = ''
  }
  render()
}

function repairView() {
  const done = new Set(state.fixed)
  const ready = state.fixed.length === REPAIR.length
  const next = REPAIR[state.fixed.length]
  const parts = state.repairOrder
    .map((id) => REPAIR.find((part) => part.id === id))
    .map((part) => {
      const installed = done.has(part.id)
      return `<button type="button" class="token ${installed ? 'is-right' : ''}" data-action="fix" data-part="${part.id}" ${installed ? 'disabled' : ''}>${installed ? '✓' : ''} ${esc(part.verb)}</button>`
    })
    .join('')
  const screen = ready ? 'ГОТОВ' : next ? `${state.fixed.length}/4` : '—'
  return `
    <div class="panel solo">
      <p class="kicker">После карточки · починка</p>
      <h1>Собрать пульт</h1>
      <p class="lede">Адам решает починить его сам: договоров он собрал достаточно. Четыре узла, строго снизу вверх: батарея, провод, лампа, винт.</p>
      <svg class="remote ${ready ? 'is-live' : ''}" viewBox="0 0 160 86" aria-hidden="true">
        <rect x="6" y="12" width="148" height="62" rx="14" fill="${ready ? '#d7a85a' : '#8a7048'}" stroke="#6d521f" stroke-width="3"/>
        <circle cx="46" cy="43" r="16" fill="${done.has('lamp') ? '#7a221c' : '#3a3030'}"/>
        <circle cx="46" cy="43" r="7" fill="${done.has('lamp') ? '#ffe08a' : '#2a2420'}"/>
        <rect x="78" y="28" width="58" height="30" rx="6" fill="#1c140e"/>
        <text x="107" y="48" text-anchor="middle" fill="#e4b15a" font-size="13" font-family="Cormorant Garamond, Georgia, serif">${screen}</text>
      </svg>
      <div class="pool ${state.shake ? 'shake' : ''}">${parts}</div>
      ${state.hint ? `<p class="hint">${esc(state.hint)}</p>` : ''}
      <button type="button" class="act" data-action="choose" data-primary ${ready ? '' : 'disabled'}>Выбрать, где жить</button>
    </div>`
}

function chooseView() {
  const buttons = HOMES.map(
    (home) => `
      <button type="button" class="choice" data-action="home" data-epoch="${home.epoch}">
        <strong>${esc(home.title)}</strong>
        <span>${esc(home.text)}</span>
      </button>`,
  ).join('')
  return `
    <div class="panel solo">
      <p class="kicker">Пульт слушается</p>
      <h1>Где Адаму жить</h1>
      <p class="lede">Впервые год можно не ловить, а выбрать. Три Минска, одна жизнь.</p>
      <div class="choices">${buttons}</div>
    </div>`
}

function stayView() {
  const home = state.home
  return `
    <div class="panel solo">
      <p class="kicker">Кажется, получилось</p>
      <h1>Минск, ${home.year}</h1>
      <p class="lede">Табло ровное. ${esc(home.title.split(', ')[1] || home.title)} стоит на месте. Пульт больше не рвёт дату. Можно остаться.</p>
      <button type="button" class="act" data-action="stay" data-primary>Остаться здесь</button>
    </div>`
}

function caveView() {
  return `
    <div class="panel solo">
      <p class="kicker">Ошибка в квалификации</p>
      <h1>Адам юрист, а не учёный</h1>
      <p class="lede">Всё было хорошо. Год держался, город стоял. Но пульт чинил юрист: схему он собрал как договор, по пунктам и с верой в порядок. Контакт этого не пережил.</p>
      <p class="lede">Пульт глючит так сильно, что цифры срываются с табло. Адама выбрасывает туда, где ещё нет ни Минска, ни кодексов.</p>
      <p class="cave-year">≈ 40 000 до н. э.</p>
      <p class="tip">Пещера. Костёр. Портфель с гербовой бумагой. Свидетелей нет, зато есть мамонт.</p>
      <button type="button" class="act" data-action="replay" data-primary>Пройти заново</button>
    </div>`
}

function burstKind(kind) {
  if (kind === 'sign') return 'digital'
  if (kind === 'type') return 'ink'
  return 'ink'
}

function onWork(element) {
  const epoch = EPOCHS[state.epoch]
  if (state.phase !== 'work') return
  const at = pointOf(element)
  state.step += 1
  grant(10, at.x, at.y)
  audio.play(epoch.work.clickSound)
  effects.burst(at.x, at.y + 20, burstKind(epoch.work.kind))
  if (epoch.work.kind === 'type') {
    setTimeout(() => audio.play('key'), 45)
    setTimeout(() => audio.play('key'), 95)
  }
  if (state.step >= epoch.work.steps) {
    state.phase = 'seal'
    setMood('smile', 1.2)
  }
  render()
}

function onSeal(element) {
  const epoch = EPOCHS[state.epoch]
  if (state.phase !== 'seal') return
  state.busy = true
  state.stamped = true
  const at = pointOf(element)
  audio.play(epoch.work.sealSound)
  const kind = epoch.work.kind === 'sign' ? 'digital' : epoch.work.kind === 'type' ? 'stamp' : 'seal'
  effects.burst(at.x, at.y, kind)
  grant(15, at.x, at.y - 10)
  setMood('smile', 1.6)
  render()
  window.setTimeout(() => {
    state.busy = false
    enterPhase(epoch.quiz ? 'quiz' : 'chain')
  }, reduce ? 200 : 760)
}

function onQuiz(element) {
  if (state.quizLocked) return
  const option = state.quizOptions[Number(element.dataset.i)]
  if (!option) return
  const at = pointOf(element)
  state.quizPicked = option
  if (option.correct) {
    state.quizLocked = true
    audio.play('correct')
    setMood('smile', 2.4)
    grant(state.quizFirst ? 25 : 10, at.x, at.y)
    effects.burst(at.x, at.y, 'gold')
  } else {
    state.quizFirst = false
    state.hint = option.hint
    state.shake = true
    audio.play('wrong')
    setMood('think', 1.5)
  }
  render()
  state.shake = false
}

function onPlace(id) {
  const index = state.chain.findIndex((slot) => !slot)
  if (index < 0) return
  state.chain[index] = id
  state.pool = state.pool.filter((item) => item !== id)
  state.hint = ''
  audio.play('ui')
  render()
}

function onUnplace(index) {
  const id = state.chain[index]
  if (!id) return
  state.chain[index] = null
  state.pool.push(id)
  audio.play('ui')
  render()
}

function onCheck(element) {
  if (!state.chain.every(Boolean)) return
  const at = pointOf(element)
  if (state.chain.join(',') === CHAIN.map((item) => item.id).join(',')) {
    audio.play('correct')
    effects.burst(at.x, at.y, 'gold')
    grant(40, at.x, at.y)
    setMood('smile', 3)
    enterPhase('card')
    return
  }
  state.hint = 'Порядок эпох: от гербовой бумаги к электронной подписи.'
  state.shake = true
  audio.play('wrong')
  setMood('think', 1.4)
  render()
  state.shake = false
}

function replay() {
  closeTalk(false)
  state.talkSeen = {}
  state.xp = 0
  state.step = 0
  state.busy = false
  state.fixed = []
  state.home = null
  state.cave = false
  document.body.classList.remove('glitching')
  ui.xp.textContent = '0'
  setMood('neutral', 0)
  scene.setCave(false)
  applyEpoch(0)
  enterPhase('title')
}

function onFix(id) {
  const next = REPAIR[state.fixed.length]
  if (!next || state.fixed.includes(id)) return
  if (id !== next.id) {
    state.shake = true
    state.hint = 'Не тот узел. Снизу вверх: батарея, провод, лампа, винт.'
    audio.play('wrong')
    setMood('think', 1)
    render()
    state.shake = false
    return
  }
  state.fixed.push(id)
  state.hint = ''
  audio.play(id === 'lamp' ? 'notify' : 'ui')
  if (state.fixed.length === REPAIR.length) {
    audio.play('correct')
    setMood('smile', 1.6)
  }
  render()
}

function onHome(index) {
  const home = HOMES.find((item) => item.epoch === index)
  if (!home || state.busy) return
  state.home = home
  state.busy = true
  audio.play('teleport')
  effects.flash()
  applyEpoch(index)
  setMood('smile', 2)
  window.setTimeout(() => {
    state.busy = false
    enterPhase('stay')
  }, reduce ? 180 : 880)
}

function showCave() {
  state.cave = true
  document.body.dataset.epoch = '4'
  ui.year.textContent = '40 000'
  ui.place.textContent = 'до н. э.'
  ui.role.textContent = 'Юрист без кодекса'
  city.setAttribute('aria-label', 'Пещера задолго до Минска')
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#1a100c')
  ui.portrait.className = 'portrait costume-4 mood-surprise'
  scene.setCave(true)
}

function onStay() {
  if (state.busy) return
  state.busy = true
  audio.play('teleport')
  effects.flash()
  document.body.classList.add('glitching')
  setMood('surprise', 0)
  window.setTimeout(() => audio.play('wrong'), 160)
  window.setTimeout(() => audio.play('oy'), 340)
  window.setTimeout(() => {
    document.body.classList.remove('glitching')
    showCave()
    state.busy = false
    enterPhase('cave')
  }, reduce ? 180 : 760)
}

function closeTalk(finished) {
  const id = state.talk?.id
  state.talk = null
  scene.setPaused(false)
  renderTalk()
  if (finished && id && !state.talkSeen[id]) {
    state.talkSeen[id] = true
    grant(10, window.innerWidth / 2, 96, state.epoch === 0 ? '📜' : '⚖️')
    audio.play('correct')
    setMood('smile', 1.6)
  }
}

function renderTalk() {
  const root = document.querySelector('#talk')
  const talk = state.talk
  if (!root) return
  if (!talk) {
    root.hidden = true
    return
  }
  root.hidden = false
  root.querySelector('#talk-kicker').textContent = talk.kicker
  root.querySelector('#talk-title').textContent = talk.title
  const log = root.querySelector('#talk-log')
  log.innerHTML = talk.lines
    .slice(0, talk.shown)
    .map(
      (line) => `
      <p class="talk-line ${line.who === 'adam' ? 'is-adam' : ''}">
        <b>${esc(line.name)}</b>
        <span>${esc(line.text)}</span>
      </p>`,
    )
    .join('')
  const next = root.querySelector('#talk-next')
  next.textContent = talk.shown >= talk.lines.length ? 'Закончить разговор' : 'Дальше'
  log.scrollTop = log.scrollHeight
}

function openTalk(id) {
  const data = DIALOGUES[id]
  if (!data || state.talk) return
  state.talk = { ...data, lines: data.lines, shown: 1 }
  scene.setPaused(true)
  setMood('think', 1.2)
  renderTalk()
}

function advanceTalk() {
  if (!state.talk) return
  if (state.talk.shown < state.talk.lines.length) {
    state.talk.shown += 1
    const line = state.talk.lines[state.talk.shown - 1]
    setMood(line.who === 'adam' ? 'smile' : 'think', 1.3)
    audio.play('ui')
    renderTalk()
    return
  }
  closeTalk(true)
}

async function warpTo(next) {
  if (state.busy) return
  closeTalk(false)
  state.busy = true
  setMood('surprise', 0)
  audio.play('teleport')
  effects.flash()
  if (!reduce) document.body.classList.add('warping')
  ui.warp.classList.add('open')
  ui.warp.setAttribute('aria-hidden', 'false')
  const from = EPOCHS[state.epoch].year
  const to = EPOCHS[next].year
  ui.warpYear.textContent = String(from)
  await rollYear(from, to, () => applyEpoch(next))
  document.body.classList.remove('warping')
  ui.warp.classList.remove('open')
  ui.warp.setAttribute('aria-hidden', 'true')
  state.busy = false
  setMood('surprise', 2.2)
  enterPhase('intro')
}

function rollYear(from, to, onMid) {
  return new Promise((resolve) => {
    if (reduce) {
      onMid()
      ui.warpYear.textContent = String(to)
      resolve()
      return
    }
    const started = performance.now()
    let mid = false
    const tick = (now) => {
      const k = Math.min(1, (now - started) / 1700)
      if (!mid && k > 0.42) {
        mid = true
        onMid()
      }
      const shown = k < 0.72 ? Math.round(from + (to - from) * k + Math.sin(now / 45) * 16) : to
      ui.warpYear.textContent = String(shown)
      ui.year.textContent = String(shown)
      if (k < 1) requestAnimationFrame(tick)
      else resolve()
    }
    requestAnimationFrame(tick)
  })
}

desk.addEventListener('click', (event) => {
  const target = event.target.closest('[data-action]')
  if (!target || state.busy) return
  audio.unlock()
  const action = target.dataset.action
  if (action === 'start') enterPhase('intro')
  else if (action === 'begin') enterPhase('work')
  else if (action === 'work') onWork(target)
  else if (action === 'seal') onSeal(target)
  else if (action === 'quiz') onQuiz(target)
  else if (action === 'next') enterPhase('remote')
  else if (action === 'remote') {
    const next = state.epoch + 1
    if (EPOCHS[next]) warpTo(next)
  } else if (action === 'place') onPlace(target.dataset.id)
  else if (action === 'unplace') onUnplace(Number(target.dataset.i))
  else if (action === 'check') onCheck(target)
  else if (action === 'repair') enterPhase('repair')
  else if (action === 'fix') onFix(target.dataset.part)
  else if (action === 'choose') {
    if (state.fixed.length === REPAIR.length) enterPhase('choose')
  } else if (action === 'home') onHome(Number(target.dataset.epoch))
  else if (action === 'stay') onStay()
  else if (action === 'replay') replay()
})

city.addEventListener('pointerdown', (event) => {
  if (state.talk) return
  audio.unlock()
  const rect = city.getBoundingClientRect()
  const hit = scene.pointer(event.clientX - rect.left, event.clientY - rect.top)
  if (!hit) return
  if (hit.talk) openTalk(hit.talk)
  if (hit.sound) audio.play(hit.sound)
  if (hit.xp) {
    grant(hit.xp, rect.left + hit.x, rect.top + hit.y, hit.mark || '📜')
    setMood('smile', 1.1)
    effects.burst(rect.left + hit.x, rect.top + hit.y, 'gold')
  }
})

city.addEventListener('pointermove', (event) => {
  const rect = city.getBoundingClientRect()
  scene.setLook((event.clientX - rect.left) / rect.width * 2 - 1, (event.clientY - rect.top) / rect.height * 2 - 1)
})
city.addEventListener('pointerleave', () => scene.setLook(0, 0))

document.querySelector('#talk').addEventListener('click', (event) => {
  const button = event.target.closest('[data-talk]')
  if (!button) return
  audio.unlock()
  if (button.dataset.talk === 'next') advanceTalk()
  else closeTalk(false)
})

ui.mute.addEventListener('click', () => {
  const muted = audio.toggleMute()
  if (!muted) audio.unlock()
  paintMute()
})

window.addEventListener('keydown', (event) => {
  if (state.talk) {
    if (event.code === 'Escape') {
      event.preventDefault()
      closeTalk(false)
    } else if ((event.code === 'Space' || event.code === 'Enter') && !event.repeat) {
      event.preventDefault()
      advanceTalk()
    }
    return
  }
  if (event.code !== 'Space' && event.code !== 'Enter') return
  if (event.repeat || state.busy) return
  const active = document.activeElement
  if (active && active.tagName === 'BUTTON' && !active.disabled) {
    if (event.code === 'Space') {
      event.preventDefault()
      active.click()
    }
    return
  }
  if (event.code === 'Space') event.preventDefault()
  desk.querySelector('[data-primary]:not(:disabled)')?.click()
})

let last = performance.now()
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  if (state.moodTimer > 0) {
    state.moodTimer -= dt
    if (state.moodTimer <= 0) setMood('neutral', 0)
  }
  scene.update(dt)
  effects.update(dt)
  scene.draw()
  effects.draw()
  requestAnimationFrame(frame)
}

const VIDEO_NAMES = ['эпоха 1.mp4', 'эпоха1.mp4', 'Эпоха 1.mp4', 'эпоха 1.webm', 'bg_epoch_1.mp4', 'epoch_1.mp4']

function bootVideo() {
  const video = document.querySelector('#epoch-video')
  if (!video) return
  let index = 0
  const tryNext = () => {
    if (index >= VIDEO_NAMES.length) {
      document.body.classList.remove('has-video')
      scene.setVideo(false)
      if (!video.dataset.gaveUp) {
        video.dataset.gaveUp = '1'
        video.removeAttribute('src')
        try { video.load() } catch { /* the element stays idle */ }
      }
      return
    }
    video.src = `${import.meta.env.BASE_URL}assets/${encodeURIComponent(VIDEO_NAMES[index])}`
    index += 1
    video.load()
  }
  video.addEventListener('error', tryNext)
  video.addEventListener('loadeddata', () => {
    document.body.classList.add('has-video')
    scene.setVideo(true)
    if (!reduce && audio.started && document.body.dataset.epoch === '1') video.play().catch(() => {})
  })
  video.muted = true
  video.loop = true
  video.playsInline = true
  tryNext()
}

function armAudio() {
  audio.unlock()
  const video = document.querySelector('#epoch-video')
  if (!video || reduce || !document.body.classList.contains('has-video')) return
  if (document.body.dataset.epoch === '1') video.play().catch(() => {})
}

document.addEventListener('pointerdown', armAudio, { capture: true })
document.addEventListener('touchstart', armAudio, { capture: true })
document.addEventListener('click', armAudio, { capture: true })
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') audio.unlock()
})

paintMute()
applyEpoch(0)
enterPhase('title')
bootVideo()
requestAnimationFrame(frame)

if (import.meta.env.DEV) window.__minsk = { scene, applyEpoch, enterPhase, openTalk }
