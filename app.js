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
  text: normalize([item.name, item.sample, item.group, ...item.stats, ...item.notes,
    item.tags, item.pick, item.example, item.filters].join(' ').replace(/<[^>]+>|[*%]/g, ''))
}))

// В игре вместо # стоит число. Сохраняем запросы по одному числу и обозначения Т15, Т16.
function propertyTerms(value) {
  const raw = value.replaceAll('%', '')
  const words = raw.replace(/(^|\s)[+\-−]?(?:\d+(?:[.,]\d+)?|#)(?=\s|$)/g, ' ').trim()
  return (/[а-яa-z]/.test(words) ? words : raw).split(/\s+/)
}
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

function art(id) {
  return `<img class="art" src="assets/gear/${id}.webp" alt="">`
}

function statLine(line) {
  return line.replace(/\*([^*]+)\*/g, '<b>$1</b>')
}

const itemModes = document.querySelectorAll('.item-mode button')
const gameNote = $('#mode-note').textContent
let explain = false
for (const button of itemModes) {
  button.onclick = () => {
    explain = button.value === 'notes'
    itemModes.forEach(b => b.setAttribute('aria-pressed', b === button))
    $('#mode-note').textContent = explain
      ? 'Пояснения идут в том же порядке, что и свойства. Открой предмет, чтобы увидеть их рядом.'
      : gameNote
    grid.classList.toggle('explained', explain)
    render()
  }
}

function card(item) {
  const priority = item.first ? 'В первую очередь' : item.link ? 'Проверить цену' : 'Выборочно'
  const lines = explain ? item.notes : item.stats
  const stats = lines.map(line => `<li>${statLine(line)}</li>`).join('')
  const marked = saved.has(item.id)
  return `<article class="card${item.first ? ' first' : ''}${item.link ? ' special' : ''}" data-id="${item.id}">
    <div class="card-top">${art(item.id)}
      <div><p class="priority">${priority}</p>
        <h2><button class="open" aria-haspopup="dialog">${item.name}</button></h2>
      </div>
      <button class="favorite" aria-label="В избранное · ${item.name}" aria-pressed="${marked}">${icon('mark')}</button>
    </div>
    <div class="item-face">
      <p>${item.sample || 'Кости Бездны'}</p>
      <ul>${stats}</ul>
    </div>
    <span class="next">Пояснения ${icon('east')}</span>
  </article>`
}

function render() {
  const terms = propertyTerms(normalize(query.value))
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
  const currency = item.id === 'currency'
  const target = currency
    ? '<a href="#abyss-loot" class="gold-button">Где искать кости</a>'
    : $('#trade').outerHTML.replace('id="trade"', '')
  const rows = item.stats.map((stat, i) =>
    `<div><dt>${statLine(stat)}</dt><dd>${item.notes[i]}</dd></div>`).join('')
  $('#content').innerHTML = `
    <div class="card-top">${art(item.id)}<div><p class="eyebrow">${item.name}</p>
      <h2 id="detail-title">${item.sample || 'Кости Бездны'}</h2></div></div>
    <div class="stat-head"><span>${currency ? 'Название в игре' : 'Пример свойств в игре'}</span><span>Что это значит</span></div>
    <dl class="stat-guide">${rows}</dl>
    <h3>Как оценить</h3><p>${item.pick}</p>
    <p class="stat-example">${item.example}</p>
    <div class="compare"><h3>${currency ? 'Как обменять' : 'Что задать в поиске'}</h3><p>${item.filters}</p></div>
    <div class="actions">${target}<a href="${url}" target="_blank" rel="noopener">PoE2DB ${icon('out')}</a></div>`
  if (item.damage) setupCalculator(item.damage)
  dialog.showModal()
  dialog.scrollTop = 0
}

function setupCalculator(damage) {
  const calc = $('#calculator').content.cloneNode(true)
  const fields = [...calc.querySelectorAll('input')]
  const output = calc.querySelector('output')
  function update() {
    const values = fields.map(field => field.value.trim().replace(',', '.'))
    const [low, high, rate] = values.map(Number)
    const ok = values.every(v => /^\d+(\.\d+)?$/.test(v)) && low <= high && high > 0 && rate > 0
    const dps = (low + high) / 2 * rate
    output.textContent = ok ? 'Физический DPS ≈ ' + dps.toLocaleString('ru-RU', { maximumFractionDigits: 1 }) : 'Проверь диапазон урона и скорость.'
  }
  fields.forEach((field, i) => {
    field.value = damage[i]
    field.addEventListener('input', update)
  })
  update()
  $('.actions').before(calc)
}

$('.close').onclick = () => dialog.close()
dialog.addEventListener('click', event => {
  if (event.target === dialog || event.target.closest('a[href^="#"]')) dialog.close()
})
dialog.addEventListener('close', () => {
  if (location.hash.startsWith('#item-') && !dialog.open) history.replaceState(null, '', '#items')
})

document.querySelectorAll('.checklist input').forEach(box => {
  box.checked = done.has(box.value)
  box.onchange = () => {
    if (box.checked) done.add(box.value)
    else done.delete(box.value)
    save('done', done)
  }
})

render()
