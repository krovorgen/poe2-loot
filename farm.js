'use strict'

;(() => {
  const kit = [...document.querySelectorAll('#launch input')]
  function showKit() {
    const count = kit.filter(input => input.checked).length
    $('#kit-count').textContent = count === kit.length ? 'Комплект собран' : 'Собрано ' + count + ' из ' + kit.length
  }
  $('#launch').addEventListener('change', showKit)
  showKit()

  const note = $('#tablet-note')
  const rareNote = note.innerHTML
  const controls = document.querySelectorAll('#tablets .switcher button')
  function setRarity(value) {
    const rare = value === 'rare'
    controls.forEach(b => b.setAttribute('aria-pressed', b.value === value))
    for (const row of document.querySelectorAll('.bone-mod')) row.hidden = !rare
    $('.tablet-set').classList.toggle('magic', !rare)
    note.innerHTML = rare ? rareNote : 'У синей плитки только один суффикс. Бери две с наградами и одну с дополнительной Бездной. Можно запускать все три без улучшения до редких.'
  }
  controls.forEach(b => b.onclick = () => setRarity(b.value))
})()
