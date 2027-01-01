// Validates all generated SVGs, README order and consistency with data/statistics.json.
const fs = require('node:fs')
const path = require('node:path')
const { spawnSync } = require('node:child_process')
const ROOT = path.resolve(__dirname, '..')

const EXPECTED_SVGS = ['portfolio', 'about', 'stack', 'metrics', 'stats', 'streak', 'projects', 'end',
  'repo-rustsec-suite', 'repo-keryx', 'repo-cluster-observer', 'repo-LidKeep',
  'GitHub', 'LinkedIn', 'Medium', 'Portfolio']

function parseXml(file) {
  const script = `import sys,xml.etree.ElementTree as ET; ET.parse(sys.argv[1]); print('ok')`
  const r = spawnSync('python3', ['-c', script, file], { encoding: 'utf8' })
  return r.status === 0 && r.stdout.trim() === 'ok'
}

function checkSvg(name) {
  const file = path.join(ROOT, 'assets', name + '.svg')
  const errors = []
  if (!fs.existsSync(file)) return [name + ': missing']
  const s = fs.readFileSync(file, 'utf8')
  if (!parseXml(file)) errors.push(name + ': invalid XML')
  if (!/viewBox="0 0 \d+ \d+"/.test(s)) errors.push(name + ': missing viewBox')
  if (!/width="\d+" height="\d+"/.test(s)) errors.push(name + ': missing intrinsic dimensions')
  if (!/<title>[^<]+<\/title>/.test(s)) errors.push(name + ': missing accessible title')
  if (/<script|\bonload=|\bonclick=/i.test(s)) errors.push(name + ': executable content')
  if (/href="https?:|url\(https?:|@import|<image\b/i.test(s)) errors.push(name + ': external dependency')
  const ids = [...s.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])
  if (new Set(ids).size !== ids.length) errors.push(name + ': duplicate internal IDs')
  const refs = [...s.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1])
  for (const ref of refs) if (!ids.includes(ref)) errors.push(name + ': unresolved url(#' + ref + ')')
  const useRefs = [...s.matchAll(/<use[^>]+href="#([^"]+)"/g)].map((m) => m[1])
  for (const ref of useRefs) if (!ids.includes(ref)) errors.push(name + ': unresolved use #' + ref)
  if (!s.includes('prefers-reduced-motion:reduce')) errors.push(name + ': missing reduced-motion rule')
  return errors
}

// Pure-Node GIF inspection so Actions does not depend on ffprobe.
function gifInfo(file) {
  const b = fs.readFileSync(file)
  const sig = b.subarray(0, 6).toString('ascii')
  const width = b.readUInt16LE(6), height = b.readUInt16LE(8)
  let frames = 0
  for (let i = 13; i < b.length - 3; i++) {
    if (b[i] === 0x21 && b[i + 1] === 0xF9 && b[i + 2] === 0x04) frames++
  }
  return { sig, width, height, frames }
}

function checkReadme(stats) {
  const errors = []
  const r = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8')
  const order = ['hero.gif', 'portfolio.gif', 'about.svg', 'stack.svg', 'metrics.svg', 'stats.svg',
    'streak.svg', 'projects.svg', 'repo-rustsec-suite.svg', 'GitHub.svg', 'end.svg']
  let pos = -1
  for (const file of order) {
    const at = r.indexOf('assets/' + file)
    if (at <= pos) errors.push('README order/duplicate: ' + file)
    pos = at
  }
  if (!/<a href="https:\/\/tuhin-kanti-ghosh\.github\.io\/"><picture><source media="\(prefers-reduced-motion: reduce\)" srcset="assets\/portfolio\.svg"><img src="assets\/portfolio\.gif"/.test(r)) {
    errors.push('README portfolio particle panel link/fallback missing or wrong')
  }
  const gifPath = path.join(ROOT, 'assets/portfolio.gif')
  if (!fs.existsSync(gifPath)) errors.push('portfolio.gif missing')
  else {
    const bytes = fs.statSync(gifPath).size
    if (bytes < 200000 || bytes > 5 * 1024 * 1024) errors.push('portfolio.gif size out of range: ' + bytes)
    const info = gifInfo(gifPath)
    if (info.sig !== 'GIF89a' || info.width !== 1000 || info.height !== 240 || info.frames < 180) {
      errors.push('portfolio.gif dimensions/frames unexpected: ' + JSON.stringify(info))
    }
  }
  if (!r.includes('srcset="assets/still.png"')) errors.push('README hero reduced-motion fallback missing')
  if (/<script|javascript:|<iframe|<canvas/i.test(r)) errors.push('README contains unsupported markup')
  const static = (v) => v == null ? '—' : Number(v).toLocaleString('en-US')
  const metrics = fs.readFileSync(path.join(ROOT, 'assets/metrics.svg'), 'utf8')
  for (const val of [stats.totalPullRequests, stats.mergedPullRequests, stats.totalCommits, stats.totalStars]) {
    if (val != null && !metrics.includes(`>${static(val)}</text>`)) errors.push('metrics.svg missing final value ' + static(val))
  }
  for (const label of ['TOTAL PRs', 'MERGED PRs', 'TOTAL COMMITS', 'TOTAL STARS']) {
    if (!metrics.includes('>' + label + '</text>')) errors.push('metrics.svg missing column ' + label)
  }
  const streak = fs.readFileSync(path.join(ROOT, 'assets/streak.svg'), 'utf8')
  for (const val of [stats.currentStreak, stats.longestStreak, stats.totalContributions, stats.activeDays]) {
    if (val != null && !streak.includes(`>${static(val)}</text>`)) errors.push('streak.svg missing final value ' + static(val))
  }
  return errors
}

function validate() {
  const errors = EXPECTED_SVGS.flatMap(checkSvg)
  const stats = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/statistics.json'), 'utf8'))
  errors.push(...checkReadme(stats))
  const count = EXPECTED_SVGS.length
  return { ok: errors.length === 0, svgs: count, errors }
}

if (require.main === module) {
  const r = validate()
  if (r.ok) console.log(`Validation passed: ${r.svgs} SVGs, README order, links and final values`)
  else { console.error('Validation failed:\n' + r.errors.join('\n')); process.exitCode = 1 }
}
module.exports = { validate, checkSvg }
