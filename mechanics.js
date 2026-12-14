'use strict'

const mechanics = (() => {
  const info = {
    breach: {
      title: 'Разлом', terms: 'рука ладонь breach обильные дары утробы кровь дерево зарождения',
      goal: 'От нижнего старта иди по крайней левой ветке. Во втором узле выбери «Обильные дары утробы», чтобы выращивать валюту.',
      where: 'Закрывай отмеченные карты у Монастыря Хранителей. По заданию Эйлит вырасти дар на Дереве зарождения и стабилизируй ещё пять Разломов.',
      tip: 'Для фарма валюты сначала возьми 1–6, потом вернись к старту и иди вправо к 8 и 10. Полученные там очки потрать в Дереве зарождения. Если два дополнительных редких монстра на шаге 4 пока опасны, после 2 переходи к ветке 7–10.',
      ref: 'Keepers_of_the_Flame', more: 'Дары утробы', link: 'https://poe2db.tw/ru/Wombgifts'
    },
    expedition: {
      title: 'Экспедиция', terms: 'экспедиции expedition голубая синяя спираль журнал реликт',
      goal: 'Собирай журналы. Первые четыре очка отдай ветке вверх-вправо ради дополнительного заряда и новых журналов. Затем вернись к центру.',
      where: 'Очки дают боссы Больших экспедиций. Продвигайся по заданиям с журналами Макору, Вораны, Утреда и Олрота. За каждого из четырёх боссов дают по 6 очков.',
      tip: 'Сначала читай свойства реликтов. Не выбирай усиления, которые твой Снайпер не выдерживает. Если рунические монстры слишком живучие, начни с ветки 5–6. Уровень области Больших экспедиций повышай, когда будешь готов.',
      ref: 'Expedition', more: 'Боссы Экспедиции', link: 'https://poe2source.com/learn/poe2/endgame/expedition-four-leaders'
    },
    delirium: {
      title: 'Делириум', terms: 'delirium фиолетовая туман жидкие эмоции симулякр',
      goal: 'Сначала бери короткую ветку вверх-вправо. Медленный туман даст время на зачистку. Затем от старта иди по соседней ветке правее за жидкими эмоциями.',
      where: 'Ищи Увядшую иву. Закрывай отмеченные карты рядом с ней. По заданию «Странное отражение» убей пять боссов карт в тумане.',
      tip: 'На Т10 достаточно первых шести очков. Бонус шага 12 к осколкам с монстров работает в областях 75+, обычно с Т11. В узле 18 выбирай охват ещё четырёх карт. Дополнительная бредовость сделает бой тяжелее.',
      ref: 'Strange_Reflection', more: 'Увядшая ива', link: 'https://poe2db.tw/ru/The_Withered_Willow'
    },
    ritual: {
      title: 'Ритуал', terms: 'ritual красная рога череп отложить дары дань алтарь',
      goal: 'Иди влево-вверх к дополнительному обновлению даров. Сначала удешеви откладывание ценных наград, затем получи шанс бесплатного обновления.',
      where: 'Закрывай отмеченные карты вблизи Каэр Тарта. У Ифы проверь задание «Наследие Маджи». После покупок и откладывания даров предложи оставшуюся дань Хозяину.',
      tip: 'Сначала пройди все алтари на карте, а потом трать дань. Дорогой дар отложи до обновления списка. На первых картах оставь на потом дополнительного босса и усиление урона алтарей.',
      ref: 'Legacy_of_the_Maji', more: 'Механика Ритуала', link: 'https://poe2db.tw/ru/Ritual'
    },
    abyss: {
      title: 'Бездна', terms: 'abyss зелёное кольцо провалы древняя челюсть кости',
      goal: 'Первые четыре очка ведут вправо к дополнительным провалам. Затем вернись к старту и поднимайся прямо вверх за древними костями.',
      where: 'Закрывай отмеченные карты рядом с Колодцем душ. Заходи в Глубины Бездны, когда вход появляется у последнего провала.',
      tip: 'На Т10 приоритет у шагов 1–4. Для древних костей нужна область 75+, обычно Т11. К этому моменту добери 5–8. В узле 10 бери предзнаменования, в 12 — Уламана. Свойства ключа в Глубинах и усиленных монстров можно отложить.',
      ref: 'Abyss', more: 'Цены на кости', link: '#bones'
    },
    temple: {
      title: 'Храм ваал', terms: 'атзири храм ваал треугольник храм атзири atziri temple incursion 0/36',
      goal: 'Из нижнего центра иди по диагонали вверх-вправо за медальонами. Потом вернись в центр и иди горизонтально влево за наградами особых комнат.',
      where: 'Проходи отмеченные карты вблизи Руин ваал. В треугольнике 36 узлов. Очки Разлома и других механик сюда перенести нельзя.',
      tip: 'Для первых храмов бери 1–6. На шаге 6 после победы над Архитектором сможешь поставить ещё одну особую комнату. Дальше иди от старта вверх-влево по 7–12, когда готов повысить уровень храма. Если пока проходишь только карты, специально фармить Храм необязательно.',
      ref: 'Atziris_Temple', more: 'Карты для Снайпера', link: '#maps'
    }
  }

  const panel = $('#league-panel')
  const keys = Object.keys(info)
  const entries = []
  const prefix = key => 'atlas-' + key
  for (const key of keys) {
    const {title,terms,goal,where,tip} = info[key]
    const id = prefix(key)
    entries.push({id, name:title, category:'Атлас', text:[terms,goal,where,tip].join(' ')})
    routes[key].forEach(([, , , , name, hint],i) => {
      if (!i || entries.some(e => e.category === title && e.name === name)) return
      entries.push({id:id + '-' + i, name, category:title, text:hint})
    })
  }

  // Кодировка ссылки PoE2DB версии 6. В ссылку входят узлы до конца выбранного этапа.
  function treeLink(route, end) {
    const data = [0,0,0,6,0,0,end]
    for (const [id] of route.slice(1,end+1)) data.push(id >> 8, id & 255)
    const code = btoa(String.fromCharCode(...data,0,0,0,0)).replaceAll('+','-').replaceAll('/','_')
    return 'https://poe2db.tw/ru/atlas-skill-tree/' + code
  }

  function diagram(route, first, last) {
    const xs = route.map(row => row[1]), ys = route.map(row => row[2])
    const left = Math.min(...xs)-108, top = Math.min(...ys)-108
    const width = Math.max(...xs)-left+108, height = Math.max(...ys)-top+108
    const current = i => i >= first && i <= last
    const anchors = new Set()
    const lines = []
    for (const [i,[,x,y,from]] of route.entries()) {
      for (const [j,source] of from.entries()) {
        const [,sx,sy] = route[source]
        const active = current(i) && j === 0
        if (active && !current(source)) anchors.add(source)
        lines.push(`<line class="${active ? 'gold-path' : i < first ? 'past' : ''}" x1="${sx}" y1="${sy}" x2="${x}" y2="${y}"/>`)
      }
    }
    const circles = route.map(([,x,y,,name],i) => {
      const major = current(i) || anchors.has(i) || !i
      const role = !i ? 'origin' : current(i) ? 'active' : anchors.has(i) ? 'anchor' : i < first ? 'past' : ''
      const r = !i ? 82 : major ? 68 : 29
      return `<g class="${role}" transform="translate(${x} ${y})" data-point="${i}">
        <title>${i ? i+'. ' : ''}${name}</title>
        <circle r="${r}"/>${major ? '<text dy=".34em" text-anchor="middle">'+(i || 'Старт')+'</text>' : ''}
        </g>`
    })
    return `<svg id="branch-map" viewBox="${left} ${top} ${width} ${height}" role="img" aria-label="Узлы с ${first} по ${last}. Порядок указан в списке">
      ${lines.join('')}${circles.join('')}</svg>`
  }

  function display(key, number) {
    const data = info[key]
    const id = prefix(key)
    const route = routes[key]
    const total = route.length-1
    const stored = read(id)
    const ranges = []
    for (let lo=1; lo<=total; lo+=6) {
      const hi = total-lo === 6 ? total : Math.min(lo+5,total)
      ranges.push([lo,hi])
      if (hi === total) break
    }
    const step = number || [...read(id+'-stage')][0] || 1
    const [first,last] = ranges.find(([a,b]) => step>=a && step<=b) || ranges[0]
    const buttons = ranges.map(([a,b]) => `<button type="button" data-from="${a}" aria-pressed="${a===first}">${a}–${b}</button>`)
    const labels = []
    for (let i=first;i<=last;i++) {
      const [,,,from,name,hint] = route[i]
      const source = from[0]
      const branch = source === 0 ? 'От старта' : 'От узла '+source
      const via = i===first || source!==i-1 ? `<span class="via">${branch}</span>` : ''
      labels.push(`<li><label data-point="${i}"><span class="number">${i}</span>
        <span>${via}${name}<small>${hint}</small></span>
        <input type="checkbox" aria-label="${i}. ${name}" value="${i}" ${stored.has(String(i)) ? 'checked' : ''}></label></li>`)
    }
    const extra = key === 'expedition' ? '' : ' За каждую победу над верховным боссом этой механики владелец области получает ещё 3 очка.'
    const external = data.link.startsWith('https:') ? 'target="_blank" rel="noopener"' : ''
    panel.innerHTML = `<div class="atlas-top">
        <h2>Порядок прокачки</h2>
        <div class="ranges" role="group" aria-label="Этапы дерева ${data.title}">${buttons.join('')}</div>
        <span id="branch-progress" role="status"></span>
      </div>
      <div class="atlas-grid">
        <div class="chart">
          ${diagram(route,first,last)}
          <p class="branch-legend">${first===1 ? 'Начни с бирюзового круга «Старт».' : 'Бирюзовые номера показывают, откуда идти.'} Нажимай на золотые узлы, чтобы отметить их.</p>
        </div>
        <div class="node-panel"><ol class="branch-list" start="${first}">${labels.join('')}</ol></div>
      </div>
      <div class="atlas-foot">
        <p class="fine">У каждой механики свои очки. Отметки хранятся в этом браузере.</p>
        <a href="${treeLink(route,last)}" target="_blank" rel="noopener">Узлы 1–${last} на PoE2DB ${icon('out')}</a>
      </div>
      <div class="topic-pair">
        <article class="topic"><h3>Где взять очки</h3><p>${data.where}${extra}</p></article>
        <article class="topic"><h3>Что важно на Т10</h3><p>${data.tip}</p></article>
      </div>
      <p class="links">
        <a href="https://poe2db.tw/ru/Atlas_passive_skill" target="_blank" rel="noopener">Свойства и очки</a>
        <a href="https://poe2db.tw/ru/${data.ref}" target="_blank" rel="noopener">${data.title} на PoE2DB</a>
        <a href="${data.link}" ${external}>${data.more}</a>
        <a href="https://poe2db.tw/us/Version_1.0.0" target="_blank" rel="noopener">Изменения в 1.0</a>
      </p>`

    function mark() {
      $('#branch-progress').textContent = 'Отмечено '+stored.size+' из '+total
      for (const point of panel.querySelectorAll('#branch-map g')) {
        point.classList.toggle('taken', stored.has(point.dataset.point))
      }
    }
    function highlight(i) {
      for (const row of panel.querySelectorAll('[data-point]')) {
        row.classList.toggle('lit', row.dataset.point === i)
      }
    }
    panel.onchange = e => {
      const box = e.target
      if (box.checked) stored.add(box.value)
      else stored.delete(box.value)
      save(id, stored)
      mark()
    }
    panel.onclick = e => {
      const start = e.target.closest('button[data-from]')?.dataset.from
      const point = e.target.closest('#branch-map g')?.dataset.point
      if (start) {
        save(id+'-stage', [Number(start)])
        history.replaceState(null,'','#'+id)
        display(key, Number(start))
        panel.querySelector('[aria-pressed=true]').focus({preventScroll:true})
      } else if (point) {
        panel.querySelector('input[value="'+point+'"]')?.click()
      }
    }
    panel.onpointerover = e => highlight(e.target.closest('[data-point]')?.dataset.point)
    panel.onpointerleave = () => highlight()
    mark()
    if (number) highlight(String(number))
  }

  function show(id) {
    const key = keys.find(k => id === prefix(k) || id.startsWith(prefix(k)+'-'))
    for (const tab of document.querySelectorAll('.tree-tabs a')) {
      if (tab.hash === (key ? '#'+prefix(key) : '#atlas')) tab.setAttribute('aria-current','page')
      else tab.removeAttribute('aria-current')
    }
    panel.hidden = !key
    if (!key) return false
    const {title,goal} = info[key]
    const number = Number(id.slice(prefix(key).length+1)) || 0
    document.title = title + ' · Атлас · База знаний PoE 2'
    $('#title').textContent = title
    $('#intro').textContent = goal
    $('.hero-links').innerHTML = `<a href="#${prefix(key)}-points">Где взять очки ${icon('down')}</a>
      <a href="#maps">Карты Т10–Т15 ${icon('arrow')}</a>`
    display(key,number)
    return true
  }
  return {show, entries}
})()
