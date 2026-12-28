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
  // Для островов размер групп не нужен, поэтому у общей кнопки свой поиск.
  const waystone = $('.waystone-trade')
  const waystoneSearch = waystone.href
  const setup = $('.farm-atlas')
  bindChoiceCopy(setup)
  // Умения мастеров — по названиям из masterSkills, первыми самые важные для стратегии.
  // swap — тот же фарм с другим мастером, если он удобнее основного. Без swapMaster это Джадо.
  const jado = ['Частичный перевод', 'Неожиданные задания', 'Непредвиденные угрозы', 'Внимательная оценка']
  const doryani = ['Эволюционное давление', 'Улучшенная калибровка', 'Отключённые предохранители', 'Сшивание плоти']
  const strategies = {
    'farm-plain': {
      master:'jado', picks:jado, extra:[39795,54111,5401,717],
      tip:'Камень бери осквернённый, иначе «Неожиданные задания» не сработают.',
      swapMaster:'doryani', swapTitle:'Не в горах → Дориани', swap:doryani
    },
    'farm-cleansed': {
      master:'jado', mode:'Очищенные карты', extra:[54341],
      picks:['Частичный перевод', 'Долгие дни', 'Нерасказанные истории', 'Внимательная оценка'],
      tip:'«Неожиданные задания» меняют область, но автор записи на 40 карт играл с ними. Карта с осквернённым камнем осталась очищенной → бери их вместо «Внимательной оценки». «Долгие дни» оставь: с ними чаще круги призыва, а из их боссов падают сферы.'
    },
    'farm-plan': {
      master:'doryani', picks:doryani, extra:[36527,32649], swap:jado,
      tip:'Хильда нужна только в городах.'
    },
    'city-abyss': {
      master:'hilda', mode:'Городская Бездна', extra:[1242,64253,32649,64675], swap:jado,
      picks:['Древние письмена', 'Сезон размножения', 'Смертоносная адаптация', 'Опасная игра'],
      swapTip:'С четырьмя типами плиток Хильда надёжнее. Она всегда даёт +32%, Джадо — случайно от 0 до 40%.'
    },
    'farm-expedition': {
      master:'doryani', extra:[5401], swap:jado,
      picks:['Эволюционное давление', 'Улучшенная калибровка', 'Неустойчивое соединение', 'Сшивание плоти'],
      tip:'Часто умираешь → переходи на Джадо.',
      swapTip:'Монстры слабее, чем с Дориани, добычи тоже меньше.'
    },
    'farm-breach': {
      master:'jado', picks:jado, extra:[52474],
      swapMaster:'doryani', swapSpare:true, swapTitle:'Пришёл с Бездны → можно остаться с Дориани', swap:doryani,
      swapTip:'С ним записаны 50 карт с колониями улья.'
    },
    'farm-ritual': {
      master:'doryani', mode:'Ритуалы', picks:doryani, extra:[52474],
      tip:'Умения — как на Бездне: автор записи назвал только мастера.',
      swapTitle:'С Головой Хозяина → Джадо',
      swap:['Частичный перевод', 'Неожиданные задания', 'Долгие дни', 'Внимательная оценка']
    },
    'farm-bosses': {
      master:'doryani', extra:[36527,32649],
      picks:['Голова змеи', 'Эволюционное давление', 'Улучшенная калибровка', 'Неустойчивое соединение'],
      tip:'Арбитр пепла → оставь Дориани: «Голова змеи» с шансом 25% даст второй уник, но возродиться нельзя. Перед боссом с дорогим династическим камнем переключись на Джадо.',
      swapTitle:'Босс с дорогим династическим камнем или карта аномалии → Джадо',
      swap:['Нерасказанные истории', 'Непредвиденные угрозы', 'Частичный перевод', 'Не в тех руках'],
      swapTip:'Первые два главные. Бой с верховным боссом станет длиннее.'
    },
    'farm-sieges': {
      master:'doryani', extra:[36527,32649], swap:jado,
      picks:['Скрытые закономерности', 'Улучшенная калибровка', 'Эволюционное давление', 'Сшивание плоти'],
      tip:'Первые два главные: быстрее открываешь Атлас и собираешь больше припасов.',
      swapTip:'Перед угодьями сними «Неожиданные задания»: они меняют область на случайную.'
    }
  }

  // Мастера и Атлас меняешь редко, поэтому блок свёрнут, а четыре умения видны в заголовке.
  function setupMarkup(active) {
    const {master,mode,extra,picks,tip,swap,swapTip,swapMaster = 'jado',swapTitle = 'Если идёшь с Джадо'} = strategies[active]
    const title = $('#' + master).querySelector('h3').textContent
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
      return `<li>После ${label} → ${steps.map(entry => entry.title).join(', ')}</li>`
    }).join('')
    const row = ({skill,title}) => {
      const [number,text] = pick(skill,mode)
      return `<div class="farm-choice">
        <div><img src="assets/passives/${passiveIcons.get(skill)}.webp" alt=""><b>${title}</b></div>
        <button type="button" data-copy-choice aria-label="Копировать название · ${title}">Копировать</button>
        <strong>№${number}</strong>
        <span>${text}</span>
      </div>`
    }
    return `<details class="farm-setup"><summary>Мастер и Атлас <small>${title} · ${picks.join(' · ')}</small></summary>
    <h2><a href="#${master}">${title}</a> <small>4 очка</small></h2>
    ${masters.plan(master,picks)}
    ${tip ? `<p>${tip}</p>` : ''}
    ${swap ? `<details><summary>${swapTitle}</summary>${masters.plan(swapMaster,swap)}${swapTip ? `<p>${swapTip}</p>` : ''}</details>` : ''}
    <h2>Основной Атлас <small>какие варианты выбрать</small></h2>
    ${main.map(row).join('')}
    <details><summary>Что сменить после другой стратегии</summary><ul>${note}</ul></details>
    <details><summary>Остальные варианты · везде одинаковые</summary>${rest.map(row).join('')}</details></details>`
  }

  const overview = $('[data-farm="t15"]')
  const toolbar = $('.farm-toolbar')

  function show(target) {
    const active = target.closest('[data-farm]')?.dataset.farm || 't15'
    setup.hidden = !strategies[active]
    if (!setup.hidden) setup.innerHTML = setupMarkup(active)
    // У этих вкладок своя закупка камней. Поиск в тайнике нужен на всех.
    $('#waystone').hidden = ['farm-plain','city-abyss','farm-ritual','farm-cleansed'].includes(active)
    const islands = active === 'farm-expedition'
    waystone.href = islands ? waystone.dataset.islands : waystoneSearch
    $('#waystone-packs').hidden = islands
    // В обзоре сначала ответ, куда идти, потом закупка камней.
    if (active === 't15') overview.after(toolbar)
    else overview.before(toolbar)
    for (const panel of panels) panel.hidden = panel.dataset.farm !== active
    // Плитки покупаешь каждую серию, поэтому они выше мастера.
    // Закупка из двух карточек → последнюю помечает data-shop.
    if (!setup.hidden) {
      const cards = [...document.querySelectorAll(`[data-farm="${active}"]>article`)]
      const shop = cards.find(card => 'shop' in card.dataset) || cards.find(card => card.querySelector('a[href*="trade2"]'))
      shop.after(setup)
    }
    for (const tab of tabs) {
      if (tab.hash === '#' + active) tab.setAttribute('aria-current','page')
      else tab.removeAttribute('aria-current')
    }
    return active
  }
  return {show, strategies, setupMarkup}
})()
