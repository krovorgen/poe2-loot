'use strict'

// Калькулятор острова: слева реликт собирается как в игре, справа встаёт порядок взрывов.
;(() => {
  // Сначала фиолетовые руны, потом синие, как их видно на реликте. Внутри по алфавиту.
  const names = {
    Time:'Время', Soul:'Душа', Life:'Жизнь', Oath:'Клятва', Bond:'Связь', Power:'Сила', Death:'Смерть',
    Adaptive:'Адаптация', Ward:'Барьер', Opulent:'Богатство', Tempest:'Буря', Vision:'Видение', Cyclonic:'Вихрь', Volcanic:'Вулкан', Protective:'Защита', Earth:'Земля',
    Momentum:'Импульс', Stone:'Камень', Arcane:'Колдов\u00ADство', Bloodletting:'Кровопус\u00ADкание', Moon:'Луна', Lightning:'Молния', Wisdom:'Мудрость',
    Celestial:'Небеса', Sky:'Небо', Fire:'Огонь', Rebirth:'Перерож\u00ADдение', Tidal:'Прилив', Prismatic:'Радуга', Toxic:'Токсины', Cold:'Холод',
    Electrocuting:'Электри\u00ADзация', Rage:'Ярость'
  }
  const carry = ['Opulent', 'Power', 'Death', 'Bond', 'Time', 'Oath', 'Rebirth']
  const harm = ['Adaptive', 'Prismatic', 'Tempest', 'Protective', 'Vision']
  // В длинных реликтах эти ячейки не горят изначально. Источник — уровни рун на PoE2DB.
  const dark = {7:[4,6], 8:[2,4], 9:[4,7], 10:[0,1,3,4,5,6,7,8,9]}
  const saved = 'loot.v1.exp-chain'
  const limitRelics = 10
  const form = $('#relic-form')
  const plan = $('#relic-plan')
  const income = $('#reward-income')
  const list = rewards.map(([item,name,count,image,runes,bonus]) =>
    ({key:item + '|' + count + '|' + runes, item, name, count, image, bonus, free:bonus === '', runes:runes.split(' ')}))
  let relic = {slots:6, place:null, gold:null, rune:null}
  let chain = []
  let cleared = []
  let editing = null
  let opened = null
  let fresh = null
  let allRunes = false
  let ready = false

  const number = value => value < .01 ? '< 0,01' : value.toLocaleString('ru-RU', {maximumFractionDigits:value < 1 ? 2 : value < 100 ? 1 : 0})
  const plural = (count,one,few,many) => count + ' ' + (count === 1 ? one : count < 5 ? few : many)
  const plain = rune => names[rune].replace('\u00AD','')
  const picture = rune => `<img src="assets/expedition/rune-${rune.toLowerCase()}.webp" alt="">`
  const spark = '<svg viewBox="0 0 24 16" aria-hidden="true"><path d="M2 16 5 6l3 10zM9 16l3-16 3 16zM16 16l3-10 3 10z"/></svg>'
  const title = ({name,count}) => name + (count > 1 ? ' × ' + count : '')
  const about = ({slots,place,rune}) => `${plural(slots,'ячейка','ячейки','ячеек')}, в ${place + 1}-й горит ${plain(rune)}`
  const fits = ({runes}, {slots,place,rune}) => runes.length <= slots && runes[place] === rune
  // Начальная руна всегда из рецепта такой же длины, как сам реликт.
  const possible = (slots,place,rune) => !dark[slots]?.includes(place) && list.some(({runes}) => runes.length === slots && runes[place] === rune)
  const rate = () => Math.max(1, Number(income.value) || 5)

  function price({bonus,free,value}) {
    if (bonus) return 'навсегда'
    if (free) return 'без цены'
    return value ? number(value) + ' div' : 'нет цены'
  }

  function limit(value) {
    const minutes = value / rate() * 60
    if (minutes >= 60) return 'окупит любой бой'
    return 'бой до ' + (minutes < 1 ? Math.round(minutes * 60) + ' сек' : Math.round(minutes) + ' мин')
  }

  function hint() {
    const {place,gold,rune} = relic
    if (place !== null && rune && !list.some(reward => fits(reward,relic))) return 'Рецептов с такой руной в этой ячейке нет. Сверь ячейку и значок.'
    if (place === null) return (fresh === null ? '' : 'Добавлен. ') + 'Нажми на ячейку, где горит руна'
    if (gold === null) return 'Нажми на искры над золотой ячейкой'
    return editing !== null && rune ? 'Нажми на то, что надо поправить' : 'Какая руна горит?'
  }

  function drawForm() {
    if (chain.length >= limitRelics && editing === null) {
      form.innerHTML = `<p>В цепочке уже ${limitRelics} реликтов, больше не поместится. Убери лишний из списка.</p>`
      return
    }
    const {slots,place,gold,rune} = relic
    const cells = [...Array(slots).keys()]
    const likely = Object.keys(names).filter(name => name === rune ||
      (place === null ? cells : [place]).some(cell => possible(slots,cell,name)))
    const shown = allRunes || !likely.length ? Object.keys(names) : likely
    const step = place === null ? 'place' : gold === null ? 'gold' : 'rune'
    form.innerHTML = `
      ${editing === null ? '' : `<p class="relic-editing"><span>Исправляешь реликт: ${about(chain[editing])}</span><button type="button" data-cancel>Отмена</button></p>`}
      <div class="relic-size" role="group" aria-label="Сколько ячеек"><span>Ячеек</span>${[3,4,5,6,7,8,9,10].map(value =>
        `<button type="button" data-slots="${value}" aria-pressed="${value === slots}">${value}</button>`).join('')}</div>
      <div class="plate" data-step="${step}">${cells.map(cell => `<div>
        <button type="button" class="spark" data-gold="${cell}" aria-pressed="${cell === gold}" aria-label="Золотые искры над ${cell + 1}-й ячейкой" title="Золотые искры">${spark}</button>
        <button type="button" class="slot" data-place="${cell}" aria-pressed="${cell === place}" aria-label="Горит ${cell + 1}-я ячейка">${cell === place && rune ? picture(rune) : ''}</button>
      </div>`).join('')}</div>
      <p class="relic-hint"><strong role="status">${hint()}</strong>${place === null ? '' : `<button type="button" data-gold="-1" aria-pressed="${gold === -1}">Искр нет</button>`}</p>
      <div class="palette">${shown.map(name =>
        `<button type="button" data-rune="${name}" aria-pressed="${name === rune}">${picture(name)}<span>${names[name]}</span></button>`).join('')}
        ${shown.length < Object.keys(names).length ? '<button type="button" data-all>Нет моей руны</button>' : ''}</div>`
  }

  function choices(index, {all,fixed}) {
    const option = reward => {
      const pass = reward.runes[chain[index].gold]
      return `<label><input type="radio" name="relic-pick" value="${reward.key}"${reward === fixed ? ' checked' : ''}>
        ${reward.image ? `<img src="assets/${reward.image}.webp" alt="">` : '<i></i>'}
        <span>${title(reward)}<small>${[reward.bonus, plural(reward.runes.length - 1,'волна','волны','волн'), reward.value && limit(reward.value), pass && 'дальше ' + plain(pass)].filter(Boolean).join(' · ')}</small></span>
        <b>${price(reward)}</b></label>`
    }
    const cheap = all.filter(({bonus,free,value}) => !bonus && (free || value < cheapest))
    const good = all.filter(reward => !cheap.includes(reward))
    return `<div class="relic-choices">
      <div role="radiogroup" aria-label="Награда реликта">
        <label><input type="radio" name="relic-pick" value=""${fixed ? '' : ' checked'}><i></i><span>Лучшая по расчёту</span></label>
        ${good.map(option).join('')}
        ${cheap.length ? `<details${!good.length || cheap.includes(fixed) ? ' open' : ''}><summary>Дешевле 0,07 div и без цены · ${cheap.length}</summary>${cheap.map(option).join('')}</details>` : ''}
      </div>
      <button type="button" data-edit="${index}">Исправить руны реликта</button>
    </div>`
  }

  function drawPlan() {
    if (!ready) return
    try { localStorage.setItem(saved, JSON.stringify(chain)) } catch {}
    if (!chain.length) {
      plan.innerHTML = '<p class="relic-empty">Повтори слева реликт с экрана игры. Здесь появится порядок и награда для каждого.</p>'
        + (cleared.length ? '<p class="relic-undo"><button type="button" data-undo>Вернуть прежний остров</button></p>' : '')
      return
    }
    const relics = chain.map(relic => {
      const all = list.filter(reward => fits(reward,relic))
      const fixed = all.find(reward => reward.key === relic.pick)
      return {all, fixed, options:(fixed ? [fixed] : all).map(reward => ({reward, runes:reward.runes,
        value:reward.bonus ? 10 : reward.value || 0, pass:reward.runes[relic.gold]}))}
    })
    const {steps,skipped} = planChain(relics, rate() / 240)
    const total = steps.reduce((sum,{option}) => sum + (option.reward.value || 0), 0)

    // Реликт в списке узнаётся так же, как на острове: по числу ячеек и горящей руне.
    const row = (index,turn,image,name,notes,sum) => {
      const {slots,place,gold,rune} = chain[index]
      const open = index === opened
      return `<li class="${[index === fresh ? 'fresh' : '', index === editing ? 'edited' : ''].join(' ').trim()}">
        <b class="turn">${turn}</b>
        <div class="mini" title="${about(chain[index])}"><div>${[...Array(slots).keys()].map(cell =>
          `<i class="${cell === gold ? 'gold' : ''}">${cell === place ? picture(rune) : ''}</i>`).join('')}</div><small>${plural(slots,'ячейка','ячейки','ячеек')} · ${plain(rune)}</small></div>
        ${image ? `<img src="assets/${image}.webp" alt="">` : '<i></i>'}
        <div class="prize"><button type="button" data-open="${index}" aria-expanded="${open}">${name}</button>${notes}</div>
        <b class="sum${sum.endsWith('div') ? '' : ' unknown'}">${sum}</b>
        <button type="button" class="remove" data-remove="${index}" aria-label="Убрать реликт: ${about(chain[index])}" title="Убрать">×</button>
        ${open ? choices(index,relics[index]) : ''}
      </li>`
    }
    const reroll = index => chain[index].slots <= 5 ? '<small>Слабо. Смени руны жидким веризием</small>' : ''

    plan.innerHTML = `<p class="relic-total"><strong>${steps.length ? plural(steps.length,'взрыв','взрыва','взрывов') : 'Взрывать нечего'}${total ? ` · ${number(total)} div` : ''}</strong><button type="button" data-clear>Очистить остров</button></p>
    ${steps.length ? `<ol>${steps.map(({index,option:{reward,pass},carried},i) => {
      const useful = pass && i < steps.length - 1 && !carried.includes(pass)
      const note = useful && carry.includes(pass) ? `<small class="carry">${picture(pass)}дальше: ${plain(pass)}</small>`
        : useful && harm.includes(pass) ? `<small class="harm">${picture(pass)}дальше: ${plain(pass)}, мешает</small>`
        : reward.value < cheapest ? reroll(index) : ''
      return row(index, i + 1, reward.image, title(reward), note, price(reward))
    }).join('')}</ol>` : ''}
    ${skipped.length ? `${steps.length ? '<h3>Не взрывай</h3>' : ''}<ul>${skipped.map(index => row(index, '–', '', 'Награда не окупит бой', reroll(index), '')).join('')}</ul>` : ''}`
  }

  function draw() {
    drawForm()
    drawPlan()
  }

  function reset(slots = relic.slots) {
    relic = {slots, place:null, gold:null, rune:null}
    editing = null
    allRunes = false
  }

  // Реликт попадает в список сам, как только известны ячейка, искры и руна.
  function finish() {
    const {place,gold,rune} = relic
    if (place === null || gold === null || !rune || !list.some(reward => fits(reward,relic))) return false
    if (editing === null) {
      fresh = chain.push({...relic}) - 1
      cleared = []
      opened = null
    } else {
      const {pick} = chain[editing]
      chain[editing] = {...relic, pick}
      fresh = editing
    }
    reset()
    return true
  }

  form.addEventListener('click', e => {
    const button = e.target.closest('button')
    if (!button) return
    const [key,value] = Object.entries(button.dataset)[0]
    if (key === 'cancel') reset()
    else if (key === 'all') allRunes = true
    else {
      relic[key] = key === 'rune' ? value : Number(value)
      // Ячейки больше нет, значит, это уже другой реликт: прежняя руна не должна попасть в него незаметно.
      if (relic.place >= relic.slots) relic = {slots:relic.slots, place:null, gold:null, rune:null}
      if (relic.gold >= relic.slots) relic.gold = null
      if (key !== 'rune') allRunes = false
    }
    const added = key !== 'cancel' && key !== 'all' && finish()
    if (!added) fresh = null
    draw()
    const next = added || key === 'cancel' ? '[data-place]' : key === 'all' ? '[data-rune]' : `[data-${key}="${value}"]`
    form.querySelector(next)?.focus({preventScroll:true})
  })

  plan.addEventListener('click', e => {
    const button = e.target.closest('button')
    if (!button) return
    const [key,value] = Object.entries(button.dataset)[0]
    const index = Number(value)
    fresh = null
    if (key === 'open') opened = opened === index ? null : index
    else if (key === 'edit') {
      const {slots,place,gold,rune} = chain[index]
      relic = {slots,place,gold,rune}
      editing = index
      opened = null
    } else {
      if (key === 'undo') chain = cleared
      cleared = key === 'clear' ? chain : []
      if (key === 'clear') chain = []
      if (key === 'remove') chain.splice(index, 1)
      opened = null
      reset()
    }
    draw()
    const next = key === 'open' ? plan.querySelector(`[data-open="${index}"]`) : key === 'edit' ? form.querySelector('[data-cancel]') : form.querySelector('[data-place]')
    next?.focus({preventScroll:key !== 'edit'})
  })

  plan.addEventListener('change', e => {
    chain[opened].pick = e.target.value
    fresh = null
    drawPlan()
    plan.querySelector('input:checked').focus({preventScroll:true})
  })

  income.addEventListener('input', drawPlan)

  function restore() {
    const whole = (value,from,to) => Number.isInteger(value) && value >= from && value < to
    try {
      const values = JSON.parse(localStorage.getItem(saved))
      if (Array.isArray(values)) chain = values.filter(relic => relic && names[relic.rune] && whole(relic.slots,3,11) &&
        whole(relic.place,0,relic.slots) && whole(relic.gold,-1,relic.slots) && list.some(reward => fits(reward,relic))).slice(0,limitRelics)
    } catch {}
  }

  // Цены и дату каждый день обновляет сборка лут-фильтра.
  async function load() {
    const response = await fetch('filters/latest.json?t=' + Math.floor(Date.now() / 60000), {cache:'no-store', signal:AbortSignal.timeout(20000)})
    const {updated_at:time, rewards:prices} = await response.json()
    for (const reward of list) reward.value = prices[reward.item] * reward.count
    // Если цена пропала, награда идёт сразу после постоянных Даров, чтобы не пропустить дорогую.
    const order = ({bonus,free,value}) => bonus ? 2e6 : free ? 0 : value || 1e6
    list.sort((a,b) => order(b) - order(a))
    $('#reward-date').textContent = new Intl.DateTimeFormat('ru-RU',
      {timeZone:'Asia/Almaty', day:'numeric', month:'long', hour:'2-digit', minute:'2-digit'}).format(new Date(time))
    if (prices['Perfect Flux']) $('#flux-price').textContent = number(prices['Perfect Flux']) + ' div'
    ready = true
    drawPlan()
  }

  restore()
  drawForm()
  load().catch(() => {
    plan.innerHTML = '<p class="relic-empty">Цены не загрузились, без них порядок не посчитать. Обнови страницу.</p>'
  })
})()
