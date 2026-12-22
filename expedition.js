'use strict'

// Подбор награды по руне, которая уже горит на веризиевом реликте.
;(() => {
  const names = {
    Opulent:'богатства', Power:'силы', Death:'смерти', Bond:'связи', Time:'времени', Oath:'клятвы', Rebirth:'перерождения',
    Soul:'души', Life:'жизни', Adaptive:'адаптации', Prismatic:'радуги', Tempest:'бури', Protective:'защиты', Vision:'видения',
    Celestial:'небес', Arcane:'колдовства', Ward:'барьера', Bloodletting:'кровопускания', Wisdom:'мудрости', Momentum:'импульса',
    Cyclonic:'вихря', Rage:'ярости', Toxic:'токсинов', Stone:'камня', Fire:'огня', Cold:'холода', Lightning:'молнии',
    Electrocuting:'электризации', Volcanic:'вулкана', Tidal:'прилива', Moon:'луны', Sky:'неба', Earth:'земли'
  }
  const carry = ['Opulent', 'Power', 'Death', 'Bond', 'Time', 'Oath', 'Rebirth']
  const harm = ['Adaptive', 'Prismatic', 'Tempest', 'Protective', 'Vision']
  // В длинных реликтах эти ячейки не горят изначально. Источник — уровни рун на PoE2DB.
  const dark = {7:[4,6], 8:[2,4], 9:[4,7], 10:[0,1,3,4,5,6,7,8,9]}
  const saved = 'loot.v1.exp-chain'
  const limitRelics = 10
  const root = $('#exp-rewards')
  const result = root.querySelector('.reward-list')
  const income = $('#reward-income')
  const add = $('#relic-add')
  const plan = $('#relic-plan')
  const intro = plan.innerHTML
  const state = {slots:6, place:0, rune:'Death', gold:null}
  let list = []
  let chain = []

  const number = value => value < .01 ? 'меньше 0,01' : value.toLocaleString('ru-RU', {maximumFractionDigits:value < 1 ? 2 : value < 100 ? 1 : 0})
  const waves = count => count + (count === 1 ? ' волна' : count < 5 ? ' волны' : ' волн')
  const cells = count => count + (count < 5 ? ' ячейки' : ' ячеек')
  const picture = (rune,mark = '') =>
    `<img src="assets/expedition/rune-${rune.toLowerCase()}.webp" alt="${names[rune]}" title="Руна ${names[rune]}" class="${mark}" loading="lazy">`
  const title = ({name,count}) => name + (count > 1 ? ' × ' + count : '')
  const fits = ({runes}, {slots,place,rune}) => runes.length <= slots && runes[place] === rune
  // Начальная руна всегда из рецепта такой же длины, как сам реликт.
  const possible = (slots,place,rune) => !dark[slots]?.includes(place) && list.some(({runes}) => runes.length === slots && runes[place] === rune)
  const rate = () => Math.max(1, Number(income.value) || 5)

  function limit(value) {
    const minutes = value / rate() * 60
    if (minutes >= 60) return 'окупит любой бой'
    return minutes < 1 ? `до ${Math.round(minutes * 60)} сек` : `до ${Math.round(minutes)} мин`
  }

  function options(key, values, content, dim = () => false) {
    root.querySelector(`[data-options="${key}"]`).innerHTML = values.map(value =>
      `<button type="button" data-key="${key}" data-value="${value}" aria-pressed="${value === state[key]}"${dim(value) ? ' class="empty"' : ''}>${content(value)}</button>`).join('')
  }

  const strip = (runes,{place,gold}) => `<div class="rune-strip">${runes.map((rune,i) => picture(rune,
    [carry.includes(rune) ? 'carry' : harm.includes(rune) ? 'harm' : '', i === place ? 'lit' : '', i === gold ? 'gold' : ''].join(' ').trim())).join('')}</div>`

  function price({bonus,free,value}) {
    if (bonus) return ['Навсегда', 'один раз на персонажа']
    if (free) return ['—', 'на бирже не продаётся']
    return value ? [number(value) + ' div', limit(value)] : ['Нет цены', 'сверь на бирже']
  }

  function card(reward, relic) {
    const {image,bonus,runes,value} = reward
    const [sum,note] = price(reward)
    return `<div class="reward${bonus || value >= 1 ? ' take' : ''}">
      ${image ? `<img src="assets/${image}.webp" alt="">` : '<i></i>'}
      <div><strong>${title(reward)}</strong><small>${bonus ? bonus + ' · ' : ''}${waves(runes.length - 1)}</small></div>
      <div><b>${sum}</b><small>${note}</small></div>
      ${strip(runes, relic)}
    </div>`
  }

  function draw() {
    options('slots', [3,4,5,6,7,8,9,10], value => value)
    options('place', [...Array(state.slots).keys()], value => value + 1, place => dark[state.slots]?.includes(place))
    options('rune', Object.keys(names), rune => picture(rune), rune => !possible(state.slots, state.place, rune))
    options('gold', [...Array(state.slots).keys(), -1], value => value < 0 ? 'нет' : value + 1)
    root.querySelector('.rune-name').textContent = `Руна ${names[state.rune]}. ` +
      (possible(state.slots, state.place, state.rune) ? 'Бледные в этой ячейке не загораются.' : 'В этой ячейке она не загорается, сверь значок с игрой.')
    const found = list.filter(reward => fits(reward,state))
    const good = found.filter(({bonus,free,value}) => bonus || !free && !(value < cheapest))
    const rest = found.filter(reward => !good.includes(reward))
    result.innerHTML = (good.map(reward => card(reward,state)).join('')
      || '<p>Дороже 0,07 div здесь ничего нет. Такой реликт нужен, только если он передаст дальше сильную руну. Иначе смени руны жидким веризием или пройди мимо.</p>')
      + (rest.length ? `<details${good.length ? '' : ' open'}><summary>Остальное в списке реликта · ${rest.length}</summary>${rest.map(reward => card(reward,state)).join('')}</details>` : '')
    add.disabled = state.gold === null || !found.length || chain.length >= limitRelics
    $('#relic-hint').innerHTML = chain.length >= limitRelics ? `Больше ${limitRelics} реликтов не поместится.`
      : state.gold === null ? 'Отметь золотую ячейку, от неё зависит порядок.' + (chain.length ? ` В цепочке уже ${chain.length}, <a href="#exp-order">открыть порядок</a>.` : '')
      : ''
  }

  function drawPlan() {
    try { localStorage.setItem(saved, JSON.stringify(chain)) } catch {}
    if (!chain.length) return void (plan.innerHTML = intro)
    const relics = chain.map(relic => {
      const all = list.filter(reward => fits(reward,relic))
      const fixed = all.find(reward => reward.key === relic.pick)
      return {all, fixed, options:(fixed ? [fixed] : all).map(reward => ({reward, runes:reward.runes,
        value:reward.bonus ? 10 : reward.value || 0, pass:reward.runes[relic.gold]}))}
    })
    const {steps,skipped} = planChain(relics, rate() / 240)
    const total = steps.reduce((sum,{option}) => sum + (option.reward.value || 0), 0)
    const choice = (index,label) => `<select data-pick="${index}" aria-label="Награда реликта ${index + 1}">
      <option value="">${label}</option>
      ${relics[index].all.map(reward => `<option value="${reward.key}"${reward === relics[index].fixed ? ' selected' : ''}>${title(reward)} · ${price(reward)[0]}</option>`).join('')}
    </select>`
    const head = index => `<small>Реликт ${index + 1} · ${cells(chain[index].slots)}, в ${chain[index].place + 1}-й горит руна ${names[chain[index].rune]}</small>`
    const remove = index => `<button type="button" data-remove="${index}" aria-label="Убрать реликт ${index + 1}" title="Убрать">×</button>`

    plan.innerHTML = `<ol>${steps.map(({index,option:{reward,pass},carried},i) => {
      const last = i === steps.length - 1
      const note = last ? 'Последний, передавать уже некому'
        : !pass ? 'Дальше ничего не передаёт'
        : carried.includes(pass) ? `Руна ${names[pass]} уже идёт по цепочке, повтор не усилит`
        : carry.includes(pass) ? `Дальше понесёт руну ${names[pass]}`
        : `Дальше перейдёт руна ${names[pass]}, ` + (harm.includes(pass) ? 'она мешает' : 'пользы от неё мало')
      const weak = reward.value < cheapest && chain[index].slots <= 5 && (last || !carry.includes(pass) || carried.includes(pass))
      return `<li><div>${head(index)}<strong>${title(reward)}</strong>${strip(reward.runes,chain[index])}<p>${note}${weak ? '. Награда слабая, сначала попробуй сменить руны жидким веризием' : ''}.</p>${choice(index,'Лучшая по расчёту')}</div>
        <div><b>${price(reward)[0]}</b>${carried.length ? `<small>монстры уже получили</small><div class="rune-strip">${carried.map(rune => picture(rune, carry.includes(rune) ? 'carry' : harm.includes(rune) ? 'harm' : '')).join('')}</div>` : ''}</div>${remove(index)}</li>`
    }).join('')}</ol>
    ${skipped.length ? `<h3>Не взрывай</h3><ul>${skipped.map(index => `<li><div>${head(index)}<p>Награда не окупит бой, полезной руны дальше нет.${chain[index].slots <= 5 ? ' Смени руны жидким веризием и добавь реликт заново.' : ''}</p>${choice(index,'Пропустить')}</div><div></div>${remove(index)}</li>`).join('')}</ul>` : ''}
    <p class="plan-total"><span>${total ? `Награды на <strong>${number(total)} div</strong>` : ''}</span><button type="button" data-clear>Очистить остров</button></p>`
  }

  root.addEventListener('click', e => {
    const button = e.target.closest('[data-key]')
    if (!button) return
    const {key,value} = button.dataset
    state[key] = key === 'rune' ? value : Number(value)
    if (state.place >= state.slots) state.place = 0
    if (state.gold >= state.slots) state.gold = null
    draw()
    root.querySelector(`[data-key="${key}"][data-value="${value}"]`).focus()
  })
  add.addEventListener('click', () => {
    chain.push({...state})
    state.gold = null
    drawPlan()
    draw()
  })
  plan.addEventListener('click', e => {
    const button = e.target.closest('button')
    if (!button) return
    if ('clear' in button.dataset) chain = []
    else chain.splice(Number(button.dataset.remove), 1)
    drawPlan()
    draw()
  })
  plan.addEventListener('change', e => {
    const index = Number(e.target.dataset.pick)
    chain[index].pick = e.target.value
    drawPlan()
    plan.querySelector(`[data-pick="${index}"]`).focus()
  })
  income.addEventListener('input', () => {
    if (!list.length) return
    draw()
    drawPlan()
  })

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
    // Если цена пропала, награда идёт сразу после постоянных Даров, чтобы не пропустить дорогую.
    const order = ({bonus,free,value}) => bonus ? 2e6 : free ? 0 : value || 1e6
    list = rewards.map(([item,name,count,image,runes,bonus]) =>
      ({key:item + '|' + count + '|' + runes, name, count, image, bonus, free:bonus === '', runes:runes.split(' '), value:prices[item] * count}))
      .sort((a,b) => order(b) - order(a))
    $('#reward-date').textContent = new Intl.DateTimeFormat('ru-RU',
      {timeZone:'Asia/Almaty', day:'numeric', month:'long', hour:'2-digit', minute:'2-digit'}).format(new Date(time))
    if (prices['Perfect Flux']) $('#flux-price').textContent = number(prices['Perfect Flux']) + ' div'
    restore()
    draw()
    if (chain.length) drawPlan()
    // Список наград вырос выше калькулятора, поэтому прямую ссылку на него прокручиваем заново.
    if (location.hash === '#exp-order') $('#exp-order').scrollIntoView()
  }
  load().catch(() => {
    list = []
    result.innerHTML = '<p>Цены не загрузились. Обнови страницу.</p>'
  })
})()
