'use strict'

const mechanics = (() => {
  const wombs = {genesis:'Валюта', rings:'Кольца', amulets:'Амулеты', belts:'Пояса'}
  const info = {
    breach: {
      title: 'Разлом', terms: 'рука ладонь breach обильные дары утробы кровь дерево зарождения',
      goal: 'От нижнего старта иди по крайней левой ветке. Во втором узле выбери «Обильные дары утробы», чтобы выращивать валюту.',
      where: 'Закрывай отмеченные карты у Монастыря Хранителей. По заданию Эйлит вырасти дар на Дереве зарождения и стабилизируй ещё пять Разломов.',
      tip: 'Для фарма валюты сначала возьми 1–6, потом вернись к старту и иди вправо к 8 и 10. Полученные там очки потрать в Дереве зарождения. Если два дополнительных редких монстра на шаге 4 пока опасны, после 2 переходи к ветке 7–10.',
      ref: 'Keepers_of_the_Flame', more: 'Дары утробы', link: 'https://poe2db.tw/ru/Wombgifts'
    },
    genesis: {
      title: 'Дерево зарождения', heading:'Катализаторы на продажу', terms: 'генезис обильный дар утробы кровь улья катализаторы genesis tree hiveblood',
      goal: 'Для продажи начни с верхней левой «Утробы для валюты». От первого узла иди дважды вниз-влево, дважды вверх-влево и вверх до «Завершённой обработки».',
      where: 'У каждой утробы свои очки. Проходи задания Эйлит. В Атласе Разлома возьми «Разнообразный контроль» (+2 каждой утробе) и «Растущее богатство» (+5 валютной). Предел для валюты — 15. Сброс бесплатный.',
      tip: 'Кровь улья расходуется на выращивание. Вставь «Обильный дар утробы» и сверь расход с запасом. Если нужные узлы тёмные, трать сначала дешёвые дары этого типа. Уровень дара не влияет на открытие узлов. С шестого шага обычные сферы больше не получишь.',
      ref: 'Lavish_Wombgift', more: 'Как открыть ветки', link: 'https://www.poe2wiki.net/wiki/The_Genesis_Tree'
    },
    rings: {
      title: 'Утроба для колец', heading:'Кольца Разлома', terms:'дерево зарождения кольцо опечатанный дар',
      goal: 'Снизу слева вставь «Опечатанный дар утробы». Иди вверх-влево к «Очищенной хватке». Бери эту ветку, когда есть запас крови после валюты.',
      where: 'Задания Эйлит и «Разнообразный контроль» в Атласе Разлома дают очки для колец. Всего до 10. Узлы открываются по мере выращивания колец.',
      tip: 'Шанс получить очищенную базу в узле 4 действует только на выпавшие кольца Разлома. До крафта сравни предел качества на базе, урон к атакам и сопротивления.',
      ref:'Signet_Wombgift', more:'Оценить кольцо', link:'#item-ring'
    },
    amulets: {
      title: 'Утроба для амулетов', heading:'Особые базы амулетов', terms:'дерево зарождения украшенный дар',
      goal: 'Сверху справа вставь «Украшенный дар утробы». Иди по длинной правой ветке к «Бремени власти», затем возьми экономию крови.',
      where: 'Проходи задания Эйлит. В Атласе Разлома «Разнообразный контроль» даст ещё 2 очка, «Изысканный вид» — ещё 5. Предел для амулетов — 15.',
      tip: 'Амулеты свечения и другие особые базы проверь отдельно. Если выпал редкий амулет, смотри уровни умений, дух и здоровье. Последний узел поднимает значения суффиксов в пределах их ступени.',
      ref:'Ornate_Wombgift', more:'Оценить амулет', link:'#item-amulet'
    },
    belts: {
      title: 'Утроба для поясов', heading:'Пояса на продажу', terms:'дерево зарождения обмотанный дар ремень',
      goal: 'Снизу справа вставь «Обмотанный дар утробы». По длинной ветке вправо поднимись до «Нечестивой охоты». Затем вернись к узлу 1.',
      where: 'Задания Эйлит и «Разнообразный контроль» в Атласе Разлома дают до 10 очков. Новые узлы откроются при выращивании поясов.',
      tip: 'Отложи охотничьи ремни и ремни из сухожилий. Сравни такие же базы на торговой площадке. Сначала смотри жизнь и сопротивления.',
      ref:'Banded_Wombgift', more:'Оценить пояс', link:'#item-belt'
    },
    expedition: {
      title: 'Экспедиция', terms: 'экспедиции expedition голубая синяя спираль журнал реликт',
      goal: 'Собирай журналы. Первые четыре очка отдай ветке вверх-вправо ради дополнительного заряда и новых журналов. Затем вернись к центру.',
      where: 'Очки дают боссы Больших экспедиций. Продвигайся по заданиям с журналами Макору, Вораны, Утреда и Олрота. За каждого из четырёх боссов дают по 6 очков.',
      tip: 'Сначала читай свойства реликтов. Пропусти опасные для тебя усиления. Если рунические монстры слишком живучие, начни с ветки 5–6. Уровень области Больших экспедиций повышай, когда будешь готов.',
      ref: 'Expedition', more: 'Боссы Экспедиции', link: 'https://poe2source.com/learn/poe2/endgame/expedition-four-leaders'
    },
    delirium: {
      title: 'Делириум', terms: 'delirium фиолетовая туман жидкие эмоции симулякр',
      goal: 'Сначала бери короткую ветку вверх-вправо. Медленный туман даст время на зачистку. Затем от старта иди по соседней ветке правее за жидкими эмоциями.',
      where: 'Ищи Увядшую иву. Закрывай отмеченные карты рядом с ней. По заданию «Странное отражение» убей пять боссов карт в тумане.',
      tip: 'На Т15 начни с первых шести очков. Бонус шага 12 к осколкам с монстров работает в областях 75+, обычно с Т11. В узле 18 выбирай охват ещё четырёх карт. Дополнительная бредовость сделает бой тяжелее.',
      ref: 'Strange_Reflection', more: 'Увядшая ива', link: 'https://poe2db.tw/ru/The_Withered_Willow'
    },
    ritual: {
      title: 'Ритуал', terms: 'ritual красная рога череп отложить дары дань алтарь',
      goal: 'Иди влево-вверх к дополнительному обновлению даров. На шаге 4 откладывать награды станет дешевле. Если ещё не победил верховного босса Ритуала, отложи шаги 5–6 и иди от узла 2 к 17.',
      where: 'Закрывай отмеченные карты вблизи Каэр Тарта. У Ифы проверь задание «Наследие Маджи». После покупок и откладывания даров предложи оставшуюся дань Хозяину.',
      tip: 'Сначала пройди все алтари на карте, а потом трать дань. Дорогой дар отложи до обновления списка. На первых картах оставь на потом дополнительного босса и усиление урона алтарей.',
      ref: 'Legacy_of_the_Maji', more: 'Механика Ритуала', link: 'https://poe2db.tw/ru/Ritual'
    },
    abyss: {
      title: 'Бездна', terms: 'abyss зелёное кольцо провалы древняя челюсть кости',
      goal: 'Первые четыре очка ведут вправо к дополнительным провалам. Затем вернись к старту и иди вверх через узел 6 к узлу 8, чтобы чаще находить древние кости.',
      where: 'Закрывай отмеченные карты рядом с Колодцем душ. Заходи в Глубины Бездны, когда вход появляется у последнего провала.',
      tip: 'На Т15 начни с 1–8. Для древних костей выбирай области 75+. В узле 10 выбери предзнаменования, в 12 — Уламана. Если ещё не закрыл раны Бездны, после шага 18 вернись к узлу 11 и возьми 25. В областях 78+ это даст шанс встретить босса в Глубинах.',
      ref: 'Abyss', more: 'Фарм Бездны', link: '#farm-abyss'
    },
    temple: {
      title: 'Храм ваал', terms: 'атзири храм ваал треугольник храм атзири atziri temple incursion 0/36',
      goal: 'Из нижнего центра иди по диагонали вверх-вправо за медальонами. Потом вернись в центр и иди горизонтально влево за наградами особых комнат.',
      where: 'Проходи отмеченные карты вблизи Руин ваал. В треугольнике 36 узлов. Очки Разлома и других механик сюда перенести нельзя.',
      tip: 'Для первых храмов бери 1–6. На шаге 6 после победы над Архитектором сможешь поставить ещё одну особую комнату. Дальше иди от старта вверх-влево по 7–12, когда готов повысить уровень храма. Если пока проходишь только карты, специально фармить Храм необязательно.',
      ref: 'Atziris_Temple', more: 'Храм ваал', link: 'https://poe2db.tw/ru/Temple_Tablet'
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
    routes[key].forEach(([, , , , name, hint, requirement],i) => {
      if (!i || entries.some(e => e.category === title && e.name === name)) return
      entries.push({id:id + '-' + i, name, category:title, text:[hint,requirement].filter(Boolean).join(' ')})
    })
  }

  // Кодировка ссылки PoE2DB версии 6. В ссылку входит весь маршрут.
  function treeLink(ids, genesis) {
    const data = [0,0,0,6,0,0,ids.length]
    for (const id of ids) data.push(id >> 8, id & 255)
    const code = btoa(String.fromCharCode(...data,0,0,0,0)).replaceAll('+','-').replaceAll('/','_')
    const path = genesis ? 'the-genesis-tree' : 'atlas-skill-tree'
    return 'https://poe2db.tw/ru/' + path + '/' + code
  }

  function display(key, number) {
    const data = info[key]
    const genesis = Object.hasOwn(wombs, key)
    const id = prefix(key)
    const extra = key === 'expedition' || genesis ? '' : ' За каждую победу над верховным боссом этой механики владелец области получает ещё 3 очка.'
    const external = data.link.startsWith('https:') ? 'target="_blank" rel="noopener"' : ''
    const wombNav = genesis ? `<div class="wombs" role="navigation" aria-label="Утробы Дерева зарождения">
      ${Object.entries(wombs).map(([k,name]) => `<a href="#${prefix(k)}" ${k===key ? 'aria-current="page"' : ''}>${name}</a>`).join('')}
      <a href="#stones">Камни Разлома</a>
    </div>` : ''
    panel.innerHTML = wombNav + `<div class="route-plan"></div>
      <div class="topic-pair">
        <article class="topic"><h3>Где взять очки</h3><p>${data.where}${extra}</p></article>
        <article class="topic"><h3>${key === 'genesis' ? 'Как тратить кровь улья' : 'На что обратить внимание'}</h3><p>${data.tip}</p></article>
      </div>
      <p class="links">
        <a href="https://poe2db.tw/ru/${genesis ? 'The_Genesis_Tree' : 'Atlas_passive_skill'}" target="_blank" rel="noopener">Свойства и очки</a>
        <a href="https://poe2db.tw/ru/${data.ref}" target="_blank" rel="noopener">${genesis ? 'Дар утробы' : data.title} на PoE2DB</a>
        <a href="${data.link}" ${external}>${data.more}</a>
        <a href="https://poe2db.tw/us/Version_1.0.0" target="_blank" rel="noopener">Изменения в 1.0</a>
      </p>`

    drawTree(panel.querySelector('.route-plan'), {
      id, title:data.title, heading:data.heading, rows:routes[key], genesis, focus:number
    })
  }

  function show(id) {
    const key = keys.find(k => id === prefix(k) || id.startsWith(prefix(k)+'-'))
    const activeTab = Object.hasOwn(wombs, key) ? 'breach' : key
    for (const tab of document.querySelectorAll('.tree-tabs a')) {
      if (tab.hash === (activeTab ? '#'+prefix(activeTab) : '#atlas')) tab.setAttribute('aria-current','page')
      else tab.removeAttribute('aria-current')
    }
    panel.hidden = !key
    if (!key) return false
    const {title,goal} = info[key]
    const number = Number(id.slice(prefix(key).length+1)) || 0
    document.title = title + ' · Атлас · База знаний PoE 2'
    $('#title').textContent = title
    $('#intro').textContent = goal
    const next = key === 'breach' ? '<a href="#atlas-genesis">Дерево зарождения '+icon('arrow')+'</a>'
      : Object.hasOwn(wombs, key) ? '<a href="#atlas-breach-8">Атлас Разлома '+icon('arrow')+'</a>' : ''
    $('.hero-links').innerHTML = `<a href="#${prefix(key)}-points">Где взять очки ${icon('down')}</a>
      ${next}<a href="#t15">Бездна на Т15 ${icon('arrow')}</a>`
    display(key,number)
    return true
  }
  return {show, entries, treeLink}
})()
