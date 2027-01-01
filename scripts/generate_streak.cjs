// Enhanced contribution streak panel: exact calendar + animated cells, heartbeat indicator and rolling counters.
const fs = require('node:fs')
const path = require('node:path')
const { W, R, WHITE, MUTED, wrap, rec, txt, line, title, rollingCounter, pulseDot, ENTRANCE, rise } = require('./lib/svg.cjs')

module.exports = function generateStreak(root, stats) {
  const H = 276, cycle = 18
  const end = new Date((stats.asOf || stats.calendarEnd) + 'T00:00:00Z')
  const day = 86400000
  const start = new Date(stats.calendarStart + 'T00:00:00Z')
  const iso = (ms) => new Date(ms).toISOString().slice(0, 10)
  const mo = (ms) => new Date(ms).toLocaleString('en-US', { timeZone: 'UTC', month: 'short' })
  const days = stats.days || {}
  let defs = '', css = ENTRANCE, body = title(30, 43, 'streak', 'git shortlog  ·  ' + iso(+start) + ' — ' + iso(+end))
  const recent = +end - 14 * day
  let cellIndex = 0
  for (let ms = +start; ms <= +end; ms += day) {
    const d = iso(ms), v = Number(days[d] || 0)
    const i = Math.round((ms - +start) / day)
    const x = 90 + Math.floor(i / 7) * 32, y = 95 + i % 7 * 22
    if (i === 0 || (i % 7 === 0 && mo(ms) !== mo(ms - 7 * day))) body += txt(x, 80, mo(ms), 14, MUTED)
    const col = v > 20 ? '#ff6262' : v >= 10 ? '#ff313a' : v >= 4 ? '#cf1521' : v ? '#8a121d' : '#271115'
    const delay = (.12 + i * .033).toFixed(3)
    if (v > 0) {
      css += `@keyframes cIn${cellIndex}{from{opacity:.1;transform:scale(.85)}to{opacity:1;transform:none}}` +
        `.cIn${cellIndex}{animation:cIn${cellIndex} .4s ${delay}s ease-out backwards}` +
        `@keyframes cHi${cellIndex}{0%,100%{filter:none}3%{filter:brightness(1.5) drop-shadow(0 0 4px #ff373d)}}` +
        `.cHi${cellIndex}{animation:cHi${cellIndex} 20s ${(4.8 + i * .06).toFixed(2)}s ease-in-out infinite}`
      const recentPulse = ms >= recent ? ` cRecent${cellIndex}` : ''
      if (recentPulse) css += `@keyframes cRec${cellIndex}{0%,100%{filter:none}50%{filter:brightness(1.3)}}.cRec${cellIndex}{animation:cRec${cellIndex} 3.4s ${(i % 5) * .35}s ease-in-out infinite}`
      body += `<g class="cIn${cellIndex} cHi${cellIndex}${recentPulse}">${rec(x, y, 19, 19, col, 3)}</g>`
    } else {
      body += rise(rec(x, y, 19, 19, col, 3), .12 + i * .01)
    }
    cellIndex++
  }
  ;['Mon', 'Wed', 'Fri'].forEach((v, i) => body += txt(31, 132 + 44 * i, v, 15, MUTED))
  body += line('M704 70V244', '#2a1c22', 1)

  const rows = [
    { id: 'cur', value: stats.currentStreak, label: 'current streak', active: Number(stats.currentStreak) > 0 },
    { id: 'best', value: stats.longestStreak, label: 'longest streak' },
    { id: 'total', value: stats.totalContributions, label: 'contributions' },
    { id: 'active', value: stats.activeDays, label: 'active days' }
  ]
  rows.forEach((row, i) => {
    const y = 96 + i * 48
    if (row.active) {
      const dot = pulseDot({ id: 'stBeat', x: 945, y: y - 8, r: 4.5, cycle: 2.2 })
      css += dot.css; body += dot.body
    }
    const c = rollingCounter({
      id: 's' + row.id, x: 723, y, value: row.value,
      size: 26, fill: i === 0 ? R : WHITE, weight: 700, anchor: 'start',
      delay: .3 + i * .2, duration: 1.4, cycle, lineHeight: 30, steps: 9,
      clipWidth: 170, label: row.label
    })
    defs += c.defs; css += c.css
    if (row.id === 'best') {
      css += '@keyframes bestOutline{0%,100%{opacity:.18}12%{opacity:.85}20%,100%{opacity:.18}}' +
        '.bestOutline{animation:bestOutline 16s 1.9s ease-in-out infinite}'
      body += `<rect x="716" y="${y - 25}" width="108" height="34" rx="4" fill="none" stroke="${R}" stroke-width="1" class="bestOutline animOnly"/>`
    }
    body += c.body + txt(723, y + 20, row.label, 14, MUTED)
  })

  const svg = wrap(W, H, `<defs>${defs}</defs>` + body,
    `Lifetime ${stats.totalContributions ?? 0} contributions over ${stats.activeDays ?? 0} active days. Current streak ${stats.currentStreak ?? 0} days, longest streak ${stats.longestStreak ?? 0} days. Recent calendar ${iso(+start)} to ${iso(+end)}.`,
    css)
  fs.writeFileSync(path.join(root, 'assets/streak.svg'), svg)
  return svg
}

if (require.main === module) {
  const stats=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../data/statistics.json'),'utf8'));module.exports(path.resolve(__dirname,'..'),stats)
}
