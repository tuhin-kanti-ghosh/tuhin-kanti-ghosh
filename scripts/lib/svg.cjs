// Shared SVG primitives and reusable GitHub-compatible SMIL/CSS animation builders.
const W = 1000
const R = '#ff373d'
const WHITE = '#f5eeef'
const MUTED = '#b4a6ab'
const DARK = '#09070a'
const BORDER = '#251c21'
const FONT = "'SFMono-Regular',Consolas,'Liberation Mono',monospace"

const esc = (s) => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const sp = (s) => s ? ' ' + String(s).trim() : ''
const rec = (x, y, w, h, fill, r = 0, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${sp(extra)}/>`
const txt = (x, y, s, size = 17, fill = WHITE, weight = 400, anchor = 'start', extra = '') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}"${sp(extra)}>${esc(s)}</text>`
const p = (d, c, attr = '') => `<path d="${d}" fill="${c}"${sp(attr)}/>`
const line = (d, c, w = 2, extra = '') => p(d, 'none', `stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${sp(extra)}`)
const circle = (x, y, r, c, extra = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${sp(extra)}/>`
const group = (body, attr = '') => `<g ${attr}>${body}</g>`
const title = (x, y, s, sub = '') => rec(x, y - 13, 13, 13, R, 2) + txt(x + 23, y, s, 22, WHITE, 700) + txt(x + 36 + s.length * 13.4, y - 1, sub, 15, MUTED)

const REDUCED = '@media(prefers-reduced-motion:no-preference){.rollMask{display:inline}.animOnly{display:inline}}' +
  '@media(prefers-reduced-motion:reduce){*{animation:none!important}.rollMask{display:none!important}.animOnly{display:none!important}.staticFinal{display:inline!important}}'
const wrap = (w, h, body, label, css = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="${FONT}" role="img"><title>${esc(label)}</title><style>${css}${REDUCED}</style>${rec(0, 0, w, h, DARK, 10)}<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="10" fill="none" stroke="${BORDER}"/>${body}</svg>`

const ENTRANCE = '@keyframes reveal{from{opacity:.04;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}' +
  '@keyframes grow{from{transform:scaleY(.04)}to{transform:scaleY(1)}}'
const rise = (s, t) => group(s, `style="animation:reveal .46s ${t.toFixed(2)}s ease-out backwards"`)

const fmt = (n) => Number(n).toLocaleString('en-US')

// Ease-out count-up sequence with unique integer frames ending at the exact value.
function countSequence(value, steps = 12) {
  const target = Math.max(0, Math.round(Number(value) || 0))
  if (target <= 1) return [target]
  const out = new Set([0])
  for (let k = 1; k < steps; k++) {
    const t = k / (steps - 1)
    out.add(Math.round(target * (1 - Math.pow(1 - t, 3))))
  }
  out.add(target)
  return [...out].filter((v, i, a) => v !== a[i - 1])
}

// Upward-rolling numeric counter with a static final value for reduced motion / no-animation contexts.
// Returns { defs, css, body } so callers can collect definitions once per SVG.
function rollingCounter({ id, x, y, value, size = 42, fill = WHITE, weight = 700, anchor = 'middle',
  delay = 0, duration = 1.6, cycle = 16, lineHeight = 46, steps = 12, clipWidth = 260, label = '' }) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return {
      defs: '', css: '',
      body: txt(x, y, '—', size, MUTED, weight, anchor) +
        `<title>${esc(label)} unavailable</title>`
    }
  }
  const num = Math.max(0, Math.round(Number(value)))
  if (num === 0) {
    return {
      defs: '', css: `@keyframes zero-${id}{0%,100%{opacity:1}50%{opacity:.86}}`,
      body: txt(x, y, '0', size, fill, weight, anchor, ` class="animOnly" style="animation:zero-${id} 2.4s ease-in-out infinite"`) +
        txt(x, y, '0', size, fill, weight, anchor, ' class="staticFinal" style="display:none"')
    }
  }
  const seq = countSequence(num, steps)
  const travel = (seq.length - 1) * lineHeight
  const x0 = anchor === 'middle' ? x - clipWidth / 2 : anchor === 'end' ? x - clipWidth : x
  const y0 = y - size
  const clipH = size * 1.24
  const p0 = (delay / cycle * 100).toFixed(3)
  const p1 = ((delay + duration) / cycle * 100).toFixed(3)
  const css = `@keyframes roll-${id}{` +
    `0%{transform:translateY(0);opacity:0}` +
    `0.4%,${p0}%{transform:translateY(0);opacity:1}` +
    `${p1}%,99.2%{transform:translateY(${-travel}px);opacity:1}` +
    `99.6%,100%{transform:translateY(${-travel}px);opacity:0}}` +
    `.roll-${id}{animation:roll-${id} ${cycle}s cubic-bezier(.18,.82,.24,1) infinite}`
  const defs = `<clipPath id="clip-${id}">${rec(x0, y0, clipWidth, clipH, '#fff')}</clipPath>`
  const strip = rec(x0, y0, clipWidth, clipH + travel + 10, DARK) +
    seq.map((v, i) => txt(x, y + i * lineHeight, fmt(v), size, fill, weight, anchor)).join('')
  const body = txt(x, y, fmt(num), size, fill, weight, anchor, ' class="staticFinal" style="display:none"') +
    `<g class="rollMask" clip-path="url(#clip-${id})"><g class="roll-${id}">${strip}</g></g>`
  return { defs, css, body }
}

