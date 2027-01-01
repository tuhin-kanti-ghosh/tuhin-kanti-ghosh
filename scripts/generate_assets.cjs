// Orchestrator: regenerates enhanced panels, preserves unchanged panels byte-for-byte, writes README in final order.
const fs = require('node:fs')
const path = require('node:path')
const { W, R, WHITE, MUTED, DARK, BORDER, esc, rec, txt, title, line, circle, group, rise, ENTRANCE } = require('./lib/svg.cjs')
const generatePortfolio = require('./generate_portfolio.cjs')
const generateStack = require('./generate_stack.cjs')
const generateMetrics = require('./generate_metrics.cjs')
const generateStats = require('./generate_stats.cjs')
const generateStreak = require('./generate_streak.cjs')

const load = (root, name, fallback) => {
  try { return JSON.parse(fs.readFileSync(path.join(root, 'data', name + '.json'), 'utf8')) }
  catch { return fallback }
}

function generateUnchanged(root, asOf) {
  const save = (name, w, h, body, label, css = '') => {
    const exact = `@media(prefers-reduced-motion:reduce){*{animation:none!important}}`
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="${"'SFMono-Regular',Consolas,'Liberation Mono',monospace"}" role="img"><title>${esc(label)}</title><style>${css}${exact}</style>` +
      rec(0, 0, w, h, DARK, 10) + `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="10" fill="none" stroke="${BORDER}"/>${body}</svg>`
    fs.writeFileSync(path.join(root, 'assets', name + '.svg'), svg)
  }
  const facts = [
    ['HEAD → main', 'I build open-source tools for web security and Linux.', 'security'],
    ['rustsec', 'I’m building a local HTTP proxy in Rust.', 'Rust'],
    ['keryx', 'Keryx shows the evidence behind each detected tool.', 'TypeScript'],
    ['lidkeep', 'I wrote LidKeep so my laptop stays awake during a build.', 'Python'],
    ['cluster', 'I track Kubernetes costs and incidents in one place.', 'Go'],
    ['study', 'I share my study notes on risk and compliance.', 'GRC']
  ]
  let about = title(30, 42, 'about', 'git log --graph') + rec(41, 86, 3, 212, '#d42b32')
  facts.forEach(([s, lineText, tag], i) => {
    const y = 87 + 42 * i
    about += rise(rec(35, y - 8, 15, 15, R, 3) + (i ? '' : rec(38, y - 5, 9, 9, DARK, 1.5)) +
      txt(74, y + 5, s, 16, i ? MUTED : R, 600) + txt(221, y + 5, lineText, 17, WHITE, 500) +
      txt(964, y + 5, tag, 14, MUTED, 400, 'end'), .24 + i * .315)
  })
  save('about', 1000, 339, about, 'About Tuhin', ENTRANCE)

  const projects = [
    ['rustsec-suite', ['A local workspace for inspecting HTTP', 'traffic and reviewing requests.'], 'Rust', 'HTTP   ·   WebSockets'],
    ['keryx', ['A browser extension that shows which', 'technologies a site uses and why.'], 'TypeScript', 'Browser extension'],
    ['cluster-observer', ['Kubernetes costs, logs and incidents', 'in one self-hosted dashboard.'], 'Go', 'Kubernetes   ·   Prometheus'],
    ['LidKeep', ['Keeps a laptop awake until a long', 'build, render or download finishes.'], 'Python', 'Linux   ·   macOS   ·   Windows']
  ]
  save('projects', W, 74, title(30, 45, 'projects', '~/selected'), 'Selected projects')
  projects.forEach(([name, desc, lang, more], i) => {
    let card = line('M30 26h14v19H30q-4 0-4-4V29q0-3 4-3ZM27 40h17M31 30v6', MUTED, 1.8) +
      txt(58, 44, name, 23, R, 700) + line('M453 43l14-14m-12 0h12v12', R, 2)
    card += txt(27, 88, desc[0], 18) + txt(27, 114, desc[1], 18) +
      circle(33, 154, 6, R) + txt(49, 160, lang, 16, WHITE, 600) + txt(58 + lang.length * 10, 160, more, 15, MUTED)
    save('repo-' + name, 492, 190, rise(card, .1 + i * .12), name, ENTRANCE)
  })
  const contacts = [['GitHub', 'https://github.com/tuhin-kanti-ghosh'],
    ['LinkedIn', 'https://www.linkedin.com/in/tuhin-kanti-ghosh-1062b8394/'],
    ['Medium', 'https://medium.com/@tkantighosh4'],
    ['Portfolio', 'https://tuhin-kanti-ghosh.github.io/']]
  contacts.forEach(([label]) => save(label, 240, 78, txt(118, 47, label + ' ↗', 20, WHITE, 600, 'middle') + rec(116, 58, 6, 6, R, 1), label))
  let bottom = ''
  for (let i = 0; i < 68; i++) bottom += rise(rec(28 + 10 * i, 27, 8, 9, ['#83121b', '#bb1b27', '#ec262e', '#fc494e'][Math.floor(i / 17)], 1.2), i * .02)
  save('end', W, 64, bottom + txt(965, 37, 'snapshot  /  ' + asOf, 16, MUTED, 400, 'end'), 'Profile snapshot ' + asOf, ENTRANCE)
  return { facts, projects }
}

function writeReadme(root, { profile, stack, stats, asOf }, { facts, projects }) {
  const user = profile.profileUrl || 'https://github.com/tuhin-kanti-ghosh'
  const portfolio = profile.portfolioUrl || 'https://tuhin-kanti-ghosh.github.io/'
  const picture = (file, alt, w = '100%') => `<img src="assets/${file}" width="${w}" alt="${esc(alt)}">`
  const link = (u, inner) => `<a href="${u}">${inner}</a>`
  const monthsAlt = (stats.months || []).map((m) => `${m.month} ${m.count}`).join(', ')
  const langAlt = Object.entries(stats.languages || {}).map(([k, v]) => `${k} ${v}`).join(', ')
  const blocks = [
    '<picture><source media="(prefers-reduced-motion: reduce)" srcset="assets/still.png">' +
      picture('hero.gif', profile.hero?.alt || 'TUHIN — Cybersecurity student building open-source tools in India. Web security and cloud infrastructure.') + '</picture>',
    link(portfolio, '<picture><source media="(prefers-reduced-motion: reduce)" srcset="assets/portfolio.svg">' +
      picture('portfolio.gif', 'Animated crimson particle bat emblem forming the word PORTFOLIO — explore ' + portfolio) + '</picture>'),
    picture('about.svg', facts.map((f) => f[1]).join(' ')),
    picture('stack.svg', stack.tools.join(', ')),
    picture('metrics.svg', `Total pull requests ${stats.totalPullRequests ?? 'unavailable'}, merged pull requests ${stats.mergedPullRequests ?? 'unavailable'}, total commits ${stats.totalCommits ?? 'unavailable'}`),
    link(user + '?tab=repositories', picture('stats.svg', monthsAlt + '. Primary languages by repository count — ' + langAlt)),
    link(user, picture('streak.svg', `Lifetime ${stats.totalContributions ?? 0} contributions over ${stats.activeDays ?? 0} active days. Current streak ${stats.currentStreak ?? 0} days, longest streak ${stats.longestStreak ?? 0} days. Recent calendar ${stats.calendarStart} to ${stats.calendarEnd}.`)),
    link(user + '?tab=repositories', picture('projects.svg', 'Selected projects')),
    ...[0, 2].map(i => projects.slice(i, i + 2).map(([name, desc, lang]) =>
      link(user + '/' + name, picture('repo-' + name + '.svg', name + ' (' + lang + ') — ' + desc.join(' '), '49%'))).join(' ')),
    [['GitHub', user], ['LinkedIn', 'https://www.linkedin.com/in/tuhin-kanti-ghosh-1062b8394/'],
      ['Medium', 'https://medium.com/@tkantighosh4'], ['Portfolio', portfolio]]
      .map(([name, url]) => link(url, picture(name + '.svg', name, '24%'))).join(' '),
    picture('end.svg', 'Snapshot from ' + asOf)
  ]
  fs.writeFileSync(path.join(root, 'README.md'), blocks.map((s) => '<p align="center">\n  ' + s + '\n</p>').join('\n\n') + '\n')
}

module.exports = function generateAll(root = path.resolve(__dirname, '..')) {
  const profile = load(root, 'profile', { asOf: '2027-01-01', portfolioUrl: 'https://tuhin-kanti-ghosh.github.io/', profileUrl: 'https://github.com/tuhin-kanti-ghosh' })
  const stack = load(root, 'stack', { tools: [] })
  const stats = load(root, 'statistics', { months: [], languages: {}, days: {} })
  const asOf = stats.asOf || profile.asOf
  const unchanged = generateUnchanged(root, asOf)
  if (process.env.PORTFOLIO_SKIP_RENDER !== '1') generatePortfolio(root)
  generateStack(root, stack)
  generateMetrics(root, stats)
  generateStats(root, stats)
  generateStreak(root, stats)
  writeReadme(root, { profile, stack, stats, asOf }, unchanged)
  return { asOf, tools: stack.tools.length, months: stats.months?.length || 0, stats }
}

if (require.main === module) {
  const r = module.exports()
  console.log(`Generated assets for ${r.asOf}: ${r.tools} tools, ${r.months} months`)
}
