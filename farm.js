'use strict'

;(() => {
  const recommendations = {
    light: 'Для первого босса возьми камень с одним-двумя простыми свойствами. Можно поставить одну плитку. Для квестовых Залов оставь белый камень без усилений.',
    normal: 'Начни с четырёх безопасных свойств на камне и одной плитки. Если проходишь без смертей, попробуй вторую плитку той же механики. Пятое свойство камня не открывает ещё одно гнездо.',
    hard: 'Третье гнездо стоит последнего базового возрождения. Сначала пройди пять карт без смертей. Потом проверь один такой камень на знакомой карте, без дорогих плиток.'
  }
  const buttons = [...document.querySelectorAll('#roll-choice button')]
  function choose(value) {
    for (const button of buttons) button.setAttribute('aria-pressed', button.value === value)
    $('#roll-tip').textContent = recommendations[value]
  }
  for (const button of buttons) button.onclick = () => choose(button.value)
  choose('normal')

  const goals = [...document.querySelectorAll('#launch .checklist input')]
  function progress() {
    const complete = goals.filter(input => input.checked).length
    $('#farm-progress').max = goals.length
    $('#farm-progress').value = complete
    $('#farm-finished').textContent = complete + ' из ' + goals.length
  }
  for (const input of goals) input.addEventListener('change', progress)
  progress()

  const market = 'https://poe.ninja/poe2/economy/conquerorsofwraeclast/'
  const forgePrices = 'https://poe.ninja/poe2/api/economy/exchange/current/overview?league=Conquerors%20of%20Wraeclast&type=Forgemarks'
  const db = 'https://poe2db.tw/ru/'
  function strategyRow(s) {
    const links = s.links.map(([key, text]) => {
      const href = /^[A-Z]/.test(key) ? db + key : '#' + key
      return `<a href="${href}">${text}</a>`
    })
    return `<details class="strategy" id="farm-${s.id}" data-title="${s.name}" data-terms="${s.terms}">
      <summary><span class="method">${s.name}<small>${s.pace}</small></span>
        <span class="condition">${s.when}</span>
        <span class="reward">${s.loot}<b>≈ ${s.price}</b></span></summary>
      <div class="instructions">
        <ol>${s.steps.map(step => '<li>' + step + '</li>').join('')}</ol>
        <p class="links"><a href="#earn" data-compare="${s.id}">В калькулятор</a>${links.join('')}
          <a href="${db + s.source}">PoE2DB</a><a href="${s.market ? market + s.market : forgePrices}">${s.market ? 'poe.ninja' : 'Цены poe.ninja (JSON)'}</a></p>
      </div>
    </details>`
  }
  for (const [section, extra] of [['map', false], ['extra', true]]) {
    const list = strategies.filter(s => !!s.extra === extra)
    $('#' + section + '-strategies').innerHTML = `
      <div class="strategy-head" aria-hidden="true"><span>Механика и темп</span><span>Когда выбирать</span><span>Пример · возвышений за штуку</span></div>
      ${list.map(strategyRow).join('')}`
  }

  const compare = $('#compare-runs')
  const format = n => n.toLocaleString('ru-RU',{maximumFractionDigits:1})
  const rows = [...compare.querySelectorAll('fieldset')]
  const names = new Map(strategies.map(s => [s.id, s.name]))
  names.set('map-bosses', 'Боссы Т15')
  names.set('sekhemas', 'Испытание Сехем')
  names.set('simulacrum', 'Симулякр')
  names.set('olroth', 'Олрот')
  names.set('sevira', 'Севира')
  const [stored] = read('farm-series')
  const [legacy] = read('farm-runs')
  const hasLegacy = Array.isArray(legacy) && legacy.length === 8 && legacy.some(Boolean)
  const series = stored?.series && typeof stored.series === 'object' && !Array.isArray(stored.series)
    ? stored.series
    : hasLegacy ? {breach: legacy.slice(0,4), abyss: legacy.slice(4)} : {}
  const active = Array.isArray(stored?.active) && stored.active.length === 2 &&
      stored.active.every(id => names.has(id)) && stored.active[0] !== stored.active[1]
    ? stored.active
    : hasLegacy ? ['breach', 'abyss'] : ['expedition', 'breach']

  function loadRows() {
    rows.forEach((row,i) => {
      const id = active[i]
      row.querySelector('select').value = id
      row.querySelectorAll('input').forEach((field, k) => {
        const value = series[id]?.[k]
        field.value = typeof value === 'string' ? value : ''
      })
    })
    compareRuns()
  }
  function selectRuns(first, second) {
    active[0] = first
    active[1] = second
    loadRows()
    save('farm-series', [{active, series}])
  }
  function selectRun(i, id) {
    if (active[1-i] === id) selectRuns(active[1], active[0])
    else if (i === 0) selectRuns(id, active[1])
    else selectRuns(active[0], id)
  }
  rows.forEach((row,i) => {
    const select = row.querySelector('select')
    for (const [id, name] of names) select.add(new Option(name, id))
    select.onchange = () => selectRun(i, select.value)
    row.oninput = e => {
      if (!e.target.matches('input')) return
      series[active[i]] = [...row.querySelectorAll('input')].map(field => field.value)
      save('farm-series', [{active, series}])
      compareRuns()
    }
  })
  for (const link of document.querySelectorAll('[data-pair]')) {
    link.onclick = () => selectRuns('abyss', link.dataset.pair)
  }
  for (const link of document.querySelectorAll('[data-compare]')) {
    link.onclick = () => selectRun(0, link.dataset.compare)
  }

  function compute(row) {
    const fields = [...row.querySelectorAll('input')]
    const out = row.querySelector('output')
    const nums = fields.map(field => {
      const str = field.value.trim().replace(',','.')
      const valid = /^\d+(\.\d+)?$/.test(str) && (field.name !== 'time' || +str > 0)
      field.setAttribute('aria-invalid', !!str && !valid)
      return !str ? null : valid ? +str : NaN
    })
    const [time, sales, cost, biggest] = nums
    if (nums.some(Number.isNaN)) {
      out.textContent = 'Нужны положительное время и суммы от нуля.'
    } else if (sales !== null && biggest > sales) {
      fields[3].setAttribute('aria-invalid', true)
      out.textContent = 'Находка дороже всей выручки. Проверь суммы.'
    } else if ([time, sales, cost].includes(null)) {
      out.textContent = 'Заполни первые три поля'
    } else {
      const net = sales - cost
      const hourly = net * 60 / time
      const stable = biggest === null ? null : (net - biggest) * 60 / time
      out.textContent = format(net)+' за серию · '+format(hourly)+' в час'
        + (stable === null ? '' : ' · без находки '+format(stable)+' в час')
      return {hourly, stable}
    }
    return null
  }
  function compareRuns() {
    const [first, second] = rows.map(compute)
    const chart = $('#earnings')
    chart.hidden = !first || !second
    let result = 'Для начала сравни по пять похожих Т15. Для Храма, островов и осад засчитывай полный поход.'
    if (first && second) {
      const adjusted = first.stable !== null && second.stable !== null
      const amounts = [first, second].map(run => adjusted ? run.stable : run.hourly)
      const diff = amounts[0] - amounts[1]
      const max = Math.max(...amounts.map(Math.abs)) || 1
      const scale = amounts.some(n => n < 0) ? 50 : 100
      chart.innerHTML = `<h3>Возвышений в час${adjusted ? ' без лучшей находки' : ''}</h3>` +
        amounts.map((amount,i) => {
          const width = Math.abs(amount) / max * scale
          const start = 100 - scale - (amount < 0 ? width : 0)
          return `<div><span>${names.get(active[i])}</span><b>${format(amount)}</b>
            <span class="gauge" aria-hidden="true"><i class="${amount < 0 ? 'loss' : ''}" style="width:${width}%;margin-left:${start}%"></i></span></div>`
        }).join('')
      const base = adjusted ? 'Без лучшей находки каждой серии' : 'По общей выручке за вычетом расходов'
      result = base + (Math.abs(diff) < .05 ? ' доход одинаковый.' :
        ' впереди ' + names.get(active[diff > 0 ? 0 : 1]) + ' на ' + format(Math.abs(diff)) + ' возвыш. в час.')
      if (Math.max(first.hourly, second.hourly) <= 0) result += ' Обе серии без прибыли. Проверь расходы.'
      else if (adjusted && Math.abs(diff) >= .05 && (first.hourly - second.hourly) * diff < 0) result += ' Одна находка меняет лидера. Повтори сравнение.'
    }
    $('#farm-winner').textContent = result
  }
  loadRows()
})()
