'use strict'

const $ = sel => document.querySelector(sel)
const icon = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`

function read(key) {
  try {
    const values = JSON.parse(localStorage.getItem('loot.v1.' + key))
    if (Array.isArray(values)) return new Set(values)
  } catch {}
  return new Set()
}

function save(key, values) {
  try { localStorage.setItem('loot.v1.' + key, JSON.stringify([...values])) }
  catch { $('#storage-error').hidden = false }
}
