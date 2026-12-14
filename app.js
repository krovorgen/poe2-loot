'use strict'

const $ = sel => document.querySelector(sel)
const query = $('#query')
const grid = $('#cards')
const favorites = $('#favorites')
const groups = document.querySelectorAll('[data-group]')
const dialog = $('#detail')
const normalize = s => s.toLowerCase().replaceAll('ё', 'е').trim()
  .replace(/(?<![а-я])(жизн[а-я]*|здоров[а-я]*|хп|hp|life)(?![а-яa-z])/g, 'жизнь')
  .replace(/(сопротивлен|резист)[а-я]*/g, 'резист')
  .replace(/(скорост|атак|снаряд|холод|молни|умени|приспешник|сапог|перчат|самоцвет)[а-я]*/g, '$1')
const index = items.map(item => ({
  item,
  text: normalize([item.name, item.group, ...item.stats, item.tags, item.pick, item.example, item.filters].join(' ')).replaceAll('*', '')
}))
let group = 'Все'
let savedOnly = false

function read(key) {
  try {
    const values = JSON.parse(localStorage.getItem('loot.v1.' + key))
    if (Array.isArray(values)) return new Set(values)
  } catch {}
  return new Set()
}

function save(key, values) {
  try { localStorage.setItem('loot.v1.' + key, JSON.stringify([...values])) }
  catch { $('#status').textContent = 'Хранилище недоступно. Отметки сохранятся только до обновления страницы.' }
}

