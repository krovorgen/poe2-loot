'use strict'

;(() => {
  const contents = $('#contents')
  const groups = [
    ['home', 'Главная', 'book', [['uber-endgame','Переход на Uber Endgame'], ['uber-gear','Осталось купить'], ['freshness','Патч 1.0.1']]],
    ['loot-filter', 'Лут-фильтр', 'down', [['loot-signals','Метки и звуки'], ['loot-install','Установка']]],
    ['crafts', 'Крафты', 'bolt', [['craft-gloves','Перчатки на энергощит'], ['craft-amulet','Амулет на чары · проба']]],
    ['t15', 'Стратегии фарма', 'map', [['farm-plain','Обычные карты'], ['plain-mixes','Обычные · наборы плиток'], ['farm-plan','Т15 · Бездна'], ['nuked-zone','Т15 · Красная зона'], ['city-exp','Т15 · Города, Экспедиция'], ['city-abyss','Т15 · Города, Бездна'], ['farm-expedition','Т15 · Экспедиция'], ['exp-maps','Экспедиция на обычных Т15'], ['farm-breach','Т15 · Разлом'], ['breach-city','Т15 · Города, Разлом'], ['farm-ritual','Т15 · Ритуалы'], ['farm-cleansed','Т15 · Очищенные карты'], ['farm-sieges','Осады замков'], ['sekhemas','Фарм Сехем']]],
    ['farm-bosses', 'Боссы', 'compass', [['boss-ash','Арбитр пепла'], ['boss-citadels','Цитадели'], ['boss-divinity','Божественный арбитр'], ['boss-xesht','Ксешт · Разлом'], ['boss-king','Хозяин в Туманах'], ['boss-bodach','Бодах'], ['boss-kulemak','Сосуд Кулемака'], ['boss-raven','Ворон-Плут'], ['boss-atziri','Атзири'], ['boss-aberration','Отродье'], ['boss-islands','Боссы островов'], ['boss-sevira','Севира'], ['boss-anomaly','Карты аномалий'], ['boss-zarokh','Зарок'], ['boss-trialmaster','Мастер испытаний']]],
    ['atlas', 'Атлас', 'compass', [['atlas-ritual','Ритуал'], ['atlas-delirium','Делириум'], ['atlas-temple','Храм ваал']]],
    ['masters', 'Мастера Атласа', 'compass', [['doryani','Дориани'], ['hilda','Хильда'], ['jado','Джадо']]],
    ['atlas-genesis', 'Дерево зарождения', 'bolt', [['atlas-genesis','Валюта'], ['atlas-rings','Кольца'], ['atlas-amulets','Амулеты'], ['atlas-belts','Пояса']]]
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
