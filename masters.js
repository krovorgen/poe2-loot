'use strict'

const masters = (() => {
  const root = $('#masters')
  const entries = []

  // Доска 4 × 3 повторяет расположение умений в игре. Номера показывают, какие четыре взять.
  function plan(key, picks, brief) {
    const asset = key[0].toUpperCase() + key.slice(1)
    const cells = masterSkills[key].map(([image,name,effect]) => {
      const step = picks.indexOf(name) + 1
      return `<span title="${name} · ${effect}"${step ? ` data-step="${step}"` : ''}><img src="assets/${asset}Keystone${image}.webp" alt=""></span>`
    })
    const list = picks.map(pick => {
      const [,name,effect] = masterSkills[key].find(([,name]) => name === pick)
      return `<li><b>${name}</b>${brief ? '' : `<small>${effect}</small>`}</li>`
    })
    return `<div class="master-plan">
      <div class="master-grid" aria-hidden="true">${cells.join('')}</div>
      <ol>${list.join('')}</ol>
    </div>`
  }

  for (const board of root.querySelectorAll('.master-board')) {
    const key = board.id
    const alias = board.dataset.master
    const title = board.querySelector('h3').textContent
    const role = board.querySelector('p').textContent
    entries.push({id:key, category:'Мастера Атласа', name:title, alias, text:[key, board.dataset.terms, role].join(' ')})
    for (const [,name,effect] of masterSkills[key]) {
      entries.push({id:key, category:title, name, text:[key, alias, effect].join(' ')})
    }
    // Одинаковые наборы показываем одной схемой. Запасной — замена мастера без своего повода в swapTitle или с пометкой swapSpare.
    const sets = new Map()
    for (const [id,{master,picks,swap,swapTitle,swapSpare = !swapTitle,swapMaster = 'jado'}] of Object.entries(farm.strategies)) {
      const own = master === key ? picks : key === swapMaster && swap
      if (!own) continue
      const same = own.join()
      if (!sets.has(same)) sets.set(same, {picks:own, main:[], spare:[]})
      const name = document.querySelector(`.farm-tabs a[href="#${id}"]`).textContent
      sets.get(same)[master === key || !swapSpare ? 'main' : 'spare'].push(`<a href="#${id}">${name}</a>`)
    }
    board.insertAdjacentHTML('beforeend', `<div class="master-sets">${[...sets.values()].map(({picks,main,spare}) =>
      `<div class="master-set"><p>${main.join(' · ')}${spare.length ? `<small>Запасной: ${spare.join(' · ')}</small>` : ''}</p>${plan(key,picks,true)}</div>`).join('')}</div>`)
  }

  return {entries, plan}
})()
