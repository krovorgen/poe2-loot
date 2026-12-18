'use strict'

const mechanics = (() => {
  const wombs = {genesis:'Валюта', rings:'Кольца', amulets:'Амулеты', belts:'Пояса'}
  const info = {
    breach: {
      title:'Разлом', terms:'рука ладонь breach обильные дары утробы кровь дерево зарождения',
      goal:'На шаге 2 возьми обильные дары. Шаги 4 и 6 дадут ещё 7 очков для катализаторов в Дереве зарождения.',
      stages:[[1,'Дары и очки'], [7,'Редкие монстры'], [11,'Руун'], [17,'Ульи'], [25,'Крепости']]
    },
    genesis: {
      title:'Дерево зарождения', heading:'Катализаторы', terms:'дерево разлома за кровь улья генезис катализаторы панцирный genesis tree hiveblood lavish wombgift',
      goal:'Вставь обильный дар утробы в ячейку слева вверху. С шага 6 за кровь улья получишь только катализаторы.'
    },
    rings: {
      title:'Утроба для колец', heading:'Кольца Разлома', terms:'дерево зарождения кольцо опечатанный дар',
      goal:'Снизу слева вставь «Опечатанный дар утробы». Иди вверх-влево к «Очищенной хватке».'
    },
    amulets: {
      title:'Утроба для амулетов', heading:'Особые базы амулетов', terms:'дерево зарождения украшенный дар',
      goal:'Сверху справа вставь «Украшенный дар утробы». Иди по длинной правой ветке к «Бремени власти», затем возьми экономию крови.'
    },
    belts: {
      title:'Утроба для поясов', heading:'Пояса на продажу', terms:'дерево зарождения обмотанный дар ремень',
      goal:'Снизу справа вставь «Обмотанный дар утробы». По длинной ветке вправо поднимись до «Нечестивой охоты». Затем вернись к узлу 1.'
    },
    expedition: {
      title:'Экспедиция', heading:'Большие экспедиции', terms:'экспедиции expedition голубая синяя спираль журнал реликт остров океан',
      goal:'Первые 6 очков вложи в цепочку реликтов. Затем вернись к старту и возьми 7–12 для уровня области и бонусов пустыни на островах.',
      stages:[[1,'Реликты'], [7,'Острова'], [13,'Веризий'], [19,'Журналы']]
    },
    delirium: {
      title:'Делириум', terms:'delirium фиолетовая туман жидкие эмоции симулякр',
      goal:'Сначала бери короткую ветку вверх-вправо. Затем от старта иди по соседней ветке правее за жидкими эмоциями.'
    },
    ritual: {
      title:'Ритуал', terms:'ritual красная рога череп отложить дары дань алтарь',
      goal:'Иди влево-вверх к дополнительному обновлению даров. На шаге 4 откладывать награды станет дешевле.'
    },
    abyss: {
      title:'Бездна', heading:'Сундуки и боссы Бездны', terms:'abyss зелёное кольцо провалы древняя челюсть кости',
      goal:'Иди вправо за дополнительными провалами, затем вверх от старта. В узле 10 выбери предзнаменования, в 12 — Уламана. От узла 11 иди влево к «Гневу Бездны».',
      stages:[[1,'Сундуки'], [13,'Боссы Глубин'], [16,'Провалы'], [22,'Раны Бездны']]
    },
    temple: {
      title:'Храм ваал', terms:'атзири храм ваал треугольник храм атзири atziri temple incursion 0/36',
      goal:'Из нижнего центра иди по диагонали вверх-вправо за медальонами. Потом вернись в центр и иди горизонтально влево за наградами особых комнат.'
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
      entries.push({id:id + '-' + (row.key || i), name, alias:row.key && 'узел ' + i, category:title, text:row.slice(5).join(' ')})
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

  function drawPlan(root, key, focus, limit) {
    const {title,heading} = info[key]
    const rows = limit ? routes[key].slice(0,limit+1) : routes[key]
    // Ключ «15» в старых отметках относится к другому узлу.
    const progressKeys = key === 'genesis' ? {15:String(routes.genesis[15][0])} : {}
    drawTree(root, {id:prefix(key), title, heading, rows, focus, genesis:Object.hasOwn(wombs,key), progressKeys})
  }

  function currencyPlan(root, embedded, focus) {
    const stages = [6,8,10,13,15]
    const hash = embedded ? 'atlas-breach-genesis' : 'genesis'
    const requested = Number(location.hash.split('-').pop())
    const stage = location.hash.startsWith('#'+hash+'-') && stages.includes(requested) ? requested : 15
    root.innerHTML = `
      ${embedded ? `<h2>Дерево зарождения</h2><p>${info.genesis.goal}</p>` : ''}
      <div class="blood-plan" role="group" aria-label="Этапы прокачки валютной утробы">
        <strong>Очки</strong>
        ${stages.map(n => `<button type="button" value="${n}">${n}</button>`).join('')}
      </div>
      <div class="route-plan"></div>`
    const buttons = root.querySelectorAll('.blood-plan button')
    function select(limit, step) {
      for (const b of buttons) b.setAttribute('aria-pressed', Number(b.value) === limit)
      drawPlan(root.querySelector('.route-plan'),'genesis',step,limit)
    }
    for (const button of buttons) {
      button.onclick = () => {
        history.replaceState(null,'','#' + hash + '-' + button.value)
        select(Number(button.value))
      }
    }
    select(stage, focus)
  }

  function display(key, number) {
    const {title,stages} = info[key]
    const rows = routes[key]
    const wombNav = Object.hasOwn(wombs,key) ? `<div class="wombs" role="navigation" aria-label="Утробы Дерева зарождения">
      ${Object.entries(wombs).map(([k,name]) => `<a href="#${prefix(k)}" ${k===key ? 'aria-current="page"' : ''}>${name}</a>`).join('')}
      <a href="#stones">Камни Разлома</a>
    </div>` : ''
    const jumps = stages ? `<nav class="atlas-jumps" aria-label="Этапы прокачки · ${title}">
      ${stages.map(([start,label],i) => {
        const end = (stages[i+1]?.[0] || rows.length) - 1
        return `<a href="#${prefix(key)}-${rows[start].key}">${start}–${end} · ${label}</a>`
      }).join('')}
    </nav>` : ''
    panel.innerHTML = wombNav + jumps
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
      currencyPlan(section,key === 'breach',key === 'genesis' ? number : 0)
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
      (key === 'expedition' ? '<a href="#farm-expedition">Как пройти остров '+icon('arrow')+'</a>' : '') +
      (key === 'abyss' ? '<a href="#farm-plan">Комплект Бездны '+icon('arrow')+'</a>' : '')
    display(key,Math.max(0,number))
    return true
  }
  return {show, entries, treeLink}
})()
