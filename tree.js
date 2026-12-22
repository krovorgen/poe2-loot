'use strict'

function sequence(first, last) {
  return Array.from({length:last-first+1}, (_,i) => first+i)
}

// Номера шагов меняются, а ссылки и отметки остаются у прежних умений.
function farmRoute(rows, order) {
  const steps = [0,...order]
  const position = new Map(steps.map((key, i) => [key, i]))
  return steps.map(key => {
    const [skill,x,y,from,...text] = rows[key]
    const links = from.map(n => position.get(n))
    return Object.assign([skill,x,y,links,...text], {key:String(key)})
  })
}

// В каждом дереве индекс строки совпадает с номером шага. Ноль — старт.
// Первая связь ведёт по маршруту, остальные нужны только для ориентира.
function treeDiagram(id, title, rows) {
  const main = id === 'atlas'
  const greedParent = id === 'atlas-genesis' ? rows.findIndex(([skill]) => skill === 61017) : -1
  const points = rows.map(([,x,y]) => [x,y])
  if (greedParent > 0) points.push([-66,-1446])
  const width = main ? 446 : id === 'atlas-belts' ? 280 : 436
  const height = main ? 558 : 420
  const radius = i => i ? 15 : 22
  const coords = points.map(() => [])
  for (const [axis,span] of [width,height].entries()) {
    const values = points.map(p => p[axis])
    const min = Math.min(...values)
    const scale = span / (Math.max(...values) - min)
    values.forEach((v,i) => coords[i][axis] = (v-min)*scale)
  }

  // Оставляем просветы между лучами старта и под связями залов загадок.
  if (main) {
    rows.forEach(({key},i) => {
      if ([4,46].includes(+key)) coords[i][1] += 12
      if ([1,70].includes(+key)) coords[i][1] -= 7
      if ([60,67,59,66].includes(+key)) coords[i][1] += 11
    })
  }
  // Сохраняем зазор у правой ветки при перестановке шагов.
  if (id === 'atlas-ritual') {
    const index = rows.findIndex(([skill]) => skill === 18492)
    coords[index][0] -= 8
    coords[index][1] -= 8
  }
  // Раздвигаем только близкие пары, чтобы двузначные номера не сливались.
  for (let pass=0; pass<6; pass++) {
    for (let i=1; i<rows.length; i++) {
      const a = coords[i]
      for (let j=0; j<i; j++) {
        const b = coords[j]
        const dx = a[0]-b[0], dy = a[1]-b[1]
        const d = Math.hypot(dx,dy)
        const gap = radius(i)+radius(j)+11
        if (d >= gap || !d) continue
        const shift = (gap-d) / (2*d)
        a[0] += dx*shift
        a[1] += dy*shift
        b[0] -= dx*shift
        b[1] -= dy*shift
      }
    }
  }

  const guides = [], edges = [], dots = []
  function connect(a,b,active) {
    const [x,y] = coords[a], [u,v] = coords[b]
    if (!active) {
      guides.push(`<path class="guide-edge" d="M${x} ${y}L${u} ${v}"/>`)
      return
    }
    const angle = Math.atan2(v-y,u-x)*180/Math.PI
    const end = Math.hypot(u-x,v-y)-radius(b)-2
    const arrow = end-radius(a) >= 8 ? `M${end-5} -3.5l5 3.5 -5 3.5` : ''
    edges.push(`<path class="route-edge" data-to="${b}" d="M0 0H${end}${arrow}" transform="translate(${x} ${y}) rotate(${angle})"/>`)
  }
  for (const [i,[x,y]] of coords.entries()) {
    const at = `transform="translate(${x} ${y})"`
    if (i === rows.length) {
      connect(greedParent,i,false)
      dots.push(`<g class="avoid" ${at}><title>Пропусти «Разросшуюся жадность»</title>
          <circle r="13"/><path d="M-5 -5L5 5M5 -5L-5 5"/></g>`)
      continue
    }
    const [,,,from,name,effect] = rows[i]
    from.forEach((source,j) => connect(source,i,j===0))
    const attrs = i
      ? `class="pick" data-step="${i}" role="checkbox" tabindex="0" aria-label="${i}. ${name}"`
      : 'class="origin"'
    dots.push(`<g ${at} ${attrs}>
      <title>${i ? i + '. ' + name + ' — ' + effect : 'Старт'}</title>
      ${i ? '<circle class="hit" r="20"/>' : ''}<circle r="${radius(i)}"/><text dy=".34em" text-anchor="middle">${i || 'Старт'}</text>
    </g>`)
  }
  const [x,y] = [0,1].map(axis => coords.map(c => c[axis]))
  const left = Math.min(...x)-25, top = Math.min(...y)-25
  const box = [left,top,Math.max(...x)-left+25,Math.max(...y)-top+25]
  return `<svg class="route-map" id="${main ? 'tree' : id + '-map'}" viewBox="${box.join(' ')}"
      role="group" aria-label="${title}. Порядок прокачки от старта до узла ${rows.length-1}">
    ${guides.join('')}${edges.join('')}${dots.join('')}</svg>`
}

