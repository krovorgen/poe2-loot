'use strict'

const mechanics = (() => {
  const wombs = {genesis:'Валюта', rings:'Кольца', amulets:'Амулеты', belts:'Пояса'}
  const info = {
    genesis: {
      title:'Дерево зарождения · Валюта', heading:'Катализаторы', terms:'дерево разлома за кровь улья генезис катализаторы панцирный genesis tree hiveblood lavish wombgift',
      goal:'Слева вверху · катализаторы → 11 · Дикий рост → 15 · исключи панцирные.'
    },
    rings: {
      title:'Утроба для колец', heading:'Кольца Разлома и свойства чар', terms:'дерево зарождения кольцо опечатанный дар Иордана',
      goal:'Слева внизу · очищенные кольца Разлома и кольца с +1 к уровню всех умений чар.'
    },
    amulets: {
      title:'Утроба для амулетов', heading:'Особые базы амулетов', terms:'дерево зарождения украшенный дар',
      goal:'Справа вверху · дары 79+. Амулеты отсутствия и предвестия с уровнями умений.'
    },
    belts: {
      title:'Утроба для поясов', heading:'Пояса для приспешников', terms:'дерево зарождения обмотанный дар ремень приспешники деспота',
      goal:'Справа внизу · дары 64+. Ищи +2 к уровню всех умений приспешников и урон по площади.'
    },
    delirium: {
      title:'Делириум', terms:'delirium фиолетовая туман жидкие эмоции симулякр',
      goal:'Жидкие эмоции и дополнительные демоны в редких монстрах. Шаги 10 и 12 открывает первый Симулякр, шаги 16, 20, 24 и 26 — Большое зеркало, шаг 18 — победа над Вороном.'
    },
    ritual: {
      title:'Ритуал', terms:'ritual красная рога череп отложить дары дань алтарь',
      goal:'Предзнаменования. Шаги 22, 24, 32 и 34 открывает победа над Бодахом, шаги 12, 14, 16, 18, 20 и 36 — начатый Ритуал Безымянных.',
      stages:[[1,'Дары и дань'], [11,'Аудиенция и цепочка'], [21,'Обновления и награды'], [25,'Духи и уникальные вещи']]
    },
    temple: {
      title:'Храм ваал', terms:'атзири храм ваал треугольник храм атзири atziri temple incursion 0/36',
      goal:'Медальоны, награды особых комнат и улучшение комнат до 4-го уровня. Шаги 20 и 22 открывает победа над Архитектором, шаги 18, 24, 26 и 28 — над Атзири.'
    }
  }

  const panel = $('#league-panel')
  const keys = Object.keys(info)
  const entries = []
  const prefix = key => 'atlas-' + key
  for (const key of keys) {
    const {title,terms,goal} = info[key]
    const id = prefix(key)
    entries.push({id, name:title, category:Object.hasOwn(wombs,key) ? 'Дерево зарождения' : 'Атлас', text:terms + ' ' + goal})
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

  // Показывает дерево из ссылки, а без неё — Ритуал. Возвращает блок, к которому перейти.
  function show(id) {
    const asked = keys.find(k => id === prefix(k) || id.startsWith(prefix(k)+'-'))
    const key = asked || 'ritual'
    const branch = Object.hasOwn(wombs,key)
    const tabId = '#' + prefix(branch ? 'genesis' : key)
    for (const tab of document.querySelectorAll('.tree-tabs a')) {
      if (tab.hash === tabId) tab.setAttribute('aria-current','page')
      else tab.removeAttribute('aria-current')
    }
    const {title,goal,stages} = info[key]
    const rows = routes[key]
    const jumps = stages ? `<nav class="atlas-jumps" aria-label="Этапы прокачки · ${title}">
      ${stages.map(([start,label],i) => {
        const end = (stages[i+1]?.[0] || rows.length) - 1
        return `<a href="#${prefix(key)}-${rows[start].key}">${start}–${end} · ${label}</a>`
      }).join('')}
    </nav>` : ''
    const plan = '<div class="route-plan"></div>'
    panel.innerHTML = branch ? `<div class="genesis-tree">${wombNav(key)}<p>${goal}</p>${plan}</div>` : jumps + plan
    const target = id.slice(prefix(key).length+1)
    const number = rows.findIndex((row,i) => (row.key || String(i)) === target)
    drawPlan(panel.querySelector('.route-plan'),key,Math.max(0,number))
    if (!asked) return false
    document.title = title + ' · Атлас · База знаний PoE 2'
    $('#to-top').href = '#' + prefix(key)
    $('#title').textContent = branch ? 'Дерево зарождения' : title
    $('#intro').textContent = branch ? '4 ветки · очки раздельные, кровь улья общая. Сначала обильные дары.' : goal
    $('.hero-links').innerHTML = '<a href="#t15">План фарма '+icon('arrow')+'</a>' +
      (key === 'ritual' ? '<a href="#farm-ritual">Плитки Ритуала '+icon('arrow')+'</a>' : '') +
      (branch ? '<a href="#farm-breach">Плитки Разлома '+icon('arrow')+'</a>' : '')
    return panel.querySelector('.genesis-tree,.route-plan')
  }
  return {show, entries, treeLink}
})()
