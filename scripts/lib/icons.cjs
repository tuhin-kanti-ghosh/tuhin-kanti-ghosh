// Exact 16 static technology icons from the finalized profile design.
// Linux wing/foot coordinates are bounded inside the 40x40 cell for clean rendering.
const { rec, txt, p, line, circle, group } = require('./svg.cjs')

const WHITE = '#f5eeef'
const DARK = '#09070a'
const pth = (d, c) => `<path d="${d}" fill="${c}"/>`
const ln = (d, c, w = 2) => pth(d, 'none').replace('/>', ` stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`)
const circ = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const rot = (s, a) => group(s, `transform="rotate(${a} 20 20)"`)
const word = (s, size, fill, y = 26) => txt(20, y, s, size, fill, 800, 'middle')

const py = (color) => pth('M9 20V10Q9 2 19 2H23Q30 2 30 9V16Q30 20 25 20H15Q9 20 9 27V30Q2 30 2 21V18Q2 12 8 12H21V10H9Z', color) + circ(15, 6.5, 1.5, DARK)

const ICONS = {
  Rust: Array.from({ length: 16 }, (_, i) => rot(rec(18, 0, 4, 5, '#f1e5dd', .8), 22.5 * i)).join('') +
    circ(20, 20, 17, '#f1e5dd') + circ(20, 20, 14, DARK) + word('R', 28, '#f1e5dd', 29),
  Go: ln('M0 14h9M3 18h6M5 22h2', '#1ec7ef', 2) +
    group(word('GO', 25, '#1ec7ef', 28), 'transform="translate(8) skewX(-10)"'),
  Python: py('#4d9cd0') + group(py('#ffcf4b'), 'transform="rotate(180 20 20)"'),
  TypeScript: rec(3, 3, 34, 34, '#3178c6', 2) + txt(11, 32, 'TS', 20, '#fff', 800),
  Bash: ln('M3 11L20 1L37 11V29L20 39L3 29Z', '#94d7ab') + word('$_', 17, '#94d7ab'),
  Git: rot(rec(6, 6, 28, 28, '#f05033', 3), 45) + ln('M12 9L29 26M17 14V29', DARK, 2.5) +
    circ(17, 14, 3, DARK) + circ(29, 26, 3, DARK) + circ(17, 29, 3, DARK),
  Linux: '<path d="M20 1C11 1 10 9 10 15C5 20 2 27 5 32C8 37 14 39 20 38C26 39 32 37 35 32C38 27 35 20 30 15C30 9 29 1 20 1Z" fill="#171717" stroke="#777" stroke-width=".6"/>' +
    '<path d="M20 15C13 15 9 23 10 29C11 35 15 36 20 36C25 36 29 35 30 29C31 23 27 15 20 15Z" fill="#fff"/>' +
    '<ellipse cx="16.5" cy="10" rx="3.7" ry="5" fill="#fff"/><ellipse cx="23.5" cy="10" rx="3.7" ry="5" fill="#fff"/>' +
    '<ellipse cx="17.5" cy="11" rx="1.4" ry="2.2" fill="#111"/><ellipse cx="22.5" cy="11" rx="1.4" ry="2.2" fill="#111"/>' +
    '<path d="M13 15Q20 10 27 15Q25 20 20 20Q15 20 13 15Z" fill="#ffc928" stroke="#b77b09" stroke-width=".6"/>' +
    '<path d="M14 15Q20 18 26 15" fill="none" stroke="#b77b09" stroke-width=".7"/>' +
    '<path d="M10 29C6 29 1 33 1 36C3 39 12 40 18 37L17 33Z" fill="#ffcc24" stroke="#c48a12" stroke-width=".6"/>' +
    '<path d="M30 29C34 29 39 33 39 36C37 39 28 40 22 37L23 33Z" fill="#ffcc24" stroke="#c48a12" stroke-width=".6"/>',
  Docker: [0, 1, 2, 3, 4, 7, 8, 9, 14].map(i => rec(2 + 5 * (i % 6), 17 - 5 * Math.floor(i / 6), 4.2, 4.2, '#2496ed')).join('') +
    pth('M1 22H29Q34 22 32 14Q36 15 36 19L40 20Q39 23 34 24Q26 39 10 34Q2 31 1 22', '#2496ed'),
  Kubernetes: pth('M20 1L35 8L39 25L29 38H11L1 25L5 8Z', '#326ce5') +
    circ(20, 20, 11, WHITE) + circ(20, 20, 9, '#326ce5') +
    Array.from({ length: 7 }, (_, i) => rot(rec(19, 5, 2, 15, WHITE), 360 * i / 7)).join('') + circ(20, 20, 3, WHITE),
  Terraform: pth('M2 3L13 9V21L2 15ZM15 10L26 16V28L15 22ZM15 24L26 30V40L15 35ZM28 16L39 10V22L28 28Z', '#9575ff'),
  AWS: word('aws', 20, WHITE, 22) + ln('M2 26Q17 37 36 27M30 26L37 25L35 31', '#ff9900', 2.4),
  Azure: pth('M14 3L1 37H12L24 3Z', '#198bf3') + pth('M14 3H26L39 37H25L10 24H23L27 29Z', '#38b6ff'),
  'GitHub Actions': circ(10, 11, 8, '#2589ff') + pth('M8 7L14 11L8 15Z', WHITE) +
    ln('M10 20V29H23M20 11H26', '#2589ff', 2.6) + circ(31, 29, 7, '#2589ff') +
    circ(31, 11, 5, '#2589ff') + ln('M28 29L30 31L34 27', WHITE, 1.7),
  React: [0, 60, 120].map(a => group('<ellipse cx="20" cy="20" rx="19" ry="7.4" fill="none" stroke="#61dafb" stroke-width="1.8"/>',
    `transform="rotate(${a} 20 20)"`)).join('') + circ(20, 20, 3.5, '#61dafb'),
  SQLite: rec(3, 5, 25, 31, '#168cbb', 4) +
    pth('M8 37Q19 3 39 1Q30 18 21 22L25 15Q14 23 8 37', '#abdef6') + ln('M9 36Q17 14 34 5', '#073755'),
  Prometheus: circ(20, 20, 18, '#e6522c') +
    pth('M8 23Q5 17 13 10Q10 17 16 18Q13 7 21 4Q20 11 24 14L27 9Q27 17 30 17L33 14Q35 23 29 24ZM9 26H31L28 29H12ZM14 31H26Q20 38 14 31', WHITE)
}

module.exports = { ICONS }
