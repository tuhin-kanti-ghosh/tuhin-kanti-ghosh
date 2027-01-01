// Enhanced monthly contribution graph and language distribution — original layout, animated drawing and counters.
const fs = require('node:fs')
const path = require('node:path')
const { W, R, WHITE, MUTED, wrap, rec, txt, line, title, rollingCounter, ENTRANCE, rise } = require('./lib/svg.cjs')

module.exports = function generateStats(root, stats) {
  const months = stats.months || []
  const languages = stats.languages || {}
  const cycle = 16, duration = 1.6
  let defs = '', css = ENTRANCE, body = ''
  let grid = title(30, 42, 'stats', 'contributions by month') +
    title(525, 42, 'languages', 'primary language per repo') +
    rec(490, 26, 1, 231, '#2a1c22') +
    line('M38 222H452', '#3a252c', 1, ' class="statsAxis"') +
    line('M38 92H452M38 157H452', '#24171c', 1, ' class="statsAxis"')
  css += '@keyframes axisIn{from{opacity:0}to{opacity:1}}.statsAxis{animation:axisIn .6s .1s ease-out backwards}'
  body += grid

  const high = Math.max(1, ...months.map((m) => Number(m.count) || 0))
  months.forEach((m, i) => {
    const count = Math.max(0, Number(m.count) || 0)
    const x = months.length > 1 ? 38 + Math.round(352 * i / (months.length - 1)) : 214
    const h = Math.max(2, Math.round(130 * count / high))
    const barDelay = (.28 + i * .16).toFixed(2)
    css += `@keyframes barG${i}{from{transform:scaleY(.02)}to{transform:scaleY(1)}}` +
      `.barG${i}{transform-origin:0 222px;animation:barG${i} .75s ${barDelay}s cubic-bezier(.2,.8,.2,1) backwards}` +
      `@keyframes dotG${i}{0%,100%{opacity:.55;filter:none}8%{opacity:1;filter:drop-shadow(0 0 5px #ff373d)}}` +
      `.dotG${i}{animation:dotG${i} 13s ${(2.2 + i * .25).toFixed(2)}s ease-in-out infinite}`
    body += `<g class="barG${i}">${rec(x, 222 - h, 53, h, 'url(#statsBarGrad)', 2)}</g>` +
      rec(x + 24, 222 - h - 2, 5, 3, R, 1, ` class="dotG${i}"`)
    const num = rollingCounter({
      id: 'st' + i, x: x + 26, y: 211 - h, value: count,
      size: 18, fill: WHITE, weight: 700, anchor: 'middle',
      delay: .45 + i * .18, duration: 1.1, cycle, lineHeight: 20, steps: 7,
      clipWidth: 60, label: m.month + ' contributions'
    })
    defs += num.defs; css += num.css; body += num.body
    body += rise(txt(x + 26, 250, m.month, 16, MUTED, 400, 'middle'), .2 + i * .12)
  })

  const colors = ['#ff3741', '#be1b27', '#f39496', '#8b354a', '#69525d']
  let squares = 0
  Object.entries(languages).forEach(([name, v], i) => {
    const c = colors[i % colors.length]
    css += `@keyframes langG${i}{0%,100%{filter:none}5%{filter:brightness(1.4) drop-shadow(0 0 4px #ff373d)}}` +
      `.langG${i}{animation:langG${i} 14s ${(2.4 + i * .35).toFixed(2)}s ease-in-out infinite}`
    body += `<g class="langG${i}">${rec(774, 81 + i * 34, 13, 13, c, 2) + txt(800, 93 + i * 34, name, 16)}</g>`
    const num = rollingCounter({
      id: 'lg' + i, x: 955, y: 93 + i * 34, value: v,
      size: 16, fill: WHITE, weight: 700, anchor: 'end',
      delay: .55 + i * .15, duration: 1.05, cycle, lineHeight: 18, steps: 6,
      clipWidth: 44, label: name + ' repositories'
    })
    defs += num.defs; css += num.css
    for (let n = 0; n < Number(v || 0); n++) {
      const j = squares++
      css += `.sq${j}{animation:sqIn .42s ${(.12 + .055 * j).toFixed(2)}s ease-out backwards}` +
        `@keyframes sqGlow${j}{0%,100%{filter:none}4%{filter:brightness(1.5) drop-shadow(0 0 4px #ff373d)}}` +
        `.sqg${j}{animation:sqGlow${j} 14s ${(2.5 + .12 * j).toFixed(2)}s ease-in-out infinite}`
      body += `<g class="sq${j} sqg${j}">${rec(533 + j % 5 * 42, 75 + Math.floor(j / 5) * 42, 37, 37, c, 4)}</g>`
    }
    body += num.body
  })
  css += '@keyframes sqIn{from{opacity:0;transform:translateY(8px) scale(.9)}to{opacity:1;transform:none}}'
  defs += `<linearGradient id="statsBarGrad" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ff464b"/><stop offset="1" stop-color="#90121a"/></linearGradient>`
  const svg = wrap(W, 282, `<defs>${defs}</defs>` + body,
    'Monthly contributions and primary languages across ' + squares + ' labeled repos', css)
  fs.writeFileSync(path.join(root, 'assets/stats.svg'), svg)
  return svg
}

if (require.main === module) {
  const stats=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../data/statistics.json'),'utf8'));module.exports(path.resolve(__dirname,'..'),stats)
}
