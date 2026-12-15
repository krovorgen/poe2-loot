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
    ['home', 'Главная', 'book', [['launch','Первые три карты'], ['freshness','Что изменилось']]],
    ['t15', 'Фарм Т15', 'map', [['farm-plan','Где фармить'], ['flasks','Флаконы'], ['farm','Все механики'], ['tablets','Как улучшить плитку'], ['earn','Доход в час'], ['atlas-plan','Ключи и боссы'], ['sekhemas','Тайники Сехем']]],
    ['atlas', 'Атлас', 'compass', [['points','Где брать очки'], ['hilda','Охота Хильды'], ['jado','Шпионаж Джадо'], ['doryani','Наука Дориани'], ['atlas-genesis','Дерево зарождения']]],
    ['castle', 'Замок Эзомитов', 'tower', [['castle-build','Постройки'], ['castle-army','Войска'], ['castle-quests','Походы Варрика'], ['castle-loot','Награда за осаду'], ['castle-command','Командиры']]],
    ['items', 'Предметы', 'grid', [['item-ring','Кольца'], ['item-bow','Калькулятор лука'], ['item-unique','Уникальные предметы'], ['item-currency','Валюта и Бездна']]]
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

  for (const a of document.querySelectorAll('.tools-list a,#farm-plan [data-art]')) {
    const {art: cell, item} = a.dataset
    a.insertAdjacentHTML('afterbegin', item ? art(Number(item)) : picture(Number(cell)))
  }
  strategies.forEach((strategy,i) => {
    const cell = 12 + i
    const method = $('#farm-' + strategy.id + ' .method')
    method.insertAdjacentHTML('afterbegin',picture(cell))
  })

  const launchArt = [10,12,11]
  const steps = [...document.querySelectorAll('#launch .checklist label')].map((label,i) => {
    const input = label.querySelector('input')
    label.id = 'step-' + input.value
    const title = label.querySelector('strong').textContent.replace(/^\d+\. /, '')
    label.insertAdjacentHTML('afterbegin', picture(launchArt[i]))
    return {input, title, id:label.id}
  })

  function track(id, title, glyph, total, count, next) {
    return `<a href="#${next?.id || id}">
      <span>${icon(glyph)}${title}<b>${count} / ${total}</b></span>
      <span class="track"><i style="width:${100*count/total}%"></i></span>
      <small>${next?.title || 'Все шаги отмечены'}${icon('east')}</small>
    </a>`
  }

  function refresh() {
    const pending = steps.filter(step => !step.input.checked)
    const nodes = read('atlas')
    const next = atlas.entries.find(e => !nodes.has(e.id.slice(5)))
    $('#resume').innerHTML = [
      track('launch','Первые карты Т15','map',steps.length,steps.length - pending.length,pending[0]),
      track('atlas','Основное дерево','compass',atlas.entries.length,nodes.size,
        next && {id:next.id, title:next.name}),
      track('castle','Замок Эзомитов','tower',castle.total,castle.count,castle.next)
    ].join('')
    const favorites = items.filter(item => saved.has(item.id))
    $('#bookmarks').hidden = !favorites.length
    $('#bookmarks .tools-list').innerHTML = favorites.map(item =>
      `<a href="#item-${item.id}">${art(item.art)}${item.name}</a>`).join('')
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

  return { refresh }
})()
