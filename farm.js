'use strict'

const farm = (() => {
  const kit = [...document.querySelectorAll('#launch input')]
  const done = read('done')
  for (const input of kit) {
    input.checked = done.has(input.value)
    input.onchange = () => {
      if (input.checked) done.add(input.value)
      else done.delete(input.value)
      save('done', done)
    }
  }
  function showKit() {
    const count = kit.filter(input => input.checked).length
    $('#kit-count').textContent = count === kit.length ? 'Комплект собран' : 'Собрано ' + count + ' из ' + kit.length
  }
  $('#launch').addEventListener('change', showKit)
  showKit()

  const form = $('#farm-compare')
  const runs = [...form.querySelectorAll('fieldset')]
  const difference = $('#farm-difference')
  const names = ['Время, мин', 'Выручка', 'Расходы', 'Лучшая находка']
  const format = value => value.toLocaleString('ru-RU',{maximumFractionDigits:2})
  for (const run of runs) {
    run.insertAdjacentHTML('beforeend', names.map((name,i) =>
      `<label>${name}<input inputmode="decimal" autocomplete="off" placeholder="${i<2 ? '—' : '0'}"></label>`
    ).join('') + '<output></output>')
  }

  function net(run) {
    const output = run.querySelector('output')
    const values = [...run.querySelectorAll('input')].map(input => input.value.trim().replace(',', '.'))
    const [minutes, sales, costs, best] = values.map(Number)
    if (values.some(v => v && (!/^\d*\.?\d+$/.test(v) || !Number.isFinite(Number(v)))) ||
        (values[0] && !minutes) || (values[1] && best > sales)) {
      output.textContent = 'Проверь суммы и время. Лучшая находка входит в выручку.'
      return
    }
    if (!minutes || !values[1]) {
      output.textContent = 'Укажи время и выручку'
      return
    }
    const rate = (sales-costs)*60/minutes
    const base = (sales-costs-best)*60/minutes
    output.textContent = format(rate) + ' бож./ч · без лучшей находки ' + format(base)
    return {rate, base}
  }
  function compare() {
    const [exp, abyss] = runs.map(net)
    difference.textContent = ''
    if (!exp || !abyss) return
    const gain = exp.rate - abyss.rate
    const winner = gain > 0 ? 'Экспедиция' : 'Бездна'
    difference.textContent = Math.abs(gain) < .005
      ? 'Обе серии принесли одинаковый доход в час.'
      : winner + ' выгоднее на ' + format(Math.abs(gain)) + ' бож./ч.'
    if (gain * (exp.base - abyss.base) < 0) {
      difference.textContent += ' Без лучшей находки лидер меняется.'
    }
  }
  form.oninput = compare
  form.onreset = () => setTimeout(compare,0)
  form.onsubmit = event => event.preventDefault()
  compare()

  const tabs = document.querySelectorAll('.farm-tabs a')
  const panels = document.querySelectorAll('[data-farm]')
  function show(target) {
    const active = target.closest('[data-farm]')?.dataset.farm || 't15'
    for (const panel of panels) panel.hidden = panel.dataset.farm !== active
    for (const tab of tabs) {
      if (tab.hash === '#' + active) tab.setAttribute('aria-current','page')
      else tab.removeAttribute('aria-current')
    }
    return active
  }
  return {show}
})()
