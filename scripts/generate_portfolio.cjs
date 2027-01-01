// Reproducible portfolio particle animation renderer (Python + numpy + ffmpeg).
// Produces assets/portfolio.gif (24 fps, 9s loop) and assets/portfolio.svg (static reduced-motion fallback).
const { spawnSync } = require('node:child_process')
const path = require('node:path')

module.exports = function generatePortfolio(root = path.resolve(__dirname, '..')) {
  const r = spawnSync('python3', [path.join(__dirname, 'render_portfolio.py')], { cwd: root, encoding: 'utf8' })
  if (r.status !== 0) throw new Error('Portfolio particle render failed: ' + ((r.stderr || '') + '\n' + (r.stdout || '')).trim().slice(-2000))
  return { ok: true, log: (r.stdout || '').trim() }
}

if (require.main === module) {
  const r = module.exports()
  console.log(r.log)
}
