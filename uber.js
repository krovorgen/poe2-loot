'use strict'

;(() => {
  // Имена ключей совпадают со страницами камней на PoE2DB.
  const gems = {
    Lightning_Arrow: 'Стрела молнии',
    Lightning_Rod: 'Громоотвод',
    Blazing_Vortex: 'Пылающий вихрь',
    Frost_Bomb: 'Морозная бомба',
    Voltaic_Mark: 'Громовая метка',
    Electrocuting_Arrow: 'Стрела-проводник',
    Ghost_Dance: 'Призрачный танец',
    Herald_of_Thunder: 'Вестник грома',
    Projected_Mirage: 'Призрачный лучник',
    Mirage_Deadeye: 'Призрачный снайпер',
    Wind_Dancer: 'Танцующий с ветром',
    Rapid_Attacks_II: 'Быстрые атаки II',
    Innervate: 'Возбуждение',
    Dominus_Grasp: 'Хватка Владыки',
    Elemental_Armament_II: 'Стихийное оружие II',
    Heavy_Projectiles_II: 'Тяжёлые снаряды II',
    Concentrated_Area: 'Средоточие',
    Hyrris_Draw: 'Натяг Хайрри',
    Deliberation: 'Целеустремлённость',
    Durability_II: 'Прочность II',
    Potent_Exposure: 'Сильная восприимчивость',
    Prolonged_Duration_II: 'Продление II',
    Magnified_Area_II: 'Увеличенная область II',
    Efficiency_II: 'Эффективность II',
    Eternal_Mark: 'Вечная метка',
    Charged_Mark: 'Заряженная метка',
    Lightning_Attunement: 'Власть молний',
    Elemental_Focus: 'Концентрация стихий',
    Longshot_II: 'Дальний выстрел II',
    Knockback: 'Отбрасывание',
    Multishot_II: 'Залповый огонь II',
    Cooldown_Recovery_II: 'Ускорение перезарядки II'
  }
  // Цены poe.ninja в div на 19.12.2026 в 22:21 по Алматы. Расходы на гнёзда зависят от вещи.
  const support = 0.01749
  const prices = {
    Dominus_Grasp: 0.1659,
    Hyrris_Draw: 2.38,
    Frost_Bomb: 0.07677,
    Ghost_Dance: 0.1242 + 4 * 0.01225
  }
  const mirage = {
    action: 'Быстрые атаки II → Тяжёлые снаряды II',
    buy: ['Heavy_Projectiles_II'],
    sockets: ['Lightning_Arrow', 'Elemental_Armament_II', 'Deliberation', 'Heavy_Projectiles_II', 'Cooldown_Recovery_II']
  }
  const setup = [
    {
      skill: 'Lightning_Arrow', slot: 'I · Основной лук',
      action: 'Заряженные выстрелы II → Тяжёлые снаряды II<br>Разветвление → Хватка Владыки',
      buy: ['Heavy_Projectiles_II', 'Dominus_Grasp'],
      sockets: ['Rapid_Attacks_II', 'Innervate', 'Dominus_Grasp', 'Elemental_Armament_II', 'Heavy_Projectiles_II']
    },
    {skill: 'Projected_Mirage', slot: '60 духа', ...mirage},
    {skill: 'Mirage_Deadeye', slot: 'Восхождение', ...mirage},
    {
      skill: 'Frost_Bomb', slot: 'II · Вместо «Очереди»',
      action: 'Вырежи бомбу 19-го уровня и добавь четыре поддержки.',
      note: 'Большая сфера златокузнеца откроет четыре гнезда. Сохрани «Ускорение перезарядки II» от «Очереди» для вихря.',
      buy: ['Frost_Bomb', 'Potent_Exposure', 'Prolonged_Duration_II', 'Magnified_Area_II', 'Efficiency_II'],
      sockets: ['Potent_Exposure', 'Prolonged_Duration_II', 'Magnified_Area_II', 'Efficiency_II']
    },
    {
      skill: 'Lightning_Rod', slot: 'I · Основной лук',
      action: 'Власть молний → Натяг Хайрри<br>Пронизывающие стихии → Тяжёлые снаряды II',
      note: 'Снимай пробивание, когда «Морозная бомба» уже накладывает восприимчивость к стихиям.',
      buy: ['Hyrris_Draw', 'Heavy_Projectiles_II'],
      sockets: ['Concentrated_Area', 'Elemental_Armament_II', 'Hyrris_Draw', 'Deliberation', 'Heavy_Projectiles_II']
    },
    {
      skill: 'Blazing_Vortex', slot: 'II · Пламя надежды',
      action: 'Вихрь стрел → Пылающий вихрь от лука<br>Переизбыток II → Залповый огонь II<br>Прочность I → Прочность II',
      note: 'Перенеси «Быстрые атаки II» из «Вихря стрел» и «Ускорение перезарядки II» из «Очереди». Добавь «Средоточие». Отдельный камень вихря не нужен.',
      buy: ['Multishot_II', 'Durability_II', 'Concentrated_Area'],
      transfer: ['Rapid_Attacks_II', 'Cooldown_Recovery_II'],
      sockets: ['Multishot_II', 'Cooldown_Recovery_II', 'Durability_II', 'Concentrated_Area', 'Rapid_Attacks_II']
    },
    {
      skill: 'Voltaic_Mark', slot: 'II · Пламя надежды',
      action: 'Добавь «Возбуждение» в четвёртое гнездо.',
      buy: ['Innervate'],
      sockets: ['Prolonged_Duration_II', 'Eternal_Mark', 'Charged_Mark', 'Innervate']
    },
    {
      skill: 'Ghost_Dance', slot: '25 духа · качество 20%',
      action: 'Добавь танец 19-го уровня и «Ускорение перезарядки II».',
      note: 'Подними качество четырьмя призмами камнереза. Вместе с лучником, вестником и «Танцующим с ветром» понадобится 145 духа.',
      buy: ['Ghost_Dance', 'Cooldown_Recovery_II'],
      sockets: ['Cooldown_Recovery_II']
    },
    {skill: 'Electrocuting_Arrow', slot: 'II · Пламя надежды', sockets: ['Rapid_Attacks_II']},
    {skill: 'Herald_of_Thunder', slot: '30 духа', sockets: ['Elemental_Armament_II', 'Lightning_Attunement', 'Concentrated_Area', 'Elemental_Focus', 'Longshot_II']},
    {skill: 'Wind_Dancer', slot: '30 духа', sockets: ['Knockback']}
  ]
  const image = key => `<img src="assets/uber/${key.toLowerCase().replaceAll('_', '-')}.webp" alt="">`
  const price = value => value.toLocaleString('ru-RU', {maximumFractionDigits: value === support ? 4 : 2}) + ' div'
  let total = 0
  $('.uber-gems').innerHTML = setup.map(({skill, slot, action, note, buy = [], transfer = [], sockets}) => {
    const cost = buy.reduce((sum, key) => sum + (prices[key] ?? support), 0)
    total += cost
    const links = sockets.map(key => {
      const label = buy.includes(key) ? `<b>Добавить · ${price(prices[key] ?? support)}</b>`
        : transfer.includes(key) ? 'Перенести' : 'Оставить'
      return `<a href="https://poe2db.tw/ru/${key}">${image(key)}${gems[key]}<small>${label}</small></a>`
    }).join('')
    return `<details>
      <summary>
        <span class="uber-item">${image(skill)}<span><small>${slot}</small>${gems[skill]}</span></span>
        <span>${action || 'Оставь без изменений'}</span>
        <strong>${price(cost)}</strong>
        ${icon('down')}
      </summary>
      <div class="uber-sockets">${links}</div>
      ${note ? `<p>${note}</p>` : ''}
    </details>`
  }).join('')
  $('#uber-gem-total').textContent = '≈ ' + price(total)

  const controls = {
    Lightning_Arrow: 'ПКМ', Lightning_Rod: 'Q', Voltaic_Mark: 'E', Electrocuting_Arrow: 'R',
    Tornado_Shot: 'W', Blazing_Vortex: 'W', Barrage: 'F', Frost_Bomb: 'F'
  }
  const playNames = {...gems, Tornado_Shot: 'Вихрь стрел', Barrage: 'Очередь'}
  function move(skill, hint, set = '') {
    const key = controls[skill]
    const file = skill.toLowerCase().replaceAll('_', '-')
    return `<li>
      <img src="assets/uber/play/${file}.webp" alt="">
      <div><b>${playNames[skill]}</b>${set ? ` <small>· ${set}</small>` : ''}<span>${hint}</span></div>
      ${key ? `<kbd>${key}</kbd>` : ''}
    </li>`
  }
  $('.play-clear').innerHTML = `<ul>
    ${move('Lightning_Arrow', 'Пачки · Стреляй на ходу в толпу.')}
    ${move('Lightning_Rod', 'Редкий враг · Поставь 2–3 стержня под него и зажми ПКМ.')}
  </ul>`
  $('.play-boss').innerHTML = `
    <section><h3>Босс до перехода</h3><ol>
      ${move('Lightning_Rod', 'Заранее поставь 6–8 стержней под босса.')}
      ${move('Electrocuting_Arrow', 'Попади в босса для накопления электризации.')}
      ${move('Voltaic_Mark', 'Сразу отметь босса.')}
      ${move('Tornado_Shot', 'Создай вихрь у стержней.')}
      ${move('Lightning_Arrow', 'Стреляй в центр вихря, чтобы он копировал стрелы.')}
      ${move('Barrage', 'Нажми, когда электризация обездвижит босса.')}
      ${move('Lightning_Arrow', 'Сразу выстрели в вихрь. Очередь повторит атаку.')}
    </ol></section>
    <section><h3>Босс после перехода</h3><ol>
      ${move('Lightning_Rod', 'Поставь минимум 6 стержней под босса.', 'I')}
      ${move('Frost_Bomb', 'Брось под босса для снижения сопротивлений.', 'II')}
      ${move('Voltaic_Mark', 'На верховном боссе наложи метку.', 'II')}
      ${move('Electrocuting_Arrow', 'Попади в отмеченную цель.', 'II')}
      ${move('Blazing_Vortex', 'Поставь вихрь от «Пламени надежды» у стержней.', 'II')}
      ${move('Lightning_Arrow', 'Стреляй в вихрь из основного лука.', 'I')}
    </ol><p class="fine">I и II — комплекты оружия. На обычном боссе можно пропустить E и R, если урона хватает.</p></section>`
  $('.play-auto').innerHTML = `<ul>
    ${move('Projected_Mirage', 'Пробел · Кувырок вызывает лучника со Стрелой молнии.')}
    ${move('Mirage_Deadeye', 'Призрак появляется при выстреле.')}
    ${move('Herald_of_Thunder', 'Включи для зачистки пачек.')}
    ${move('Wind_Dancer', 'Оставь включённым для защиты.')}
    ${move('Ghost_Dance', 'После перехода включи для восстановления щита.')}
  </ul>`

  // Gold Respec, уровни 80–100, https://poe2db.tw/ru/Gold
  const fees = [2904,3089,3281,3480,3686,3899,4120,4349,4585,4829,
    5081,5509,5952,6412,6889,7383,7895,8425,8974,9542,10129]
  const fields = [...document.querySelectorAll('.uber-calc input')]
  const result = $('#uber-cost')
  function update() {
    const [level, count, swaps] = fields.map(input => Number(input.value))
    if (fields.some(input => !input.validity.valid) || count + swaps > 148) {
      result.textContent = 'Проверь числа'
      return
    }
    if (!level) {
      result.textContent = 'Введи уровень'
      return
    }
    const gold = Math.ceil(fees[level - 80] * (count + swaps / 2))
    result.textContent = (swaps ? '≈ ' : '') + gold.toLocaleString('ru-RU') + ' золота'
  }
  fields.forEach(input => input.addEventListener('input', update))
  update()
})()
