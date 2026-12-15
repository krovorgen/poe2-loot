'use strict'

;(() => {
  const rotation = $('#rotation')
  const boss = [
    ['Громоотвод × 8', 'Поставь под босса хотя бы 8 стержней, по возможности до боя.'],
    ['Стрела-проводник → Громовая метка', 'Попади в босса и сразу наложи метку. Она ускорит электризацию.'],
    ['Вихрь стрел → Стрела молнии', 'Поставь вихрь у стержней и стреляй в него. Он выпускает три копии каждой стрелы.'],
    ['Очередь → Стрела молнии', 'Когда босс замрёт, нажми Очередь и сразу Стрелу молнии. Обновляй стержни и вихрь.']
  ]
  const packs = [
    ['Обычная группа', 'Стреляй Стрелой молнии сквозь всю пачку.'],
    ['Живучий редкий монстр', 'Сначала поставь под него 2–3 Громоотвода, затем стреляй Стрелой молнии.']
  ]

  // Общие знаки для всех кадров. У стержней и Вихря разные силуэты.
  const symbols = `
    <defs>
      <radialGradient id="fight-glow">
        <stop stop-color="#6ee1ff" stop-opacity=".6"/>
        <stop offset="1" stop-color="#32bdff" stop-opacity="0"/>
      </radialGradient>
      <g id="fight-rod">
        <circle r="22" fill="url(#fight-glow)" stroke="none"/>
        <path d="M0 -15 6 -5 0 4 -6 -5Z M0 4V15 M-6 15H6" stroke="#81d6ff" fill="#153947" stroke-width="2"/>
        <path d="M0 -11V-2" stroke="#edfcff" stroke-width="2.8"/>
      </g>
      <g id="fight-monster" stroke="#ec8b7a">
        <path fill="#481c1b" d="M-12 -7 0 -14 12 -7 10 6 4 8 3 13H-3L-4 8 -10 6Z"/>
        <path d="m-7 -3 4 3m10 -3 -4 3" stroke="#ffc08f" stroke-width="3"/>
      </g>
      <g id="fight-spiral" stroke="#83ead9">
        <path d="M-44 -10C-47 -38 40 -38 42 -17C45 5 -24 12 -32 -2S2 -23 16 -18" stroke-width="3"/>
        <path d="M35 -1C41 9 25 17 1 18S-25 11 -24 7 M26 14C33 25 0 33 -13 24M15 29 0 41" stroke-width="2.5"/>
        <path d="M-34 -17Q-18 -31 10 -27M25 -8Q10 1 -14 -3 M-22 0Q-3 13 27 6 M-7 14Q9 18 25 10" stroke="#dcfff5"/>
      </g>
    </defs>`
  const sniper = `
    <g transform="translate(84 126)" stroke="#eec07b">
      <circle r="48" stroke-opacity=".32" stroke-dasharray="2 4"/>
      <circle r="41" fill="#251f16"/>
      <circle r="36" stroke-opacity=".4"/>
      <path d="M-22 16Q-16 -11 0 -26Q16 -11 22 16L0 27Z" fill="#4b3820" stroke-width="2.5"/>
      <path d="M-14 4 0 -10 14 4 10 13 0 21 -10 13Z" fill="#151619"/>
      <path d="m-8 4 4 2m12 -2 -4 2" stroke="#ffdf9b" stroke-width="3"/>
      <path d="M44 -6 54 0 44 6Z" fill="#f7cb82"/>
    </g>
    <text x="84" y="233" fill="#f4cd8e">Снайпер</text>`
  const enemy = `
    <g transform="translate(402 126)" stroke="#fb8974">
      <circle r="44" fill="#371a1a" stroke-opacity=".5"/>
      <circle r="39" stroke-width="2"/>
      <path d="M-12 -13Q-24 -14 -29 -28Q-31 -5 -17 0M12 -13Q24 -14 29 -28Q31 -5 17 0" fill="#a64433"/>
      <path d="M-19 -5 0 -23 19 -5 16 12 0 26 -16 12Z" fill="#732e26"/>
      <path d="M-15 -5 0 2 15 -5 10 6 3 9 0 19 -3 9 -10 6Z" fill="#260d15"/>
      <path d="M-10 -1 -5 2M10 -1 5 2" stroke="#ffe1a9" stroke-width="3"/>
    </g>
    <text x="402" y="233" fill="#ffa593">Босс</text>`
  const rods = [[376,62],[428,62],[466,100],[466,152],[428,190],[376,190],[338,152],[338,100]]
  const placeRods = points => points.map(([x,y]) => `<use href="#fight-rod" x="${x}" y="${y}"/>`).join('')
  const mark = `<path d="M379 29 402 49 425 29 402 39Z M402 14 411 25 402 35 393 25Z" stroke="#ffc88a" fill="#b44430"/>`
  const streak = end => `
    <path d="M140 126H${end}" stroke="#42c9ff" stroke-width="11" opacity=".13"/>
    <path d="M140 126 173 123 196 127 211 116 218 124 235 126H${end}"
      stroke="#61d2ff" stroke-width="3"/>
    <path d="M140 126H${end}l-15 -7 4 7 -4 7 15 -7" stroke="#d1f8ff" fill="#bcf3ff" stroke-width="2"/>`
  const copies = [0, 120, 240].map(angle => `
    <g transform="translate(260 126) rotate(${angle})" stroke="#94fff2">
      <path d="M38 0H91" stroke-width="8" opacity=".16"/>
      <path d="M38 0H91l-13 -6 4 6 -4 6 13 -6" stroke-width="2" fill="#94fff2"/>
    </g>`).join('')
  const vortex = `
    <circle cx="260" cy="125" r="57" fill="url(#fight-glow)" opacity=".4" stroke="none"/>
    <use href="#fight-spiral" x="260" y="125"/>
    ${copies}`

  function bossFrame(step) {
    const labels = ['8 стержней', 'Метка', 'Вихрь', 'Электризация']
    const pointers = ['M260 59H364', 'M260 59H320L373 29', 'M260 60V83', 'M291 45H312L365 90']
    return `
      <circle cx="402" cy="126" r="69" stroke="#6ed5fb" stroke-dasharray="4 6" opacity=".55"/>
      ${step === 3 ? '<path d="M139 126 222 109 M139 126 228 142" stroke="#84d5f8" stroke-width="2.3"/>' : ''}
      ${step ? streak(step === 1 ? 356 : 246) : ''}
      ${step >= 2 ? vortex : ''}
      ${enemy}
      ${placeRods(rods)}
      ${step ? mark : ''}
      ${step === 3 ? '<path d="M377 80 362 108H372L353 140M427 80 442 108H432L451 140" stroke="#dbfaff" stroke-width="3"/>' : ''}
      <path d="${pointers[step]}" stroke="#92bfc4" stroke-width="1.3"/>
      <text x="${step === 3 ? 291 : 260}" y="${step === 3 ? 33 : 47}" fill="#adedef">${labels[step]}</text>`
  }

  function packFrame(rare) {
    const group = [[275,88],[308,160],[338,86],[402,126],[405,168],[454,98],[461,151]]
    return `
      ${group.map(([x,y]) => `<use href="#fight-monster" x="${x}" y="${y}"/>`).join('')}
      ${rare ? `<circle cx="350" cy="126" r="27" stroke="#f3c991" fill="#412115"/>
        <use href="#fight-monster" transform="translate(350 126) scale(1.4)"/>` : ''}
      ${streak(484)}
      ${rare ? placeRods([[309,104],[389,89],[353,174]]) : ''}
      <text x="359" y="233" fill="#ffa593">${rare ? 'Редкий монстр' : 'Группа'}</text>
      <text x="253" y="48" fill="#adedef">${rare ? '2–3 стержня' : 'Стрела молнии'}</text>
      <path d="${rare ? 'M253 61H274L298 91' : 'M253 61L208 105'}" stroke="#92bfc4" stroke-width="1.3"/>`
  }

  function choices(steps, mode) {
    return `<div class="fight-steps" role="group" aria-label="${mode ? 'Тип цели' : 'Этапы боя'}">
      ${steps.map(([title, tip], i) => `
        <button type="button" aria-controls="fight-scene">
          <span class="number" aria-hidden="true">${mode ? (i ? '◆' : '⋯') : i + 1}</span>
          <span>${title}<small>${tip}</small></span>
        </button>`).join('')}
    </div>`
  }

  rotation.innerHTML = `
    <div class="fight-head">
      <h2>Порядок атак</h2>
      <div class="fight-modes" role="group" aria-label="Ситуация">
        <button type="button">Босс карты</button>
        <button type="button">Зачистка</button>
      </div>
    </div>
    <div class="fight-panel">
      <div class="fight-canvas">
        <svg viewBox="0 0 520 254" role="img" id="fight-scene">
          ${symbols}
          <g stroke="#689b9a" opacity=".2" stroke-width="1">
            <circle cx="402" cy="126" r="103"/>
            <circle cx="402" cy="126" r="96" stroke-dasharray="2 6"/>
            <circle cx="402" cy="126" r="161"/>
            <path d="M0 126H520M402 0V254M276 0 520 244M520 8 274 254"/>
          </g>
          ${sniper}
          <g id="fight-frame"></g>
        </svg>
      </div>
      ${choices(boss, 0)}
      ${choices(packs, 1)}
    </div>
    <p class="fine">Если повторяешь дерево Fubgun, используй для атак <strong>комплект I</strong>. К <strong>комплекту II</strong> привяжи только Громовую метку.</p>`

  const scene = $('#fight-scene')
  const modes = rotation.querySelectorAll('.fight-modes button')
  const lists = rotation.querySelectorAll('.fight-steps')
  function show(mode, step) {
    modes.forEach((button, i) => button.setAttribute('aria-pressed', mode === i))
    lists.forEach((list, i) => { list.hidden = i !== mode })
    lists[mode].querySelectorAll('button').forEach((button, i) => button.setAttribute('aria-pressed', step === i))
    $('#fight-frame').innerHTML = mode ? packFrame(step) : bossFrame(step)
    scene.setAttribute('aria-label', (mode ? packs : boss)[step].join('. '))
  }
  modes.forEach((button, mode) => {
    button.onclick = () => show(mode, 0)
    lists[mode].querySelectorAll('button').forEach((step, i) => { step.onclick = () => show(mode, i) })
  })
  show(0, 0)
})()
