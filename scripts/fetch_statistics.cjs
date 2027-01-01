// Official GitHub REST + GraphQL statistics collector. Preserves last good snapshot on failure.
const fs = require('node:fs')
const path = require('node:path')
const ROOT = path.resolve(__dirname, '..')
const DAY = 86400000

async function req(url, { headers = {}, method = 'GET', body, tries = 3 } = {}) {
  let last
  for (let i = 0; i < tries; i++) {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 20000)
    try {
      const res = await fetch(url, {
        method,
        headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'tuhin-profile-sync', ...headers },
        body,
        signal: ctrl.signal
      })
      if (res.status === 403 || res.status === 429) {
        const reset = Number(res.headers.get('x-ratelimit-reset') || 0)
        const wait = Math.min(60000, Number(res.headers.get('retry-after') || 0) * 1000 || Math.max(0, reset * 1000 - Date.now()) || 1500 * (i + 1))
        if (i < tries - 1) { await new Promise((r) => setTimeout(r, wait)); continue }
        throw new Error(`GitHub rate limit (${res.status})`)
      }
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${new URL(url).pathname}`)
      return await res.json()
    } catch (e) {
      last = e
      if (e.message?.startsWith('HTTP 4')) throw e
      if (i < tries - 1) await new Promise((r) => setTimeout(r, 800 * (i + 1)))
    } finally { clearTimeout(timer) }
  }
  throw last
}

const gql = (token, query, variables = {}) => req('https://api.github.com/graphql', {
  method: 'POST',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({ query, variables })
}).then((r) => {
  if (r.errors?.length) throw new Error('GraphQL: ' + r.errors.map((e) => e.message).join('; '))
  return r.data
})

async function restAll(pathname, token) {
  const out = []
  for (let page = 1; page <= 20; page++) {
    const sep = pathname.includes('?') ? '&' : '?'
    const batch = await req(`https://api.github.com${pathname}${sep}per_page=100&page=${page}`,
      token ? { headers: { Authorization: `Bearer ${token}` } } : {})
    if (!Array.isArray(batch)) break
    out.push(...batch)
    if (batch.length < 100) break
  }
  return out
}

function streaks(days, start, end) {
  let run = 0, best = 0, active = 0
  for (let ms = +start; ms <= +end; ms += DAY) {
    const v = Number(days[new Date(ms).toISOString().slice(0, 10)] || 0)
    if (v > 0) { run++; best = Math.max(best, run); active++ } else run = 0
  }
  let cur = 0
  for (let ms = +end; ms >= +start; ms -= DAY) {
    const v = Number(days[new Date(ms).toISOString().slice(0, 10)] || 0)
    if (v > 0) cur++
    else if (ms !== +end) break
  }
  return { currentStreak: cur, longestStreak: best, activeDays: active }
}

