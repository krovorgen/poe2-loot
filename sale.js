'use strict'

;(() => {
  $('#sale-example > div').insertAdjacentHTML('afterbegin', art(2))
  $('.exchange-box').insertAdjacentHTML('afterbegin', art(15))

  // Базовый курс берём из снимка в HTML. Расчёты ведём от исходных сумм без промежуточного округления.
  const fields = [...document.querySelectorAll('.exchange-fields input')]
  const currencies = ['div', 'chaos', 'ex']
  const units = {div:'div', chaos:'хаос', ex:'возвыш.'}
  const decimal = value => Number(value.replace(',', '.'))
  const rates = Object.fromEntries(fields.map((field, i) => [currencies[i], decimal(field.defaultValue)]))
  const format = (value, digits = 6) => value.toLocaleString('ru-RU', {maximumSignificantDigits:digits, useGrouping:false})
  const status = $('.exchange-tools [role=status]')
  const hint = status.textContent

  function convert(field, index) {
    const raw = field.value.trim()
    const valid = /^(?:\d+[.,]?\d*|[.,]\d+)$/.test(raw)
    const div = decimal(raw) / rates[currencies[index]]
    const summary = []
    fields.forEach((other, i) => {
      other.setAttribute('aria-invalid', other === field && !!raw && !valid)
      if (other === field) return
      const currency = currencies[i]
      other.value = valid ? format(div * rates[currency]) : ''
      if (valid) summary.push(other.parentElement.textContent + ' ≈ ' + other.value)
    })
    status.textContent = valid ? summary.join(' · ') : raw ? 'Введи число от нуля, например 1,5.' : hint
  }
  fields.forEach((field, i) => {
    field.readOnly = false
    field.onfocus = () => field.select()
    field.oninput = () => convert(field, i)
  })
  $('.exchange-tools').hidden = false
  $('.exchange-tools button').onclick = () => {
    for (const field of fields) {
      field.value = field.defaultValue
      field.removeAttribute('aria-invalid')
    }
    status.textContent = hint
    fields[0].focus()
  }

  const select = $('.market-tools select')
  const tables = [...document.querySelectorAll('#market table[data-currency]')].map(table => {
    const [head, ...cells] = [...table.rows].map(row => row.lastElementChild)
    const original = cells.map(cell => cell.textContent)
    return {source:table.dataset.currency, head, title:head.textContent, cells, original}
  })
  select.closest('label').hidden = false
  select.onchange = () => {
    const target = select.value
    for (const {source, head, title, cells, original} of tables) {
      const same = target === 'original' || target === source
      head.textContent = same ? title : title.replace(units[source], units[target])
      cells.forEach((cell, i) => {
        // Точность сводки poe.ninja — до четырёх значащих цифр.
        cell.textContent = same ? original[i] : format(decimal(original[i]) / rates[source] * rates[target], 4)
      })
    }
  }
})()
