// Three-column animated GitHub metrics panel with upward-rolling counters.
const fs = require('node:fs')
const path = require('node:path')
const { W, R, WHITE, MUTED, wrap, rec, txt, line, circle, group, title, rollingCounter, countArrow, corners } = require('./lib/svg.cjs')

const prIcon = () => line('M7 19V5M7 5L4 8M7 5L10 8M17 5V19M17 19L14 16M17 19L20 16M7 12H17', R, 1.8)
const mergeIcon = () => line('M7 5V13Q7 17 11 17H17M17 17L14 14M17 17L14 20M7 5L4 8M7 5L10 8', R, 1.8)
const commitIcon = () => line('M2 12H8.5M15.5 12H22', R, 1.8) + `<circle cx="12" cy="12" r="3.8" fill="none" stroke="${R}" stroke-width="1.8"/>`

module.exports = function generateMetrics(root, stats) {
  const H = 190, cycle = 16, duration = 1.6
  let defs = '', css = '', body = title(30, 40, 'metrics', 'git log  ·  pull requests') +
    corners(W, H, 12, 12, '#4d1a22') +
    line('M334 58V168M666 58V168', '#2a1c22', 1)
  const cols = [
    { id: 'pr', label: 'TOTAL PRs', value: stats.totalPullRequests, icon: prIcon(), delay: 0 },
    { id: 'merged', label: 'MERGED PRs', value: stats.mergedPullRequests, icon: mergeIcon(), delay: .2 },
    { id: 'commits', label: 'TOTAL COMMITS', value: stats.totalCommits, icon: commitIcon(), delay: .4 }
  ]
  cols.forEach((col, i) => {
    const cx = 166 + i * 334
    body += group(col.icon, `transform="translate(${cx - 12} 66)"`) +
      line(`M${cx - 96} 98H${cx + 96}`, '#2a1c22', 1)
    const counter = rollingCounter({
      id: 'm' + col.id, x: cx, y: 140, value: col.value,
      size: 44, fill: WHITE, weight: 700, anchor: 'middle',
      delay: col.delay, duration, cycle, lineHeight: 48, steps: 12, clipWidth: 220, label: col.label
    })
    defs += counter.defs; css += counter.css; body += counter.body
    const arrow = countArrow({ id: 'm' + col.id, x: cx + 74, y: 122, delay: col.delay, duration, cycle })
    css += arrow.css; body += arrow.body
    body += txt(cx, 168, col.label, 13, MUTED, 600, 'middle', ' letter-spacing="1.6"')
  })
  const svg = wrap(W, H, (defs ? `<defs>${defs}</defs>` : '') + body,
    `Total pull requests ${stats.totalPullRequests ?? 'unavailable'}, merged pull requests ${stats.mergedPullRequests ?? 'unavailable'}, commit contributions ${stats.totalCommits ?? 'unavailable'}`,
    css)
  fs.writeFileSync(path.join(root, 'assets/metrics.svg'), svg)
  return svg
}

if (require.main === module) {
  const stats=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../data/statistics.json'),'utf8'));module.exports(path.resolve(__dirname,'..'),stats)
}