const saved = read('saved')
const done = read('done')
const icon = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`

function art(n) {
  const extra = n >= 16
  const x = extra ? (n - 16) * 100 : n % 4 * 100 / 3
  const y = extra ? 50 : Math.floor(n / 4) * 100 / 3
  return `<span aria-hidden="true" class="art${extra ? ' extra' : ''}" style="background-position:${x}% ${y}%"></span>`
}

function card(item) {
  const priority = item.first ? 'В первую очередь' : item.link ? 'Проверить цену' : 'Выборочно'
  const stats = item.stats.map(s => '<li>' + s.replace(/\*([^*]+)\*/g, '<b>$1</b>') + '</li>').join('')
  const marked = saved.has(item.id)
  return `<article class="card${item.first ? ' first' : ''}${item.link ? ' special' : ''}" data-id="${item.id}">
    <div class="card-top">${art(item.art)}
      <div><p class="priority">${priority}</p>
        <h2><button class="open" aria-haspopup="dialog">${item.name}</button></h2>
      </div>
      <button class="favorite" aria-label="В избранное · ${item.name}" aria-pressed="${marked}">${icon('mark')}</button>
    </div>
    <ul>${stats}</ul><span class="next">${icon('arrow')}</span>
  </article>`
}

function render() {
  const terms = normalize(query.value).replaceAll('%', '').split(/\s+/)
  const visible = index.filter(({ item, text }) => (group === 'Все' || group === item.group) &&
    (!savedOnly || saved.has(item.id)) && terms.every(term => text.includes(term)))
  grid.innerHTML = visible.map(row => card(row.item)).join('')
  grid.hidden = !visible.length
  $('#clear').hidden = !query.value
  $('#total').textContent = items.length
  $('#count').textContent = saved.size || ''
  favorites.setAttribute('aria-pressed', savedOnly)
  for (const button of groups) button.setAttribute('aria-pressed', button.dataset.group === group && !(savedOnly && group === 'Все'))
  $('#status').textContent = 'Найдено категорий предметов — ' + visible.length
  $('#empty').hidden = !!visible.length
  if (!visible.length) {
    const none = savedOnly && !saved.size
    $('#empty h2').textContent = none ? 'Пока нет избранных вещей' : 'Совпадений нет'
    $('#empty p').textContent = none ? 'Нажми на закладку в углу карточки, чтобы сохранить её здесь.' : 'Попробуй другой стат или сбрось фильтры.'
  }
}

query.addEventListener('input', render)
$('#clear').onclick = () => { query.value = ''; render(); query.focus() }
$('#reset').onclick = () => {
  query.value = ''
  group = 'Все'
  savedOnly = false
  render()
  query.focus()
}
groups.forEach(button => {
  button.onclick = () => {
    group = button.dataset.group
    if (group === 'Все') savedOnly = false
    render()
  }
})
favorites.onclick = () => {
  savedOnly = !savedOnly
  group = 'Все'
  render()
}
document.addEventListener('keydown', event => {
  if (event.key !== '/' || dialog.open || event.ctrlKey || event.metaKey || event.altKey || document.activeElement === query) return
  event.preventDefault()
  query.focus()
  query.select()
  query.scrollIntoView({block:'center'})
})

grid.onclick = event => {
  const node = event.target.closest('[data-id]')
  if (!node) return
  const id = node.dataset.id
  if (event.target.closest('.favorite')) {
    if (saved.has(id)) saved.delete(id)
    else saved.add(id)
    save('saved', saved)
    render()
    const next = grid.querySelector(`[data-id="${id}"] .favorite`) || favorites
    next.focus({ preventScroll: true })
    return
  }
  showItem(items.find(item => item.id === id))
}

function showItem(item) {
  const url = 'https://poe2db.tw/ru/' + item.db + (item.link ? '' : '#ModifiersCalc')
  const target = item.link
    ? '<a class="gold-button" href="#market">Снимок цен</a>'
    : $('#trade').outerHTML.replace('id="trade"', '')
  $('#content').innerHTML = `
    <div class="card-top">${art(item.art)}<div><p class="eyebrow">${item.group}</p><h2 id="detail-title">${item.name}</h2></div></div>
    <h3>На что смотреть</h3><p>${item.pick}</p>
    <h3>Пример</h3><p>${item.example}</p>
    <div class="compare"><h3>${item.id === 'currency' ? 'Как обменять' : 'Что задать в поиске'}</h3><p>${item.filters}</p></div>
    <div class="actions">${target}<a href="${url}" target="_blank" rel="noopener">PoE2DB ${icon('out')}</a>
      <a href="#bases">Базы для крафта</a></div>`
  if (item.calc) setupCalculator(item.id)
  dialog.showModal()
  dialog.scrollTop = 0
}

function setupCalculator(id) {
  const calc = $('#calculator').content.cloneNode(true)
  const fields = [...calc.querySelectorAll('input')]
  const output = calc.querySelector('output')
  function update() {
    const values = fields.map(field => field.value.trim().replace(',', '.'))
    const [low, high, rate] = values.map(Number)
    const ok = values.every(v => /^\d+(\.\d+)?$/.test(v)) && low <= high && high > 0 && rate > 0
    const dps = (low + high) / 2 * rate
    output.textContent = ok ? 'Физический DPS ≈ ' + dps.toLocaleString('ru-RU', { maximumFractionDigits: 2 }) : 'Проверь диапазон урона и скорость.'
  }
  fields.forEach(field => {
    if (id !== 'bow') field.value = ''
    field.addEventListener('input', update)
  })
  if (id === 'bow') update()
  else output.textContent = 'Средний урон × атаки в секунду'
  $('.actions').before(calc)
}

$('.close').onclick = () => dialog.close()
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close()
  const localLink = event.target.closest('a[href^="#"]')
  if (localLink) {
    event.preventDefault()
    dialog.close()
    const destination = $(localLink.hash)
    if (destination.tagName === 'DETAILS') destination.open = true
    location.hash = localLink.hash
    destination.scrollIntoView()
  }
})

document.querySelectorAll('.checklist input').forEach(box => {
  box.checked = done.has(box.value)
  box.onchange = () => {
    if (box.checked) done.add(box.value)
    else done.delete(box.value)
    save('done', done)
  }
})

for (const link of document.querySelectorAll('.chapter a')) {
  link.target = '_blank'
  link.rel = 'noopener'
}
const sections = [...document.querySelectorAll('main > section')]
const links = [...document.querySelectorAll('nav a')]
function trackSection() {
  const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
  let current = 0
  sections.forEach((section, i) => {
    if (atBottom || section.getBoundingClientRect().top <= 145) current = i
  })
  links.forEach((link, i) => {
    if (i === current) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  })
}
render()
trackSection()
window.addEventListener('scroll', trackSection, { passive: true })
