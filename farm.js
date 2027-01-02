'use strict'

const farm = (() => {
  const tabs = document.querySelectorAll('.farm-tabs a')
  const panels = document.querySelectorAll('[data-farm]')
  for (const button of document.querySelectorAll('[data-search]')) {
    button.addEventListener('click', async () => {
      const query = button.dataset.search
      const status = button.closest('.city-search').querySelector('[role="status"]')
      try {
        await navigator.clipboard.writeText(query)
        status.textContent = 'Скопировано «' + query + '»'
      } catch {
        status.textContent = 'Введи вручную «' + query + '»'
      }
    })
  }
  // Камень и плитки каждой стратегии стоят в обзоре, на вкладке — копия той же строки, чтобы цены не расходились.
  for (const place of document.querySelectorAll('[data-kits]')) {
    place.append(...place.dataset.kits.split(' ').map(id => {
      const kit = document.getElementById(id).cloneNode(true)
      kit.removeAttribute('id')
      const link = kit.querySelector('h3 a')
      link.replaceWith(...link.childNodes)
      return kit
    }))
    const date = document.createElement('p')
    date.className = 'fine'
    date.textContent = $('#kits-date').textContent
    place.append(date)
  }
  // Строка поиска для инвентаря и тайника. Буфер недоступен → показываем её, чтобы скопировать вручную.
  $('#t15').addEventListener('click', async e => {
    const button = e.target.closest('[data-find]')
    if (!button) return
    const state = button.querySelector('span')
    const done = () => {
      state.textContent = '✓ Скопировано'
      setTimeout(() => { state.textContent = 'Копировать' }, 1800)
    }
    try {
      await navigator.clipboard.writeText(button.dataset.find)
      done()
    } catch {
      // Буфер закрыт — копируем через поле, а если и это запрещено, поле остаётся вместо кнопки.
      const field = document.createElement('input')
      field.readOnly = true
      field.value = button.dataset.find
      field.setAttribute('aria-label', 'Строка поиска: скопируй её сам')
      button.replaceWith(field)
      field.select()
      if (!document.execCommand('copy')) return
      field.replaceWith(button)
      button.focus()
      done()
    }
  })
  const setup = $('.farm-atlas')
  bindChoiceCopy(setup)
  // Умения мастеров — по названиям из masterSkills, первыми самые важные для стратегии.
  // swap — тот же фарм с другим мастером, если он удобнее основного. Без swapMaster это Джадо.
  const jado = ['Частичный перевод', 'Неожиданные задания', 'Непредвиденные угрозы', 'Внимательная оценка']
  const doryani = ['Эволюционное давление', 'Улучшенная калибровка', 'Отключённые предохранители', 'Сшивание плоти']
  // На Бездне вместо возрождения — шанс очищенной области.
  const doryaniAbyss = [...doryani.slice(0, 3), 'Неустойчивое соединение']

  // trees — какие деревья Атласа брать: ключ дерева, узлы [название, номер варианта, что он даёт] и примечание.
  // Номер 0 — выбора в узле нет, он просто должен быть взят. Остальные узлы стоят как в choices.js.
  // minor — узлы, которые отличаются от choices.js, но на доход почти не влияют: они только под раскрытием.
  // name — подпись в «Что сменить», если она отличается от вкладки.
  // keep — своё дерево не нужно, остальное остаётся от прошлой стратегии.
  const effective = ['Путь впереди', 2, '+25% к эффективности монстров']
  const rares = ['Явление немезиды', 1, '+25% к эффективности редких']
  const exiles = ['Избранный путь', 4, 'Бродячие изгнанники']
  const exile = ['Владения Повелителя', 3, 'Ещё изгнанник на картах с могучим боссом']
  const splinters = ['Разве дело во мне... или в тебе?', 0, 'Без него осколков Симулякра нет. Откроет первый Симулякр']
  const abyss = [
    ['Баланс сил', 3, 'Уламан'],
    ['Нечистые сокровища', 2, 'Предзнаменования'],
    ['Повелитель Ямы', 2, '+10% эффективности за закрытый провал'],
    ['Оружие зла', 1, 'Одно очернённое свойство']
  ]
  const wells = [
    ['Тень несмертия', 0, 'Изгнанники чаще попадают под влияние Бездны'],
    ['Благословение источника', 0, '5% шанс лишнего свойства на «Сердце колодца»']
  ]
  const strategies = {
    // Обычные карты, плитки в горах. Не в горах — узлы Бездны.
    // Вкладка показывает оба набора рядом, подписи к узлам стоят в plainNodes.
    'farm-plain': {
      master:'jado', picks:jado, name:'Обычные в горах',
      trees:[
        ['main', [
          ['Знание гор', 1], ['История фаридунцев', 2], rares, effective,
          ['Избранный путь', 1], ['Влияние Повелителя', 1]
        ]],
        ['expedition', [['Возделывание моря', 2], ['Устойчивое развитие', 2]]]
      ],
      minor:{'Былинное столкновение':1, 'Дар очищенных':1, 'Кровь на камнях':2, 'Сердце Порчи':3},
      swapMaster:'doryani', swapTitle:'Не в горах → Дориани', swap:doryaniAbyss
    },
    // Очищенные карты → какое дерево брать
    'farm-cleansed': {
      master:'jado',
      picks:['Частичный перевод', 'Долгие дни', 'Нерасказанные истории', 'Внимательная оценка'],
      trees:[
        ['main', [
          ['Исцеление земли', 0, 'Без него с очищенных монстров сферы не падают'],
          ['Дар очищенных', 2, 'Круги призыва: с их боссов тоже бывает сфера'],
          ['Кровь на камнях', 1, 'Могучие боссы кругов'],
          exiles, rares, effective
        ]],
        ['abyss', abyss]
      ],
      tip:'Проверь одну карту с «Неожиданными заданиями» и осквернённым камнем. Осталась очищенной → ставь их вместо «Внимательной оценки». «Долгие дни» не снимай: с ними чаще круги призыва.'
    },
    // Бездна → какое дерево брать
    'farm-plan': {
      master:'doryani', picks:doryaniAbyss, swap:jado,
      trees:[
        ['abyss', abyss, 'Умираешь → «Повелитель Ямы» №1.'],
        ['delirium', [splinters]],
        ['main', [exiles, exile, effective, rares]]
      ],
      tip:'Умираешь → «Сшивание плоти» вместо «Неустойчивого соединения». Карта вышла очищенной → добей все группы: с них бывает раскалывающая сфера. Хильда нужна только в городах.'
    },
    // Города под Делириумом → какое дерево брать
    'city-abyss': {
      master:'hilda', swap:jado,
      picks:['Древние письмена', 'Сезон размножения', 'Смертоносная адаптация', 'Опасная игра'],
      trees:[
        ['abyss', [...abyss, ...wells]],
        ['delirium', [['Повторяющиеся кошмары', 2, 'Туман ещё на 4 карты. Откроет победа над Вороном'], splinters]],
        ['main', [
          ['История Предтеч', 1, 'Четвёртая плитка в городе'],
          exiles, exile, effective, rares,
          ['История фаридунцев', 1, 'Пустыня: +10% эффективности в городах фаридунов']
        ]]
      ],
      swapTip:'С четырьмя типами плиток Хильда надёжнее. Она всегда даёт +32%, Джадо — случайно от 0 до 40%.'
    },
    // Экспедиция, острова → какое дерево брать
    'farm-expedition': {
      master:'doryani', swap:jado,
      picks:['Эволюционное давление', 'Улучшенная калибровка', 'Неустойчивое соединение', 'Сшивание плоти'],
      trees:[
        ['expedition', [
          ['Возделывание моря', 3, 'Трава: на островах работает «Знание трав»'],
          ['Пан или пропал', 1, '25% шанс ещё одного рунического свойства'],
          ['Расчётливые вложения', 3, '+1% предметов за руническое свойство'],
          ['Устойчивое развитие', 1, 'Реликт'],
          ['Расширение территории', 1, '10% шанс ещё одного реликта'],
          ['Стратегическое преимущество', 1, 'Взрывы идут дальше после 50% убитых']
        ]],
        ['main', [
          ['Знание трав', 3, '+20% к эффективности монстров'],
          effective, rares
        ], 'Запасной набор — Лес: «Возделывание моря» №4 и «Знание леса» №3.']
      ],
      tip:'Часто умираешь → переходи на Джадо.',
      swapTip:'Монстры слабее, чем с Дориани, добычи тоже меньше.'
    },
    // Разлом, колонии улья → какое дерево брать
    'farm-breach': {
      master:'jado', picks:jado,
      trees:[
        ['breach', [
          ['Единственная цель', 2, 'Больше умений Эйлит в ульях. Откроет победа над Ксештом'],
          ['Формирование цепей', 1, '+30% к эффективности редких'],
          ['Программа разведения', 1, 'Обильные дары утробы'],
          ['Реактивное расселение', 0, '10% шанс улья на ближайшей карте'],
          ['Перенос сущности', 0, '20% шанс, что Сущность у Разлома или в улье получит Сущность Разлома'],
          ['Разрыв в Разломе', 2, 'Свойство на одну раскрытую карту. №1 — на все, но тратит второй Камень Разлома. Откроет победа над Ксештом']
        ], 'Обильные дары → <a href="#atlas-genesis">утроба для валюты</a>.'],
        ['main', [
          ['Избранный путь', 5, 'Сущности'],
          ['Владения Повелителя', 1, 'Ещё Сущность на картах с могучим боссом'],
          ['Знание трав', 3, '+20% к эффективности. Карты веди через траву'],
          effective, rares,
          ['Эволюционирующие толпы', 1, '25% шанс ещё одного свойства у волшебных']
        ]]
      ],
      minor:{'Сердце Порчи':2},
      swapMaster:'doryani', swapSpare:true, swapTitle:'Пришёл с Бездны → можно остаться с Дориани', swap:doryani,
      swapTip:'С ним записаны 50 карт с колониями улья.'
    },
    // Ритуалы → какое дерево брать
    'farm-ritual': {
      master:'doryani', picks:doryani,
      trees:[
        ['ritual', [
          ['Напасти путника', 3, 'Порочная'],
          ['Оживлённые жертвы', 2, '+10% наград. Откроет победа над Бодахом'],
          ['Терпеливое почитание', 0, 'Откладывать награды вдвое дешевле'],
          ['Заманчивые предложения', 0, 'Ещё одно обновление даров']
        ], 'Не хватает дани или бьют навыки алтаря → «Оживлённые жертвы» №3.'],
        ['main', [
          ['Путь впереди', 1, '+10% к размеру групп: больше дани'],
          ['Явление немезиды', 3, 'Чаще второй редкий монстр'],
          exiles,
          ['Владения Повелителя', 2, 'Круг призыва на картах с могучим боссом'],
          ['Кровь на камнях', 1, 'Могучие боссы кругов']
        ], 'Цепочка идёт через город → «История Предтеч» №1 и «История эзомитов» №2. Потом верни Предтеч на №2, эзомитов на №1.']
      ],
      minor:{'Былинное столкновение':1},
      tip:'Автор записи назвал только мастера, умения подобрали мы.',
      swapTitle:'С Головой Хозяина → Джадо',
      swap:['Частичный перевод', 'Неожиданные задания', 'Долгие дни', 'Внимательная оценка']
    },
    // Боссы, цитадели → какое дерево брать
    'farm-bosses': {
      master:'doryani', keep:true,
      picks:['Голова змеи', 'Эволюционное давление', 'Улучшенная калибровка', 'Неустойчивое соединение'],
      trees:[['main', [
        ['История Предтеч', 2, 'После 5 могучих боссов в городе цитадели её босс даст вдвое больше фрагментов, но станет вдвое эффективнее'],
        ['Шпили Предтеч', 0, 'Башни раскрывают на 33% дальше: цитадели видно раньше']
      ], 'Остальное оставь от прошлой стратегии.']],
      tip:'Дориани держи и в самой цитадели. «Голова змеи»: убитый могучий босс с шансом 5% раскроет ещё одну.',
      swapTitle:'Босс с дорогим династическим камнем или карта аномалии → Джадо',
      swap:['Нерасказанные истории', 'Непредвиденные угрозы', 'Частичный перевод', 'Не в тех руках'],
      swapTip:'Первые два главные. Бой с верховным боссом станет длиннее.'
    },
    // Осады → какое дерево брать
    'farm-sieges': {
      master:'doryani', keep:true, swap:jado,
      picks:['Скрытые закономерности', 'Улучшенная калибровка', 'Эволюционное давление', 'Сшивание плоти'],
      trees:[['main', [
        ['Знание леса', 3, 'Земли Ратмира: +18% редких монстров'],
        ['Знание пустыни', 3, 'Земли Лазарина: +10% эффективности'],
        ['Знание трав', 3, 'Земли Морокуа: +20% эффективности']
      ], 'Для самих осад дерево почти не важно. Остальное оставь от прошлой стратегии.']],
      tip:'Первые два главные: быстрее открываешь Атлас и собираешь больше припасов.',
      swapTip:'Перед угодьями сними «Неожиданные задания»: они меняют область на случайную.'
    }
  }

  // Узлы, которые на вкладке «Обычные» отличаются: [не гора, гора]. Номера берутся из стратегий.
  const plainNodes = {
    'Избранный путь': ['Бродячие изгнанники', 'Ларцы'],
    'Влияние Повелителя': ['Ещё алтарь на картах с могучим боссом', 'Ещё ларец на картах с могучим боссом'],
    'История фаридунцев': ['Города фаридунов считаются пустыней', 'Города фаридунов считаются горами'],
    'Возделывание моря': ['Океан и острова считаются травой', 'Океан и острова считаются горами'],
    'Устойчивое развитие': ['Ещё веризиевый реликт в Экспедиции', 'Ещё взрывчатка: больше рунических монстров'],
    'Былинное столкновение': ['Алтарь может усилить босса, за это ещё награда', 'Алтарь может сработать ещё раз на арене босса'],
    'Дар очищенных': ['В очищенных областях чаще круги призыва', 'В очищенных областях чаще алтари'],
    'Кровь на камнях': ['Боссы кругов призыва становятся могучими', 'Руны кругов охраняют 2 группы монстров'],
    'Сердце Порчи': ['В областях с Порчей чаще изгнанники', 'В областях с Порчей чаще ларцы']
  }
  // Узлы биомов взяты все сразу: каждый работает только в своём биоме.
  const biomeNodes = {
    'Знание гор': '+60% к числу плиток', 'Знание трав': '+20% к эффективности монстров',
    'Знание пустыни': '+10% к эффективности монстров', 'Знание леса': '+18% редких монстров',
    'Знание болот': '+8% к размеру групп', 'Знание вод': '+20% валюты в сундуках'
  }

  // Деревья для боссов: сам бой они почти не меняют, а помогают со входом и добычей.
  // Без master подойдёт мастер, с которым идёшь по картам. Общие подсказки к мастерам стоят в bosses.js, tip их заменяет.
  const bossTrees = {
    // Арбитр пепла → какое дерево брать
    'boss-ash': {master:'doryani',
      tip:'Первый бой по заданию → без «Головы змеи». В повторе она с шансом 25% даст второй уник, но возродиться нельзя.',
      trees:[['main', [
      ['История Предтеч', 2, 'После 5 могучих боссов в городе цитадели её босс даст вдвое больше фрагментов'],
      ['Шпили Предтеч', 0, 'Башни раскрывают на 33% дальше: цитадели видно раньше']
    ], 'На сам бой дерево не действует.']]},
    // Божественный арбитр → какое дерево брать
    'boss-divinity': {master:'jado', trees:[['main', [
      ['Шпили Предтеч', 0, 'Башни раскрывают на 33% дальше: Залы видно раньше'],
      ['Божественная сила', 0, 'Ещё одно свойство на редких плитках. Откроет первая победа']
    ], 'На сам бой дерево не действует.']]},
    // Ксешт, босс Разлома → какое дерево брать
    'boss-xesht': {master:'jado', trees:[['breach', [
      ['Единственная цель', 2, 'Больше умений Эйлит в ульях. Откроет первая победа'],
      ['Реактивное расселение', 0, '10% шанс улья на ближайшей карте']
    ], 'На сам бой дерево не действует. Остальное — как на вкладке <a href="#farm-breach">Разлом</a>.']]},
    // Хозяин в Туманах → какое дерево брать
    'boss-king': {trees:[['ritual', [
      ['Царская десятина', 0, 'Дань на 15% быстрее даёт Встречу с Хозяином'],
      ['Молитва и служение', 0, 'К Встрече ведут и 10% любой потраченной дани']
    ], 'Оба откроет первая цепочка с Головой Хозяина. Остальное — как на вкладке <a href="#farm-ritual">Ритуалы</a>.']]},
    // Бодах, босс Ритуала → какое дерево брать
    'boss-bodach': {master:'jado', trees:[['ritual', [
      ['Несмолкающие напевы', 0, 'Шестая карта цепочки → шестой Зов. Откроет первая цепочка с Головой Хозяина'],
      ['Загадочные ритуалы', 0, '8% шанс Ритуала Царицы: в первом наборе на 10 предзнаменований больше. Откроет первая победа'],
      ['Оживлённые жертвы', 2, '+10% наград. Откроет первая победа']
    ], 'На сам бой дерево не действует. Остальное — как на вкладке <a href="#farm-ritual">Ритуалы</a>.']]},
    // Сосуд Кулемака, босс Бездны → какое дерево брать
    'boss-kulemak': {trees:[['abyss', [
      ['Баланс сил', 1, 'Аманаму: с Уламаном приглашений почти нет'],
      ['Гнев Бездны', 0, '25% шанс босса в Глубинах на картах 78+'],
      ['Вблизи поверхности', 0, 'Свойства камня действуют и в Глубинах']
    ], 'Остальное — как на вкладке <a href="#farm-plan">Бездна</a>. Набрал приглашения → верни «Баланс сил» №3.']]},
    // Ворон-Плут и Симулякр → какое дерево брать
    'boss-raven': {trees:[
      ['delirium', [
        ['Повторяющиеся кошмары', 2, 'Туман ещё на 4 карты. Откроет победа над Вороном'],
        ['От этого не проснуться.', 0, 'Туман рассеивается на 30% медленнее'],
        ['Теперь я вижу твоё истинное я!', 0, 'Осколок в тумане может дать Большое зеркало. Откроет первое такое зеркало'],
        splinters
      ]],
      ['main', [
        ['Явление немезиды', 3, 'Чаще второй редкий монстр: туман сгущается быстрее'],
        ['Избранный путь', 6, 'Круги призыва: их боссы тоже сгущают туман'],
        ['Владения Повелителя', 2, 'Ещё круг призыва на картах с могучим боссом'],
        effective
      ], 'После Ворона верни «Явление немезиды» №1, «Избранный путь» №4 и «Владения Повелителя» №3.']
    ]},
    // Атзири, Храм ваал → какое дерево брать
    'boss-atziri': {master:'jado', trees:[
      ['temple', [
        ['Имущество Атзири', 3, 'Валюта храма. Строишь большой храм → №2 «Медальон». Откроет первая победа над Атзири'],
        ['Расширенные планы', 0, 'Ещё одна особая комната после Архитектора'],
        ['Тайны Древних', 0, 'Комнаты, которые меняют биом храма: бери «Лес». Откроет победа над Архитектором']
      ]],
      ['main', [
        ['Знание леса', 2, '+60% к династическим камням, если в храме стоит комната «Лес»'],
        ['История Предтеч', 1, 'Четвёртая плитка Храма в городе']
      ], 'После Атзири верни «Знание леса» №3 и «Историю Предтеч» №2.']
    ]},
    // Отродье, босс Экспедиции → какое дерево брать
    'boss-aberration': {master:'jado', trees:[['expedition', [], 'Ничего не меняй: на Отродье не действует ни один узел.']]},
    // Боссы островов → какое дерево брать
    'boss-islands': {trees:[
      ['expedition', [['Возделывание моря', 4, 'Лес: на островах заработает «Знание леса»']]],
      ['main', [['Знание леса', 2, '+60% к шансу династических камней']], 'Действует ли на камень самого босса, никто не проверял. После боссов верни «Возделывание моря» №3 и «Знание леса» №3.']
    ]},
    // Севира → какое дерево брать
    'boss-sevira': {master:'jado', trees:[['main', [], 'Ничего не меняй: узлов на Севиру нет.']]},
    // Карты аномалий → какое дерево брать
    'boss-anomaly': {master:'jado',
      tip:'Первые два главные: камни чаще, а рядом с шансом 5% раскроется ещё одна аномалия.',
      trees:[['main', [
      ['Божественная сила', 0, '15% шанс второго камня, от босса другой аномалии. Откроет победа над Божественным арбитром'],
      ['Былинное столкновение', 1, '25% шанс вернуть эффект алтаря на арене. №2 усилит босса, верни его после карты']
    ], 'Остальное оставь от прошлой стратегии.']]}
  }

  const treeNames = {main:'Основной Атлас', abyss:'Дерево Бездны', breach:'Дерево Разлома', ritual:'Дерево Ритуала',
    delirium:'Дерево Делириума', expedition:'Дерево Экспедиции', temple:'Дерево Храма ваал'}
  const treeNodes = {main:atlas.entries}
  for (const key of Object.keys(treeNames)) treeNodes[key] ??= routes[key].slice(1).map(([skill,,,,title]) => ({skill, title}))

  // Вариант стоит под номером, как в игре. Без номера — узел, который просто должен быть взят.
  function treeNode(key, [title,number,text]) {
    const {skill} = treeNodes[key].find(node => node.title === title)
    return `<li><img src="assets/passives/${passiveIcons.get(skill)}.webp" alt="">
      <button type="button" data-copy-choice title="Копировать название"><b>${title}</b><small>копировать</small></button>
      <span>${number ? `<strong>№${number}</strong> ` : ''}${text}</span></li>`
  }

  function treePart([key,nodes,note]) {
    // Ритуал, Делириум и Храм нарисованы в Атласе, остальные деревья целиком открывает PoE2DB.
    const own = document.querySelector(`.tree-tabs a[href="#atlas-${key}"]`)
    const link = own ? `<a href="#atlas-${key}">Схема</a>` :
      `<a href="${mechanics.treeLink(treeNodes[key].map(node => node.skill))}" target="_blank" rel="noopener">Схема&nbsp;↗</a>`
    return `<h3>${treeNames[key]} <small>${link}</small></h3>
      ${nodes.length ? `<ul>${nodes.map(node => treeNode(key,node)).join('')}</ul>` : ''}${note ? `<p>${note}</p>` : ''}`
  }

  // Мастер, деревья механик и основной Атлас — по столбцу.
  function treeSetup({master,picks,tip,trees}) {
    const main = trees.filter(([key]) => key === 'main')
    const other = trees.filter(([key]) => key !== 'main')
    return `<h2>Какое дерево брать <small>название узла копируется по клику</small></h2>
    <div class="tree-setup">
      ${master ? `<div><h3><a href="#${master}">${$('#' + master).querySelector('h3').textContent}</a> <small>мастер</small></h3>${masters.plan(master,picks,true)}${tip ? `<p>${tip}</p>` : ''}</div>` : ''}
      ${[other,main].filter(list => list.length).map(list => `<div>${list.map(treePart).join('')}</div>`).join('')}
    </div>`
  }

  // Номер узла в стратегии: свой, а если она его не называет — общий из choices.js.
  function choice({trees,minor = {}}, key, title) {
    const own = trees.find(([k]) => k === key)?.[1].find(([name]) => name === title)
    return own?.[1] || (key === 'main' && minor[title]) || atlasChoices[treeNodes[key].find(node => node.title === title).skill]?.[0][0]
  }

  // done — узлы, которые переставляешь отдельно.
  function changes(active, twin, done = []) {
    const now = strategies[active]
    return Object.entries(strategies).filter(([id,{keep}]) => id !== active && id !== twin && !keep).map(([id,before]) => {
      const steps = now.trees.flatMap(([key]) => treeNodes[key].filter(({title}) => !done.includes(title) && choice(now,key,title) !== choice(before,key,title))
        .map(({title}) => `${title}&nbsp;№${choice(now,key,title)}`))
      const name = before.name || document.querySelector(`.farm-tabs a[href="#${id}"]`).textContent
      return `<li>После «${name}» → ${steps.join(', ') || 'ничего'}</li>`
    }).join('')
  }

  // Слова для поиска по сайту.
  function treeWords(id) {
    const {trees = []} = strategies[id] || bossTrees[id] || {}
    return trees.length ? ['какое дерево брать', ...trees.map(([key,nodes]) => [treeNames[key], ...nodes.map(([title]) => title)].join(' '))].join(' ') : ''
  }

  // Узлы основного Атласа, которые блок ещё не назвал.
  function restNodes(now, named) {
    const rest = atlas.entries.filter(({skill,title}) => atlasChoices[skill] && !named.includes(title)).map(({skill,title}) => {
      const number = choice(now,'main',title)
      return [title, number, atlasChoices[skill].find(([n]) => n === number)[1]]
    })
    return `<details><summary>Остальные узлы основного Атласа с выбором</summary><ul class="tree-rest">${rest.map(node => treeNode('main',node)).join('')}</ul></details>`
  }

  // Вкладка «Обычные»: в таблице узлы, которые у горы свои, под ней — общие для любой карты.
  const mountain = strategies['farm-plain']
  const usual = strategies['farm-plan']
  const plainDiff = Object.keys(plainNodes).map(title => {
    const key = treeNodes.main.some(node => node.title === title) ? 'main' : 'expedition'
    return {key, title, numbers:[choice(usual,key,title), choice(mountain,key,title)]}
  })

  function plainRows(minor) {
    return plainDiff.filter(({title}) => title in mountain.minor === minor).map(({key,title,numbers}) => {
      const {skill} = treeNodes[key].find(node => node.title === title)
      return `<tr><th scope="row" class="node"><img src="assets/passives/${passiveIcons.get(skill)}.webp" alt="">
        <button type="button" data-copy-choice title="Копировать название"><b>${title}</b><small>копировать</small></button>
        ${key === 'main' ? '' : `<small>${treeNames[key]}</small>`}</th>
        ${numbers.map((number,i) => `<td><strong>№${number}</strong> ${plainNodes[title][i]}</td>`).join('')}</tr>`
    }).join('')
  }

  function plainMarkup() {
    const biomes = Object.entries(biomeNodes).map(([title,text]) => [title, choice(mountain,'main',title), text])
    const named = [...Object.keys(biomeNodes), ...Object.keys(plainNodes), effective[0], rares[0], exile[0]]
    return `<h2>Остальное дерево одинаковое <small>и для горы, и для не горы</small></h2>
    <div class="tree-setup">
      <div><h3>Узлы биомов <small>возьми все</small></h3><ul>${biomes.map(node => treeNode('main',node)).join('')}</ul>
        <p>Каждый работает только в своём биоме, переключать их не нужно.</p></div>
      <div>${treePart(['main', [effective, rares, exile]])}</div>
      <div>${usual.trees.filter(([key]) => key !== 'main').map(treePart).join('')}</div>
    </div>
    <details><summary>Ещё ${Object.keys(mountain.minor).length} узла для горы, на доход почти не влияют</summary>
      <table class="biome-table"><thead><tr><th>Узел</th><th>Не гора</th><th>Гора</th></tr></thead><tbody>${plainRows(true)}</tbody></table></details>
    <details><summary>Что сменить после другой стратегии</summary>
      <p>Узлы из своего столбца и ещё эти:</p><ul>${changes('farm-plan','farm-plain',Object.keys(plainNodes))}</ul></details>
    ${restNodes(mountain, named)}`
  }

  function setupMarkup(active) {
    if (active === 'farm-plain') return plainMarkup()
    const now = strategies[active]
    const {keep,swap,swapTip,swapMaster = 'jado',swapTitle = 'Если идёшь с Джадо'} = now
    const named = now.trees.find(([key]) => key === 'main')[1].map(([title]) => title)
    return `${treeSetup(now)}
    ${swap ? `<details><summary>${swapTitle}</summary>${masters.plan(swapMaster,swap)}${swapTip ? `<p>${swapTip}</p>` : ''}</details>` : ''}
    ${keep ? '' : `<details><summary>Что сменить после другой стратегии</summary><ul>${changes(active)}</ul></details>
    ${restNodes(now, named)}`}`
  }

  $('#plain-nodes').innerHTML = `<tr><th>Узлы Атласа<small>Переставь эти ${plainDiff.length - Object.keys(mountain.minor).length}, название копируется по клику</small></th><th>Не гора</th><th>Гора</th></tr>${plainRows(false)}`
  bindChoiceCopy($('#plain-nodes'))

  function show(target) {
    const active = target.closest('[data-farm]')?.dataset.farm || 't15'
    setup.hidden = !strategies[active]
    if (!setup.hidden) setup.innerHTML = setupMarkup(active)
    if (active === 'farm-plain') for (const cell of document.querySelectorAll('[data-plan]')) {
      const {master,picks} = strategies[cell.dataset.plan]
      cell.innerHTML = masters.plan(master,picks,true)
    }
    for (const panel of panels) panel.hidden = panel.dataset.farm !== active
    // Дерево переставляешь до закупки, поэтому блок стоит сразу под камнем и плитками, а на островах — под калькулятором. В городах дерево — для Бездны.
    // У «Обычных» главные узлы уже в таблице, под ней — общие.
    if (!setup.hidden) {
      const panel = $(`[data-farm="${active}"]`)
      const top = {'farm-expedition':'#exp-tree', 'farm-plain':'#plain-tree', 'city-abyss':'[data-kits="kit-city"]'}[active]
      const place = top ? $(top) : panel.querySelector('[data-kits]')
      if (place) place.after(setup)
      else panel.prepend(setup)
    }
    for (const tab of tabs) {
      if (tab.hash === '#' + active) tab.setAttribute('aria-current','page')
      else tab.removeAttribute('aria-current')
    }
    return active
  }
  return {show, strategies, setupMarkup, bossTrees, treeSetup, treeWords}
})()
