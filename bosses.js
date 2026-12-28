'use strict'

// Страницы боссов лежат в index.html: имя, вступление, иконка и группа — в data-атрибутах панели.
const bosses = (() => {
  const root = $('#bosses')
  const panels = [...root.querySelectorAll('[data-boss]')]
  const hub = panels[0]
  const rail = root.querySelector('.boss-rail')
  const groups = Map.groupBy(panels.slice(1), panel => panel.dataset.boss)
  rail.innerHTML = `<a class="boss-all" href="#${hub.id}">Все боссы</a>` + [...groups].map(([group,list]) =>
    `<h2>${group}</h2>${list.map(({id,dataset}) =>
      `<a href="#${id}"><img src="assets/${dataset.icon}.webp" alt="">${dataset.short || dataset.heading}</a>`).join('')}`).join('')

  const {picks,swap,tip,swapTip} = farm.strategies['farm-bosses']
  for (const box of root.querySelectorAll('[data-master]')) {
    const jado = box.dataset.master === 'jado'
    box.insertAdjacentHTML('beforeend', masters.plan(box.dataset.master, jado ? swap : picks) + `<p>${jado ? swapTip : tip}</p>`)
  }
  for (const box of root.querySelectorAll('[data-setup]')) box.innerHTML = farm.setupMarkup(box.dataset.setup)
  bindChoiceCopy(root)

  function show(target) {
    const active = target.closest('[data-boss]') || hub
    for (const panel of panels) panel.hidden = panel !== active
    rail.hidden = active === hub
    for (const link of rail.querySelectorAll('a')) {
      if (link.hash === '#' + active.id) link.setAttribute('aria-current','page')
      else link.removeAttribute('aria-current')
    }
    return active.id
  }
  return {show, panels}
})()
