'use strict'

const masters = (() => {
  const rows = [...document.querySelectorAll('#doryani li')]
  const entries = rows.map(row => ({
    id:row.id, category:'Наука Дориани', name:row.querySelector('strong').textContent,
    text:row.querySelector('p').textContent
  }))

  // Порядок иконок в игре, по рядам слева направо. В ссылках сохранены номера ячеек.
  const icons = [3,1,2, 5,4,6, 8,9,7, 12,10,11]
  const grid = $('#doryani .master-grid')
  grid.innerHTML = icons.map((icon,i) => {
    const step = rows.findIndex(row => row.id === 'doryani-' + (i+1))
    const image = `<img src="assets/DoryaniKeystone${icon}.webp" alt="">`
    if (step < 0) return `<span>${image}</span>`
    const {id,name} = entries[step]
    return `<a href="#${id}" data-step="${step+1}" aria-label="${step+1}. ${name}">${image}</a>`
  }).join('')

  function show(target) {
    const selected = rows.includes(target)
    for (const row of rows) row.classList.toggle('picked',row === target)
    for (const link of grid.querySelectorAll('a')) link.classList.toggle('picked',link.hash === '#' + target.id)
    if (selected) target.scrollIntoView({block:'nearest'})
  }
  return {entries, show}
})()
