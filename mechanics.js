'use strict'

const mechanics = (() => {
  const wombs = {genesis:'Валюта', rings:'Кольца', amulets:'Амулеты', belts:'Пояса'}
  const info = {
    breach: {
      title:'Разлом', terms:'рука ладонь breach обильные дары утробы кровь дерево зарождения',
      goal:'Обильные дары утробы для катализаторов. Шаги 4 и 6 дают 7 дополнительных очков Дерева зарождения.',
      stages:[[1,'Дары и очки'], [7,'Редкие монстры'], [11,'Руун'], [17,'Ульи'], [25,'Крепости']]
    },
    genesis: {
      title:'Дерево зарождения', heading:'Катализаторы', terms:'дерево разлома за кровь улья генезис катализаторы панцирный genesis tree hiveblood lavish wombgift',
      goal:'Обильный дар утробы · слева вверху. Только катализаторы, без панцирных.'
    },
    rings: {
      title:'Утроба для колец', heading:'Кольца Разлома', terms:'дерево зарождения кольцо опечатанный дар',
      goal:'Опечатанный дар утробы · слева внизу. Цель — очищенные базы колец Разлома.'
    },
    amulets: {
      title:'Утроба для амулетов', heading:'Особые базы амулетов', terms:'дерево зарождения украшенный дар',
      goal:'Украшенный дар утробы · справа вверху. Особые базы и максимальные значения суффиксов.'
    },
    belts: {
      title:'Утроба для поясов', heading:'Пояса на продажу', terms:'дерево зарождения обмотанный дар ремень',
      goal:'Обмотанный дар утробы · справа внизу. Охотничий ремень и ремень из сухожилий.'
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

  function drawPlan(root, key, focus) {
    const {title,heading} = info[key]
    const rows = routes[key]
    // Ключ «15» в старых отметках относится к другому узлу.
    const progressKeys = key === 'genesis' ? {15:String(routes.genesis[15][0])} : {}
    drawTree(root, {id:prefix(key), title, heading, rows, focus, genesis:Object.hasOwn(wombs,key), progressKeys})
  }

  function display(key, number, currencyStep) {
    const {title,stages} = info[key]
    const rows = routes[key]
    const wombNav = Object.hasOwn(wombs,key) || key === 'breach' ? `<div class="wombs" role="navigation" aria-label="Утробы Дерева зарождения">
      ${Object.entries(wombs).map(([k,name]) => `<a href="#${prefix(k)}" ${k===key ? 'aria-current="page"' : ''}>${name}</a>`).join('')}
    </div>` : ''
    const jumps = stages ? `<nav class="atlas-jumps" aria-label="Этапы прокачки · ${title}">
      ${stages.map(([start,label],i) => {
        const end = (stages[i+1]?.[0] || rows.length) - 1
        return `<a href="#${prefix(key)}-${rows[start].key}">${start}–${end} · ${label}</a>`
      }).join('')}
    </nav>` : ''
    panel.innerHTML = (key === 'breach' ? '' : wombNav) + jumps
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
      if (key === 'breach') section.innerHTML = `<h2>Дерево зарождения</h2><p>${info.genesis.goal}</p>`
      const root = document.createElement('div')
      root.className = 'route-plan'
      section.append(root)
      drawPlan(root,'genesis',key === 'genesis' ? number : currencyStep)
      if (key === 'breach') section.insertAdjacentHTML('beforeend',wombNav)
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
    const next = key === 'breach' ? '<a href="#atlas-breach-genesis">Дерево зарождения '+icon('down')+'</a>'
      : genesis ? '<a href="#atlas-breach">Атлас Разлома '+icon('arrow')+'</a>' : ''
    $('.hero-links').innerHTML = next +
      (genesis ? '' : '<a href="#t15">План фарма '+icon('arrow')+'</a>') +
      (key === 'breach' || key === 'genesis' ? '<a href="#farm-breach">Плитки Разлома '+icon('arrow')+'</a>' : '') +
      (key === 'expedition' ? '<a href="#farm-expedition">Большие экспедиции '+icon('arrow')+'</a>' : '') +
      (key === 'abyss' ? '<a href="#farm-plan">Комплект Бездны '+icon('arrow')+'</a>' : '')
    // Прежние ссылки на неполную схему выделяют соответствующий шаг на полной.
    const currencyStep = Number(target.match(/^genesis-(\d+)$/)?.[1] || 0)
    display(key,Math.max(0,number),currencyStep)
    return true
  }
  return {show, entries, treeLink}
})()
