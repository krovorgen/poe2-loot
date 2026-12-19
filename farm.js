'use strict'

const farm = (() => {
  const tabs = document.querySelectorAll('.farm-tabs a')
  const panels = document.querySelectorAll('[data-farm]')
  for (const button of document.querySelectorAll('[data-city]')) {
    button.addEventListener('click', async () => {
      const query = button.dataset.city
      const status = document.querySelector('.city-search [role="status"]')
      try {
        await navigator.clipboard.writeText(query)
        status.textContent = 'Скопировано «' + query + '»'
      } catch {
        status.textContent = 'Введи вручную «' + query + '»'
      }
    })
  }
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