// В игре умение ищут по названию, вариант выбирают по номеру.
function bindChoiceCopy(root) {
  root.addEventListener('click', async e => {
    const button = e.target.closest('[data-copy-choice]')
    if (!button) return
    const name = button.closest('li,.farm-choice').querySelector('b')
    button.dataset.caption ??= button.textContent
    try {
      await navigator.clipboard.writeText(name.textContent)
      button.textContent = 'Скопировано'
    } catch {
      window.getSelection().selectAllChildren(name)
      button.textContent = 'Скопируй вручную'
    }
    setTimeout(() => { button.textContent = button.dataset.caption }, 1800)
  })
}

function drawTree(root, {id,title,heading,rows,focus,genesis=false,progressKeys={}}) {
  const main = id === 'atlas'
  const total = rows.length-1
  const skills = rows.slice(1).map(r => r[0])
  const source = i => rows[i][3][0] ? 'От узла ' + rows[i][3][0] : 'От старта'
  const list = rows.slice(1).map(([skill,,,from,name,hint],index) => {
    const i = index+1
    const via = !index || from[0] !== index ? `<span class="via">${source(i)} → ${i}</span>` : ''
    const image = passiveIcons.get(skill)
    const badge = image ? `<img class="passive-icon" src="assets/passives/${image}.webp" alt="">` : ''
    const copy = `<button type="button" data-copy-choice aria-label="Копировать название · ${name}">Копировать название</button>`
    const variants = (atlasChoices[skill] || []).map(([number,text,mode],n) => `
        <strong>${mode ? mode + ' · ' : ''}Вариант №${number}</strong>${n ? '' : copy}
        <span>${text}</span>`).join('')
    const choices = variants && `<div class="atlas-choice">${variants}</div>`
    return `<li><label data-step="${i}"><span class="number">${i}</span>${badge}
      <span>${via}<b>${name}</b><small>${hint}</small></span>
      <input type="checkbox" aria-label="${i}. ${name}" value="${i}"></label>${choices}</li>`
  })
  root.innerHTML = `<div class="atlas-top">
      <h2>${heading || (main ? title : 'Порядок прокачки')}</h2>
      <span class="tree-progress" aria-label="Отмечено узлов" id="${main ? 'progress' : id + '-progress'}" role="status"></span>
      <button class="expand-tree" type="button" aria-haspopup="dialog">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/></svg>Развернуть
      </button>
    </div>
    <div class="atlas-grid">
      <div class="chart">
        ${treeDiagram(id,title,rows)}
        <div class="tree-tip"></div>
      </div>
      <div class="node-panel">
        <div class="tree-legend"><span>Следующий</span><span>Впереди</span><span>Взято</span></div>
        <ol class="branch-list" ${main ? 'id="path"' : ''} aria-label="Пассивные умения по порядку">${list.join('')}</ol>
      </div>
    </div>
    <div class="atlas-foot">
      <button class="clear-tree" type="button" hidden>Снять отметки</button>
      ${rows.some(([skill]) => atlasChoices[skill]) ? '<span>Номера вариантов по PoE2DB · 1.0</span>' : ''}
      <a ${main ? 'id="atlas-external"' : ''} href="${mechanics.treeLink(skills,genesis)}" target="_blank" rel="noopener">Узлы 1–${total} на PoE2DB ${icon('out')}</a>
    </div>`

  const chart = root.querySelector('.chart')
  const map = chart.querySelector('svg')
  const tip = chart.querySelector('.tree-tip')
  const path = root.querySelector('.branch-list')
  const status = root.querySelector('.tree-progress')
  const clear = root.querySelector('.clear-tree')
  const stored = read(id)
  const steps = [...path.querySelectorAll('label')].map(label => {
    const box = label.querySelector('input')
    const dot = map.querySelector(`[data-step="${box.value}"]`)
    const edge = map.querySelector(`[data-to="${box.value}"]`)
    box.checked = stored.has(storageKey(box))
    return {label,box,dot,edge}
  })
  let next, highlighted
  let linked = steps[focus-1] ? focus : 0

  function storageKey(box) {
    return progressKeys[box.value] || rows[box.value].key || box.value
  }

  function highlight(n) {
    if (highlighted === n) return
    highlighted = n
    for (const {dot,label,edge} of steps) {
      const lit = Number(dot.dataset.step) === n
      for (const el of [dot,label,edge]) el.classList.toggle('lit',lit)
    }
    const i = n || next
    if (!i) {
      tip.innerHTML = '<strong>Весь маршрут отмечен</strong>'
      return
    }
    const taken = steps[i-1].box.checked
    const caption = taken ? 'Взято' : i === next ? 'Дальше' : 'На схеме'
    tip.classList.toggle('taken',taken)
    tip.classList.toggle('upcoming',i===next)
    tip.innerHTML = `<span class="number">${i}</span><div><small>${caption} · ${source(i)} → ${i}</small><strong>${rows[i][4]}</strong></div>`
  }

  // Двигаем только список справа. Страница и схема остаются на месте.
  function reveal(i) {
    if (!i) return
    const row = steps[i-1].label.parentElement.getBoundingClientRect()
    const frame = path.getBoundingClientRect()
    if (row.top < frame.top || row.bottom > frame.bottom) {
      path.scrollTop += row.top - frame.top - frame.height*.24
    }
  }
  function refresh(follow = true) {
    let count = 0
    next = 0
    for (const {box,label,dot,edge} of steps) {
      const n = Number(box.value)
      if (box.checked) count++
      else if (!next) next = n
      dot.setAttribute('aria-checked',box.checked)
      for (const el of [dot,label,edge]) {
        el.classList.toggle('taken',box.checked)
        el.classList.toggle('upcoming',n===next)
      }
    }
    status.textContent = count + ' из ' + total
    clear.hidden = !count
    highlighted = undefined
    highlight(linked)
    if (follow) reveal(linked || next)
  }
  clear.onclick = () => {
    if (!confirm('Снять все отметки на открытой схеме «' + (heading || title) + '» в этом браузере? В игре очки останутся на месте.')) return
    for (const {box} of steps) {
      box.checked = false
      stored.delete(storageKey(box))
    }
    save(id,stored)
    linked = 0
    path.scrollTop = 0
    refresh()
    root.querySelector('.atlas-top').scrollIntoView({block:'start'})
  }
  bindChoiceCopy(path)
  path.onchange = e => {
    const box = e.target
    const key = storageKey(box)
    if (box.checked) stored.add(key)
    else stored.delete(key)
    save(id,stored)
    linked = 0
    refresh(Number(box.value) === next)
  }
  for (const {dot,box,label} of steps) {
    const n = Number(box.value)
    const inspect = () => {
      highlight(n)
      reveal(n)
    }
    for (const el of [label,dot]) {
      // Смена дерева под неподвижным курсором не должна сбивать подсказку.
      el.onpointermove = e => {
        if (e.pointerType === 'touch' || highlighted === n) return
        if (el === dot) inspect()
        else highlight(n)
      }
      el.onpointerleave = () => highlight(linked)
      el.onfocusin = () => el === dot ? inspect() : highlight(n)
      el.onfocusout = () => highlight(linked)
    }
    dot.onclick = () => box.click()
    dot.onkeydown = e => {
      if (e.key !== 'Enter' && e.key !== ' ') return
      e.preventDefault()
      if (!e.repeat) box.click()
    }
  }
  refresh()

  const expand = root.querySelector('.expand-tree')
  expand.onclick = () => {
    const modal = document.createElement('dialog')
    modal.className = 'tree-dialog'
    modal.setAttribute('aria-label',title)
    modal.innerHTML = `<div class="tree-bar"><strong>${title}</strong><button type="button" autofocus>Свернуть ${icon('close')}</button></div>`
    const frame = chart.parentElement
    root.append(modal)
    modal.append(chart)
    modal.querySelector('button').onclick = () => modal.close()
    modal.onclose = () => {
      frame.prepend(chart)
      modal.remove()
      highlight(linked)
    }
    modal.showModal()
  }
}
