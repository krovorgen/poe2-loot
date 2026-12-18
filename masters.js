'use strict'

const masters = (() => {
  const entries = []
  const tabs = document.querySelectorAll('.master-tabs a')
  const panels = document.querySelectorAll('#masters > article')

  for (const panel of panels) {
    const plans = [...panel.querySelectorAll('.master-plans button')]
    const grid = panel.querySelector('.master-grid')
    const key = 'master-' + panel.id
    panel.setAttribute('aria-label', panel.dataset.title)
    const slots = [...grid.children].map((button, i) => {
      const name = button.querySelector('img').alt
      const effect = button.dataset.effect
      const position = 'Ряд ' + (1 + Math.floor(i / 3)) + ' · ' + ['слева', 'центр', 'справа'][i % 3]
      button.id = panel.id + '-' + (i + 1)
      button.title = name
      entries.push({id:button.id, name, category:panel.dataset.title, text:effect})
      return {button, name, effect, position}
    })
    grid.insertAdjacentHTML('beforebegin', `
      <p class="master-tip"></p>
      <div class="master-board">
        <div class="master-preview">
          <div class="master-info" aria-live="polite"></div>
        </div>
        <div class="master-order">
          <h3>Куда вложить 4 очка</h3>
          <ol></ol>
        </div>
      </div>`)
    const info = panel.querySelector('.master-info')
    const list = panel.querySelector('ol')
    info.before(grid)

    function inspect(slot) {
      for (const s of slots) s.button.setAttribute('aria-pressed', s === slot)
      for (const row of list.children) row.classList.toggle('picked', row.dataset.slot === slot?.button.id)
      info.innerHTML = slot
        ? `<strong>${slot.name}</strong><small>${slot.position}</small><p>${slot.effect}</p>`
        : 'Цифры показывают порядок прокачки. Нажми на любой значок, чтобы узнать его эффект.'
    }

    function select(plan) {
      for (const button of plans) button.setAttribute('aria-pressed', button === plan)
      panel.querySelector('.master-tip').textContent = plan.dataset.tip
      // В схеме номера ячеек идут по строкам слева направо, от 1 до 12.
      const order = plan.dataset.order.split(' ').map(n => slots[n - 1])
      for (const slot of slots) {
        const step = order.indexOf(slot) + 1
        if (step) slot.button.dataset.step = step
        else delete slot.button.dataset.step
        slot.button.setAttribute('aria-label', [slot.name, slot.position, step && 'Шаг ' + step].filter(Boolean).join('. '))
      }
      list.innerHTML = order.map(slot => `
        <li data-slot="${slot.button.id}">
          <strong>${slot.name}</strong><small>${slot.position}</small>
          <p>${slot.effect}</p>
        </li>`).join('')
      inspect(null)
    }

    for (const slot of slots) {
      slot.button.onclick = () => {
        inspect(slot)
        info.scrollIntoView({block:'nearest'})
      }
    }
    // Порядок на экране может отличаться от ключей, сохранённых до появления Экспедиции.
    const planKey = (plan,i) => Number(plan.dataset.key ?? i)
    plans.forEach((plan, i) => {
      plan.onclick = () => {
        select(plan)
        save(key, [planKey(plan,i)])
        if (location.hash.startsWith('#' + panel.id + '-') && location.hash !== '#' + plan.id) {
          history.replaceState(null, '', '#' + (plan.id || panel.id))
        }
      }
    })
    const [savedIndex] = read(key)
    select(plans.find((plan,i) => planKey(plan,i) === savedIndex) || plans[0])
  }

  function show(target) {
    const panel = target.closest('#masters > article') || $('#doryani')
    for (const tab of tabs) {
      if (tab.hash === '#' + panel.id) tab.setAttribute('aria-current', 'page')
      else tab.removeAttribute('aria-current')
    }
    for (const p of panels) p.hidden = p !== panel
    if (target.matches('.master-grid button, .master-plans button')) target.click()
  }
  show($('#masters'))
  return {entries, show}
})()
