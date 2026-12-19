'use strict'

const mechanics = (() => {
  const wombs = {genesis:'Валюта', rings:'Кольца', amulets:'Амулеты', belts:'Пояса'}
  const info = {
    breach: {
      title:'Разлом', terms:'рука ладонь breach обильные дары утробы кровь дерево зарождения',
      goal:'Прокачивай все четыре ветки. Очки у каждой свои, кровь улья общая. Сначала трать её на обильные дары.',
      stages:[[1,'Дары и очки'], [7,'Редкие монстры'], [11,'Руун'], [17,'Ульи'], [25,'Крепости']]
    },
    genesis: {
      title:'Дерево зарождения · Валюта', heading:'Катализаторы', terms:'дерево разлома за кровь улья генезис катализаторы панцирный genesis tree hiveblood lavish wombgift',
      goal:'Обильный дар утробы · слева вверху. Только катализаторы. На шаге 11 бери «Дикий рост», на 15 исключи панцирные.'
    },
    rings: {
      title:'Утроба для колец', heading:'Кольца Разлома и свойства чар', terms:'дерево зарождения кольцо опечатанный дар Иордана',
      goal:'Опечатанный дар утробы · слева внизу. Проверяй очищенные кольца Разлома и любые кольца с +1 к уровню всех умений чар.'
    },
    amulets: {
      title:'Утроба для амулетов', heading:'Особые базы амулетов', terms:'дерево зарождения украшенный дар',
      goal:'Украшенный дар утробы · справа вверху. Бери дары уровня 79+. В приоритете амулеты отсутствия и предвестия с бонусом к уровню умений.'
    },
    belts: {
      title:'Утроба для поясов', heading:'Пояса для приспешников', terms:'дерево зарождения обмотанный дар ремень приспешники деспота',
      goal:'Обмотанный дар утробы · справа внизу. Бери дары уровня 64+. Ищи +2 к уровню всех умений приспешников и урон по площади.'
    },
    expedition: {
      title:'Экспедиция', heading:'Большие экспедиции', terms:'экспедиции expedition голубая синяя спираль журнал реликт остров океан',
      goal:'Биом «Пустыня» для островов. За каждое руническое свойство с монстров выпадает на 1% больше предметов.',
      stages:[[1,'Реликты'], [7,'Острова'], [13,'Веризий'], [19,'Журналы']]
    },
    delirium: {
      title:'Делириум', terms:'delirium фиолетовая туман жидкие эмоции симулякр',
      goal:'Жидкие эмоции и дополнительные демоны в редких монстрах.'
    },
    ritual: {
      title:'Ритуал', terms:'ritual красная рога череп отложить дары дань алтарь',
      goal:'Дополнительное обновление даров и снижение стоимости отсрочки наград.'
    },
    abyss: {
      title:'Бездна', heading:'Сундуки и боссы Бездны', terms:'abyss зелёное кольцо провалы древняя челюсть кости',
      goal:'Предзнаменования, сундуки Уламана и боссы Глубин. За закрытые провалы до +100% к эффективности монстров Бездны.',
      stages:[[1,'Сундуки'], [13,'Боссы Глубин'], [16,'Провалы'], [22,'Раны Бездны']]
    },
    temple: {
      title:'Храм ваал', terms:'атзири храм ваал треугольник храм атзири atziri temple incursion 0/36',
      goal:'Медальоны, награды особых комнат и улучшение комнат до 4-го уровня.'
    }
  }

  const panel = $('#league-panel')
  const keys = Object.keys(info)
  const entries = []
  const prefix = key => 'atlas-' + key
  for (const key of keys) {
    const {title,terms,goal} = info[key]
    const id = prefix(key)
    entries.push({id, name:title, category:Object.hasOwn(wombs,key) ? 'Разлом' : 'Атлас', text:terms + ' ' + goal})
    routes[key].forEach((row,i) => {
      if (!i) return
      const name = row.key ? i + '. ' + row[4] : row[4]
      if (entries.some(e => e.category === title && e.name === name)) return
      entries.push({id:id + '-' + (row.key || i), name, alias:row.key && 'узел ' + i, category:title, text:row[5]})
    })
  }

  // Кодировка ссылки PoE2DB версии 6. В ссылку входит весь маршрут.
  function treeLink(ids, genesis) {
    const data = [0,0,0,6,0,0,ids.length]
    for (const id of ids) data.push(id >> 8, id & 255)
    const code = btoa(String.fromCharCode(...data,0,0,0,0)).replaceAll('+','-').replaceAll('/','_')
    const path = genesis ? 'the-genesis-tree' : 'atlas-skill-tree'
    return 'https://poe2db.tw/ru/' + path + '/' + code
  }

  // Раньше отметки хранились по номеру шага. Новые узлы храним по ID из PoE2DB.
  // У валюты шаг 15 уже сохранялся по ID.
  const legacySteps = {
    genesis:[21000,8280,49971,64886,22854,22316,51219,62365,59271,45210,26189,34992,23188,61017],
    rings:[64869,56198,18694,53276,14050,5299,26951,60021,45978,18569],
    amulets:[8289,50934,24503,32630,50246,17897,18620,13059,47679,5485,19732,9079,49941,20840,48498],
    belts:[9827,41571,54712,16174,166,5985,33779,37112,62172,24083]
  }

  function drawPlan(root, key, focus) {
    const {title,heading} = info[key]
    const rows = routes[key]
    const progressKeys = {}
    if (legacySteps[key]) rows.forEach(([id],i) => {
      progressKeys[i] = String(legacySteps[key].indexOf(id) + 1 || id)
    })
    drawTree(root, {id:prefix(key), title, heading, rows, focus, genesis:Object.hasOwn(wombs,key), progressKeys})
  }

  function wombNav(active) {
    return `<div class="wombs" role="navigation" aria-label="Ветки Дерева зарождения">
      <strong>Дерево зарождения</strong>
      ${Object.entries(wombs).map(([key,name]) => `<a href="#${prefix(key)}"${key === active ? ' aria-current="page"' : ''}>
        ${name} <small>${routes[key].length - 1} очков</small></a>`).join('')}
    </div>`
  }

  $('#farm-breach').insertAdjacentHTML('afterbegin',wombNav())

  function display(key, number, currencyStep) {
    const {title,stages} = info[key]
    const rows = routes[key]
    const branches = key === 'breach' || Object.hasOwn(wombs,key) ? wombNav(currencyStep != null ? 'genesis' : key) : ''
    const jumps = stages ? `<nav class="atlas-jumps" aria-label="Этапы прокачки · ${title}">
      ${stages.map(([start,label],i) => {
        const end = (stages[i+1]?.[0] || rows.length) - 1
        return `<a href="#${prefix(key)}-${rows[start].key}">${start}–${end} · ${label}</a>`
      }).join('')}
    </nav>` : ''
    panel.innerHTML = branches + jumps
    if (key !== 'genesis') {
      const root = document.createElement('div')
      root.className = 'route-plan'
      panel.append(root)
      drawPlan(root,key,number)
    }
    if (key === 'genesis' || key === 'breach') {
      const section = document.createElement('section')
      section.className = 'currency-tree'
      panel.append(section)
      if (key === 'breach') section.innerHTML = `<h2>Валюта</h2><p>${info.genesis.goal}</p>`
      const root = document.createElement('div')
      root.className = 'route-plan'
      section.append(root)
      drawPlan(root,'genesis',key === 'genesis' ? number : currencyStep)
    }
  }

  function show(id) {
    const key = keys.find(k => id === prefix(k) || id.startsWith(prefix(k)+'-'))
    const genesis = Object.hasOwn(wombs, key)
    $('.tree-tabs').hidden = genesis
    for (const tab of document.querySelectorAll('.tree-tabs a')) {
      if (tab.hash === (key ? '#'+prefix(key) : '#atlas')) tab.setAttribute('aria-current','page')
      else tab.removeAttribute('aria-current')
    }
    panel.hidden = !key
    if (!key) return false
    const {title,goal} = info[key]
    const target = id.slice(prefix(key).length+1)
    const number = routes[key].findIndex((row,i) => (row.key || String(i)) === target)
    document.title = title + (genesis ? ' · Разлом' : ' · Атлас') + ' · База знаний PoE 2'
    $('#to-top').href = '#' + prefix(key)
    $('#title').textContent = title
    $('#intro').textContent = goal
    const next = key === 'breach' ? '<a href="#atlas-breach-genesis">Катализаторы '+icon('down')+'</a>'
      : genesis ? '<a href="#atlas-breach">Атлас Разлома '+icon('arrow')+'</a>' : ''
    $('.hero-links').innerHTML = next +
      (genesis ? '' : '<a href="#t15">План фарма '+icon('arrow')+'</a>') +
      (key === 'breach' || genesis ? '<a href="#farm-breach">Плитки Разлома '+icon('arrow')+'</a>' : '') +
      (key === 'expedition' ? '<a href="#farm-expedition">Большие экспедиции '+icon('arrow')+'</a>' : '') +
      (key === 'abyss' ? '<a href="#farm-plan">Комплект Бездны '+icon('arrow')+'</a>' : '')
    // Прежние ссылки на неполную схему выделяют соответствующий шаг на полной.
    const currencyStep = target.startsWith('genesis') ? Number(target.split('-')[1] || 0) : null
    display(key,Math.max(0,number),currencyStep)
    return true
  }
  return {show, entries, treeLink}
})()
