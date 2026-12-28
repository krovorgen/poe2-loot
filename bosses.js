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

  // Дерево и мастер на бой. У цитаделей — полный набор стратегии, у остальных — деревья из farm.bossTrees.
  const {picks,swap,tip} = farm.strategies['farm-bosses']
  for (const box of root.querySelectorAll('[data-setup]')) {
    const id = box.dataset.setup
    const plan = farm.bossTrees[id]
    const own = {doryani:{picks, tip},
      jado:{picks:swap, tip:'Главное — «Нерасказанные истории»: династические камни чаще, но бой дольше.'}}[plan?.master]
    box.innerHTML = plan ? farm.treeSetup({...own, ...plan}) : farm.setupMarkup(id)
  }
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
