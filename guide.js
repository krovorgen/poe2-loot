'use strict'

;(() => {
  const pages = {
    home: ['Стрела молнии', 'База знаний по Path of Exile 2'],
    t15: ['План фарма Т15', 'Снайпер со Стрелой молнии. На открытых картах собирай кости Бездны, на прямых — осколки Симулякра. По дороге загляни в цитадели.', ['farm-plan', 'Где фармить'], ['flasks', 'Флаконы'], ['earn', 'Доход в час'], ['farm', 'Все механики'], ['launch', 'Подготовка']],
    atlas: ['Прокачка Атласа', $('#intro').textContent, ['points', 'Где брать очки'], ['masters', 'Мастера Атласа'], ['maps', 'От Т10 до Т15']],
    maps: ['Карты и фарм', 'На Т15 попробуй могучих боссов. Для входа в цитадели достаточно Т15, а запасные камни можно осквернить ради Т16.', ['map-bosses', 'Боссы на Т15'], ['t16', 'Как сделать Т16'], ['sustain', 'Запас камней'], ['farm', 'Сравнение механик']],
    castle: ['Речная крепость', 'Развитие замка Эзомитов. Начни с бесплатных казарм и лекарей для рыцарей, затем усиливай дальний ряд.', ['castle-build', 'Постройки'], ['castle-army', 'Войска'], ['castle-quests', 'Походы Варрика'], ['castle-command', 'Командиры']],
    build: ['Снайпер', 'Стрела молнии для зачистки, Громоотвод для боссов. Выбери этап боя, чтобы увидеть, куда целиться.', ['defence', 'Проверить защиту'], ['snapshot', 'План улучшений'], ['gems', 'Связки камней'], ['ascendancy', 'Восхождение']],
    items: ['Оценка предметов', 'Открой карточку, чтобы увидеть пример вещи, нужные свойства и фильтры для поиска на трейде.', ['mods', 'Как читать статы'], ['sell', 'Как продать']],
    sell: ['Продажа добычи', 'Сравнивай вещи с похожими сочетаниями свойств. Сначала проверь два самых ценных, потом добавляй остальные.', ['bases', 'Базы для крафта'], ['market', 'Цены']],
    market: ['Цены в лиге', 'Сверь стоимость расходников и украшений перед продажей. Снимок от 15 декабря 2026 года, 19:22 по Алматы.', ['bones', 'Валюта и кости'], ['catalysts', 'Катализаторы'], ['uniques', 'Украшения'], ['flasks', 'Флаконы']]
  }
  const sections = [...document.querySelectorAll('main > section')]
  const nav = [...document.querySelectorAll('header nav a')]
  const finder = $('#finder')
  const keyword = $('#keyword')
  const results = $('#results')
  const inline = $('#home-query')
  const suggestions = $('.suggestions')
  const contents = $('#contents')

  function showTier(tier) {
    const plans = [
      ['Начни с Т11', 'На Т9–Т10 разведай путь. Первую Т11 пройди с простыми свойствами. Если босс умирает уверенно, следующую Т11 ставь на карту с могучим боссом ради Т12.'],
      ['Собери запас Т11 и попробуй Т12', 'Теперь базовый уровень области 75. Можно фармить древние кости в Бездне. Для продвижения трать Т11 на могучих боссов, Т9–Т10 оставь для прохода.'],
      ['Проверь урон на Т13', 'Потрать Т12 на могучего босса ради Т13. Если зачистка быстрая, а босс затягивается, проверь связку Громоотвода и порядок атак.'],
      ['Переходи на Т14', 'Оставь несколько Т13 для фарма. Первые Т14 пройди без усиления скорости и урона монстров. Если теряешь опыт, проверь сопротивления и восстановление здоровья.'],
      ['Первая Т15', 'Возьми знакомую открытую карту и простой камень. Если Т15 мало, ставь Т14 на могучих боссов. Две простые Т15 отложи для Залов, когда они откроются.'],
      ['Проверь урон по боссу', 'Пройди пять Т15 с <a href="#map-bosses">могучими боссами</a> и пять с Разломом. <a href="#earn">Сравни доход за час</a>. Для первой <a href="#t16">Т16</a> возьми запасной Т15.']
    ]
    const [title, tip] = plans[tier-10]
    const bonus = tier === 10 ? 40 : 55
    const base = Math.min(tier,14)
    const stone = n => `<span>${picture(11)}Т${n}</span>`
    $('#reforge').innerHTML = [stone(base),stone(base),stone(base)].join(' + ') + icon('east') + stone(base+1)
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
  showTier(Number.isInteger(tier) && tier >= 10 && tier <= 15 ? tier : 15)

  for (const link of document.querySelectorAll('main a[href^="https:"]')) {
    link.target = '_blank'
    link.rel = 'noopener'
  }

  function navigate() {
    const id = location.hash.slice(1) || 'home'
    const item = items.find(i => 'item-' + i.id === id)
    const node = atlas.entries.find(e => e.id === id)
    const target = item ? $('#items') : node ? $('#atlas > .atlas-top') : document.getElementById(id)
    const inMasters = target?.closest('#masters')
    const section = target?.closest('main > section') || (id.startsWith('atlas-') ? $('#atlas') : $('#home'))
    const page = section.id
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
    document.title = heading + ' · База знаний PoE 2'
    $('#to-top').href = '#' + page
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
    if (id === 'rotation') $('#rotation .fight-modes button').click()
    if (id.startsWith('gem-')) handbook.showSupports('5')
    if (target?.closest('details')) target.closest('details').open = true
    if (inMasters) {
      inMasters.scrollIntoView({block:'start'})
      masters.show(target)
    } else if (sideTree && id.endsWith('-points')) {
      $('#league-panel .topic-pair').scrollIntoView({block:'start'})
    } else if (sideTree && /-\d+$/.test(id)) {
      $('#league-panel').scrollIntoView({block:'start'})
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
    .replace(/(хильд|шпионаж|дориани|охот)[а-я]*/g, '$1')
    .replace(/кольц[оаеуы]/g, 'кольц')
    .replace(/кам(н[а-я]+|ень)/g, 'камн')
    .replace(/(ключ|очк|атлас|босс|алтар|карт|лук|узл)[а-я]*/g, '$1')
    .replace(/узел/g, 'узл')
    .replace(/[тt][ -]?(?=\d)/g, 'т')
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
    const more = part.id === 'sell' ? $('#sell .steps').textContent : part.querySelector('.lead')?.textContent
    add({id:part.id, name, category, text:[intro, more].join(' ')})
    for (const t of part.querySelectorAll('article[id],details[id],.tables > div')) {
      add({id:t.id, name:t.dataset.title || t.querySelector('h2,h3,summary').textContent,
        category, text:[t.dataset.terms, t.id === 'masters' ? '' : t.textContent].join(' ')})
    }
  }
  atlas.entries.forEach(entry => add({...entry, text: 'узел ' + entry.text}))
  castle.entries.forEach(add)
  mechanics.entries.forEach(add)
  masters.entries.forEach(add)
  for (const gem of document.querySelectorAll('#gems dt')) {
    add({ id:gem.parentNode.id, name:gem.firstChild.textContent, category:'Умения',
      alias:gem.querySelector('small').textContent, text:gem.nextElementSibling.textContent })
  }
  for (const {item,text} of index) {
    add({id:'item-' + item.id, name:item.name, category:'Предметы', text})
  }

  function search(input, list, status) {
    const term = simplify(input.value)
    const words = term.split(/\s+/)
    const rank = e => {
      if (e.key === term || e.alias === term || (e.id.startsWith('node-') && 'узл ' + e.id.slice(5) === term)) return 4
      if (e.key.startsWith(term) || (e.id === 'rotation' && term === 'босс')) return 3
      if (e.key.includes(term)) return 2
      return words.some(w => e.key.includes(w)) ? 1 : 0
    }
    const found = term ? catalogue.filter(e => words.every(w => e.body.includes(w)))
      .sort((a,b) => rank(b) - rank(a))
      : ['t15','farm-plan','masters','flasks','farm','atlas-genesis','earn','snapshot','points','gems','item-ring','item-bow'].map(id => catalogue.find(e => e.id === id))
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
    if (!found.length) list.textContent = 'Попробуй «ключи», «дух» или «кольцо».'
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
    if (dialog.open || finder.open || contents.open || e.altKey || e.target.matches('input, textarea, select')) return
    if ((e.key === '/' && !e.ctrlKey && !e.metaKey) || ((e.ctrlKey || e.metaKey) && e.code === 'KeyK')) {
      e.preventDefault()
      $('#find').click()
    }
  })
})()
