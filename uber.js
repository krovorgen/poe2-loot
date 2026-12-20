'use strict'

;(() => {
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
