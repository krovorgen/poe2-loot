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
  const dark = {4:[1,3], 7:[4,6], 8:[2,4], 9:[4,7], 10:[0,1,3,4,5,6,7,8,9]}
  const saved = 'loot.v1.exp-chain'
  const limitRelics = 10
  const form = $('#relic-form')
  const plan = $('#relic-plan')
  const income = $('#reward-income')
  const list = rewards.map(([item,name,count,image,runes,bonus]) =>
    ({key:item + '|' + count + '|' + runes, item, name, count, image, bonus, free:bonus === '', runes:runes.split(' ')}))
  const blank = slots => ({slots, place:null, gold:[], rune:null, pick:''})
  let relic = blank(6)
  let chain = []
  let cleared = []
  let editing = null
  let opened = null
  let fresh = null
  let allRunes = false
  let palette = false
  let ready = false

  const number = value => value < .01 ? '< 0,01' : value.toLocaleString('ru-RU', {maximumFractionDigits:value < 1 ? 2 : value < 100 ? 1 : 0})
  const plural = (count,one,few,many) => count + ' ' + (count === 1 ? one : count < 5 ? few : many)
  const plain = rune => names[rune].replace('\u00AD','')
  const picture = rune => `<img src="assets/expedition/rune-${rune.toLowerCase()}.webp" alt="">`
  const spark = '<svg viewBox="0 0 24 16" aria-hidden="true"><path d="M2 16 5 6l3 10zM9 16l3-16 3 16zM16 16l3-10 3 10z"/></svg>'
  const title = ({name,count}) => name + (count > 1 ? ' × ' + count : '')
  const about = ({slots,place,rune}) => `${plural(slots,'ячейка','ячейки','ячеек')}, в ${place + 1}-й горит ${plain(rune)}`
  // Рецепты на 2–3 руны рассчитаны на карты до 77 уровня: на Т15 игра их не предлагает.
  const fits = ({runes}, {slots,place,rune}) => runes.length <= slots && runes.length >= Math.min(4,slots) && runes[place] === rune
  const passes = ({runes}, {gold}) => [...new Set(gold.map(cell => runes[cell]).filter(Boolean))]
  const complete = ({place,rune}) => place !== null && rune !== null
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

  // Реликт со всеми подходящими наградами в том виде, в каком его ждёт planChain.
  function weigh(relic, pick) {
    const all = list.filter(reward => fits(reward,relic))
    const fixed = pick && all.find(reward => reward.key === pick)
    return {all, fixed, options:(fixed ? [fixed] : all).map(reward => ({reward, runes:reward.runes,
      value:reward.bonus ? 10 : reward.value || 0, passes:passes(reward,relic)}))}
  }

  // Лучшая награда реликта с учётом остальной цепочки. weak — бой дороже любой награды.
  function advise(relics, index) {
    const step = planChain(relics, rate() / 240).steps.find(step => step.index === index)
    return {reward:step ? step.option.reward : relics[index].all[0], weak:!step}
  }

  // Награды с рунами по ячейкам, как в списке комбинаций в игре.
  function prizes(relic, {all}, pick, {reward:best,weak}, group) {
    const chosen = all.find(({key}) => key === pick) || best
    const option = reward => {
      const next = passes(reward,relic)
      return `<label><input type="radio" name="${group}" value="${reward.key}"${reward === chosen ? ' checked' : ''}>
        ${reward.image ? `<img src="assets/${reward.image}.webp" alt="">` : '<i></i>'}
        <span>${title(reward)}${reward === best && !weak ? '<em>Бери</em>' : ''}
          <span class="recipe" aria-hidden="true">${reward.runes.map((rune,cell) =>
            `<span class="${relic.gold.includes(cell) ? 'gold' : ''}" title="${plain(rune)}">${picture(rune)}</span>`).join('')}</span>
          <small>${[reward.bonus, plural(reward.runes.length - 1,'волна','волны','волн'), reward.value && limit(reward.value), next.length && 'дальше ' + next.map(plain).join(' и ')].filter(Boolean).join(' · ')}</small></span>
        <b>${price(reward)}</b></label>`
    }
    const cheap = all.filter(({bonus,free,value}) => !bonus && (free || value < cheapest))
    const good = all.filter(reward => !cheap.includes(reward))
    return `<div role="radiogroup" aria-label="Награда реликта" data-best="${best.key}">
      ${good.map(option).join('')}
      ${!good.length ? cheap.map(option).join('') : cheap.length ? `<details${cheap.includes(chosen) ? ' open' : ''}><summary>Дешевле 0,07 div и без цены · ${cheap.length}</summary>${cheap.map(option).join('')}</details>` : ''}
    </div>`
  }

  function hint(known) {
    const {place,gold,rune} = relic
    if (place === null) return (fresh === null ? '' : 'Добавлен. ') + 'Нажми на ячейку, где горит руна'
    if (rune === null) return 'Какая руна горит?'
    if (!known) return 'Рецептов с такой руной здесь нет. Сверь ячейку и значок.'
    return gold.length ? 'Золотых искр: ' + gold.length : 'Отметь золотые искры, если они есть'
  }

  function drawForm() {
    if (chain.length >= limitRelics && editing === null) {
      form.innerHTML = `<p>В цепочке уже ${limitRelics} реликтов, больше не поместится. Убери лишний из списка.</p>`
      return
    }
    const {slots,place,gold,rune,pick} = relic
    const cells = [...Array(slots).keys()]
    const known = complete(relic) && list.some(reward => fits(reward,relic))
    const step = place === null ? 'place' : known ? 'gold' : 'rune'
    let below
    if (known && !palette) {
      const index = editing ?? chain.length
      const relics = chain.map(relic => weigh(relic,relic.pick))
      relics[index] = weigh(relic)
      const best = advise(relics,index)
      below = `<div class="relic-choices relic-offer">
        <p><strong>${best.weak && ready ? 'Слабый реликт, бой дороже награды' : 'Какую награду выбрать'}</strong><button type="button" data-palette>Сменить руну</button></p>
        ${best.weak && ready ? `<p>${slots <= 5 ? 'Смени руны жидким веризием или пропусти. ' : ''}Если взрываешь, бери верхнюю.</p>` : ''}
        ${prizes(relic,relics[index],pick,best,'draft-pick')}
      </div>`
    } else {
      const likely = Object.keys(names).filter(name => name === rune ||
        (place === null ? cells : [place]).some(cell => possible(slots,cell,name)))
      const shown = allRunes || !likely.length ? Object.keys(names) : likely
      below = `<div class="palette">${shown.map(name =>
        `<button type="button" data-rune="${name}" aria-pressed="${name === rune}">${picture(name)}<span>${names[name]}</span></button>`).join('')}
        ${shown.length < Object.keys(names).length ? '<button type="button" data-all>Нет моей руны</button>' : ''}</div>`
    }
    form.innerHTML = `
      ${editing === null ? '' : `<p class="relic-editing"><span>Исправляешь реликт: ${about(chain[editing])}</span><button type="button" data-cancel>Отмена</button></p>`}
      <div class="relic-size" role="group" aria-label="Сколько ячеек"><span>Ячеек</span>${[3,4,5,6,7,8,9,10].map(value =>
        `<button type="button" data-slots="${value}" aria-pressed="${value === slots}">${value}</button>`).join('')}</div>
      <div class="plate" data-step="${step}">${cells.map(cell => `<div>
        <button type="button" class="spark" data-gold="${cell}" aria-pressed="${gold.includes(cell)}" aria-label="Золотые искры над ${cell + 1}-й ячейкой" title="Золотые искры">${spark}</button>
        <button type="button" class="slot" data-place="${cell}" aria-pressed="${cell === place}" aria-label="Горит ${cell + 1}-я ячейка">${cell === place && rune ? picture(rune) : ''}</button>
      </div>`).join('')}</div>
      <p class="relic-hint"><strong role="status">${hint(known)}</strong><button type="button" class="relic-add" data-add${known ? '' : ' disabled'}>${editing === null ? 'Добавить реликт' : 'Сохранить'}</button></p>
      ${below}`
  }

  function choices(index, relics) {
    const best = advise(relics.map((item,i) => i === index ? weigh(chain[i]) : item), index)
    return `<div class="relic-choices">
      ${prizes(chain[index],relics[index],chain[index].pick,best,'relic-pick')}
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
    const relics = chain.map(relic => weigh(relic,relic.pick))
    const {steps,skipped} = planChain(relics, rate() / 240)
    const total = steps.reduce((sum,{option}) => sum + (option.reward.value || 0), 0)

    // Реликт в списке узнаётся так же, как на острове: по числу ячеек и горящей руне.
    const row = (index,turn,image,name,notes,sum) => {
      const {slots,place,gold,rune} = chain[index]
      const open = index === opened
      return `<li class="${[index === fresh ? 'fresh' : '', index === editing ? 'edited' : ''].join(' ').trim()}">
        <b class="turn">${turn}</b>
        <div class="mini" title="${about(chain[index])}"><div>${[...Array(slots).keys()].map(cell =>
          `<i class="${gold.includes(cell) ? 'gold' : ''}">${cell === place ? picture(rune) : ''}</i>`).join('')}</div><small>${plural(slots,'ячейка','ячейки','ячеек')} · ${plain(rune)}</small></div>
        ${image ? `<img src="assets/${image}.webp" alt="">` : '<i></i>'}
        <div class="prize"><button type="button" data-open="${index}" aria-expanded="${open}">${name}</button>${notes}</div>
        <b class="sum${sum.endsWith('div') ? '' : ' unknown'}">${sum}</b>
        <button type="button" class="remove" data-remove="${index}" aria-label="Убрать реликт: ${about(chain[index])}" title="Убрать">×</button>
        ${open ? choices(index,relics) : ''}
      </li>`
    }
    const reroll = index => chain[index].slots <= 5 ? '<small>Слабо. Смени руны жидким веризием</small>' : ''

    plan.innerHTML = `<p class="relic-total"><strong>${steps.length ? plural(steps.length,'взрыв','взрыва','взрывов') : 'Взрывать нечего'}${total ? ` · ${number(total)} div` : ''}</strong><button type="button" data-clear>Очистить остров</button></p>
    ${steps.length ? `<ol>${steps.map(({index,option:{reward,passes},carried},i) => {
      const useful = i < steps.length - 1 ? passes.filter(rune => !carried.includes(rune)) : []
      const note = (kind,runes,tail = '') => runes.length ? `<small class="${kind}">${runes.map(picture).join('')}дальше: ${runes.map(plain).join(', ')}${tail}</small>` : ''
      const notes = note('carry',useful.filter(rune => carry.includes(rune))) + note('harm',useful.filter(rune => harm.includes(rune)),', мешает')
      return row(index, i + 1, reward.image, title(reward), notes || (reward.value < cheapest ? reroll(index) : ''), price(reward))
    }).join('')}</ol>` : ''}
    ${skipped.length ? `${steps.length ? '<h3>Не взрывай</h3>' : ''}<ul>${skipped.map(index => row(index, '–', '', 'Награда не окупит бой', reroll(index), '')).join('')}</ul>` : ''}`
  }

  function draw() {
    drawForm()
    drawPlan()
  }

  function reset(slots = relic.slots) {
    relic = blank(slots)
    editing = null
    allRunes = palette = false
  }

  // Реликт попадает в список только по кнопке: золотых ячеек бывает несколько.
  function finish() {
    if (editing === null) {
      fresh = chain.push(relic) - 1
      cleared = []
      opened = null
    } else {
      chain[editing] = relic
      fresh = editing
    }
    reset()
  }

  form.addEventListener('click', e => {
    const button = e.target.closest('button')
    if (!button) return
    const [key,value] = Object.entries(button.dataset)[0]
    const cell = Number(value)
    const {place} = relic
    if (key === 'add') finish()
    else fresh = null
    if (key === 'cancel') reset()
    if (key === 'all') allRunes = true
    if (key === 'palette') palette = true
    if (key === 'gold') relic.gold = relic.gold.includes(cell) ? relic.gold.filter(gold => gold !== cell) : [...relic.gold,cell].sort((a,b) => a - b)
    if (key === 'rune') {
      relic.rune = value
      palette = false
    }
    if (key === 'place') {
      relic.place = cell
      // Повторное нажатие на горящую ячейку открывает выбор руны.
      palette = cell === place && !palette
      allRunes = false
    }
    if (key === 'slots') {
      // Ячейки больше нет, значит, это уже другой реликт: прежняя руна не должна попасть в него незаметно.
      relic = place >= cell ? blank(cell) : {...relic, slots:cell, gold:relic.gold.filter(gold => gold < cell)}
      allRunes = false
    }
    if (['slots','place','rune'].includes(key)) relic.pick = ''
    draw()
    const next = key === 'add' || key === 'cancel' ? '[data-place]' : key === 'all' || key === 'palette' ? '[data-rune]'
      : key === 'rune' ? '[data-add]:enabled' : `[data-${key}="${value}"]`
    form.querySelector(next)?.focus({preventScroll:true})
  })

  form.addEventListener('change', e => {
    relic.pick = chosen(e.target)
  })

  // Совет не закрепляем: если добавятся реликты, лучшая награда может смениться.
  function chosen(input) {
    return input.value === input.closest('[data-best]').dataset.best ? '' : input.value
  }

  plan.addEventListener('click', e => {
    const button = e.target.closest('button')
    if (!button) return
    const [key,value] = Object.entries(button.dataset)[0]
    const index = Number(value)
    fresh = null
    if (key === 'open') opened = opened === index ? null : index
    else if (key === 'edit') {
      reset()
      relic = {...chain[index]}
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
    chain[opened].pick = chosen(e.target)
    fresh = null
    draw()
    plan.querySelector('input:checked').focus({preventScroll:true})
  })

  income.addEventListener('input', draw)

  function restore() {
    const whole = (value,from,to) => Number.isInteger(value) && value >= from && value < to
    try {
      const values = JSON.parse(localStorage.getItem(saved))
      // Раньше золотая ячейка была одна и хранилась числом, −1 означало «искр нет».
      const golds = ({gold}) => Array.isArray(gold) ? gold : gold === -1 ? [] : [gold]
      if (Array.isArray(values)) chain = values.map(relic => relic && {...relic, gold:golds(relic), pick:relic.pick || ''}).filter(relic => relic && names[relic.rune] && whole(relic.slots,3,11) &&
        whole(relic.place,0,relic.slots) && relic.gold.every(cell => whole(cell,0,relic.slots)) && list.some(reward => fits(reward,relic))).slice(0,limitRelics)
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
    draw()
  }

  restore()
  drawForm()
  load().catch(() => {
    plan.innerHTML = '<p class="relic-empty">Цены не загрузились, без них порядок не посчитать. Обнови страницу.</p>'
  })
})()
