'use strict'

;(() => {
  const pages = {
    home: ['Стрела молнии', 'База знаний по Path of Exile 2'],
    'uber-endgame': ['Переход на Uber Endgame', 'Руны → дерево → лук → кольцо и сапоги → камни → жезл.'],
    'loot-filter': ['Лут-фильтр для Т15', 'T15 Expedition · Большие экспедиции, Бездна, Разлом и верховные боссы.'],
    crafts: ['Крафты', 'Что собрать самому, сколько стоят части и когда остановиться.', ['craft-taming','Укрощение'], ['craft-core','Ядро истока'], ['craft-headhunter','Охотник за головами']],
    t15: ['Стратегии фарма', 'Что фармить первым, сколько стоит вход и ради чего сворачивать с карт.'],
    'city-abyss': ['Бездна в городах на Т16', 'Хильда · четыре слота · только под 200% Делириума.'],
    sekhemas: ['Фарм Сехем', 'Акт 2 → Испытание Сехем → Алтарь реликвий', ['sek-altar','Реликвии'], ['sek-run','Маршрут'], ['sek-chests','Сундуки'], ['t15','Стратегии фарма']],
    'farm-expedition': ['Большие экспедиции', 'Дориани · биом «Трава» · один журнал на цепочку островов.'],
    'farm-plain': ['Обычные карты', 'Механику дают плитки · горы → Джадо, Бездна\u00a0→\u00a0Дориани.'],
    'farm-plan': ['Бездна на Т15', 'Любой биом, кроме гор · Дориани → Уламан → Глубины.'],
    'farm-cleansed': ['Очищенные карты на Т15', 'Белый кристалл на Атласе · Джадо · раскалывающие сферы.'],
    'farm-ritual': ['Ритуалы на Т16', 'Дориани, с Головой Хозяина — Джадо · дорогие предзнаменования.'],
    'farm-sieges': ['Осады замков', 'Три боя → три сюжетных замка → печатки на продажу.'],
    'farm-breach': ['Разлом на Т15', 'Камень Разлома → колония улья → Тул и Иш → мешок на продажу.'],
    atlas: [$('#title').textContent, $('#intro').textContent, ['masters', 'Мастера'], ['t15', 'План фарма']]
  }
  for (const {id,dataset} of bosses.panels) pages[id] = [dataset.heading, dataset.intro]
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
    ['points','atlas'], ['gates','atlas'], ['atlas-plan','t15'], ['t16','farm-plain'],
    ['stones','atlas-genesis'], ['choices','t15'], ['exp-kit','exp-tablets'], ['farm-build','t15'],
    ['map-tablets','farm-plan'], ['stone-help','farm-plan'], ['tablet-craft','tablets'], ['abyss-sources','tablets'],
    ['abyss-loot','farm-plan'], ['farm','farm-plan'], ['farm-abyss','farm-plan'], ['launch','farm-plan'],
    ['farm-kulemak','boss-kulemak'], ['boss-tablets','boss-citadels'], ['boss-pinnacle','farm-bosses'], ['earn','t15'], ['farm-prices','t15'], ['exp-rewards','exp-order']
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
    const tab = page === 't15' ? farm.show(target) : page === 'bosses' && bosses.show(target)
    const [heading, description, ...links] = pages[tab || page]
    document.title = heading + ' · База знаний PoE 2'
    $('#to-top').href = '#' + (tab || page)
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
    if (id === tab) {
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
    .replace(/(эффективност|свойств|заряд|журнал|экспедици|монстр|осколк|сехем|цитадел|аномал)[а-я]*/g, '$1')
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
    // У «Боссов» первую страницу описывает её собственная панель.
    if (pages[part.id]) {
      const [name, intro] = pages[part.id]
      const text = part.dataset.terms ? [intro, part.dataset.terms, part.textContent].join(' ') : intro
      add({id:part.id, name, category, text})
    }
    for (const panel of part.querySelectorAll('[data-farm][id]')) {
      const [name, text] = pages[panel.id]
      add({id:panel.id, name, category, text:[text, farm.treeWords(panel.id)].join(' ')})
    }
    for (const panel of part.querySelectorAll('[data-boss]')) {
      const {id,dataset} = panel
      // Умения мастеров ищутся в своём разделе, от дерева берём только названия узлов.
      const own = panel.cloneNode(true)
      const tree = own.querySelector('[data-setup]') ? farm.treeWords(own.querySelector('[data-setup]').dataset.setup) : ''
      for (const block of own.querySelectorAll('.farm-atlas,.master-plan')) block.remove()
      add({id, name:dataset.heading, category, text:[dataset.intro, dataset.terms, own.textContent, tree].join(' ')})
    }
    for (const t of part.querySelectorAll('article[id],details[id]')) {
      add({id:t.id, name:t.dataset.title || t.querySelector('h2,h3,summary').textContent,
        category, text:[t.dataset.terms, t.matches('#masters,#farm-route') ? '' : t.textContent, farm.treeWords(t.id)].join(' ')})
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
      : ['t15','farm-plain','city-abyss','exp-tablets','loot-filter','uber-endgame','craft-taming','craft-headhunter','farm-expedition','exp-order','exp-maps','farm-plan','tablets','farm-breach','breach-tablets','farm-ritual','ritual-tablets','farm-cleansed','cleansed-tablets','farm-bosses','farm-sieges','masters','atlas-ritual','atlas-delirium','atlas-temple','atlas-genesis']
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
