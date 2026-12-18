'use strict'

const handbook = (() => {
  const contents = $('#contents')
  const groups = [
    ['home', 'Главная', 'book', [['freshness','Патч 1.0.0c'], ['earn','Доход в час']]],
    ['loot-filter', 'Лут-фильтр', 'down', [['loot-signals','Метки и звуки'], ['loot-install','Установка']]],
    ['t15', 'Фарм на Т15', 'map', [['farm-expedition','Большие экспедиции'], ['exp-tablets','Плитки для островов'], ['farm-plan','Бездна'], ['tablets','Плитки Бездны'], ['farm-bosses','Арбитры'], ['farm-kulemak','Кулемак']]],
    ['atlas', 'Атлас', 'compass', [['atlas-expedition','Экспедиция'], ['atlas-abyss','Бездна'], ['atlas-delirium','Делириум'], ['atlas-ritual','Ритуал'], ['atlas-temple','Храм ваал']]],
    ['masters', 'Мастера Атласа', 'compass', [['doryani','Дориани'], ['hilda','Хильда'], ['jado','Джадо']]],
    ['atlas-breach', 'Разлом', 'bolt', [['atlas-breach-genesis','Дерево зарождения'], ['atlas-rings','Кольца'], ['atlas-amulets','Амулеты'], ['atlas-belts','Пояса']]]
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

  function track(id, title, glyph, entries) {
    const taken = read(id)
    const pending = entries.filter(entry => !taken.has(entry.key))
    const total = entries.length
    const count = total - pending.length
    const next = pending[0]
    return `<a href="#${next?.id || id}">
      <span>${icon(glyph)}${title}<b>${count} / ${total}</b></span>
      <span class="track"><i style="width:${100*count/total}%"></i></span>
      <small>${next?.name || 'Все узлы отмечены'}${icon('east')}</small>
    </a>`
  }

  function branch(key, title, glyph) {
    const id = 'atlas-' + key
    return track(id, title, glyph, routes[key].slice(1).map((row,i) => ({
      key:row.key, id:id + '-' + row.key, name:(i+1) + '. ' + row[4]
    })))
  }

  function refresh() {
    $('#resume').innerHTML = [
      track('atlas','Основное дерево','compass',atlas.entries),
      branch('expedition','Экспедиция','map'),
      branch('abyss','Бездна','map'),
      branch('breach','Разлом','bolt')
    ].join('')
  }

  return { refresh }
})()
