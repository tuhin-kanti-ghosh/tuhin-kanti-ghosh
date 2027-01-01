// Exact 16 technology icons from the finalized profile design, with animation hooks added.
// Sub-element geometry is unchanged; classes only drive subtle idle motion.
const { rec, txt, p, line, circle, group } = require('./svg.cjs')

const R = '#ff373d'
const WHITE = '#f5eeef'
const DARK = '#09070a'
const sp = (s) => s ? ' ' + String(s).trim() : ''
const pth = (d, c, attr = '') => `<path d="${d}" fill="${c}"${sp(attr)}/>`
const ln = (d, c, w = 2, attr = '') => pth(d, 'none', `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${sp(attr)}`)
const circ = (x, y, r, c, attr = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${sp(attr)}/>`
const rot = (s, a) => group(s, `transform="rotate(${a} 20 20)"`)
const word = (s, size, fill, y = 26) => txt(20, y, s, size, fill, 800, 'middle')

const py = (color, cls) => pth('M9 20V10Q9 2 19 2H23Q30 2 30 9V16Q30 20 25 20H15Q9 20 9 27V30Q2 30 2 21V18Q2 12 8 12H21V10H9Z', color, `class="${cls}"`) + circ(15, 6.5, 1.5, DARK)

const ICONS = {
  Rust: `<g class="rust-gear">${Array.from({ length: 16 }, (_, i) => rot(rec(18, 0, 4, 5, '#f1e5dd', .8), 22.5 * i)).join('')}</g>` +
    circ(20, 20, 17, '#f1e5dd') + circ(20, 20, 14, DARK) + word('R', 28, '#f1e5dd', 29),
  Go: group(ln('M0 14h9M3 18h6M5 22h2', '#1ec7ef', 2), 'class="go-lines"') +
    group(word('GO', 25, '#1ec7ef', 28), 'transform="translate(8) skewX(-10)"'),
  Python: py('#4d9cd0', 'py-top') + group(py('#ffcf4b', 'py-bottom'), 'transform="rotate(180 20 20)"'),
  TypeScript: rec(3, 3, 34, 34, '#3178c6', 2) + txt(11, 32, 'TS', 20, '#fff', 800),
  Bash: ln('M3 11L20 1L37 11V29L20 39L3 29Z', '#94d7ab') + word('$_', 17, '#94d7ab'),
  Git: rot(rec(6, 6, 28, 28, '#f05033', 3), 45) +
    `<g class="git-flow">${ln('M12 9L29 26M17 14V29', DARK, 2.5) + circ(17, 14, 3, DARK) + circ(29, 26, 3, DARK) + circ(17, 29, 3, DARK)}</g>`,
  Linux: group(circ(20, 12, 9, '#eee') + pth('M12 12Q-1 32 14 35H26Q41 32 28 12Z', '#eee') +
    circ(17, 11, 2, DARK) + circ(23, 11, 2, DARK) +
    pth('M14 15L20 12L26 15L20 19ZM3 34L10 28L18 36L10 38ZM37 34L30 28L22 36L30 38Z', '#ffbf36'), 'class="linux-glow"'),
  Docker: group([0, 1, 2, 3, 4, 7, 8, 9, 14].map(i => rec(2 + 5 * (i % 6), 17 - 5 * Math.floor(i / 6), 4.2, 4.2, '#2496ed')).join('') +
    pth('M1 22H29Q34 22 32 14Q36 15 36 19L40 20Q39 23 34 24Q26 39 10 34Q2 31 1 22', '#2496ed'), 'class="docker-float"'),
  Kubernetes: pth('M20 1L35 8L39 25L29 38H11L1 25L5 8Z', '#326ce5') + circ(20, 20, 11, WHITE) + circ(20, 20, 9, '#326ce5') +
    `<g class="k8s-wheel">${Array.from({ length: 7 }, (_, i) => rot(rec(19, 5, 2, 15, WHITE), 360 * i / 7)).join('')}</g>` +
    circ(20, 20, 3, WHITE),
  Terraform: ['tf-1', 'tf-2', 'tf-3', 'tf-4'].map((cls, i) =>
    group(pth([
      'M2 3L13 9V21L2 15Z', 'M15 10L26 16V28L15 22Z',
      'M15 24L26 30V40L15 35Z', 'M28 16L39 10V22L28 28Z'
    ][i], '#9575ff'), `class="${cls}"`)).join(''),
  AWS: word('aws', 20, WHITE, 22) +
    `<g class="aws-smile">${ln('M2 26Q17 37 36 27M30 26L37 25L35 31', '#ff9900', 2.4)}</g>`,
  Azure: group(pth('M14 3L1 37H12L24 3Z', '#198bf3') + pth('M14 3H26L39 37H25L10 24H23L27 29Z', '#38b6ff'), 'class="azure-glow"'),
  'GitHub Actions': circ(10, 11, 8, '#2589ff', 'class="gha-1"') + pth('M8 7L14 11L8 15Z', WHITE) +
    ln('M10 20V29H23M20 11H26', '#2589ff', 2.6) +
    circ(31, 29, 7, '#2589ff', 'class="gha-2"') + circ(31, 11, 5, '#2589ff', 'class="gha-3"') +
    ln('M28 29L30 31L34 27', WHITE, 1.7),
  React: [0, 60, 120].map((a, i) => group(`<ellipse cx="20" cy="20" rx="19" ry="7.4" fill="none" stroke="#61dafb" stroke-width="1.8"/>`,
    `transform="rotate(${a} 20 20)" class="react-${i + 1}"`)).join('') + circ(20, 20, 3.5, '#61dafb'),
  SQLite: rec(3, 5, 25, 31, '#168cbb', 4) + pth('M8 37Q19 3 39 1Q30 18 21 22L25 15Q14 23 8 37', '#abdef6', 'class="sqlite-feather"') +
    ln('M9 36Q17 14 34 5', '#073755'),
  Prometheus: circ(20, 20, 18, '#e6522c') +
    group(pth('M8 23Q5 17 13 10Q10 17 16 18Q13 7 21 4Q20 11 24 14L27 9Q27 17 30 17L33 14Q35 23 29 24ZM9 26H31L28 29H12ZM14 31H26Q20 38 14 31', WHITE), 'class="prom-flame"')
}

// Idle motion: staggered per-icon highlight plus technology-specific details.
// Keeps every icon fully recognizable and visible; no simultaneous blinking.
function idleCss() {
  let css = '@keyframes iconIdle{0%,100%{filter:none}6%{filter:brightness(1.22) drop-shadow(0 0 4px #ff373d)}14%,100%{filter:none}}' +
    '.ico{transform-box:fill-box;transform-origin:center}' +
    '@keyframes iconEnter{0%{opacity:0;transform:translateY(12px) scale(.75)}72%{opacity:1;filter:brightness(1.55) drop-shadow(0 0 6px #ff373d)}100%{opacity:1;transform:translateY(0) scale(1);filter:none}}'
  const tech = [
    ['@keyframes k8sSpin{0%,100%{transform:rotate(0deg)}50%{transform:rotate(180deg)}}.k8s-wheel{transform-box:fill-box;transform-origin:center;animation:k8sSpin 24s linear infinite}'],
    ['@keyframes dockerFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-1.8px)}}.docker-float{animation:dockerFloat 4.2s ease-in-out infinite}'],
    ['@keyframes pyA{0%,100%{filter:none}10%{filter:brightness(1.45) drop-shadow(0 0 3px #ff373d)}}.py-top{animation:pyA 11s ease-in-out infinite}',
     '@keyframes pyB{0%,100%{filter:none}22%{filter:brightness(1.45) drop-shadow(0 0 3px #ff373d)}}.py-bottom{animation:pyB 11s ease-in-out infinite}'],
    ['@keyframes rustTurn{0%,88%,100%{transform:rotate(0deg)}92%{transform:rotate(22.5deg)}96%{transform:rotate(0deg)}}.rust-gear{transform-box:fill-box;transform-origin:center;animation:rustTurn 12s ease-in-out infinite}'],
    ['@keyframes gitPulse{0%,100%{opacity:1;filter:none}8%{opacity:.55;filter:drop-shadow(0 0 3px #ff373d)}}.git-flow{animation:gitPulse 9s ease-in-out infinite}'],
    ['@keyframes ghaA{0%,100%{filter:none}6%{filter:brightness(1.5) drop-shadow(0 0 3px #ff373d)}}.gha-1{animation:ghaA 10s ease-in-out infinite}',
     '@keyframes ghaB{0%,100%{filter:none}12%{filter:brightness(1.5) drop-shadow(0 0 3px #ff373d)}}.gha-2{animation:ghaB 10s ease-in-out infinite}',
     '@keyframes ghaC{0%,100%{filter:none}18%{filter:brightness(1.5) drop-shadow(0 0 3px #ff373d)}}.gha-3{animation:ghaC 10s ease-in-out infinite}'],
    ['@keyframes awsSweep{0%,100%{stroke-dashoffset:0;filter:none}9%{stroke-dashoffset:-22;filter:drop-shadow(0 0 3px #ff373d)}}.aws-smile path{stroke-dasharray:10 4;animation:awsSweep 10s ease-in-out infinite}'],
    ['@keyframes linuxPulse{0%,100%{filter:none}15%{filter:brightness(1.35) drop-shadow(0 0 4px #ff373d)}}.linux-glow{animation:linuxPulse 8s ease-in-out infinite}'],
    ['@keyframes tfSeq{0%,100%{filter:none}8%,14%{filter:brightness(1.55) drop-shadow(0 0 4px #ff373d)}}',
     '.tf-1{animation:tfSeq 12s ease-in-out infinite}.tf-2{animation:tfSeq 12s 0.4s ease-in-out infinite}',
     '.tf-3{animation:tfSeq 12s 0.8s ease-in-out infinite}.tf-4{animation:tfSeq 12s 1.2s ease-in-out infinite}'],
    ['@keyframes promFlame{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.045)}}.prom-flame{transform-box:fill-box;transform-origin:50% 100%;animation:promFlame 3.6s ease-in-out infinite}'],
    ['@keyframes mildGlow{0%,100%{filter:none}12%{filter:brightness(1.3)}}.go-lines,.azure-glow,.sqlite-feather,.react-1,.react-2,.react-3{animation:mildGlow 11s ease-in-out infinite}',
     '.react-2{animation-delay:.5s}.react-3{animation-delay:1s}']
  ]
  return css + tech.flat().join('')
}

module.exports = { ICONS, idleCss }
