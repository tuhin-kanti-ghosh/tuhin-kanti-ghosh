// 20-point verification suite for the enhanced animated profile README.
const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const { spawnSync } = require('node:child_process')
const ROOT = path.resolve(__dirname, '..')
const KIT = '/home/tuhin/github-profile/Tuhin-Animated-Profile/kit/profile'
const PAGES = '/home/tuhin/github-profile/tuhin-kanti-ghosh.github.io'
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8')
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')
let passed = 0, failed = 0
const check = (name, ok, detail = '') => {
  if (ok) { passed++; console.log('PASS ' + name) }
  else { failed++; console.log('FAIL ' + name + (detail ? ' — ' + detail : '')) }
}

async function main() {
  const stats = JSON.parse(read('data/statistics.json'))
  const stack = JSON.parse(read('data/stack.json'))
  const readme = read('README.md')
  const metrics = read('assets/metrics.svg')
  const statsSvg = read('assets/stats.svg')
  const streakSvg = read('assets/streak.svg')
  const stackSvg = read('assets/stack.svg')

  // TEST 1 & 2: hero and portrait preserved byte-for-byte.
  for (const file of ['hero.gif', 'still.png', 'hero.svg']) {
    check(`TEST 1/2 ${file} unchanged`, sha(path.join(ROOT, 'assets', file)) === sha(path.join(KIT, 'assets', file)))
  }
  // TEST 3 & 4: portfolio CTA immediately after hero, before about, and correct link.
  const idx = (s) => readme.indexOf('assets/' + s)
  check('TEST 3 portfolio particle panel between hero and About', idx('hero.gif') < idx('portfolio.gif') && idx('portfolio.gif') < idx('about.svg'))
  check('TEST 4 portfolio panel links to portfolio URL with reduced-motion fallback',
    /<a href="https:\/\/tuhin-kanti-ghosh\.github\.io\/"><picture><source media="\(prefers-reduced-motion: reduce\)" srcset="assets\/portfolio\.svg"><img src="assets\/portfolio\.gif"/.test(readme))

  // TEST 5 & 6: every original tool present and technology-specific idle animations exist.
  check('TEST 5 all 16 technology icons present', stack.tools.length === 16 && stack.tools.every((t) => stackSvg.includes(`>${t}</text>`)))
  const techClasses = ['k8s-wheel', 'docker-float', 'rust-gear', 'py-top', 'py-bottom', 'git-flow', 'gha-1', 'gha-2', 'gha-3', 'aws-smile', 'linux-glow', 'tf-1', 'tf-4', 'prom-flame']
  check('TEST 6 technology-specific animations', techClasses.every((c) => stackSvg.includes(c)) && stackSvg.includes('sEnter') && stackSvg.includes('sIdle'))

  // TEST 7: metrics section appears after Stack and before Stats.
  check('TEST 7 metrics after Stack before Stats', idx('stack.svg') < idx('metrics.svg') && idx('metrics.svg') < idx('stats.svg'))

  // TEST 8, 9, 10: final animated values match collected GitHub data.
  const fmt = (v) => v == null ? '—' : Number(v).toLocaleString('en-US')
  check('TEST 8 total PRs final value', metrics.includes(`>${fmt(stats.totalPullRequests)}</text>`), String(stats.totalPullRequests))
  check('TEST 9 merged PRs final value', metrics.includes(`>${fmt(stats.mergedPullRequests)}</text>`), String(stats.mergedPullRequests))
  check('TEST 10 commits final value', metrics.includes(`>${fmt(stats.totalCommits)}</text>`), String(stats.totalCommits))
  check('TEST 10b total stars final value and 4 columns',
    stats.totalStars != null && metrics.includes(`>${fmt(stats.totalStars)}</text>`) &&
    ['TOTAL PRs', 'MERGED PRs', 'TOTAL COMMITS', 'TOTAL STARS'].every((l) => metrics.includes('>' + l + '</text>')) &&
    metrics.includes('starIcon') && metrics.includes('M250 58V168M500 58V168M750 58V168'), String(stats.totalStars))
  const gifBuf = fs.readFileSync(path.join(ROOT, 'assets/portfolio.gif'))
  const gifFrames = (gifBuf.toString('latin1').match(/\x21\xf9\x04/g) || []).length
  check('TEST 10c particle GIF valid and optimized',
    gifBuf.subarray(0, 6).toString('ascii') === 'GIF89a' &&
    gifBuf.readUInt16LE(6) === 1000 && gifBuf.readUInt16LE(8) === 240 &&
    gifFrames === 216 && gifBuf.length < 5 * 1024 * 1024, String(gifFrames) + ' frames')

  // TEST 11: graph axes, bars, points and language squares all animate.
  check('TEST 11 graph drawing animations', statsSvg.includes('statsAxis') && statsSvg.includes('barG0') && statsSvg.includes('dotG0') && statsSvg.includes('sqIn') && statsSvg.includes('statsBarGrad'))

  // TEST 12: every monthly value animates to real value.
  const monthlyOk = stats.months.every((m, i) => statsSvg.includes(`>${m.count}</text>`) && statsSvg.includes(`barG${i}`))
  check('TEST 12 monthly values finish at real values', monthlyOk)

  // TEST 13: heartbeat present only for a genuinely active streak.
  check('TEST 13 streak heartbeat', streakSvg.includes('beat-stBeat') === (Number(stats.currentStreak) > 0) && streakSvg.includes(`>${stats.longestStreak}</text>`))

  // TEST 14: exact calendar activity preserved, no inactive day illuminated.
  const activeCells = (streakSvg.match(/class="cIn\d+ cHi\d+/g) || []).length
  const expectedActive = Object.entries(stats.days || {}).filter(([d, v]) =>
    v > 0 && d >= stats.calendarStart && d <= stats.calendarEnd).length
  check('TEST 14 calendar active cells exact', activeCells === expectedActive, `${activeCells} vs ${expectedActive}`)

  // TEST 15: zero, single-digit and large counter values in isolated temp generation.
  const tmp = '/tmp/opencode/profile-counter-tests'
  fs.mkdirSync(path.join(tmp, 'assets'), { recursive: true })
  const generateMetrics = require('./generate_metrics.cjs')
  for (const [label, value] of [['zero', 0], ['single', 3], ['large', 12345], ['unavailable', null]]) {
    generateMetrics(tmp, { totalPullRequests: value, mergedPullRequests: value, totalCommits: value })
    const file = path.join(tmp, 'assets/metrics.svg')
    const xml = fs.readFileSync(file, 'utf8')
    const ok = xml.includes(`>${value == null ? '—' : value.toLocaleString('en-US')}</text>`) &&
      spawnSync('python3', ['-c', 'import sys,xml.etree.ElementTree as ET;ET.parse(sys.argv[1])', file]).status === 0
    check('TEST 15 counter ' + label, ok)
  }

  // TEST 16: API failure preserves last good data and SVGs.
  const before = read('data/statistics.json')
  const origFetch = globalThis.fetch
  globalThis.fetch = async () => { throw new Error('simulated outage') }
  let rejected = false
  try { await require('./fetch_statistics.cjs').run() } catch { rejected = true }
  globalThis.fetch = origFetch
  check('TEST 16 API failure preserves snapshot', rejected && read('data/statistics.json') === before)

  // TEST 17 & 18: valid XML everywhere + static final values.
  const v = require('./validate_assets.cjs').validate()
  check('TEST 17 all generated SVGs valid XML', v.ok, v.errors.join('; '))
  check('TEST 18 static final values available', statsSvg.includes('staticFinal') && streakSvg.includes('staticFinal') && metrics.includes('staticFinal') && readme.includes('srcset="assets/still.png"'))

  // TEST 19: existing project cards, contact links, footer, about and end preserved byte-for-byte.
  const preserved = ['about.svg', 'projects.svg', 'repo-rustsec-suite.svg', 'repo-keryx.svg', 'repo-cluster-observer.svg', 'repo-LidKeep.svg', 'GitHub.svg', 'LinkedIn.svg', 'Medium.svg', 'Portfolio.svg', 'end.svg']
  check('TEST 19 existing panels unchanged', preserved.every((f) => sha(path.join(ROOT, 'assets', f)) === sha(path.join(KIT, 'assets', f))))

  // TEST 20: GitHub Pages portfolio repository untouched.
  const pg = spawnSync('git', ['status', '--porcelain'], { cwd: PAGES, encoding: 'utf8' }).stdout.trim()
  const head = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: PAGES, encoding: 'utf8' }).stdout.trim()
  check('TEST 20 Pages portfolio repo untouched', pg === '' && head === '08e54ef', `head=${head}, dirty=${pg.length}`)

  console.log(`\n${passed} passed, ${failed} failed`)
  process.exitCode = failed ? 1 : 0
}
main().catch((e) => { console.error(e); process.exitCode = 1 })
