'use strict'

// Иллюстрации условные. На первом листе 4 × 4, на втором 3 × 3.
function picture(n) {
  const size = n < 16 ? 4 : 3
  const cell = n < 16 ? n : n - 16
  const unit = 100 / (size - 1)
  return `<span class="picture${size === 3 ? ' farm-art' : ''}" aria-hidden="true" style="background-position:${cell % size * unit}% ${Math.floor(cell / size) * unit}%"></span>`
}

const handbook = (() => {
  const contents = $('#contents')
  const groups = [
    ['home', 'Главная', 'book', [['launch','Первые три карты'], ['snapshot','План улучшений'], ['defence','Сопротивления'], ['freshness','Что изменилось']]],
    ['t15', 'Фарм Т15', 'map', [['farm-plan','Где фармить'], ['flasks','Флаконы'], ['farm','Все механики'], ['tablets','Как улучшить плитку'], ['earn','Доход в час'], ['atlas-plan','Ключи и боссы'], ['sekhemas','Тайники Сехем']]],
    ['atlas', 'Атлас', 'compass', [['points','Где брать очки'], ['hilda','Охота Хильды'], ['jado','Шпионаж Джадо'], ['doryani','Наука Дориани'], ['atlas-genesis','Дерево зарождения']]],
    ['maps', 'Карты', 'map', [['tiers','От Т10 до Т15'], ['map-bosses','Боссы на Т15'], ['t16','Как сделать Т16'], ['sustain','Запас камней'], ['rolls','Свойства камня']]],
    ['castle', 'Замок Эзомитов', 'tower', [['castle-build','Постройки'], ['castle-army','Войска'], ['castle-quests','Походы Варрика'], ['castle-loot','Награда за осаду'], ['castle-command','Командиры']]],
    ['build', 'Снайпер', 'bolt', [['rotation','Бой с боссом'], ['gems','Камни и поддержки'], ['ascendancy','Дух и восхождение'], ['rewards','Награды кампании']]],
    ['items', 'Предметы', 'grid', [['equipment','Оставить себе'], ['item-bow','Калькулятор лука'], ['mods','Свойства вещей']]],
    ['sell', 'Продажа', 'mark', [['sale-example','Пример с сапогами'], ['bases','Базы для крафта'], ['quick-sale','Быстрая продажа']]],
    ['market', 'Цены', 'east', [['exchange','Курс валют'], ['bones','Кости'], ['catalysts','Катализаторы'], ['uniques','Украшения']]]
  ]
  $('.contents-list').innerHTML = groups.map(([id, title, glyph, links]) =>
    `<div><a href="#${id}">${icon(glyph)}${title}</a>
    ${links.map(([to, text]) => `<a href="#${to}">${text}</a>`).join('')}</div>`).join('')
  $('#browse').onclick = $('#all-sections').onclick = () => {
    contents.showModal()
    contents.scrollTop = 0
  }
  $('.contents-head button').onclick = () => contents.close()
  contents.onclick = e => { if (e.target === contents) contents.close() }

  for (const a of document.querySelectorAll('.tools-list a,.farm-choices a,#farm-plan [data-art]')) {
    const {art: cell, item} = a.dataset
    a.insertAdjacentHTML('afterbegin', item ? art(Number(item)) : picture(Number(cell)))
  }
  strategies.forEach((strategy,i) => {
    const cell = 12 + i
    const method = $('#farm-' + strategy.id + ' .method')
    method.insertAdjacentHTML('afterbegin',picture(cell))
  })
  for (const [i, box] of document.querySelectorAll('#ascendancy .topic-pair h3').entries()) {
    box.insertAdjacentHTML('afterbegin', picture(8 + i))
  }

  const plans = [
    ['launch', 'Первые карты Т15', 'map', [10,12,11]],
    ['snapshot', 'Улучшения Снайпера', 'shield', [0,7,2,8,1,6,5,4,9]]
  ].map(([id, title, glyph, images]) => {
    const steps = [...document.querySelectorAll('#' + id + ' .checklist label')].map((label,i) => {
      const input = label.querySelector('input')
      label.id = 'step-' + input.value
      const title = label.querySelector('strong').textContent.replace(/^\d+\. /, '')
      label.insertAdjacentHTML('afterbegin', id === 'launch' ? picture(images[i]) : art(images[i]))
      return {input, title, id:label.id}
    })
    return {id, title, glyph, steps}
  })

  function track(id, title, glyph, total, count, next) {
    return `<a href="#${next?.id || id}">
      <span>${icon(glyph)}${title}<b>${count} / ${total}</b></span>
      <span class="track"><i style="width:${100*count/total}%"></i></span>
      <small>${next?.title || 'Все шаги отмечены'}${icon('east')}</small>
    </a>`
  }

  function refresh() {
    const cards = plans.map(({id, title, glyph, steps}) => {
      const pending = steps.filter(step => !step.input.checked)
      return track(id, title, glyph, steps.length, steps.length - pending.length, pending[0])
    })
    const nodes = read('atlas')
    const next = atlas.entries.find(e => !nodes.has(e.id.slice(5)))
    cards.splice(1, 0, track('atlas','Основное дерево','compass',atlas.entries.length,nodes.size,
      next && {id:next.id, title:next.name}))
    cards.push(track('castle','Замок Эзомитов','tower',castle.total,castle.count,castle.next))
    $('#resume').innerHTML = cards.join('')
    const favorites = items.filter(item => saved.has(item.id))
    $('#bookmarks').hidden = !favorites.length
    $('#bookmarks .tools-list').innerHTML = favorites.map(item =>
      `<a href="#item-${item.id}">${art(item.art)}${item.name}</a>`).join('')
  }

  // Порядок поддержек остаётся в тексте главы. Нумерация показывает порядок установки.
  for (const [i, row] of document.querySelectorAll('#gems .skills > div').entries()) {
    const name = row.querySelector('dt')
    row.id = 'gem-' + name.querySelector('small').textContent.toLowerCase().replaceAll(' ', '-')
    const dd = row.querySelector('dd')
    dd.innerHTML = dd.innerHTML.split(' · ').map((gem, j) => `<span><b>${j+1}</b>${gem}</span>`).join(' ')
    name.insertAdjacentHTML('beforeend', picture(i))
  }
  const sockets = $('#sockets')
  sockets.hidden = false
  function showSupports(limit) {
    for (const btn of sockets.querySelectorAll('button')) {
      btn.setAttribute('aria-pressed', btn.value === limit)
    }
    for (const gem of document.querySelectorAll('#gems dd span')) {
      gem.hidden = Number(gem.firstChild.textContent) > Number(limit)
    }
  }
  sockets.onclick = e => {
    if (e.target.matches('button')) showSupports(e.target.value)
  }
  showSupports('5')
  for (const a of document.querySelectorAll('#equipment dt a')) {
    const item = items.find(x => a.hash === '#item-' + x.id)
    if (item) a.insertAdjacentHTML('afterbegin',art(item.art))
  }

  const cacheKeys = $('#cache-keys')
  const caches = document.querySelectorAll('#cache-list li')
  cacheKeys.hidden = false
  cacheKeys.onclick = e => {
    if (!e.target.matches('button')) return
    const key = e.target.value
    for (const button of cacheKeys.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', button.value === key)
    }
    for (const cache of caches) {
      cache.hidden = key !== 'all' && !cache.dataset.keys.split(' ').includes(key)
    }
  }

  const resists = [...document.querySelectorAll('.resists input')]
  const [stored] = read('resists')
  function showDefence() {
    const snapshot = resists.every(field => field.value === field.defaultValue)
    $('#resist-source').textContent = snapshot ? 'Расчёт по профилю без оберегов.' : 'Показаны твои значения.'
    const gaps = resists.map((field,i) => {
      const target = i === 3 ? 30 : 75
      const value = field.valueAsNumber
      const ok = field.validity.valid && Number.isFinite(value) && Math.abs(value) <= 999
      const gap = ok ? Math.max(target - value, 0) : null
      const row = field.parentElement
      row.querySelector('i').style.width = (ok ? Math.max(0,Math.min(100,100*value/target)) : 0) + '%'
      row.querySelector('small').textContent = !ok ? 'Введи целое число' :
        gap ? 'До ' + target + '% ещё ' + gap + ' п. п.' : 'Цель достигнута'
      field.setAttribute('aria-invalid', !ok)
      return gap
    })
    const tip = $('#defence-tip')
    if (gaps.includes(null)) {
      tip.textContent = 'Проверь значения сопротивлений. Пример — 48 или −8.'
      return
    }
    const missing = ['огонь', 'холод', 'молния'].flatMap((name,i) =>
      gaps[i] ? [name + ' +' + gaps[i]] : [])
    tip.innerHTML = missing.length
      ? 'До 75% по стихиям — ' + missing.join(', ') + '. Проверь <a href="#rewards">награды кампании</a> и <a href="#item-ring">кольца</a>.'
      : 'Стихии закрыты. Проверь <a href="#snapshot">следующее улучшение</a> и сравни здоровье на <a href="#item-body">нагрудниках</a>.'
    if (snapshot) tip.append(' В профиле у молнии 96% с оберегом (+25), у хаоса 101% с оберегом (+18). Без них остаётся 71% и 83% до ограничения. Запас холода — 6 пунктов.')
    if (gaps[3]) tip.append(' Для хаоса нижняя граница ориентира — 30%.')
  }
  resists.forEach((field,i) => {
    if (Array.isArray(stored) && Number.isInteger(stored[i])) field.value = stored[i]
    field.onfocus = () => field.select()
    field.oninput = () => {
      showDefence()
      if (!$('.resists [aria-invalid=true]')) save('resists', [resists.map(f => f.valueAsNumber)])
    }
  })
  $('#restore-resists').onclick = () => {
    resists.forEach(field => { field.value = field.defaultValue })
    save('resists', [])
    showDefence()
  }
  showDefence()
  return { refresh, showSupports }
})()
