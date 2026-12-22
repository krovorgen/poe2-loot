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
  const setup = $('.farm-atlas')
  // В игре умение ищут по названию, вариант выбирают по номеру.
  bindChoiceCopy(setup, button => button.parentElement.querySelector('b'))
  // ID умений не меняются при перестановке шагов в схеме.
  const strategies = {
    t16: {master:'jado', extra:[39795]},
    'farm-cleansed': {master:'jado', mode:'Очищенные карты', extra:[54341]},
    'farm-plan': {master:'hilda', extra:[36527,32649]},
    'city-abyss': {master:'hilda', mode:'Городская Бездна', extra:[1242,64253,32649]},
    'farm-expedition': {master:'doryani', extra:[5401]},
    'farm-breach': {master:'jado', extra:[52474]},
    'farm-ritual': {master:'jado', mode:'Ритуалы', extra:[52474]}
  }

  function showSetup(active) {
    const strategy = strategies[active]
    setup.hidden = !strategy
    if (!strategy) return
    const {master,mode,extra} = strategy
    const board = $('#' + master)
    const title = board.querySelector('h3').textContent
    const choices = atlas.entries.filter(entry => atlasChoices[entry.skill])
    const main = choices.filter(({skill}) => atlasChoices[skill].length > 1 || extra.includes(skill))
    const rest = choices.filter(entry => !main.includes(entry))
    const pick = (skill,plan) => {
      const variants = atlasChoices[skill]
      if (skill === 64838 && (plan === 'Ритуалы' || plan === 'Очищенные карты')) return variants[1]
      return variants.find(([, ,tag]) => tag === plan) || variants[0]
    }
    const sources = [
      [undefined, 'обычных карт'],
      [strategies['farm-ritual'].mode, 'Ритуалов'],
      [strategies['city-abyss'].mode, 'городов'],
      [strategies['farm-cleansed'].mode, 'очищенных карт']
    ]
    const note = sources.filter(([plan]) => plan !== mode).map(([plan,label]) => {
      const steps = main.filter(({skill}) => pick(skill,plan) !== pick(skill,mode))
      return 'После ' + label + ' смени ' + steps.map(entry => entry.step).join(', ')
    }).join(' · ')
    const row = ({skill,id,step,title}) => {
      const [number,text] = pick(skill,mode)
      return `<div class="farm-choice">
        <a href="#${id}"><img src="assets/passives/${passiveIcons.get(skill)}.webp" alt="">${step}. <b>${title}</b></a>
        <button type="button" data-copy-choice aria-label="Копировать название · ${title}">Копировать</button>
        <strong>№${number}</strong>
        <span>${text}</span>
      </div>`
    }
    setup.innerHTML = `<div class="farm-atlas-head">
      <a href="#${master}">${board.querySelector('.master-grid a img').outerHTML}${title} ${icon('arrow')}</a>
      <a href="#atlas">Основной Атлас ${icon('arrow')}</a>
      <span>${note}</span>
    </div>
    ${main.map(row).join('')}
    <details><summary>Остальные варианты · оставить как в основном Атласе</summary>${rest.map(row).join('')}</details>`
  }

  function show(target) {
    const active = target.closest('[data-farm]')?.dataset.farm || 't15'
    showSetup(active)
    document.querySelector('.farm-tabs').hidden = active === 't15'
    document.querySelector('.farm-toolbar').hidden = ['t16','city-abyss','farm-ritual','farm-cleansed'].includes(active)
    for (const panel of panels) panel.hidden = panel.dataset.farm !== active
    for (const tab of tabs) {
      if (tab.hash === '#' + active) tab.setAttribute('aria-current','page')
      else tab.removeAttribute('aria-current')
    }
    return active
  }
  return {show}
})()
