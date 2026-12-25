'use strict'

;(() => {
  const section = $('#loot-filter')
  const download = $('#loot-download')
  const copy = $('#loot-copy')
  const version = $('#loot-version')
  const status = $('#loot-status')
  const fileName = download.download
  const instant = new Intl.DateTimeFormat('ru-RU', {
    timeZone:'Asia/Almaty', day:'numeric', month:'long', hour:'2-digit', minute:'2-digit'
  })
  let current, filter, busy = false, checkAt = 0

  async function get(url) {
    const response = await fetch(url, {cache:'no-store', redirect:'error', signal:AbortSignal.timeout(20000)})
    if (!response.ok) throw new Error('Download failed')
    return response
  }

  async function verify(info) {
    const url = 'filters/' + fileName + '?v=' + info.sha256
    const bytes = await (await get(url)).arrayBuffer()
    const hash = await crypto.subtle.digest('SHA-256', bytes)
    const digest = Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2,'0')).join('')
    const text = new TextDecoder('utf-8', {fatal:true}).decode(bytes)
    if (bytes.byteLength !== info.bytes || digest !== info.sha256 ||
        !text.startsWith('# T15 Expedition') || !text.includes(`# poe.ninja ${info.updated_at} / ${info.checked} prices\n`)) {
      throw new Error('Invalid filter')
    }
    download.href = url
    filter = text
    current = info
    status.hidden = true
  }

  async function check() {
    if (busy || section.hidden || document.hidden || Date.now() < checkAt) return
    busy = true
    copy.disabled = true
    try {
      const info = await (await get('filters/latest.json?t=' + Math.floor(Date.now()/60000))).json()
      const time = Date.parse(info.updated_at)
      if (info.schema !== 1 || info.file !== fileName || !/^[0-9a-f]{64}$/.test(info.sha256) ||
          !Number.isInteger(info.bytes) || info.bytes < 100000 || info.bytes > 2000000 ||
          !Number.isFinite(time) || !Number.isInteger(info.checked) || !Number.isInteger(info.protected) ||
          info.checked < info.protected || info.protected < 1 || (current && time < Date.parse(current.updated_at))) {
        throw new Error('Invalid release')
      }
      if (current?.sha256 !== info.sha256) await verify(info)
      const stale = Date.now() - time > 26 * 3600000
      // Без свежих цен белых основ сборка оставляет их прошлые правила.
      const oldBases = info.bases_day < info.updated_at.slice(0, 10)
      download.hidden = false
      version.toggleAttribute('data-warning', stale || oldBases)
      version.textContent = instant.format(time) + ' по Алматы · Проверено ' +
        current.checked.toLocaleString('ru-RU') + ' позиций · Видны ' +
        current.protected.toLocaleString('ru-RU') + ', дешёвые скрыты' +
        (oldBases ? ' · Белые основы за ' + new Date(info.bases_day).toLocaleDateString('ru-RU',
          {timeZone:'UTC', day:'numeric', month:'long'}) : '') +
        (stale ? ' · Новая сборка задерживается' : '')
      copy.disabled = false
      checkAt = Date.now() + 5 * 60000
    } catch {
      status.hidden = true
      download.hidden = !current && location.protocol !== 'file:'
      version.toggleAttribute('data-warning', true)
      version.textContent = 'Не удалось проверить свежую сборку. Повторим проверку автоматически.'
      checkAt = Date.now() + 60000
    } finally {
      busy = false
    }
  }

  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(filter)
      status.textContent = 'Фильтр скопирован. Если ты автор, замени текст в редакторе, обнови номер версии и нажми «Отправить» с галочкой «Сверить текущую версию игры».'
      status.removeAttribute('data-warning')
      window.open($('#loot-follow').href, '_blank', 'noopener')
    } catch {
      status.textContent = 'Браузер запретил копирование. Разреши доступ к буферу обмена или скачай файл.'
      status.toggleAttribute('data-warning', true)
    }
    status.hidden = false
  }

  new MutationObserver(check).observe(section, {attributeFilter:['hidden']})
  document.addEventListener('visibilitychange', check)
  window.addEventListener('online', () => { checkAt = 0; check() })
  window.setInterval(check, 60000)
  check()
})()