async function fetchWithToken(token, login, previous) {
  const user = await gql(token, `query($login:String!){user(login:$login){createdAt
    pullRequests(states:[OPEN,CLOSED,MERGED],first:1){totalCount}
    issues(states:[OPEN,CLOSED],first:1){totalCount}}}`, { login })
  const u = user.user
  if (!u) throw new Error('GitHub user not found')
  const merged = await gql(token, `query($login:String!){user(login:$login){pullRequests(states:[MERGED],first:1){totalCount}}}`, { login })
  const totalPullRequests = Number(u.pullRequests?.totalCount ?? 0)
  const mergedPullRequests = Number(merged.user?.pullRequests?.totalCount ?? 0)

  // Non-overlapping calendar-year GraphQL ranges: totalCommitContributions counts commits only.
  const createdYear = new Date(u.createdAt).getUTCFullYear()
  const thisYear = new Date().getUTCFullYear()
  const days = {}
  let totalCommits = 0, totalContributions = 0
  let firstDay = null, lastDay = null
  for (let y = createdYear; y <= thisYear; y++) {
    const from = `${y}-01-01T00:00:00Z`
    const to = `${y + 1}-01-01T00:00:00Z`
    const cal = await gql(token, `query($login:String!,$from:DateTime!,$to:DateTime!){user(login:$login){
      contributionsCollection(from:$from,to:$to){totalCommitContributions
      contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}`, { login, from, to })
    const cc = cal.user?.contributionsCollection
    if (!cc) continue
    totalCommits += Number(cc.totalCommitContributions || 0)
    for (const w of cc.contributionCalendar?.weeks || []) {
      for (const d of w.contributionDays || []) {
        const n = Number(d.contributionCount || 0)
        if (n > 0) {
          days[d.date] = n
          totalContributions += n
          if (!firstDay || d.date < firstDay) firstDay = d.date
          if (!lastDay || d.date > lastDay) lastDay = d.date
        }
      }
    }
  }
  const endMs = Date.parse((lastDay || new Date().toISOString().slice(0, 10)) + 'T00:00:00Z')
  const weekStart = new Date(endMs - (endMs % DAY))
  weekStart.setUTCDate(weekStart.getUTCDate() - weekStart.getUTCDay() - 16 * 7)
  const calendarStart = weekStart.toISOString().slice(0, 10)
  const calendarEnd = new Date(endMs).toISOString().slice(0, 10)
  const historyStart = firstDay || u.createdAt.slice(0, 10)
  const s = streaks(days, +new Date(historyStart + 'T00:00:00Z'), endMs)
  const all = await restAll(`/users/${encodeURIComponent(login)}/repos?type=owner&sort=updated`, token)
  const counts = {}
  let totalStars = 0
  for (const r of all) {
    if (r.fork || r.private) continue
    totalStars += Number(r.stargazers_count || 0)
    const lang = r.language || 'Other'
    counts[lang] = (counts[lang] || 0) + 1
  }
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 4)
  const languages = Object.fromEntries(top)
  const other = Object.entries(counts).filter(([k]) => !(k in languages)).reduce((n, [, v]) => n + v, 0)
  if (other) languages.Other = other
  // Trailing 5 calendar months ending at calendarEnd, always chronological.
  const months = []
  const endDate = new Date(calendarEnd + 'T00:00:00Z')
  for (let k = 4; k >= 0; k--) {
    const label = new Date(Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth() - k, 1))
      .toLocaleString('en-US', { timeZone: 'UTC', month: 'short' })
    months.push({ month: label, count: 0 })
  }
  for (const [date, count] of Object.entries(days)) {
    const label = new Date(date + 'T00:00:00Z').toLocaleString('en-US', { timeZone: 'UTC', month: 'short' })
    const slot = months.find((m) => m.month === label)
    if (slot) slot.count += Number(count || 0)
  }
  return {
    generatedAt: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    asOf: calendarEnd, username: login, historyStart,
    totalPullRequests, mergedPullRequests, totalStars,
    totalCommits,
    commitCoverage: `GitHub GraphQL totalCommitContributions, calendar years ${createdYear}–${thisYear} (UTC)`,
    totalContributions, activeDays: s.activeDays,
    currentStreak: s.currentStreak, longestStreak: s.longestStreak,
    calendarStart, calendarEnd, months, languages, days,
    sources: {
      pullRequests: 'GitHub GraphQL user.pullRequests (states OPEN, CLOSED, MERGED)',
      merged: 'GitHub GraphQL user.pullRequests (states MERGED)',
      commits: 'GitHub GraphQL contributionsCollection.totalCommitContributions per calendar year',
      contributions: 'GitHub GraphQL contributionCalendar daily counts (includes commits, PRs, issues, reviews)',
      languages: 'GitHub REST public repos: one primary language per labeled repository',
      totalStars: 'GitHub REST /users/{login}/repos paginated: sum stargazers_count of owned public non-fork repos'
    }
  }
}

async function fetchWithoutToken(login, previous) {
  const q = (s) => encodeURIComponent(`author:${login} type:pr ${s}`)
  const [all, merged, repos] = await Promise.all([
    req(`https://api.github.com/search/issues?q=${q('')}&per_page=1`),
    req(`https://api.github.com/search/issues?q=${q('is:merged')}&per_page=1`),
    restAll(`/users/${encodeURIComponent(login)}/repos?type=owner&sort=updated`, '')
  ])
  const totalStars = repos.filter((r) => !r.fork && !r.private)
    .reduce((n, r) => n + Number(r.stargazers_count || 0), 0)
  return {
    ...previous,
    generatedAt: new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
    totalPullRequests: Number(all.total_count || 0),
    mergedPullRequests: Number(merged.total_count || 0),
    totalStars,
    sources: {
      ...(previous.sources || {}),
      pullRequests: 'GitHub REST search/issues (author:' + login + ' type:pr)',
      merged: 'GitHub REST search/issues (is:merged)',
      totalStars: 'GitHub REST /users/{login}/repos paginated: sum stargazers_count of owned public non-fork repos',
      commits: previous.totalCommits == null
        ? 'Pending authenticated GraphQL run: lifetime totalCommitContributions'
        : previous.sources?.commits
    }
  }
}

function run() {
  const token = process.env.GITHUB_TOKEN || ''
  const profile = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/profile.json'), 'utf8'))
  const login = process.env.GH_LOGIN || profile.username
  const prev = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/statistics.json'), 'utf8'))
  return (token ? fetchWithToken(token, login, prev) : fetchWithoutToken(login, prev)).then((next) => {
    const tmp = path.join(ROOT, 'data/statistics.json.tmp')
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2) + '\n')
    fs.renameSync(tmp, path.join(ROOT, 'data/statistics.json'))
    return next
  })
}

if (require.main === module) {
  run().then((s) => console.log(`Statistics: PRs ${s.totalPullRequests}, merged ${s.mergedPullRequests}, commits ${s.totalCommits ?? 'pending auth'}, contributions ${s.totalContributions}, streak ${s.currentStreak}/${s.longestStreak}`))
    .catch((e) => { console.error('Statistics fetch failed; last good snapshot preserved:', e.message); process.exitCode = 1 })
}
module.exports = { run, fetchWithToken, fetchWithoutToken }
