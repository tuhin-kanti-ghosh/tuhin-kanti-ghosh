// Dedicated animated portfolio CTA — dark technical panel, red light sweep, arrow and status indicator.
const fs = require('node:fs')
const path = require('node:path')
const { R, WHITE, MUTED, DARK, wrap, rec, txt, line, circle, group, corners } = require('./lib/svg.cjs')

module.exports = function generatePortfolio(root) {
  const W = 1000, H = 122
  const bx = 190, by = 20, bw = 620, bh = 66
  const css = [
    '@keyframes pTrace{to{stroke-dashoffset:-1420}}',
    '.pTrace{animation:pTrace 4s linear infinite}',
    '@keyframes pGlow{0%,100%{opacity:.16}50%{opacity:.56}}',
    '.pGlow{animation:pGlow 3.6s ease-in-out infinite}',
    '@keyframes pArrow{0%,100%{transform:translateX(0)}50%{transform:translateX(5px)}}',
    '.pArrow{animation:pArrow 1.8s ease-in-out infinite}',
    '@keyframes pScan{0%{opacity:0;transform:translateY(0)}12%{opacity:.55}70%{opacity:.35}85%,100%{opacity:0;transform:translateY(60px)}}',
    '.pScan{animation:pScan 4.2s ease-in-out infinite}',
    '@keyframes pDot{0%,100%{opacity:1;filter:brightness(1)}50%{opacity:.62;filter:brightness(1.7)}}',
    '.pDot{animation:pDot 3.6s ease-in-out infinite}'
  ].join('')
  const globe = group(
    circle(0, 0, 12, 'none', `stroke="${R}" stroke-width="1.5"`) +
    `<ellipse cx="0" cy="0" rx="5.5" ry="12" fill="none" stroke="${R}" stroke-width="1.2"/>` +
    line('M-12 0H12M-10 -6H10M-10 6H10', R, 1.1),
    'transform="translate(236 53)"'
  )
  const arrow = group(line('M0 0H17M12 -5L17 0L12 5', R, 2), 'transform="translate(724 53)" class="pArrow"')
  const dot = circle(786, 53, 4.2, R, 'class="pDot"')
  const body = corners(W, H, 10, 12, '#4d1a22') +
    group(rec(bx + 6, by + 8, bw - 12, bh - 16, R, 6, ' opacity=".08"'), 'class="pGlow"') +
    rec(bx, by, bw, bh, '#10080b', 4) +
    `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="4" fill="none" stroke="#5b1e25" stroke-width="1.2"/>` +
    `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="4" fill="none" stroke="${R}" stroke-width="1.7" stroke-dasharray="96 1324" class="pTrace"/>` +
    line(`M${bx + 6} ${by + 14}V${by + 6}H${bx + 14}M${bx + bw - 14} ${by + 6}H${bx + bw - 6}V${by + 14}` +
      `M${bx + 6} ${by + bh - 14}V${by + bh - 6}H${bx + 14}M${bx + bw - 14} ${by + bh - 6}H${bx + bw - 6}V${by + bh - 14}`, R, 1.5) +
    `<g clip-path="url(#portfolioClip)"><rect x="${bx + 2}" y="${by + 1}" width="${bw - 4}" height="1.6" fill="${R}" opacity=".5" class="pScan"/></g>` +
    `<defs><clipPath id="portfolioClip">${rec(bx + 2, by + 1, bw - 4, bh - 2, '#fff')}</clipPath></defs>` +
    globe + txt(272, 59, 'EXPLORE MY PORTFOLIO', 22, WHITE, 700, 'start', ' letter-spacing="2.2"') +
    arrow + dot + txt(500, 106, 'tuhin-kanti-ghosh.github.io', 12, MUTED, 400, 'middle', ' letter-spacing="1.4"')
  const svg = wrap(W, H, body, 'Explore my portfolio — https://tuhin-kanti-ghosh.github.io/', css)
  fs.writeFileSync(path.join(root, 'assets/portfolio.svg'), svg)
  return svg
}

if (require.main === module) {
  const profile=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../data/profile.json'),'utf8'));module.exports(path.resolve(__dirname,'..'),profile)
}
