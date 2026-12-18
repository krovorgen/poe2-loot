'use strict'

function picture(n) {
  const unit = 100 / 3
  return `<span class="picture" aria-hidden="true" style="background-position:${n % 4 * unit}% ${Math.floor(n / 4) * unit}%"></span>`
}

const handbook = (() => {
  const contents = $('#contents')
  const groups = [
    ['home', 'Главная', 'book', [['freshness','Что изменилось']]],
    ['t15', 'Фарм на Т15', 'map', [['farm-route','Что качать'], ['farm-expedition','Большие экспедиции'], ['exp-tablets','Плитки для Экспедиции'], ['loot-filter','Лут-фильтр'], ['farm-plan','Бездна'], ['tablets','Плитки Бездны'], ['farm-bosses','Боссы'], ['earn','Доход в час'], ['farm-build','Снайпер']]],
    ['atlas', 'Атлас', 'compass', [['points','Где брать очки'], ['atlas-plan','Ключи и боссы'], ['hilda','Охота Хильды'], ['jado','Шпионаж Джадо'], ['doryani','Наука Дориани'], ['atlas-genesis','Дерево зарождения']]],
    ['castle', 'Замок Эзомитов', 'tower', [['castle-build','Постройки'], ['castle-army','Войска'], ['castle-quests','Походы Варрика'], ['castle-loot','Награда за осаду'], ['castle-command','Командиры']]],
    ['items', 'Предметы', 'grid', [['item-ring','Кольца'], ['item-bow','Калькулятор лука'], ['item-unique','Уникальные предметы'], ['item-currency','Валюта и Бездна'], ['sekhemas','Тайники Сехем']]]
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

  for (const a of document.querySelectorAll('.tools-list [data-art],.tools-list [data-item]')) {
    const {art: cell, item} = a.dataset
    a.insertAdjacentHTML('afterbegin', item ? art(item) : picture(Number(cell)))
  }

  const steps = [...document.querySelectorAll('#launch label')].map(label => {
    const input = label.querySelector('input')
    label.id = 'step-' + input.value
    const title = label.querySelector('small').textContent + ' · ' + label.querySelector('strong').textContent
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
    const expedition = read('atlas-expedition')
    const path = routes.expedition.slice(1)
    const pendingNodes = path.filter(row => !expedition.has(row.key))
    const step = pendingNodes[0]
    $('#resume').innerHTML = [
      track('atlas-expedition','Экспедиция','map',path.length,path.length - pendingNodes.length,
        step && {id:'atlas-expedition-' + step.key, title:(path.indexOf(step)+1) + '. ' + step[4]}),
      track('farm-plan','Бездна на Т15','map',steps.length,steps.length - pending.length,pending[0]),
      track('atlas','Основное дерево','compass',atlas.entries.length,nodes.size,
        next && {id:next.id, title:next.name}),
      track('castle','Замок Эзомитов','tower',castle.total,castle.count,castle.next)
    ].join('')
    const favorites = items.filter(item => saved.has(item.id))
    $('#bookmarks').hidden = !favorites.length
    $('#bookmarks .tools-list').innerHTML = favorites.map(item =>
      `<a href="#item-${item.id}">${art(item.id)}${item.name}</a>`).join('')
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
