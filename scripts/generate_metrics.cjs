// Four-column animated GitHub metrics panel with upward-rolling counters and pulsing star icon.
const fs = require('node:fs')
const path = require('node:path')
const { W, R, WHITE, MUTED, wrap, rec, txt, line, circle, group, title, rollingCounter, countArrow, corners } = require('./lib/svg.cjs')

const prIcon = () => line('M7 19V5M7 5L4 8M7 5L10 8M17 5V19M17 19L14 16M17 19L20 16M7 12H17', R, 1.8)
const mergeIcon = () => line('M7 5V13Q7 17 11 17H17M17 17L14 14M17 17L14 20M7 5L4 8M7 5L10 8', R, 1.8)
const commitIcon = () => line('M2 12H8.5M15.5 12H22', R, 1.8) + `<circle cx="12" cy="12" r="3.8" fill="none" stroke="${R}" stroke-width="1.8"/>`
const starIcon = () => `<path d="M12 2L14.9 8.2L21.8 9.1L16.8 13.8L18.2 20.6L12 17.3L5.8 20.6L7.2 13.8L2.2 9.1L9.1 8.2Z" fill="none" stroke="${R}" stroke-width="1.7" stroke-linejoin="round"/>`

module.exports = function generateMetrics(root, stats) {
  const H = 190, cycle = 16, duration = 1.6
  let defs = '', css = '', body = title(30, 40, 'metrics', 'git log  ·  pull requests') +
    corners(W, H, 12, 12, '#4d1a22') +
    line('M250 58V168M500 58V168M750 58V168', '#2a1c22', 1)
  const cols = [
    { id: 'pr', label: 'TOTAL PRs', value: stats.totalPullRequests, icon: prIcon(), delay: 0 },
    { id: 'merged', label: 'MERGED PRs', value: stats.mergedPullRequests, icon: mergeIcon(), delay: .2 },
    { id: 'commits', label: 'TOTAL COMMITS', value: stats.totalCommits, icon: commitIcon(), delay: .4 },
    { id: 'stars', label: 'TOTAL STARS', value: stats.totalStars, icon: starIcon(), delay: .6 }
  ]
  css += '@keyframes starPulse{0%,100%{opacity:.75;filter:none}45%{opacity:1;filter:brightness(1.5) drop-shadow(0 0 5px #ff373d)}}' +
    '.starIcon{animation:starPulse 3.2s ease-in-out infinite}'
  cols.forEach((col, i) => {
    const cx = 125 + i * 250
    body += group(col.icon, `transform="translate(${cx - 12} 66)"${col.id === 'stars' ? ' class="starIcon"' : ''}`) +
      line(`M${cx - 92} 98H${cx + 92}`, '#2a1c22', 1)
    const counter = rollingCounter({
      id: 'm' + col.id, x: cx, y: 140, value: col.value,
      size: 44, fill: WHITE, weight: 700, anchor: 'middle',
      delay: col.delay, duration, cycle, lineHeight: 48, steps: 12, clipWidth: 200, label: col.label
    })
    defs += counter.defs; css += counter.css; body += counter.body
    const arrow = countArrow({ id: 'm' + col.id, x: cx + 68, y: 122, delay: col.delay, duration, cycle })
    css += arrow.css; body += arrow.body
    body += txt(cx, 168, col.label, 12, MUTED, 600, 'middle', ' letter-spacing="1.3"')
  })
  let svg = wrap(W, H, (defs ? `<defs>${defs}</defs>` : '') + body,
    `Total pull requests ${stats.totalPullRequests ?? 'unavailable'}, merged pull requests ${stats.mergedPullRequests ?? 'unavailable'}, total commits ${stats.totalCommits ?? 'unavailable'}, total stars ${stats.totalStars ?? 'unavailable'}`,
    css)
  // Static final-value fallback for renderers without CSS animation support.
  svg = svg.replace('@media(prefers-reduced-motion:no-preference){.rollMask{display:inline}.animOnly{display:inline}}',
    '@media(prefers-reduced-motion:no-preference){.rollMask{display:inline!important}.animOnly{display:inline}.staticFinal{display:none!important}}')
    .replaceAll('class="staticFinal" style="display:none"', 'class="staticFinal"')
    .replaceAll('<g class="rollMask" clip-path=', '<g class="rollMask" style="display:none" clip-path=')
  fs.writeFileSync(path.join(root, 'assets/metrics.svg'), svg)
  return svg
}
