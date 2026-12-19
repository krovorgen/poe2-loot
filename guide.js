'use strict'

;(() => {
  const pages = {
    home: ['Стрела молнии', 'База знаний по Path of Exile 2'],
    'uber-endgame': ['Переход на Uber Endgame', 'Снайпер со Стрелой молнии · Два комплекта оружия и редкий пояс без покупки Headhunter.', ['uber-gear', 'Осталось купить'], ['uber-late', 'Проверка гнёзд'], ['uber-zarokh', 'Дар Зарока'], ['uber-charms', 'Обереги'], ['uber-rare', 'Самоцветы'], ['uber-equipment', 'Снаряжение'], ['uber-skills', 'Связки'], ['uber-talents', 'Дерево и золото']],
    'loot-filter': ['Лут-фильтр для Т15', 'T15 Expedition · Большие экспедиции, Бездна, Разлом и верховные боссы.'],
    t15: ['Фарм на Т15', 'На обычных картах фарми Бездну с Хильдой. Журналы для островов покупай на бирже. За катализаторами иди в Разломы с Джадо.'],
    'farm-expedition': ['Большие экспедиции', 'Один журнал открывает цепочку островов. На Большую экспедицию бери Дориани и включи биом «Пустыня».'],
    'farm-plan': ['Бездна на Т15', 'Бери Хильду и выбирай Уламана в «Балансе сил». Для городов подготовь отдельный комплект.', ['city-abyss','Города · 4 плитки'], ['tablets','Обычные карты · 3 плитки']],
    'farm-breach': ['Разлом на Т15', 'С Джадо собирай кровь улья и обильные дары утробы для фарма катализаторов.'],
    atlas: [$('#title').textContent, $('#intro').textContent, ['masters', 'Мастера'], ['choices', 'Ключевые узлы'], ['t15', 'План фарма']]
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
    // В Дереве зарождения сначала нужны название дара и расположение утробы.
    if (bottom <= innerHeight || $('.tree-tabs').hidden) return
    const tabs = $('.tree-tabs')
    const room = innerHeight - $('header').offsetHeight
    const branches = plan.parentElement.querySelector(':scope > .wombs')
    const anchor = bottom - tabs.getBoundingClientRect().top < room ? tabs : branches || plan
    anchor.scrollIntoView({block:'start'})
  }

  const redirects = new Map([
    ['points','atlas'], ['gates','atlas'], ['atlas-plan','t15'],
    ['stones','atlas-breach-genesis'], ['exp-kit','exp-tablets'], ['farm-build','t15'],
    ['stone-help','farm-plan'], ['tablet-craft','tablets'], ['abyss-sources','tablets'],
    ['abyss-loot','farm-plan'], ['farm','farm-plan'], ['farm-abyss','farm-plan'], ['launch','farm-plan'],
    ['farm-bosses','t15'], ['farm-kulemak','farm-plan'], ['earn','t15'], ['farm-prices','t15']
  ])

  function navigate() {
    const hash = location.hash.slice(1) || 'home'
    // Ссылки на прежние настройки и карточки ведут к актуальной схеме.
    const redirect = redirects.get(hash) || (hash.startsWith('step-abyss-') && 'farm-plan')
    if (redirect) history.replaceState(null, '', '#' + redirect)
    const sectionId = redirect || hash.replace(/^(atlas-\w+|genesis(?:-\w+)?)-points$/, '$1')
    const oldMaster = /^(hilda|jado|doryani)(-|$)/.test(hash) && !document.getElementById(hash)
    const id = oldMaster ? hash.split('-')[0] : sectionId.replace(/^genesis(-\d+)?(?:-quantity)?$/, 'atlas-genesis$1')
    const node = atlas.entries.find(e => e.id === id)
    const target = node ? $('#atlas-main') : document.getElementById(id)
    const inMasters = target?.closest('#masters')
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
    if (page === 'uber-endgame') {
      const playing = id === 'uber-play'
      for (const topic of section.querySelectorAll(':scope > .topic')) {
        topic.hidden = playing !== (topic.id === 'uber-play')
      }
      for (const tab of section.querySelectorAll('.uber-tabs a')) {
        if ((tab.hash === '#uber-play') === playing) tab.setAttribute('aria-current', 'page')
        else tab.removeAttribute('aria-current')
      }
    }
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
    if (page === 'atlas' && !sideTree) atlas.showNode(node && Number(id.slice(5)))
    if (target?.closest('details')) target.closest('details').open = true
    if (id === 'uber-play') {
      $('.uber-tabs').scrollIntoView({block:'start'})
    } else if (id === farmTab) {
      window.scrollTo(0,0)
    } else if (inMasters) {
      masters.show(target)
    } else if (sideTree && id.startsWith('atlas-breach-genesis')) {
      $('#league-panel .currency-tree').scrollIntoView({block:'start'})
    } else if (sideTree && /-\d+$/.test(id)) {
      $('#league-panel .wombs, #league-panel .atlas-jumps, #league-panel .route-plan').scrollIntoView({block:'start'})
    } else if (sideTree || id === 'atlas') {
      showTree(sideTree ? $('#league-panel .route-plan') : $('#atlas-main'))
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
  atlas.entries.forEach(entry => add({...entry, text: 'узел ' + entry.text}))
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
      : ['t15','exp-tablets','loot-filter','uber-endgame','farm-expedition','farm-plan','tablets','farm-breach','breach-tablets','masters','atlas-expedition','atlas-abyss','atlas-breach','atlas','choices']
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
