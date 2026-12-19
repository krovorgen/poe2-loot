'use strict'

;(() => {
  // Заглавные буквы — печати, строчные — урны. # закрыто, - свободно.
  const layouts = {
    6:  ['#####', '#AAa#', '#BBa#', '#####'],
    9:  ['#AA##', '#BBa#', '#CCa#', '##-##'],
    12: ['#AAa#', 'BB-a#', '#CC-#', '##DD#'],
    15: ['AABB#', 'abcCC', 'abc-#', '##DD#'],
    18: ['AABB#', 'abcde', 'abcde', '#CCDD']
  }
  const buttons = document.querySelectorAll('.sek-picker button')
  const grid = document.querySelector('.sek-grid')
  function render(size) {
    for (const button of buttons) button.setAttribute('aria-pressed', button.textContent === size)
    grid.replaceChildren()
    const cells = layouts[size].join('')
    let seals = 0, urns = 0
    for (const [i, code] of [...cells].entries()) {
      const empty = code === '-' || code === '#'
      if (!empty && cells.indexOf(code) !== i) continue
      const seal = !empty && code === code.toUpperCase()
      const tile = document.createElement('div')
      tile.style.gridColumn = (i % 5 + 1) + ' / span ' + (seal ? 2 : 1)
      tile.style.gridRow = (Math.floor(i / 5) + 1) + ' / span ' + (empty || seal ? 1 : 2)
      if (empty) {
        tile.className = code === '#' ? 'locked' : 'free'
        tile.textContent = code === '#' ? '×' : '·'
      } else {
        if (seal) seals++
        else urns++
        tile.className = seal ? 'seal' : 'urn'
        tile.title = seal ? 'Печать' : 'Урна'
        tile.innerHTML = '<img alt="" src="assets/sekhemas/' + (seal ? 'Seal' : 'Urn') + '_Relic.webp">'
      }
      grid.append(tile)
    }
    grid.setAttribute('aria-label', layouts[size].map(row => row.split('').map(c =>
      c === '#' ? 'закрыто' : c === '-' ? 'пусто' : c === c.toUpperCase() ? 'печать ' + c : 'урна ' + c).join(', ')).join('. '))
    function price(id, count, lots) {
      const cost = lots.slice(0,count).reduce((a,b) => a+b,0)
      document.getElementById(id+'-count').textContent = count
      document.getElementById(id+'-price').innerHTML = cost + ' <img src="assets/items/Chaos_Orb.webp" alt="хаосов">'
      return cost
    }
    const total = price('seal', seals, [4,6,6,6]) + price('urn', urns, [3,3,4,4,4])
    document.getElementById('sek-total').textContent = total + (total === 32 ? ' хаоса' : ' хаосов')
    document.querySelector('.sek-stats').innerHTML =
      '<span><b>' + Math.min(75,seals*19) + '%</b>сопротивление чести</span>' +
      '<span><b>+' + urns*15 + '%</b>реликвии с монстров</span>' +
      '<span><b>+' + (seals+urns)*15 + '%</b>максимум чести</span>'
  }
  for (const button of buttons) button.onclick = () => render(button.textContent)
  render('18')
})()
