/**
 * 热点素材中心 · 轻量 API 服务
 * 用法：npm run server
 */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')

function loadEnv(file) {
  try {
    const text = fs.readFileSync(file, 'utf8')
    for (const line of text.split('\n')) {
      const t = line.trim()
      if (!t || t.startsWith('#')) continue
      const i = t.indexOf('=')
      if (i < 0) continue
      const k = t.slice(0, i).trim()
      let v = t.slice(i + 1).trim().replace(/^['"]|['"]$/g, '')
      if (!(k in process.env)) process.env[k] = v
    }
  } catch {}
}

loadEnv(path.join(root, '.env'))

const PORT = Number(process.env.PORT || 8090)
const NEWS_DATA_DIR = path.resolve(
  root,
  process.env.NEWS_DATA_DIR || './data',
)

function json(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
  })
  res.end(JSON.stringify(body))
}

function readNewsData() {
  let entries
  try {
    entries = fs.readdirSync(NEWS_DATA_DIR, { withFileTypes: true })
  } catch {
    return { ok: false, error: '无法读取新闻数据目录' }
  }

  const files = []
  for (const e of entries) {
    if (e.isDirectory()) continue
    const name = e.name
    if (!name.startsWith('素材-') || !name.endsWith('.json')) continue
    try {
      const raw = fs.readFileSync(path.join(NEWS_DATA_DIR, name), 'utf8')
      const one = JSON.parse(raw)
      if (!one.items?.length) continue
      files.push({
        date: name.slice(3, -5),
        resp: one,
      })
    } catch {}
  }

  files.sort((a, b) => (a.date < b.date ? 1 : -1))

  if (files.length === 0) {
    return { ok: false, error: '暂无新闻素材数据，请先运行 npm run fetch' }
  }

  const items = []
  let latestDate = files[0].date
  let latestGen = ''
  let idx = 0
  for (const f of files) {
    if (f.resp.generatedAt) latestGen = f.resp.generatedAt
    for (const it of f.resp.items) {
      idx++
      items.push({ ...it, index: idx })
    }
  }

  return {
    ok: true,
    date: latestDate,
    generatedAt: latestGen,
    total: items.length,
    items,
  }
}

const server = http.createServer((req, res) => {
  const url = req.url?.split('?')[0] || '/'

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    })
    return res.end()
  }

  if (url === '/api/health' || url === '/health') {
    return json(res, 200, { ok: true, service: 'hot-news-hub' })
  }

  if (url === '/api/news' && req.method === 'GET') {
    return json(res, 200, readNewsData())
  }

  json(res, 404, { ok: false, error: 'Not Found' })
})

server.listen(PORT, () => {
  console.log(`hot-news-hub API → http://127.0.0.1:${PORT}`)
  console.log(`数据目录 → ${NEWS_DATA_DIR}`)
})
