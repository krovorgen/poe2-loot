'use strict'

// Порядок взрывов на острове.
// Вес руны — условная польза в div за каждую следующую волну. Порядок весов взят из оценок Fubgun
// от 19 декабря 2026, сами числа — наше допущение: сколько приносит руна, никто не замерял.
const runeWeight = {
  Opulent:.1, Power:.08, Death:.07, Bond:.06, Time:.04, Rebirth:.02, Oath:.02,
  Celestial:-.02, Arcane:-.02, Ward:-.03, Bloodletting:-.03, Vision:-.04, Protective:-.05, Prismatic:-.05, Tempest:-.05, Adaptive:-.06
}

// Дешевле этого, около 2 хаосов, награда сама по себе боя не стоит.
const cheapest = .07

// relics — [{options:[{value,runes,passes}]}], passes — руны из всех золотых ячеек, waveCost — сколько div стоит время одной волны.
// Возвращает порядок взрывов. Маршрут проходит через весь остров, поэтому в нём всегда все реликты:
// время боя влияет на выбор награды, но не на то, взрывать ли реликт.
function planChain(relics, waveCost) {
  const runes = Object.keys(runeWeight)
  const mask = list => runes.reduce((sum,rune,i) => list.includes(rune) ? sum | 1 << i : sum, 0)

  const choices = relics.map(({options}) => {
    const top = Math.max(...options.map(({value}) => value))
    // Награду от 1 div берём всегда, какую бы руну она ни передавала.
    return options.filter(({value}) => top < 1 || value === top).map(option => {
      const waves = option.runes.length - 1
      const worth = option.value < cheapest ? option.value / 100 : option.value
      return {option, waves, gain:worth - waves * waveCost,
        own:mask(option.runes), bit:mask(option.passes)}
    })
  })

  const known = new Map()
  function solve(used, carried, step) {
    const key = used * 65536 + carried
    if (known.has(key)) return known.get(key)
    let result = {score:used === (1 << relics.length) - 1 ? 0 : -Infinity}
    const active = runes.map((rune,i) => ({bit:1 << i, weight:runeWeight[rune]})).filter(({bit}) => carried & bit)
    choices.forEach((list,index) => {
      if (used & 1 << index) return
      for (const choice of list) {
        // При равной пользе длинный бой ставим позже, а при равной длине — дорогую награду.
        let score = choice.gain + step * (choice.waves + Math.min(choice.option.value, 100) / 1000) * 1e-6
        for (const {bit,weight} of active) if (!(choice.own & bit)) score += weight * choice.waves
        const next = solve(used | 1 << index, carried | choice.bit, step + 1)
        if (score + next.score > result.score) result = {score:score + next.score, index, choice, next}
      }
    })
    known.set(key, result)
    return result
  }

  const steps = []
  const carried = []
  for (let node = solve(0, 0, 0); node.choice; node = node.next) {
    const {option} = node.choice
    steps.push({index:node.index, option, carried:[...carried]})
    for (const rune of option.passes) if (!carried.includes(rune)) carried.push(rune)
  }
  return steps
}
