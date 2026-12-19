'use strict'

;(() => {
  const contents = $('#contents')
  const groups = [
    ['home', 'Главная', 'book', [['uber-endgame','Переход на Uber Endgame'], ['uber-gear','Осталось купить'], ['uber-play','Как играть'], ['uber-skills','Связки камней'], ['uber-talents','Таланты Снайпера'], ['freshness','Патч 1.0.0c']]],
    ['loot-filter', 'Лут-фильтр', 'down', [['loot-signals','Метки и звуки'], ['loot-install','Установка']]],
    ['t15', 'Фарм на Т15', 'map', [['map-tablets','Обычные карты Т15'], ['sekhemas','Фарм Сехем'], ['farm-expedition','Большие экспедиции'], ['exp-tablets','Плитки для островов'], ['farm-plan','Бездна'], ['city-abyss','Усиленная Бездна в городах'], ['tablets','Обычная Бездна'], ['farm-breach','Фарм Разломов'], ['breach-tablets','Плитки Разлома']]],
    ['atlas', 'Атлас', 'compass', [['atlas-expedition','Экспедиция'], ['atlas-abyss','Бездна'], ['atlas-delirium','Делириум'], ['atlas-ritual','Ритуал'], ['atlas-temple','Храм ваал']]],
    ['masters', 'Мастера Атласа', 'compass', [['doryani','Дориани'], ['hilda','Хильда'], ['jado','Джадо']]],
    ['atlas-breach', 'Разлом', 'bolt', [['atlas-genesis','Валюта'], ['atlas-rings','Кольца'], ['atlas-amulets','Амулеты'], ['atlas-belts','Пояса']]]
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
})()
