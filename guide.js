'use strict'

;(() => {
  const pages = {
    t15: ['План фарма Т15', 'Снайпер со Стрелой молнии. Начни с Экспедиции ради журналов. Если предпочитаешь быструю зачистку, проверь Разлом и Делириум.', ['farm', 'Что фармить'], ['earn', 'Доход в час'], ['atlas-plan', 'Атлас и боссы'], ['snapshot', 'Что купить']],
    atlas: ['Прокачка Атласа', $('#intro').textContent, ['points', 'Где брать очки'], ['maps', 'От Т10 до Т15']],
    maps: ['Карты и фарм', 'Лучшими ключами открывай карты с могучим боссом. Для прохода к ним трать запасные ключи пониже.', ['sustain', 'Где брать ключи'], ['farm', 'Сравнение механик'], ['abyss', 'Фарм Бездны']],
    build: ['Снайпер', 'Стрела молнии для зачистки, Громоотвод для боссов. На Т15 сначала проверь защиту, затем урон и расход маны.', ['snapshot', 'Покупки на Т15'], ['gems', 'Связки камней'], ['ascendancy', 'Восхождение']],
    items: ['Оценка предметов', 'Открой карточку, чтобы увидеть пример вещи, нужные свойства и фильтры для поиска на трейде.', ['mods', 'Как читать статы'], ['sell', 'Как продать']],
    sell: ['Продажа добычи', 'Сравнивай вещи с похожими сочетаниями свойств. Сначала проверь два самых ценных, потом добавляй остальные.', ['bases', 'Базы для крафта'], ['market', 'Цены']],
    market: ['Цены в лиге', 'Сверь стоимость расходников и украшений перед продажей. Цены зафиксированы на 14 декабря 2026 года.', ['bones', 'Валюта и кости'], ['catalysts', 'Катализаторы'], ['uniques', 'Украшения']]
  }
  const sections = [...document.querySelectorAll('main > section')]
  const nav = [...document.querySelectorAll('nav a')]
  const finder = $('#finder')
  const keyword = $('#keyword')
  const results = $('#results')

  function showTier(tier) {
    const plans = [
      ['Начни с Т11', 'На Т9–Т10 разведай путь. Первую Т11 пройди с простыми свойствами. Если босс умирает уверенно, следующую Т11 ставь на карту с могучим боссом ради Т12.'],
      ['Собери запас Т11 и попробуй Т12', 'Теперь базовый уровень области 75. Можно фармить древние кости в Бездне. Для продвижения трать Т11 на могучих боссов, Т9–Т10 оставь для прохода.'],
      ['Проверь урон на Т13', 'Потрать Т12 на могучего босса ради Т13. Если зачистка быстрая, а босс затягивается, проверь связку Громоотвода и порядок атак.'],
      ['Переходи на Т14', 'Оставь несколько Т13 для фарма. Первые Т14 пройди без усиления скорости и урона монстров. Если теряешь опыт, проверь сопротивления и восстановление здоровья.'],
      ['Первая Т15', 'Возьми знакомую открытую карту и простой камень. Если Т15 мало, ставь Т14 на могучих боссов. Две простые Т15 отложи для Залов, когда они откроются.'],
      ['Сравни доход за час', 'Выбери <a href="#farm">две механики</a> и пройди по пять Т15 с каждой. Начни с Экспедиции и Разлома. Учти время на продажу и <a href="#earn">сравни чистый доход</a>.']
    ]
    const [title, tip] = plans[tier-10]
    const bonus = tier === 10 ? 40 : 55
    $('.tier-plan').innerHTML = `<h3>${title}</h3><p>${tip}</p>
      <p class="fine">На обычной Т${tier} при <a href="#gates">15 очках по схеме</a> и выполненных заданиях действует +${bonus}% к количеству путевых камней с боссов.</p>`
    for (const b of document.querySelectorAll('.tier-buttons button')) {
      b.setAttribute('aria-pressed', Number(b.value) === tier)
    }
  }
  for (let tier=10; tier<=15; tier++) {
    const btn = document.createElement('button')
    btn.value = tier
    btn.innerHTML = `Т${tier} <small>(${tier+64})</small>`
    btn.onclick = () => {
      showTier(tier)
      save('tier', [tier])
    }
    $('.tier-buttons').append(btn)
  }
  const tier = [...read('tier')][0]
  showTier(Number.isInteger(tier) && tier >= 10 && tier <= 15 ? tier : 14)

  for (const link of document.querySelectorAll('main a[href^="https:"]')) {
    link.target = '_blank'
    link.rel = 'noopener'
  }

  function navigate() {
    const id = location.hash.slice(1) || 't15'
    const item = items.find(i => 'item-' + i.id === id)
    const node = atlas.entries.find(e => e.id === id)
    const target = item ? $('#items') : node ? $('#atlas > .atlas-top') : document.getElementById(id)
    const section = target?.closest('main > section') || $('#atlas')
    const page = section.id
    if (finder.open) finder.close()
    if (dialog.open) dialog.close()
    document.body.dataset.page = page
    for (const element of sections) element.hidden = element !== section
    for (const link of nav) {
      if (link.hash === '#' + page) link.setAttribute('aria-current', 'page')
      else link.removeAttribute('aria-current')
    }
    const [heading, description, ...links] = pages[page]
    document.title = heading + ' · База знаний PoE 2'
    $('#title').textContent = heading
    $('#intro').textContent = description
    $('#to-top').href = '#' + page
    $('.hero-links').innerHTML = links.map(([to, text]) =>
      `<a href="#${to}">${text} ${icon(section.contains(document.getElementById(to)) ? 'down' : 'arrow')}</a>`).join('')
    const sideTree = page === 'atlas' && mechanics.show(id)
    if (page === 'atlas' && !sideTree) atlas.showNode(node && Number(id.slice(5)))
    if (sideTree && id.endsWith('-points')) {
      $('#league-panel .topic-pair').scrollIntoView({block:'start'})
    } else if (sideTree && /-\d+$/.test(id)) {
      $('#league-panel').scrollIntoView({block:'start'})
    } else if (target && target !== section && section.contains(target)) {
      if (target.tagName === 'DETAILS') target.open = true
      target.scrollIntoView({block:'start'})
    } else window.scrollTo(0,0)
    if (item) showItem(item)
  }

  document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]')
    if (!link || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    if (link.hash !== location.hash) history.pushState(null, '', link.hash)
    navigate()
  })
  history.scrollRestoration = 'manual'
  window.addEventListener('hashchange', navigate)
  navigate()
  // Индекс строится из текста глав и карточек, чтобы он менялся вместе с памяткой.
  const catalogue = []
  const simplify = s => normalize(s)
    .replace(/кольц[оаеуы]/g, 'кольц')
    .replace(/кам(н[а-я]+|ень)/g, 'камн')
    .replace(/(ключ|очк|атлас|босс|алтар|карт|лук|узл)[а-я]*/g, '$1')
    .replace(/узел/g, 'узл')
    .replace(/t(?=\d)/g, 'т')
    .replaceAll('%','').trim()
  function add({id, name, text, category}) {
    catalogue.push({id, name, category, key: simplify(name), body: simplify([name, category, text].join(' '))})
  }
  for (const part of sections) {
    const category = nav.find(a => a.hash === '#' + part.id).textContent
    const [name, intro] = pages[part.id]
    const more = part.id === 'sell' ? $('#sell .steps').textContent : part.querySelector('.lead')?.textContent
    add({id:part.id, name, category, text:[intro, more].join(' ')})
    for (const t of part.querySelectorAll('article[id],details[id],.tables > div')) {
      add({id:t.id, name:t.dataset.title || t.querySelector('h2,h3,summary').textContent,
        category, text:[t.dataset.terms, t.textContent].join(' ')})
    }
  }
  atlas.entries.forEach(entry => add({...entry, text: 'узел ' + entry.text}))
  mechanics.entries.forEach(add)
  for (const {item,text} of index) {
    add({id:'item-' + item.id, name:item.name, category:'Предметы', text})
  }

  function search() {
    const term = simplify(keyword.value)
    const words = term.split(/\s+/)
    const rank = e => {
      if (e.key === term || (e.id.startsWith('node-') && 'узл ' + e.id.slice(5) === term)) return 3
      if (e.key.includes(term)) return 2
      return words.some(w => e.key.includes(w)) ? 1 : 0
    }
    const found = term ? catalogue.filter(e => words.every(w => e.body.includes(w)))
      .sort((a,b) => rank(b) - rank(a))
      : ['t15','farm','atlas-genesis','earn','snapshot','points','gems','item-ring','item-bow'].map(id => catalogue.find(e => e.id === id))
    $('#matches').textContent = term ? 'Найдено · ' + found.length : 'Быстрые ссылки'
    results.replaceChildren()
    for (const e of found) {
      const link = document.createElement('a')
      link.href = '#' + e.id
      const title = document.createElement('span')
      title.textContent = e.name
      const section = document.createElement('small')
      section.textContent = e.category
      link.append(title, section)
      results.append(link)
    }
    if (!found.length) results.textContent = 'Попробуй «ключи», «дух» или «кольцо».'
    results.scrollTop = 0
  }
  $('#find').onclick = () => {
    keyword.value = ''
    search()
    finder.showModal()
    keyword.focus()
  }
  keyword.oninput = search
  keyword.onkeydown = e => {
    if (e.key === 'Escape') {
      e.preventDefault()
      finder.close()
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      results.querySelector('a')?.click()
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      results.querySelector('a')?.focus()
    }
  }
  $('#finder button').onclick = () => finder.close()
  finder.onclick = e => { if (e.target === finder) finder.close() }
  document.addEventListener('keydown', e => {
    if (dialog.open || finder.open || e.altKey || e.target.matches('input, textarea, select')) return
    if ((e.key === '/' && !e.ctrlKey && !e.metaKey) || ((e.ctrlKey || e.metaKey) && e.code === 'KeyK')) {
      e.preventDefault()
      $('#find').click()
    }
  })
})()
