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
  const root = $('#exp-rewards')
  const result = root.querySelector('.reward-list')
  const income = $('#reward-income')
  const state = {slots:6, place:0, rune:'Death'}
  const list = rewards.list.map(([item,name,count,image,runes,bonus]) =>
    ({name, count, image, bonus, runes:runes.split(' '), value:bonus ? 1e6 : rewards.prices[item] * count}))
    .sort((a,b) => b.value - a.value)

  const number = value => value.toLocaleString('ru-RU', {maximumFractionDigits:value < 1 ? 2 : value < 100 ? 1 : 0})
  const waves = count => count + (count === 1 ? ' волна' : count < 5 ? ' волны' : ' волн')
  const picture = (rune,mark = '') =>
    `<img src="assets/expedition/rune-${rune.toLowerCase()}.webp" alt="${names[rune]}" title="Руна ${names[rune]}" class="${mark}" loading="lazy">`
  const fits = (reward,rune) => reward.runes.length <= state.slots && reward.runes[state.place] === rune

  function limit(value) {
    const minutes = value / Math.max(1, Number(income.value) || 5) * 60
    if (minutes >= 60) return 'окупит любой бой'
    return minutes < 1 ? `до ${Math.round(minutes * 60)} сек` : `до ${Math.round(minutes)} мин`
  }

  function options(key, values, content, dim = () => false) {
    root.querySelector(`[data-options="${key}"]`).innerHTML = values.map(value =>
      `<button type="button" data-key="${key}" data-value="${value}" aria-pressed="${value === state[key]}"${dim(value) ? ' class="empty"' : ''}>${content(value)}</button>`).join('')
  }

  function card({name,count,image,bonus,runes,value}) {
    const strip = runes.map((rune,i) => picture(rune,
      [carry.includes(rune) ? 'carry' : harm.includes(rune) ? 'harm' : '', i === state.place ? 'lit' : ''].join(' ').trim()))
    return `<div class="reward${value >= 1 ? ' take' : ''}">
      <img src="assets/${image}.webp" alt="">
      <div><strong>${name}${count > 1 ? ' × ' + count : ''}</strong><small>${bonus || waves(runes.length - 1)}</small></div>
      <div><b>${bonus ? 'Навсегда' : number(value) + ' div'}</b><small>${bonus ? waves(runes.length - 1) : limit(value)}</small></div>
      <div class="rune-strip">${strip.join('')}</div>
    </div>`
  }

  function draw() {
    options('slots', [3,4,5,6,7,8,9,10], value => value)
    options('place', [...Array(state.slots).keys()], value => value + 1)
    options('rune', Object.keys(names), rune => picture(rune), rune => !list.some(reward => fits(reward,rune)))
    root.querySelector('.rune-name').textContent = `Руна ${names[state.rune]}. Бледные руны здесь ничего ценного не дают.`
    result.innerHTML = list.filter(reward => fits(reward,state.rune)).map(card).join('')
      || '<p>Дороже 2 хаосов здесь ничего нет. Возьми награду с сильной руной в рамке, смени руны жидким веризием или пройди мимо.</p>'
  }

  root.addEventListener('click', e => {
    const button = e.target.closest('[data-key]')
    if (!button) return
    const {key,value} = button.dataset
    state[key] = key === 'rune' ? value : Number(value)
    if (state.place >= state.slots) state.place = 0
    draw()
    root.querySelector(`[data-key="${key}"][data-value="${value}"]`).focus()
  })
  income.addEventListener('input', draw)
  $('#reward-date').textContent = rewards.date
  draw()
})()