// Decorative upward arrow shown only during a count-up window (never a growth claim).
function countArrow({ id, x, y, delay = 0, duration = 1.6, cycle = 16 }) {
  const a = (delay / cycle * 100).toFixed(3)
  const b = ((delay + duration) / cycle * 100).toFixed(3)
  const css = `@keyframes up-${id}{0%,${a}%{opacity:0;transform:translateY(8px)}${(Number(a) + 1).toFixed(3)}%{opacity:.85}` +
    `${b}%{opacity:0;transform:translateY(-10px)}100%{opacity:0;transform:translateY(8px)}}` +
    `.up-${id}{animation:up-${id} ${cycle}s ease-out infinite}`
  return {
    css,
    body: group(line('M0 7L6 1L12 7M6 1V15', R, 1.8), `transform="translate(${x} ${y})" class="animOnly up-${id}"`)
  }
}

// Small heartbeat indicator used for a genuinely active streak.
function pulseDot({ id, x, y, r = 5, cycle = 2.2 }) {
  const css = `@keyframes beat-${id}{0%,100%{opacity:1;filter:brightness(1)}45%{opacity:.72;filter:brightness(1.6)}60%{opacity:.95;filter:brightness(1.25)}}` +
    `.beat-${id}{animation:beat-${id} ${cycle}s ease-in-out infinite}`
  return { css, body: circle(x, y, r, R, `class="animOnly beat-${id}"`) + circle(x, y, r, R, 'class="staticFinal" style="display:none"') }
}

// Thin technical corner brackets shared by new panels.
function corners(w, h, inset = 16, len = 14, color = R) {
  return line(`M${inset} ${inset + len}V${inset}H${inset + len}`, color, 1.2) +
    line(`M${w - inset - len} ${inset}H${w - inset}V${inset + len}`, color, 1.2) +
    line(`M${inset} ${h - inset - len}V${h - inset}H${inset + len}`, color, 1.2) +
    line(`M${w - inset - len} ${h - inset}H${w - inset}V${h - inset - len}`, color, 1.2)
}

module.exports = {
  W, R, WHITE, MUTED, DARK, BORDER, FONT, REDUCED, ENTRANCE,
  esc, rec, txt, p, line, circle, group, title, wrap, rise, fmt,
  countSequence, rollingCounter, countArrow, pulseDot, corners
}
