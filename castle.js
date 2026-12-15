'use strict'

const castle = (() => {
  // Номера b0…b22 и q0…q7 совпадают с отдельной памяткой «Речная крепость».
  const buildings = [
    ["Железный зал I",5500,"Knight","Вольные рыцари особенно сильны против нежити."],
    ["Железный зал II",15400,"KnightUpgrade","Проверь обучение вольных рыцарей до королевских в меню твердыни."],
    ["Казармы I",0,"GuardSword","Если уже стоят, просто поставь галочку. Солдаты прикроют рыцарей от стрелков."],
    ["Роща Дриохт I",4500,"TwigMonster","Найми спригганов-скелетов. Поставь их сразу за рыцарями, чтобы лечить соседей."],
    ["Стрелковый тир I",2000,"GuardArcher","Поставь эзомитских стрелков за пехотой. Они достают врагов издалека."],
    ["Академия магии I",2800,"FireMage","Ставь железных колдуний за пехотой. Их огненная магия особенно эффективна против людей."],
    ["Казармы II",5200,"GuardSword","Солдаты пополняются быстрее. Полезно, если передний ряд часто несёт потери."],
    ["Казармы III",10800,"GuardSwordUpgrade","Обучи солдат до чемпионов. Они прикроют фланги от вражеских стрелков."],
    ["Таверна I",3000,"MercenaryAxe","Нанимай рубайл, чтобы затем обучать их в гильдии."],
    ["Гильдия искателей приключений",12200,"MercenaryAxeUpgrade","Обучи рубайл до приключенцев. Они укрепляют соседние отряды. Достаточно «Таверны I»."],
    ["Роща Дриохт II",13600,"SeidrOracle","Проверь в меню обучения отряд «Спригганы друидов». Его сила — 9 вместо 6 у спригганов-скелетов. Лечение по-прежнему действует на соседей."],
    ["Собор",41503,"Angel","Найми серафима слепой веры. Он воскрешает соседние союзные отряды, поэтому поставь его рядом с самыми ценными."],
    ["Стрелковый тир II",6000,"GuardArcher","Ускорь пополнение стрелков для дальнего ряда."],
    ["Стрелковый тир III",17200,"GuardArcherUpgrade","Переобучи стрелков в лучников. Они целятся в самых дальних врагов."],
    ["Академия магии II",7900,"FireMage","Железные колдуньи пополняются быстрее."],
    ["Крыло чародеев",20400,"FireMageUpgrade","Обучи колдуний до железных пиромантов. Они устойчивы к огню."],
    ["Таверна II",5500,"MercenaryAxe","Ускорь пополнение рубайл, если часто обучаешь приключенцев."],
    ["Хижина знахаря",9100,"PictShaman","Культистки-ведьмы взрывают трупы врагов."],
    ["Оккультный алтарь",14800,"PictShamanUpgrade","Прорицательницы усиливают союзников перед собой. Ставь их за пехотой."],
    ["Чащоба бескланных",7800,"PictBow","Культистки-лучницы особенно сильны против зверей."],
    ["Ритуальное место I",3996,"PictShaman","Сначала нужны хижина и чащоба. Бонус к пополнению ведьм и лучниц-культисток составляет 10%."],
    ["Ритуальное место II",7992,"PictBow","Бонус этого уровня для тех же двух отрядов составляет 15%."],
    ["Ритуальное место III",15984,"PictShaman","Бонус этого уровня составляет 25%. Ветка полезна, если регулярно берёшь культисток."]
  ]
  const missions = [
    ["Загляни в Последний бастион","Открой у Варрика задание «Суверен Сайласа». Нужные припасы и минимальная сила указаны в карточке боя. Отложи эту сумму перед строительством."],
    ["Пройди «Осаждённую деревню»","Победи армию, вражеского командира и Бортола. Подбери ключ от склада, забери добычу из сокровищницы и вернись в бастион."],
    ["Замок Ратмир · Эльдра","Победи владычицу, подбери ключ и забери добычу из сокровищницы. Освободи пленника, поговори с ним и забери печатку Севиры."],
    ["Замок Лазарин · Ритва","После победы возьми ключ, забери добычу из сокровищницы, освободи пленника и поговори с ним. Забери печатку Севиры."],
    ["Замок Морокуа · Лаукото","После победы подбери ключ, забери добычу из сокровищницы и освободи пленника. Поговори с ним и возьми печатку Севиры."],
    ["Сангуарское святилище · Севира","На Замёрзшем озере победи войска Севиры. В святилище позови Варрика и поговори с ним. Если не хватает печаток, забери их у Варрика. Отдай три печатки клятвокровным стражам, подойди к Севире, поговори с Альтеей и победи Севиру."],
    ["Забери награду","Подними ключ от сангуарской сокровищницы. Внутри осмотри Золотую корону. Поговори с Альтеей, забери награду и вернись в Последний бастион."],
    ["Выбери цель в войне фракций","Для фарма проверь Охотничьи угодья у замков эзомитов. Для захвата найди доступный чужой замок, выполни условия на его карточке и проверь, хватит ли войск и припасов."]
  ]
  const stages = [
    [0, 'Железный зал'], [2, 'Лечение и дальний ряд'], [6, 'Усиление пехоты'],
    [8, 'Поддержка рыцарей'], [12, 'Стрелки и маги'], [17, 'Культистки по желанию']
  ]
  const key = 'river-keep-poe2-v1'
  const entries = []
  const format = n => n.toLocaleString('ru-RU')
  const warn = () => {
    $('#castle-storage').textContent = 'Браузер отключил сохранение. Отметки действуют до перезагрузки страницы.'
  }
  let checked = new Set(['b0', 'b1'])
  try {
    const stored = JSON.parse(localStorage.getItem(key))
    if (Array.isArray(stored)) checked = new Set(stored)
  } catch { warn() }

  function step(id, number, title, text, unit, cost) {
    const target = 'castle-' + id
    const price = cost === undefined ? '' : cost ? format(cost) : 'Бесплатно'
    entries.push({id:target, name:title, category:'Замок', text, alias:title.replace('Железный зал','Железный вал').replace(/ III$| II$| I$/, s => ' ' + (s.length-1))})
    return `<label class="castle-row" id="${target}">
      <input type="checkbox" value="${id}" ${checked.has(id) ? 'checked' : ''}>
      <span class="castle-num">${number}</span>
      ${unit ? '<i aria-hidden="true" class="castle-unit ' + unit + '"></i>' : ''}
      <span class="castle-text"><strong>${title}</strong><span>${text}</span></span>
      ${price ? '<span class="castle-price">' + price + '</span>' : ''}
    </label>`
  }
  $('#castle-stages').innerHTML = stages.map(([start, title], i) => {
    const rows = buildings.slice(start, stages[i+1]?.[0]).map(([name,cost,unit,text], j) =>
      step('b'+(start+j), start ? start+j-1 : '', name, text, unit, cost))
    return `<div class="castle-stage"><h3>${title}<small id="castle-cost-${i}"></small></h3>${rows.join('')}</div>`
  }).join('')
  $('#castle-missions').innerHTML = missions.map(([title,text],i) => step('q'+i, i+1, title, text)).join('')

  const complete = i => checked.has('b'+i)
  const progress = $('#castle-progress')
  progress.max = buildings.length
  function update() {
    const next = buildings.findIndex((row,i) => !complete(i))
    progress.value = buildings.filter((row,i) => complete(i)).length
    $('#castle-count').textContent = progress.value + ' из ' + progress.max
    const link = $('#castle-link')
    if (next === -1) {
      link.textContent = 'Все постройки отмечены · Перейти к походам'
      link.href = '#castle-quests'
      $('#castle-tip').textContent = ''
    } else {
      const [name, cost, , text] = buildings[next]
      link.textContent = name + ' · ' + (cost ? format(cost) + ' припасов' : 'бесплатно')
      link.href = '#castle-b'+next
      $('#castle-tip').textContent = text
    }
    stages.forEach(([start],i) => {
      const left = buildings.slice(start, stages[i+1]?.[0]).filter((row,j) => !complete(start+j))
      const cost = left.reduce((sum, row) => sum + row[1],0)
      $('#castle-cost-'+i).textContent = !left.length ? 'Построено' : cost ? 'Осталось потратить ' + format(cost) : 'Бесплатно'
    })
  }
  $('#castle').addEventListener('change', e => {
    if (!e.target.matches('.castle-row input')) return
    if (e.target.checked) checked.add(e.target.value)
    else checked.delete(e.target.value)
    update()
    try { localStorage.setItem(key, JSON.stringify([...checked])) } catch { warn() }
  })
  update()
  return {
    entries,
    total: buildings.length,
    get count() { return progress.value },
    get next() {
      const i = buildings.findIndex((row,i) => !complete(i))
      return i < 0 ? null : { id:'castle', title:buildings[i][0] }
    }
  }
})()
