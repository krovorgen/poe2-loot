'use strict'

const masters = (() => {
  const root = $('#masters')
  const entries = []
  // Порядок иконок в игре, по рядам слева направо. В ссылках сохранены номера ячеек.
  const icons = {
    doryani: [3,1,2, 5,4,6, 8,9,7, 12,10,11],
    hilda:   [1,2,3, 5,4,6, 9,7,8, 11,12,10],
    jado:    [3,2,1, 5,6,4, 7,9,8, 12,10,11]
  }

  for (const board of root.querySelectorAll('.master-board')) {
    const key = board.id
    const asset = key[0].toUpperCase() + key.slice(1)
    const title = board.querySelector('h3').textContent
    const role = board.querySelector('.master-profile p').textContent
    const alias = board.dataset.master
    entries.push({id:key, alias:key, category:'Мастера Атласа', name:title, alias, text:[key, board.dataset.terms, role].join(' ')})
    const skills = [...board.querySelectorAll('li')].map(row => ({
      id:row.id, category:title, name:row.querySelector('strong').textContent,
      text:[key, alias, row.querySelector('p').textContent].join(' ')
    }))
    entries.push(...skills)

    const grid = board.querySelector('.master-grid')
    grid.setAttribute('role','group')
    grid.setAttribute('aria-label',title)
    grid.innerHTML = icons[key].map((icon,i) => {
      const step = skills.findIndex(skill => skill.id === key + '-' + (i+1))
      const image = `<img src="assets/${asset}Keystone${icon}.webp" alt="">`
      if (step < 0) return `<span>${image}</span>`
      const {id,name} = skills[step]
      return `<a href="#${id}" data-step="${step+1}" aria-label="${step+1}. ${name}">${image}</a>`
    }).join('')
  }

  function show(target) {
    for (const row of root.querySelectorAll('li')) row.classList.toggle('picked',row === target)
    for (const link of root.querySelectorAll('.master-grid a')) link.classList.toggle('picked',link.hash === '#' + target.id)
    const board = target.closest('.master-board') || root
    board.scrollIntoView({block:'start'})
    if (target !== board) target.scrollIntoView({block:'nearest'})
  }
  return {entries, show}
})()
