'use strict'

const farm = (() => {
  const tabs = document.querySelectorAll('.farm-tabs a')
  const panels = document.querySelectorAll('[data-farm]')
  for (const button of document.querySelectorAll('[data-search]')) {
    button.addEventListener('click', async () => {
      const query = button.dataset.search
      const status = button.closest('.city-search').querySelector('[role="status"]')
      try {
        await navigator.clipboard.writeText(query)
        status.textContent = 'Скопировано «' + query + '»'
      } catch {
        status.textContent = 'Введи вручную «' + query + '»'
      }
    })
  }
  const stash = document.querySelector('#stash-t15')
  const feedback = stash.querySelector('[role="status"]')
  for (const button of stash.querySelectorAll('[data-stash]')) {
    const input = document.getElementById(button.dataset.stash)
    const caption = button.querySelector('span')
    let timer
    input.addEventListener('click', () => input.select())
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(input.value)
        feedback.textContent = ''
        caption.textContent = '✓ Готово'
        clearTimeout(timer)
        timer = setTimeout(() => { caption.textContent = 'Копировать' }, 1800)
      } catch {
        caption.textContent = 'Копировать'
        stash.querySelector('details').open = true
        input.select()
        feedback.textContent = 'Скопируй выделенную строку вручную'
      }
    })
  }
  function show(target) {
    const active = target.closest('[data-farm]')?.dataset.farm || 't15'
    document.querySelector('.farm-tabs').hidden = active === 't15'
    document.querySelector('.farm-toolbar').hidden = active === 't16' || active === 'city-abyss'
    for (const panel of panels) panel.hidden = panel.dataset.farm !== active
    for (const tab of tabs) {
      if (tab.hash === '#' + active) tab.setAttribute('aria-current','page')
      else tab.removeAttribute('aria-current')
    }
    return active
  }
  return {show}
})()
