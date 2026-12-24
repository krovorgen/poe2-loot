'use strict'

;(() => {
  const pages = {
    home: ['Стрела молнии', 'База знаний по Path of Exile 2'],
    'uber-endgame': ['Переход на Uber Endgame', 'Камень → руны → дерево → пояс → лук → оберег → жезл.'],
    'loot-filter': ['Лут-фильтр для Т15', 'T15 Expedition · Большие экспедиции, Бездна, Разлом и верховные боссы.'],
    crafts: ['Крафты', 'Что можно сделать самому, сколько стоит попытка и когда остановиться.'],
    t15: ['Стратегии фарма', 'Т15 и Т16 · выбери стратегию, чтобы открыть закупку и порядок запуска.'],
    t16: ['Заражение на Т16', 'Горы · Джадо · собирай плитки случайных механик на продажу.'],
    'city-abyss': ['Бездна в городах на Т16', 'Хильда · четыре слота · только под 200% Делириума.'],
    sekhemas: ['Фарм Сехем', 'Акт 2 → Испытание Сехем → Алтарь реликвий', ['sek-altar','Реликвии'], ['sek-run','Маршрут'], ['sek-chests','Сундуки'], ['t15','Стратегии фарма']],
    'farm-expedition': ['Большие экспедиции', 'Дориани · биом «Лес» · один журнал на цепочку островов.'],
    'farm-plain': ['Обычные карты Т15', 'Джадо · карты без значков механик · плитки по биому.'],
    'farm-plan': ['Бездна на Т15', 'Обычные карты · Хильда → Уламан → Глубины.', ['city-abyss','В городе с 4 слотами']],
    'farm-cleansed': ['Очищенные карты на Т16', 'Белый кристалл на Атласе · раскалывающие сферы и основы 82 уровня.'],
    'farm-ritual': ['Ритуалы на Т16', 'Джадо · цепочка на 6 карт за предзнаменованиями.', ['atlas-ritual','Дерево Ритуала'], ['jado','Джадо']],
    'farm-bosses': ['Боссы', 'Дориани · цитадели и верховные боссы по пути между картами.'],
    'farm-sieges': ['Осады замков', 'Охрана → осада → сокровищница → охотничьи угодья на Т15.'],
    'farm-breach': ['Разлом на Т15', 'Джадо → кровь улья → обильные дары → катализаторы.'],
    atlas: [$('#title').textContent, $('#intro').textContent, ['masters', 'Мастера'], ['t15', 'План фарма']]
  }
  const sections = [...document.querySelectorAll('main > section')]
  const nav = [...document.querySelectorAll('header nav a')]
  const finder = $('#finder')
  const keyword = $('#keyword')
  const results = $('#results')
  const contents = $('#contents')

  for (const link of document.querySelectorAll('main a[href^="https:"]')) {
    link.target = '_blank'
    link.rel = 'noopener'
  }

  // На низком экране оставляем в кадре и старт внизу, и верхние узлы.
  function showTree(plan) {
    window.scrollTo(0,0)
    const bottom = plan.querySelector('.route-map').getBoundingClientRect().bottom
    if (bottom <= innerHeight) return
    const tabs = $('.tree-tabs')
    const room = innerHeight - $('header').offsetHeight
    const anchor = bottom - tabs.getBoundingClientRect().top < room ? tabs : plan.parentElement.querySelector('.atlas-jumps') || plan
    anchor.scrollIntoView({block:'start'})
  }

  const redirects = new Map([
    ...['play','late','charms','rare','equipment','skills','talents','zarokh'].map(name => ['uber-'+name,'uber-endgame']),
    ['points','atlas'], ['gates','atlas'], ['atlas-plan','t15'],
    ['stones','atlas-genesis'], ['choices','t15'], ['exp-kit','exp-tablets'], ['farm-build','t15'],
    ['map-tablets','farm-plan'], ['stone-help','farm-plan'], ['tablet-craft','tablets'], ['abyss-sources','tablets'],
    ['abyss-loot','farm-plan'], ['farm','farm-plan'], ['farm-abyss','farm-plan'], ['launch','farm-plan'],
    ['farm-kulemak','boss-pinnacle'], ['earn','t15'], ['farm-prices','t15'], ['exp-rewards','exp-order']
  ])

  // Деревья, которых больше нет в Атласе, открывают вкладку своего фарма.
  const retired = [
    [/^atlas-breach-genesis(-\d+)?$/, 'atlas-genesis$1'],
    [/^atlas-breach(-.*)?$/, 'farm-breach'],
    [/^atlas-abyss(-.*)?$/, 'farm-plan'],
    [/^atlas-expedition(-.*)?$/, 'farm-expedition'],
    [/^node-\d+$/, 't15']
  ]

  function navigate() {
    const hash = location.hash.slice(1) || 'home'
    // Ссылки на прежние настройки и карточки ведут к актуальной схеме.
    const old = retired.find(([pattern]) => pattern.test(hash))
    const redirect = redirects.get(hash) || (old && hash.replace(...old)) || (hash.startsWith('step-abyss-') && 'farm-plan')
    if (redirect) history.replaceState(null, '', '#' + redirect)
    const sectionId = redirect || hash.replace(/^(atlas-\w+|genesis(?:-\w+)?)-points$/, '$1')
    const oldMaster = /^(hilda|jado|doryani)(-|$)/.test(hash) && !document.getElementById(hash)
    const id = oldMaster ? hash.split('-')[0] : sectionId.replace(/^genesis(-\d+)?(?:-quantity)?$/, 'atlas-genesis$1')
    const target = document.getElementById(id)
    const section = target?.closest('main > section') || (id.startsWith('atlas-') ? $('#atlas') : $('#home'))
    const page = section.id
    document.querySelector('.tree-dialog[open]')?.close()
    if (contents.open) contents.close()
    if (finder.open) finder.close()
    document.querySelector('[data-jump]')?.removeAttribute('data-jump')
    document.body.dataset.page = page
    for (const element of sections) element.hidden = element !== section
    for (const link of nav) {
      if (link.hash === '#' + page) link.setAttribute('aria-current', 'page')
      else link.removeAttribute('aria-current')
    }
    $('#uber-refund').hidden = id !== 'uber-refund'
    const farmTab = page === 't15' && farm.show(target)
    const [heading, description, ...links] = pages[farmTab || page]
    document.title = heading + ' · База знаний PoE 2'
    $('#to-top').href = '#' + (farmTab || page)
    if (page === 'home') {
      window.scrollTo(0,0)
      return
    }
    $('#title').textContent = heading
    $('#intro').textContent = description
    $('.hero-links').innerHTML = links.map(([to, text]) =>
      `<a href="#${to}">${text} ${icon(section.contains(document.getElementById(to)) ? 'down' : 'arrow')}</a>`).join('')
    const sideTree = page === 'atlas' && mechanics.show(id)
    if (target?.closest('details')) target.closest('details').open = true
    if (id === farmTab) {
      window.scrollTo(0,0)
    } else if (sideTree && sideTree.matches('.genesis-tree')) {
      sideTree.scrollIntoView({block:'start'})
    } else if (sideTree && /-\d+$/.test(id)) {
      $('#league-panel .atlas-jumps, #league-panel .route-plan').scrollIntoView({block:'start'})
    } else if (sideTree || id === 'atlas') {
      showTree(sideTree || $('#league-panel .route-plan'))
    } else if (target && target !== section && section.contains(target)) {
      target.setAttribute('data-jump','')
      target.scrollIntoView({block:'start'})
    } else window.scrollTo(0,0)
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
  const simplify = s => s.toLowerCase().replaceAll('ё', 'е').trim()
    .replaceAll('получнения', 'получения')
    .replace(/(дориани|хильд|джадо|мастер|плитк|бездн|разлом|катализатор)[а-я]*/g, '$1')
    .replace(/кольц[оаеуы]/g, 'кольц')
    .replace(/кам(н[а-я]+|ень)/g, 'камн')
    .replace(/(ключ|очк|атлас|босс|алтар|карт|лук|узл)[а-я]*/g, '$1')
    .replace(/узел/g, 'узл')
    .replace(/(?<![а-яa-z])[тt][ -]?(?=\d)/g, 'т')
    .replace(/(эффективност|свойств|заряд|журнал|экспедици|монстр|осколк)[а-я]*/g, '$1')
    .replace(/(валют|деньг|денег)[а-я]*/g, 'валюта')
    .replace(/цен(ы|а|у|ой|е|ам|ах)?(?![а-я])/g, 'цен')
    .replace(/\s+/g, ' ')
    .replaceAll('%','').trim()
  function add({id, name, text, category, alias}) {
    catalogue.push({id, name, category, key: simplify(name), alias:alias && simplify(alias),
      body: simplify([name, alias, category, text].join(' '))})
  }
  for (const part of sections) {
    if (part.id === 'home') continue
    const category = part.dataset.category || nav.find(a => a.hash === '#' + part.id).textContent
    const [name, intro] = pages[part.id]
    const text = part.dataset.terms ? [intro, part.dataset.terms, part.textContent].join(' ') : intro
    add({id:part.id, name, category, text})
    for (const panel of part.querySelectorAll('[data-farm][id]')) {
      const [name, text] = pages[panel.id]
      add({id:panel.id, name, category, text})
    }
    for (const t of part.querySelectorAll('article[id],details[id]')) {
      add({id:t.id, name:t.dataset.title || t.querySelector('h2,h3,summary').textContent,
        category, text:[t.dataset.terms, t.id === 'masters' ? '' : t.textContent].join(' ')})
    }
  }
  mechanics.entries.forEach(add)
  masters.entries.forEach(add)

  // Числа на конкретной плитке могут отличаться от диапазона в описании.
  function propertyTerms(value) {
    const words = value.replace(/(^|\s)[+\-−]?(?:\d+(?:[.,]\d+)?|#)(?=\s|$)/g, ' ').trim()
    return (/[а-яa-z]/.test(words) ? words : value).split(/\s+/)
  }

  function search() {
    const term = simplify(keyword.value)
    const words = term.split(/\s+/)
    const statWords = /[#%+]|(?:^|\s)\d+\s+(?:к|до)\s|:\s*\d/.test(keyword.value) ? propertyTerms(term) : words
    const rank = e => {
      if (e.key === term || e.alias === term) return 4
      if (e.key.startsWith(term)) return 3
      if (e.key.includes(term)) return 2
      return words.some(w => e.key.includes(w)) ? 1 : 0
    }
    const found = term ? catalogue.filter(e => {
      const terms = e.id.endsWith('tablets') ? statWords : words
      return terms.every(w => e.body.includes(w))
    })
      .sort((a,b) => rank(b) - rank(a))
      : ['t15','farm-plain','t16','city-abyss','exp-tablets','loot-filter','uber-endgame','craft-headhunter','farm-expedition','exp-order','exp-maps','farm-plan','tablets','farm-breach','breach-tablets','farm-ritual','ritual-tablets','farm-cleansed','cleansed-tablets','farm-bosses','farm-sieges','masters','atlas-ritual','atlas-delirium','atlas-temple','atlas-genesis']
        .map(id => catalogue.find(e => e.id === id)).filter(Boolean)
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
    if (!found.length) results.textContent = 'Совпадений нет.'
    results.scrollTop = 0
  }
  $('#find').onclick = () => {
    keyword.value = ''
    search()
    finder.showModal()
    keyword.focus()
  }
  keyword.oninput = search
  keyword.onkeydown = results.onkeydown = e => {
    if (e.key === 'Escape') {
      e.preventDefault()
      finder.close()
    } else if (e.key === 'Enter' && e.target === keyword) {
      e.preventDefault()
      results.querySelector('a')?.click()
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (e.key === 'ArrowUp') (e.target.previousElementSibling?.closest('a') || keyword).focus()
      else (e.target === keyword ? results.firstElementChild : e.target.nextElementSibling)?.focus()
    }
  }
  $('#finder button').onclick = () => finder.close()
  finder.onclick = e => { if (e.target === finder) finder.close() }
  document.addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]') || e.altKey || e.target.matches('input, textarea, select')) return
    if ((e.key === '/' && !e.ctrlKey && !e.metaKey) || ((e.ctrlKey || e.metaKey) && e.code === 'KeyK')) {
      e.preventDefault()
      $('#find').click()
    }
  })
})()
