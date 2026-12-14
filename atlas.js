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
   [664,-1565,'Века господства','С могучих боссов могут выпасть плитки Смотрителя'],
   [-821,-1953,'Адепт гор','Эффекты алтарей в горах на 60% сильнее'],
   [-491,-2329,'Адаптивная биология','+1 к пределу свойств редких монстров, +10% к количеству плиток'],
   [-151,-1953,'Адепт трав','Группы монстров в травяных областях на 6% больше'],
   [2,-1565,'Века роста','Количество редких монстров увеличено на 75%, один дублируется'],
   [-660,-2717,'Эволюционирующие толпы','Выбери увеличение размера волшебной группы на 30%'],
   [-655,-3099,'Любопытные духи','У каждого алтаря ещё одна группа монстров'],
   [-655,-3481,'Влияние Повелителя','Выбери +1 алтарь в областях с могучим боссом'],
   [-655,-3863,'Исцеление земли','В очищенных областях ещё 8 групп очищенных монстров'],
   [2,-3863,'Окружение исключительного','Можно улучшать плитки до редких, +1 к пределу свойств'],
   [-815,-686],[-808,-1069],[-166,-931],[-165,-1295],[171,-931],[169,-1295],[575,-798],[571,-1181],
   [-486,-1953],[155,-1953],[495,-2329],[490,-1953],[825,-1953],[2,-2717],[-990,-3099],[-900,-2717],[-443,-2976],[2,-3633],[-989,-3863],[-165,-3099]
  ]
  const route = [[0,1,2,3],[0,4,5,6],[3,7,8,9,10],[8,11,12,13,14,15]]
  const extra = [[0,16,17,3],[0,18,19,10],[0,20,21,10],[0,22,23,6],[3,24,8],[10,25,26,27,6],[26,28,6],[8,29,26],[11,30,13],[11,31],[12,32],[13,33],[14,34],[29,35,13]]

  const stages = [
    { intro:$('#intro').textContent, first:1, last:6, anchor:0, bonus:20, direction:'Сначала 1–3 слева, затем 4–6 справа',
      note:'Начни со второй ветки слева. Возвращаться к старту можно без сброса уже взятых узлов.',
      ids:[0,1,2,3,4,5,6,16,17,18,19,20,21,22,23,10] },
    { intro:'Вернись к «Векам загрязнения». Через «Адепта гор» доберись до «Адаптивной биологии», затем спускайся к «Векам роста».',
      first:7, last:10, anchor:3, bonus:40, direction:'От узла 3 к узлу 8 и вниз к центру',
      note:'Для узла 8 пройди Восточные или Западные ворота. Он работает в областях уровня 70 и выше.',
      ids:[3,6,7,8,9,10,24,25,26,27,28] },
    { intro:'Продолжай от «Адаптивной биологии». На двух развилках выбирай размер волшебной группы и дополнительный алтарь.',
      first:11, last:15, anchor:8, bonus:55, direction:'От узла 8 вверх до 14, затем вправо',
      note:'Узлы 11–12 требуют ворот. Для 13 нужен Восточный зал загадок. Все три работают в областях 70+. Для 14–15 нужны Горящий монолит и область 75+.',
      ids:[8,11,12,13,14,15,29,30,31,32,33,34,35] }
  ]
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
    $('#progress').textContent = 'Отмечено ' + checked.size + ' из 15'
    for (const box of path.querySelectorAll('input')) {
      point(box.value).classList.toggle('taken', box.checked)
    }
  }
  function draw({ ids, first, last, anchor }) {
    const w = 500
    const h = [325, 293, 373][stageIndex]
    const pad = 34
    const extent = [0,1].map(axis => {
      const values = ids.map(i => nodes[i][axis])
      return [Math.min(...values), Math.max(...values)]
    })
    const coords = nodes.map(n => extent.map(([min,max],i) =>
      pad + (n[i] - min) / (max - min) * ((i ? h : w) - 2*pad)))
    const active = i => i >= first && i <= last
    const radius = i => !i ? 29 : active(i) || i === anchor ? 17 : 5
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
      const css = active(id) ? 'pick' : id === anchor ? 'anchor' : 'side'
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
    $('#bonus').innerHTML = `<strong>+${stage.bonus}%</strong> к количеству путевых камней с боссов<small>После ${stage.last} очков${['', ' в областях 70+', ' в областях 75+'][stageIndex]}</small>`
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
    entries: nodes.slice(1,16).map(([, , label, effect],i) => ({
      id: 'node-' + (i+1), name: (i+1) + '. ' + label, text: effect, category: 'Атлас'
    }))
  }
})()
