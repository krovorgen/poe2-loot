'use strict'

;(() => {
  const pages = {
    home: ['Стрела молнии', 'База знаний по Path of Exile 2'],
    t15: ['Максимальный фарм на Т15', 'Для Снайпера, который уверенно убивает боссов. Фарми Большие экспедиции, по пути забирай цитадели и Залы.'],
    atlas: ['Прокачка Атласа', $('#intro').textContent, ['points', 'Где взять очки'], ['masters', 'Дориани'], ['t15', 'План фарма']],
    castle: ['Речная крепость', 'Развитие замка Эзомитов. Начни с бесплатных казарм и лекарей для рыцарей, затем усиливай дальний ряд.', ['castle-build', 'Постройки'], ['castle-army', 'Войска'], ['castle-quests', 'Походы Варрика'], ['castle-command', 'Командиры']],
    items: ['Оценка предметов', 'Сравни строки на своей вещи с примерами. Переключи подписи, чтобы разобраться, что даёт каждое свойство.', ['item-bow', 'Калькулятор лука'], ['item-unique', 'Уникальные предметы'], ['sekhemas', 'Тайники Сехем']]
  }
  const sections = [...document.querySelectorAll('main > section')]
  const nav = [...document.querySelectorAll('header nav a')]
  const finder = $('#finder')
  const keyword = $('#keyword')
  const results = $('#results')
  const inline = $('#home-query')
  const suggestions = $('.suggestions')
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
    const anchor = bottom - tabs.getBoundingClientRect().top < room ? tabs : plan
    anchor.scrollIntoView({block:'start'})
  }

  function navigate() {
    const hash = location.hash.slice(1) || 'home'
    // Ссылки на прежние настройки и карточки ведут к актуальной схеме.
    const sectionId = hash.replace(/^(atlas-\w+|genesis(?:-\w+)?)-points$/, '$1')
    const oldMaster = /^(hilda|jado|doryani)(-|$)/.test(hash) && !document.getElementById(hash)
    const id = oldMaster ? 'masters' : sectionId.replace(/^genesis(?:-\d+|-quantity)?$/, 'atlas-genesis')
    const item = items.find(i => 'item-' + i.id === id)
    const node = atlas.entries.find(e => e.id === id)
    const target = item ? $('#items') : node ? $('#atlas-main') : document.getElementById(id)
    const inMasters = target?.closest('#masters')
    const section = target?.closest('main > section') || (id.startsWith('atlas-') ? $('#atlas') : $('#home'))
    const page = section.id
    document.querySelector('.tree-dialog[open]')?.close()
    if (contents.open) contents.close()
    if (finder.open) finder.close()
    if (dialog.open) dialog.close()
    suggestions.hidden = true
    inline.value = ''
    document.querySelector('[data-jump]')?.removeAttribute('data-jump')
    document.body.dataset.page = page
    for (const element of sections) element.hidden = element !== section
    for (const link of nav) {
      if (link.hash === '#' + page) link.setAttribute('aria-current', 'page')
      else link.removeAttribute('aria-current')
    }
    const [heading, description, ...links] = pages[page]
    const farmTab = page === 't15' && farm.show(target)
    document.title = heading + ' · База знаний PoE 2'
    $('#to-top').href = '#' + (farmTab || page)
    if (page === 'home') {
      handbook.refresh()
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
    if (id === farmTab) {
      window.scrollTo(0,0)
    } else if (inMasters) {
      inMasters.scrollIntoView({block:'start'})
      masters.show(target)
    } else if (sideTree && id.startsWith('atlas-breach-genesis')) {
      $('#league-panel .currency-tree').scrollIntoView({block:'start'})
    } else if (sideTree && /-\d+$/.test(id)) {
      $('#league-panel .atlas-jumps, #league-panel .route-plan').scrollIntoView({block:'start'})
    } else if (sideTree || id === 'atlas') {
      showTree(sideTree ? $('#league-panel .route-plan') : $('#atlas-main'))
    } else if (target && target !== section && section.contains(target)) {
      target.setAttribute('data-jump','')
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
    .replaceAll('получнения', 'получения')
    .replace(/(дориани|плитк|бездн)[а-я]*/g, '$1')
    .replace(/кольц[оаеуы]/g, 'кольц')
    .replace(/кам(н[а-я]+|ень)/g, 'камн')
    .replace(/(ключ|очк|атлас|босс|алтар|карт|лук|узл)[а-я]*/g, '$1')
    .replace(/узел/g, 'узл')
    .replace(/(?<![а-яa-z])[тt][ -]?(?=\d)/g, 'т')
    .replace(/(фляг|фляжк|фласк|флакон)[а-я]*/g, 'флакон')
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
    const category = nav.find(a => a.hash === '#' + part.id).textContent
    const [name, intro] = pages[part.id]
    add({id:part.id, name, category, text:intro})
    for (const t of part.querySelectorAll('article[id],details[id]')) {
      add({id:t.id, name:t.dataset.title || t.querySelector('h2,h3,summary').textContent,
        category, text:[t.dataset.terms, t.id === 'masters' ? '' : t.textContent].join(' ')})
    }
  }
  atlas.entries.forEach(entry => add({...entry, text: 'узел ' + entry.text}))
  castle.entries.forEach(add)
  mechanics.entries.forEach(add)
  masters.entries.forEach(add)
  for (const {item,text} of index) {
    add({id:'item-' + item.id, name:item.name, category:'Предметы', text})
  }

  function search(input, list, status) {
    const term = simplify(input.value)
    const words = term.split(/\s+/)
    const statWords = /[#%+]|(?:^|\s)\d+\s+(?:к|до)\s|:\s*\d/.test(input.value) ? propertyTerms(term) : words
    const rank = e => {
      if (e.key === term || e.alias === term) return 4
      if (e.key.startsWith(term)) return 3
      if (e.key.includes(term)) return 2
      if (e.id.startsWith('item-') && statWords !== words && e.body.includes(statWords.join(' '))) return 2
      return words.some(w => e.key.includes(w)) ? 1 : 0
    }
    const found = term ? catalogue.filter(e => {
      const terms = e.id.startsWith('item-') || e.id === 'tablets' ? statWords : words
      return terms.every(w => e.body.includes(w))
    })
      .sort((a,b) => rank(b) - rank(a))
      : ['t15','exp-tablets','loot-filter','farm-expedition','farm-plan','farm-bosses','earn','tablets','masters','atlas-expedition','atlas-abyss','castle','points','item-bow']
        .map(id => catalogue.find(e => e.id === id)).filter(Boolean)
    status.textContent = term ? 'Найдено · ' + found.length : 'Быстрые ссылки'
    list.replaceChildren()
    for (const e of found) {
      const link = document.createElement('a')
      link.href = '#' + e.id
      const title = document.createElement('span')
      title.textContent = e.name
      const section = document.createElement('small')
      section.textContent = e.category
      link.append(title, section)
      list.append(link)
    }
    if (!found.length) list.textContent = 'Попробуй «Хильда», «замок» или «кольцо».'
    list.scrollTop = 0
  }
  $('#find').onclick = () => {
    keyword.value = ''
    search(keyword, results, $('#matches'))
    finder.showModal()
    keyword.focus()
  }
  for (const [input,list,status] of [[keyword,results,$('#matches')],[inline,$('#home-results'),$('.suggestions p')]]) {
    input.oninput = () => {
      if (input === inline) suggestions.hidden = false
      search(input, list, status)
    }
    function onKey(e) {
      if (e.key === 'Escape') {
        e.preventDefault()
        if (input === keyword) finder.close()
        else {
          inline.focus({preventScroll:true})
          suggestions.hidden = true
        }
      } else if (e.key === 'Enter' && e.target === input) {
        e.preventDefault()
        if (input === inline && suggestions.hidden) input.oninput()
        list.querySelector('a')?.click()
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        if (input === inline && suggestions.hidden) input.oninput()
        if (e.key === 'ArrowUp') (e.target.previousElementSibling?.closest('a') || input).focus()
        else (e.target === input ? list.firstElementChild : e.target.nextElementSibling)?.focus()
      }
    }
    input.onkeydown = list.onkeydown = onKey
  }
  inline.onfocus = inline.onclick = inline.oninput
  function hideSuggestions(e) {
    if (!e.target.closest('.library-search')) suggestions.hidden = true
  }
  document.addEventListener('pointerdown', hideSuggestions)
  document.addEventListener('focusin', hideSuggestions)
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
