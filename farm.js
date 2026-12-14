'use strict'

;(() => {
  const recommendations = {
    light: 'Для первого босса возьми камень с одним-двумя простыми свойствами. Можно поставить одну плитку. Для квестовых Залов оставь белый камень без усилений.',
    normal: 'Начни с четырёх безопасных свойств и одной плитки. Если проходишь без смертей, попробуй вторую плитку той же механики. Пятое свойство пока не даёт нового гнезда.',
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

  const compare = $('#compare-runs')
  const format = n => n.toLocaleString('ru-RU',{maximumFractionDigits:1})
  const inputs = [...compare.querySelectorAll('input')]
  const [stored = []] = read('farm-runs')
  inputs.forEach((field,i) => {
    if (typeof stored[i] === 'string') field.value = stored[i]
  })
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
    const [breach, abyss] = [...compare.querySelectorAll('fieldset')].map(compute)
    let result = 'Проведи по пять карт с каждой механикой. Время считай вместе с разбором и продажей.'
    if (breach && abyss) {
      const adjusted = breach.stable !== null && abyss.stable !== null
      const diff = adjusted ? breach.stable - abyss.stable : breach.hourly - abyss.hourly
      const base = adjusted ? 'Без лучшей находки каждой серии' : 'По общей выручке за вычетом расходов'
      result = base + (Math.abs(diff) < .05 ? ' доход одинаковый.' :
        ' впереди ' + (diff > 0 ? 'Разлом' : 'Бездна') + ' на ' + format(Math.abs(diff)) + ' возвыш. в час.')
      if (Math.max(breach.hourly,abyss.hourly) <= 0) result += ' Обе серии без прибыли. Уменьши расходы на плитки.'
      else if (adjusted && Math.abs(diff) >= .05 && (breach.hourly - abyss.hourly) * diff < 0) result += ' Одна находка меняет лидера. Повтори сравнение.'
    }
    $('#farm-winner').textContent = result
  }
  compare.oninput = () => {
    save('farm-runs', [inputs.map(field => field.value)])
    compareRuns()
  }
  compareRuns()
})()
