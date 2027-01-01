// Regenerates stack.svg with staggered per-icon entrances, periodic highlights and tech-specific idle motion.
const fs = require('node:fs')
const path = require('node:path')
const { W, WHITE, wrap, txt, title, group, ENTRANCE } = require('./lib/svg.cjs')
const { ICONS, idleCss } = require('./lib/icons.cjs')

module.exports = function generateStack(root, data) {
  const tools = (data.tools || []).filter((name) => ICONS[name])
  let css = ENTRANCE +
    '@keyframes sEnter{0%{opacity:0;transform:translateY(12px) scale(.75);filter:none}' +
    '72%{opacity:1;filter:brightness(1.55) drop-shadow(0 0 6px #ff373d)}' +
    '100%{opacity:1;transform:translateY(0) scale(1);filter:none}}' +
    '@keyframes sIdle{0%,100%{filter:none}3%{filter:brightness(1.32) drop-shadow(0 0 5px #ff373d)}9%,100%{filter:none}}' +
    idleCss() + '.ico{transform-box:fill-box;transform-origin:center}'
  let body = title(30, 42, 'stack', 'ls ~/stack | wc -l    ' + tools.length)
  tools.forEach((name, i) => {
    const x = 84 + 119 * (i % 8), y = 75 + 105 * Math.floor(i / 2 / 4)
    const enterDelay = (0.16 + i * 0.11).toFixed(2)
    const idleDelay = (2.6 + i * 0.14).toFixed(2)
    css += `.sIn${i}{animation:sEnter .62s ${enterDelay}s cubic-bezier(.16,.84,.24,1) backwards}` +
      `.sHi${i}{animation:sIdle 13s ${idleDelay}s ease-in-out infinite}`
    body += group(group(ICONS[name], 'transform="translate(-20 0)"') +
      txt(20, 66, name, name.length > 10 ? 13 : 15, WHITE, 500, 'middle'),
    `transform="translate(${x} ${y})" class="ico sIn${i} sHi${i}"`)
  })
  const svg = wrap(W, 280, body, 'Tools and technologies: ' + tools.join(', '), css)
  fs.writeFileSync(path.join(root, 'assets/stack.svg'), svg)
  return svg
}

if (require.main === module) {
  const stack=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../data/stack.json'),'utf8'));module.exports(path.resolve(__dirname,'..'),stack)
}
