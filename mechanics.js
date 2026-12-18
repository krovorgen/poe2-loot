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
      title: 'Дерево зарождения', heading:'Катализаторы', terms: 'дерево разлома за кровь улья генезис катализаторы разбойничий свистящий панцирный genesis tree hiveblood lavish wombgift',
      goal: 'Вставь «Обильный дар утробы» в ячейку для валюты слева вверху. Кровь улья уходит на выращивание. С узлом «Завершённая обработка» на 6-м шаге получишь только катализаторы.',
      where: 'Задание Эйлит «Хранители Пламени» даёт каждой утробе 8 очков. За вход на карту с ульем получишь 2, за первый улей и крепость — ещё по 1, за Тул и Иш — 2, за Ксешта — 2. Ещё 7 для валюты дают два узла Атласа — «Разнообразный контроль» (+2 всем) и «Растущее богатство» (+5 валюте). Сброс бесплатный.',
      tip: 'В Монастыре Хранителей открывай тёмные узлы обильными дарами с наименьшим расходом крови. Уровень дара для открытия не важен. Основную партию оставь до шага 6. Кровь общая, очки у каждой утробы свои. Если после валюты осталась кровь, попробуй кольца.',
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
      title: 'Экспедиция', heading: 'Большие экспедиции', terms: 'экспедиции expedition голубая синяя спираль журнал реликт остров океан',
      goal: 'Первые 6 очков вложи в цепочку реликтов. Иди от центра вниз и влево. Затем вернись к старту и возьми 7–12 для уровня области и бонусов пустыни на островах.',
      stages: [[1,'Реликты'], [7,'Острова'], [13,'Веризий'], [19,'Журналы']],
      where: 'Начни с журнала Макору. Победи по очереди Медведя, Ворану, Утреда и Олрота. За каждого получишь 6 очков. После Олрота задание «Великая экспедиция» продолжается до встречи с Отродьем.',
      tip: 'В начале цепочки ищи руну Opulent, затем Power, Death и Bond. Одинаковые эффекты не складываются. С узлом 16 меняй слабые руны за жидкий веризий. Реликты с семью и более рунами оставь на конец.',
      ref: 'The_Grand_Expedition', more: 'Боссы Экспедиции', link: 'https://poe2source.com/learn/poe2/endgame/expedition-four-leaders'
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
      title: 'Бездна', heading: 'Сундуки и боссы Бездны', terms: 'abyss зелёное кольцо провалы древняя челюсть кости',
      goal: 'Иди вправо за дополнительными провалами, затем вверх от старта. В узле 10 выбери предзнаменования, в 12 — Уламана. От узла 11 иди влево к «Гневу Бездны».',
      stages: [[1,'Сундуки'], [13,'Боссы Глубин'], [16,'Провалы'], [22,'Раны Бездны']],
      where: 'Проходи отмеченные карты у Колодца душ. Южные раны Бездны откроют узлы 23 и 25, северные — 27, 29, 31, 33 и 35.',
      tip: 'Узел 13 даёт 25% шанса встретить босса в Глубинах области 78+. С узлом 15 в Глубинах действуют и свойства путевого камня. В узле 19 выбери +10% к эффективности монстров Бездны за закрытый провал.',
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
  const saleNode = [43407,-1057,-542,[11],'Отказ от плоти','От узла 11 вверх-влево. Выбери запрет панцирных катализаторов. Исключается один вид.']
  const keys = Object.keys(info)
  const entries = []
  const prefix = key => 'atlas-' + key
  for (const key of keys) {
    const {title,terms,goal,where,tip} = info[key]
    const id = prefix(key)
    entries.push({id, name:title, category:Object.hasOwn(wombs,key) ? 'Разлом' : 'Атлас', text:[terms,goal,where,tip].join(' ')})
    routes[key].forEach((row,i) => {
      if (!i) return
      const name = row.key ? i + '. ' + row[4] : row[4]
      if (entries.some(e => e.category === title && e.name === name)) return
      entries.push({id:id + '-' + (row.key || i), name, alias:row.key && 'узел ' + i, category:title, text:row.slice(5).join(' ')})
    })
  }
  entries.push({id:'atlas-genesis-15', name:saleNode[4], category:info.genesis.title, text:saleNode[5]})

  // Кодировка ссылки PoE2DB версии 6. В ссылку входит весь маршрут.
  function treeLink(ids, genesis) {
    const data = [0,0,0,6,0,0,ids.length]
    for (const id of ids) data.push(id >> 8, id & 255)
    const code = btoa(String.fromCharCode(...data,0,0,0,0)).replaceAll('+','-').replaceAll('/','_')
    const path = genesis ? 'the-genesis-tree' : 'atlas-skill-tree'
    return 'https://poe2db.tw/ru/' + path + '/' + code
  }

  function currencyPlan(root, options) {
    const stages = {
      6: 'От старта вверх, дважды вниз-влево, дважды вверх-влево и вверх. На шаге 5 шанс катализатора — 60%. Шаг 6 исключает обычные сферы.',
      8: 'Возьми оба узла над «Завершённой обработкой». Каждый даёт ещё 30% шанса получить копию катализатора.',
      10: 'Вернись к узлу 4. Возьми 9 и 10 подряд, чтобы получить 60% шанса на дополнительный катализатор другого вида.',
      13: 'От узла 2 возьми три короткие ветки по 30% на копию. На каждой остановись после первого узла.',
      15: 'На шаге 14 вернись к узлу 1 за шансом на дополнительный предмет. Затем от узла 11 возьми «Отказ от плоти» и исключи панцирные катализаторы.',
      quantity: 'От узла 1 возьми оба шанса дополнительного предмета по 20%. Вместе с первым узлом получится 60%. Все виды обычных катализаторов остаются доступны.'
    }
    const labels = {15:'15 · Продажа', quantity:'15 · Количество'}
    const marked = read(options.id)
    const saleKey = String(saleNode[0])
    const quantity = marked.has('15') && !marked.has(saleKey) && options.focus !== 15
    const requested = location.hash.match(/^#genesis-(\w+)/)?.[1]
    root.innerHTML = `<div class="blood-plan">
        <div role="group" aria-label="Сколько очков вложить в валюту">
          <strong>Очки</strong>
          ${Object.keys(stages).map(key => `<button type="button" value="${key}">${labels[key] || key}</button>`).join('')}
        </div>
        <p role="status"></p>
      </div><div class="currency-tree"></div>`
    const buttons = [...root.querySelectorAll('button')]
    function select(stage, focus) {
      const limit = stage === 'quantity' ? 15 : Number(stage)
      const rows = options.rows.slice(0, limit + 1)
      const progressKeys = {}
      // Первые 14 отметок общие. У исходного маршрута на количество остаётся ключ «15».
      if (stage === '15') {
        rows[15] = saleNode
        progressKeys[15] = saleKey
      }
      buttons.forEach(b => b.setAttribute('aria-pressed', b.value === stage))
      $('#to-top').href = '#genesis-' + stage
      $('.hero-links a').href = '#genesis-' + stage + '-points'
      root.querySelector('.blood-plan p').textContent = stages[stage]
      drawTree(root.querySelector('.currency-tree'), {...options, rows, focus, progressKeys})
    }
    for (const button of buttons) {
      button.onclick = () => {
        history.replaceState(null, '', '#genesis-' + button.value)
        select(button.value)
      }
    }
    const initial = quantity ? 'quantity' : '15'
    select(Object.hasOwn(stages,requested) ? requested : initial, options.focus)
  }

  function display(key, number) {
    const data = info[key]
    const genesis = Object.hasOwn(wombs, key)
    const id = prefix(key)
    const boss = key === 'abyss' ? 'Сосудом Кулемака' : 'верховным боссом этой механики'
    const extra = key === 'expedition' || genesis ? '' : ` За каждую победу над ${boss} владелец области получает ещё 3 очка.`
    const external = data.link.startsWith('https:') ? 'target="_blank" rel="noopener"' : ''
    const wombNav = genesis ? `<div class="wombs" role="navigation" aria-label="Утробы Дерева зарождения">
      ${Object.entries(wombs).map(([k,name]) => `<a href="#${prefix(k)}" ${k===key ? 'aria-current="page"' : ''}>${name}</a>`).join('')}
      <a href="#stones">Камни Разлома</a>
    </div>` : ''
    const currency = key === 'genesis'
    const rows = routes[key]
    const jumps = data.stages ? `<nav class="atlas-jumps" aria-label="Этапы прокачки · ${data.title}">
      ${data.stages.map(([start,label],i) => {
        const end = (data.stages[i+1]?.[0] || rows.length) - 1
        return `<a href="#${id}-${rows[start].key}">${start}–${end} · ${label}</a>`
      }).join('')}
    </nav>` : ''
    panel.innerHTML = wombNav + jumps + `<div class="route-plan"></div>
      <div class="topic-pair">
        <article class="topic"><h3>Где взять очки</h3><p>${data.where}${extra}</p></article>
        <article class="topic"><h3>${currency ? 'Как тратить кровь улья' : 'На что обратить внимание'}</h3><p>${data.tip}</p>
          ${key === 'expedition' ? `<p class="links"><a href="#node-44">24 · Знание пустыни</a><a href="#node-45">25 · Адепт пустынь</a>
            <a href="https://mobalytics.gg/poe-2/atlas-trees/fubgun-atlas-tree-strats" target="_blank" rel="noopener">Гайд Fubgun</a></p>` : ''}
        </article>
      </div>
      ${currency ? `<article class="topic">
        <h3>Как выбрать последнее очко</h3>
        <p>18 декабря 2026 года в лиге «Завоеватели Рэкласта» разбойничий катализатор стоил около 52 сфер возвышения, свистящий — 33, панцирный — 2,4. Для продажи я бы исключил панцирный. Остальные виды по-прежнему выпадают случайно.</p>
        <p>Если цены сблизились, выбери «15 · Количество». Сними «Отказ от плоти» и от узла 1 иди вверх-вправо за ещё одним шансом на предмет.</p>
        <p class="links"><a href="https://poe2economy.com/economy/conquerors-of-wraeclast/catalysts/" target="_blank" rel="noopener">Цены катализаторов</a><a href="https://poe2db.tw/ru/Forgo_the_Flesh" target="_blank" rel="noopener">Варианты «Отказа от плоти»</a></p>
      </article>` : ''}
      <p class="links">
        <a href="https://poe2db.tw/ru/${genesis ? 'The_Genesis_Tree' : 'Atlas_passive_skill'}" target="_blank" rel="noopener">Свойства и очки</a>
        <a href="https://poe2db.tw/ru/${data.ref}" target="_blank" rel="noopener">${genesis ? 'Дар утробы' : data.title} на PoE2DB</a>
        <a href="${data.link}" ${external}>${data.more}</a>
        <a href="https://poe2db.tw/us/Version_1.0.0" target="_blank" rel="noopener">Изменения в 1.0</a>
      </p>`

    const renderPlan = currency ? currencyPlan : drawTree
    renderPlan(panel.querySelector('.route-plan'), {
      id, title:data.title, heading:data.heading, rows, genesis, focus:number
    })
  }

  function show(id) {
    const key = keys.find(k => id === prefix(k) || id.startsWith(prefix(k)+'-'))
    const genesis = Object.hasOwn(wombs, key)
    $('.tree-tabs').hidden = genesis
    for (const tab of document.querySelectorAll('.tree-tabs a')) {
      if (tab.hash === (key ? '#'+prefix(key) : '#atlas')) tab.setAttribute('aria-current','page')
      else tab.removeAttribute('aria-current')
    }
    panel.hidden = !key
    if (!key) return false
    const {title,goal} = info[key]
    const target = id.slice(prefix(key).length+1)
    const number = routes[key].findIndex((row,i) => (row.key || String(i)) === target)
    document.title = title + (genesis ? ' · Разлом' : ' · Атлас') + ' · База знаний PoE 2'
    if (genesis) $('#to-top').href = '#' + prefix(key)
    $('#title').textContent = title
    $('#intro').textContent = goal
    const next = key === 'breach' ? '<a href="#genesis">Дерево зарождения '+icon('arrow')+'</a>'
      : genesis ? '<a href="#atlas-breach">Атлас Разлома '+icon('arrow')+'</a>' : ''
    $('.hero-links').innerHTML = `<a href="#${prefix(key)}-points">Где взять очки ${icon('down')}</a>
      ${next}${genesis ? '' : '<a href="#t15">План фарма '+icon('arrow')+'</a>'}
      ${key === 'expedition' ? '<a href="#farm-expedition">Как пройти остров '+icon('arrow')+'</a>' : ''}
      ${key === 'abyss' ? '<a href="#farm-plan">Комплект Бездны '+icon('arrow')+'</a>' : ''}`
    display(key,Math.max(0,number))
    return true
  }
  return {show, entries, treeLink}
})()
