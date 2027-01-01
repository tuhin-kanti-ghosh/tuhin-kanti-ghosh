// Static technology stack panel — exact original layout, ordering, icons and typography.
// No CSS transform animations on positioned groups; every icon stays in its slot in all renderers.
const fs = require('node:fs')
const path = require('node:path')
const { W, WHITE, wrap, txt, title, group } = require('./lib/svg.cjs')
const { ICONS } = require('./lib/icons.cjs')

module.exports = function generateStack(root, data) {
  const tools = (data.tools || []).filter((name) => ICONS[name])
  let body = title(30, 42, 'stack', 'ls ~/stack | wc -l    ' + tools.length)
  tools.forEach((name, i) => {
    const x = 84 + 119 * (i % 8), y = 75 + 105 * Math.floor(i / 8)
    body += group(group(ICONS[name], 'transform="translate(-20 0)"') +
      txt(20, 66, name, name.length > 10 ? 13 : 15, WHITE, 500, 'middle'),
    `transform="translate(${x} ${y})"`)
  })
  const svg = wrap(W, 280, body, 'Tools and technologies: ' + tools.join(', '))
  fs.writeFileSync(path.join(root, 'assets/stack.svg'), svg)
  return svg
}

if (require.main === module) {
  const stack = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../data/stack.json'), 'utf8'))
  module.exports(path.resolve(__dirname, '..'), stack)
}
