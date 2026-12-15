'use strict'

// Координаты соответствуют дереву 1.0. Нумерация показывает порядок вложения очков.
const atlas = (() => {
  const nodes = [
   [2,-467,'Старт'],
   [-571,-798,'Разбросанные реликвии','Шанс появления алтарей увеличен на 300%'],
   [-567,-1181,'Сезонное благословение','Эффекты алтарей на 50% сильнее и дольше'],
   [-660,-1565,'Века загрязнения','На 110% больше волшебных монстров'],
   [819,-686,'Собратья-изгои','Шанс встретить бродячих изгнанников увеличен на 300%'],
   [813,-1069,'Облачённый в шелка','Максимум гнёзд на снаряжении изгнанников'],
   [664,-1565,'Века господства','С могучих боссов могут выпасть плитки Смотрителя. С боссов карт +10% к количеству путевых камней и +20% к редкости предметов'],
   [-821,-1953,'Адепт гор','Эффекты алтарей в горах на 60% сильнее'],
   [-491,-2329,'Адаптивная биология','У редких монстров +1 к пределу свойств, шанс свойств выше на 65%. +10% к количеству плиток и +10% к количеству путевых камней с боссов'],
   [-151,-1953,'Адепт трав','Группы монстров в травяных областях на 6% больше'],
   [2,-1565,'Века роста','Количество редких монстров увеличено на 75%, один дублируется'],
   [-660,-2717,'Эволюционирующие толпы','Выбери увеличение размера волшебной группы на 30%'],
   [-655,-3099,'Любопытные духи','У каждого алтаря ещё одна группа монстров'],
   [-655,-3481,'Влияние Повелителя','Выбери +1 алтарь в областях с могучим боссом'],
   [-655,-3863,'Исцеление земли','В очищенных областях ещё 8 групп очищенных монстров'],
   [2,-3863,'Окружение исключительного','Плитки можно улучшать до редких. +1 к пределу свойств, вместе с узлом 24 — до четырёх'],
   [2,-2717,'Явление немезиды','От 8 вправо-вверх. Выбери 15% к редкости предметов с редких монстров'],
   [495,-2329,'Мутирующие монстры','Ещё 10% к количеству путевых камней с боссов. У редких монстров +1 к пределу свойств, шанс свойств выше на 65%'],
   [664,-2717,'Путь впереди','Увеличь размер групп монстров на 10%'],
   [2,-3633,'Избранный путь','От 13 вправо. Выбери алтари для усиления на зачистке'],
   [-320,-4245,'Знание трав','От 14 вправо-вверх. В областях с травой выбери 12% шанса улучшить базовую валюту до большой'],
   [-655,-4627,'Гражданские беспорядки','В городах группы на 6% больше и выше шанс дополнительного редкого монстра'],
   [-657,-5009,'Собравшиеся массы','У алтарей будет хотя бы одна группа с редким монстром'],
   [-658,-5391,'Сила Матриарха','Каждая плитка усиливает свойства плиток на 5%. +12% к редкости предметов, +15% к количеству предметов с боссов карт'],
   [2,-5520,'Божественная сила','Можно улучшать плитки до редких, +1 к пределу свойств. 8% шанса сохранить заряд'],
   [659,-5391,'Сила Патриарха','Каждая плитка усиливает свойства камня на 3%. Перепроверь опасные сочетания'],
   [659,-5009,'Повелитель рун','В эзомитских городах есть круг призыва. В городах шанс встретить круг призыва увеличен на 100%'],
   [659,-4627,'Гражданская удовлетворённость','В городах чаще падают исключительные предметы с гуманоидов'],
   [2,-4627,'История Предтеч','Для дорогих серий в городах можно взять ещё одну плитку. Тогда свойства плиток слабее на 25%'],
   [-989,-4627,'Шпили Предтеч','От 21 влево. Радиус раскрытия башен Предтеч увеличится на 33%'],
   [-989,-3863,'Дар очищенных','От 14 влево. Выбери алтари, чтобы усилить их эффекты в очищенных областях'],
   [-815,-686],[-808,-1069],[-166,-931],[-165,-1295],[171,-931],[169,-1295],[575,-798],[571,-1181],
   [-486,-1953],[155,-1953],[490,-1953],[825,-1953],[-990,-3099],[-900,-2717],[-443,-2976],[-165,-3099]
  ]
  const route = [[0,1,2,3],[0,4,5,6],[3,7,8,9,10],[8,11,12,13,14,15],
    [8,16,17,18],[13,19],[14,20,21,22,23,24],[24,25,26,27,28],[21,29],[14,30]]
  const extra = [[0,31,32,3],[0,33,34,10],[0,35,36,10],[0,37,38,6],[3,39,8],[10,40,17,41,6],[17,42,6],[11,43,13],[11,44],[12,45],[16,46,13],[21,28]]
  const skills = [43159,56321,23851,1963,8064,1621,17096,59620,62781,46509,52474,41094,36527,52081,58273,
    64838,21512,16758,55675,717,39067,20023,56668,23554,29194,20254,28472,45829,33910,35272]

  const stages = [
    { intro:$('#intro').textContent, first:1, last:6, anchor:0, bonus:20, direction:'Сначала 1–3 слева, затем 4–6 справа',
      note:'Начни со второй ветки слева. Возвращаться к старту можно без сброса уже взятых узлов.',
      ids:[0,1,2,3,4,5,6,31,32,33,34,35,36,37,38,10] },
    { intro:'Вернись к «Векам загрязнения». Через «Адепта гор» доберись до «Адаптивной биологии», затем спускайся к «Векам роста».',
      first:7, last:10, anchor:3, bonus:40, direction:'От узла 3 к узлу 8 и вниз к центру',
      note:'Для узла 8 пройди Восточные или Западные ворота. Он работает в областях уровня 70 и выше.',
      ids:[3,6,7,8,9,10,39,40,17,41,42] },
    { intro:'Продолжай от «Адаптивной биологии». На двух развилках выбирай размер волшебной группы и дополнительный алтарь.',
      first:11, last:15, anchor:8, bonus:55, direction:'От узла 8 вверх до 14, затем вправо',
      note:'Узлы 11–12 требуют ворот. Для 13 нужен Восточный зал загадок. Все три работают в областях 70+. Для 14–15 нужны Горящий монолит и область 75+.',
      ids:[8,11,12,13,14,15,16,43,44,45,19,30,46] },
    { intro:'Если Т15 уже проходится уверенно, двигайся от «Адаптивной биологии» направо. Здесь увеличим размер групп и запас ключей.',
      first:16, last:18, anchor:8, bonus:65, direction:'От узла 8 к правой ветке',
      note:'Нужны Восточные или Западные ворота и область 70+. Если опасны редкие монстры, отложи 17–18 и иди к 19 от узла 13.',
      ids:[7,8,9,11,16,17,18,40,41,42] },
    { intro:'Возьми алтари от 13 и поднимайся от 14 к городам и плиткам. Если часть дерева закрыта, продолжай задание «Наследие Предтеч».',
      first:19, last:24, anchor:[13,14], bonus:65, direction:'От 13 к 19, затем от 14 до 24',
      note:'Для 19 нужен один из залов загадок и область 70+. Для 20–24 нужна область 75+, для 20–22 — Горящий монолит. Для 23 пройди Залы матриарха, для 24 победи верховного босса крепости Предтеч. Пока ждёшь, можно взять 29–30.',
      ids:[13,14,15,19,20,21,22,23,24,25,28,29,30] },
    { intro:'Усиль награды за города и расширь радиус башен. Если Залы патриарха ещё закрыты, начни с узлов 29–30.',
      first:25, last:30, anchor:[14,21,24], bonus:65, direction:'От 24 вниз справа, затем к 21 и 14',
      note:'Нужны область 75+ и Горящий монолит. Для 25 пройди Залы патриарха. Узел 28 доступен и от 21. Четвёртая плитка нужна лишь при достаточном запасе.',
      ids:[14,20,21,22,23,24,25,26,27,28,29,30] }
  ]
  for (const {first,last} of stages) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = first + '–' + last
    $('#stages').append(button)
  }
  const buttons = [...document.querySelectorAll('#stages button')]
  const checked = read('atlas')
  const path = $('#path')
  const svg = $('#tree')
  let stageIndex = [...read('stage')][0] || 0

  function point(id) {
    return svg.querySelector('[data-node="' + id + '"]')
  }
  function highlight(id) {
    for (const node of svg.querySelectorAll('[data-node]')) {
      node.classList.toggle('lit', node.dataset.node === id)
    }
    for (const label of path.querySelectorAll('label')) {
      label.classList.toggle('lit', label.dataset.node === id)
    }
  }
  function updateProgress() {
    $('#progress').textContent = 'Отмечено ' + checked.size + ' из ' + skills.length
    for (const box of path.querySelectorAll('input')) {
      point(box.value).classList.toggle('taken', box.checked)
    }
  }
  function draw({ ids, first, last, anchor }) {
    const w = 500
    const h = [325, 293, 373, 254, 396, 340][stageIndex]
    const pad = 34
    const extent = [0,1].map(axis => {
      const values = ids.map(i => nodes[i][axis])
      return [Math.min(...values), Math.max(...values)]
    })
    const coords = nodes.map(n => extent.map(([min,max],i) =>
      pad + (n[i] - min) / (max - min) * ((i ? h : w) - 2*pad)))
    const active = i => i >= first && i <= last
    const anchored = i => [anchor].flat().includes(i)
    const radius = i => !i ? 29 : active(i) || anchored(i) ? 17 : 5
    svg.setAttribute('viewBox', [0,0,w,h].join(' '))
    svg.setAttribute('aria-label', stages[stageIndex].direction + '. ' +
      route.filter(chain => active(chain[1])).map(chain => chain.map(n => n || 'Старт').join(' → ')).join('. '))
    const markup = []
    for (const chain of [...extra,...route]) {
      for (let j = 1; j < chain.length; j++) {
        const a = chain[j-1], b = chain[j]
        if (!ids.includes(a) || !ids.includes(b)) continue
        const [x,y] = coords[a], [u,v] = coords[b]
        const len = Math.hypot(u-x,v-y), dx = (u-x)/len, dy = (v-y)/len
        const ex = u-dx*(radius(b)+3), ey = v-dy*(radius(b)+3)
        const lit = active(b) && route.includes(chain)
        markup.push(`<line x1="${x+dx*radius(a)}" y1="${y+dy*radius(a)}" x2="${ex}" y2="${ey}" class="${lit ? 'route' : ''}"/>`)
        if (lit) markup.push(`<path class="route" d="M${ex-8*dx-5*dy} ${ey-8*dy+5*dx} L${ex} ${ey} L${ex-8*dx+5*dy} ${ey-8*dy-5*dx}"/>`)
      }
    }
    for (const id of ids) {
      const r = radius(id)
      const [x, y] = coords[id]
      const css = active(id) ? 'pick' : anchored(id) ? 'anchor' : 'side'
      markup.push(`<g class="${css}" transform="translate(${x} ${y})" ${active(id) ? 'data-node="' + id + '"' : ''}>
        ${css !== 'side' ? '<circle class="rim" r="' + (r+4) + '"/>' : ''}
        <circle r="${r}"/>
        ${css !== 'side' ? '<text text-anchor="middle" dy=".34em">' + (id || 'Старт') + '</text>' : ''}
        </g>`)
    }
    svg.innerHTML = markup.join('')
  }
  function show(which, focus) {
    stageIndex = stages[which] ? which : 0
    const stage = stages[stageIndex]
    buttons.forEach((button,i) => button.setAttribute('aria-pressed', i === stageIndex))
    $('#intro').textContent = stage.intro
    $('#direction').textContent = stage.direction
    $('#condition').textContent = stage.note
    const full = $('#atlas-external')
    full.href = mechanics.treeLink(skills.slice(0,stage.last))
    full.firstChild.textContent = 'Узлы 1–' + stage.last + ' на PoE2DB '
    $('#bonus').innerHTML = `<strong>+${stage.bonus}%</strong> к количеству путевых камней с боссов<small>После ${stage.last} очков${stageIndex === 0 ? '' : stageIndex === 1 ? ' в областях 70+' : ' в областях 75+'}</small>`
    path.replaceChildren()
    path.start = stage.first
    for (let n = stage.first; n <= stage.last; n++) {
      const li = document.createElement('li')
      const [, , name, effect] = nodes[n]
      li.innerHTML = `<label data-node="${n}"><span class="number">${n}</span>
        <span>${name}<small>${effect}</small></span>
        <input aria-label="${n}. ${name}" type="checkbox" value="${n}"></label>`
      const box = li.querySelector('input')
      box.checked = checked.has(box.value)
      box.onchange = () => {
        if (box.checked) checked.add(box.value)
        else checked.delete(box.value)
        save('atlas', checked)
        updateProgress()
      }
      path.append(li)
    }
    draw(stage)
    updateProgress()
    if (focus) highlight(String(focus))
  }
  for (const area of [path,svg]) {
    area.addEventListener('pointerover', e => highlight(e.target.closest('[data-node]')?.dataset.node))
    area.addEventListener('pointerleave', () => highlight())
  }
  path.addEventListener('focusin', e => highlight(e.target.value))
  path.addEventListener('focusout', () => highlight())
  svg.addEventListener('click', e => {
    const n = e.target.closest('[data-node]')?.dataset.node
    if (n) path.querySelector('input[value="' + n + '"]').click()
  })
  buttons.forEach((button,i) => {
    button.onclick = () => {
      show(i)
      save('stage', [i])
      if (location.hash.startsWith('#node-')) history.replaceState(null, '', '#atlas')
    }
  })
  return {
    showNode(n) {
      show(n ? stages.findIndex(s => n >= s.first && n <= s.last) : stageIndex, n)
    },
    entries: nodes.slice(1,skills.length+1).map(([, , label, effect],i) => ({
      id: 'node-' + (i+1), name: (i+1) + '. ' + label, text: effect, category: 'Атлас'
    }))
  }
})()
