import express from 'express'
import cors from 'cors'
import path from 'path'
import fs from 'fs'
import Database from 'better-sqlite3'

const app = express()
app.use(express.json())
app.use(cors({ origin: [/^http:\/\/localhost:\d+$/, /^http:\/\/127\.0\.0\.1:\d+$/], credentials: false }))

// 初始化数据库文件夹与连接
const dataDir = path.resolve(process.cwd(), 'data')
fs.mkdirSync(dataDir, { recursive: true })
const dbPath = path.join(dataDir, 'wocon.db')
const db = new Database(dbPath)
db.pragma('journal_mode = WAL')

// 初始化表结构
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  email TEXT,
  score INTEGER DEFAULT 75,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS intents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  place_name TEXT,
  lat REAL,
  lon REAL,
  date TEXT,
  purpose TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS matches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  intent_id INTEGER,
  partner_intent_id INTEGER,
  status TEXT DEFAULT 'bound',
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ratings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  match_id INTEGER,
  rater_user_id INTEGER,
  score INTEGER,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  match_id INTEGER,
  sender_user_id INTEGER,
  text TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
`)

// 简单健康检查
app.get('/health', (req, res) => {
  res.json({ ok: true })
})

// 创建意图
app.post('/intents', (req, res) => {
  const { user_id = null, place_name, lat, lon, date, purpose } = req.body || {}
  if (!place_name || lat == null || lon == null) {
    return res.status(400).json({ error: '缺少必需字段: place_name/lat/lon' })
  }
  const stmt = db.prepare(
    'INSERT INTO intents (user_id, place_name, lat, lon, date, purpose) VALUES (?, ?, ?, ?, ?, ?)'
  )
  const info = stmt.run(user_id, place_name, lat, lon, date || null, purpose || null)
  const row = db.prepare('SELECT * FROM intents WHERE id = ?').get(info.lastInsertRowid)
  res.json(row)
})

// 列出意图（简化）
app.get('/intents', (req, res) => {
  const rows = db.prepare('SELECT * FROM intents ORDER BY id DESC LIMIT 100').all()
  res.json(rows)
})

// 解绑后评分：记录评分并更新用户分数（M = x - 3，clamp 0..100）
app.post('/ratings', (req, res) => {
  const { match_id, rater_user_id, score } = req.body || {}
  const x = Number(score)
  if (!match_id || !rater_user_id || !Number.isFinite(x) || x < 1 || x > 5) {
    return res.status(400).json({ error: '参数不合法：match_id/rater_user_id/score(1-5)' })
  }
  const insert = db.prepare('INSERT INTO ratings (match_id, rater_user_id, score) VALUES (?, ?, ?)')
  const info = insert.run(match_id, rater_user_id, x)

  // 更新用户分数
  const user = db.prepare('SELECT score FROM users WHERE id = ?').get(rater_user_id)
  if (user) {
    const M = x - 3
    const next = Math.max(0, Math.min(100, Math.round(user.score + M)))
    db.prepare('UPDATE users SET score = ? WHERE id = ?').run(next, rater_user_id)
  }

  const row = db.prepare('SELECT * FROM ratings WHERE id = ?').get(info.lastInsertRowid)
  res.json(row)
})

// 消息：创建与查询
app.post('/messages', (req, res) => {
  const { match_id, sender_user_id, text } = req.body || {}
  if (!match_id || !sender_user_id || !text) {
    return res.status(400).json({ error: '参数不合法：match_id/sender_user_id/text' })
  }
  const info = db.prepare('INSERT INTO messages (match_id, sender_user_id, text) VALUES (?, ?, ?)')
    .run(match_id, sender_user_id, String(text))
  const row = db.prepare('SELECT * FROM messages WHERE id = ?').get(info.lastInsertRowid)
  res.json(row)
})

app.get('/messages', (req, res) => {
  const matchId = Number(req.query.match_id)
  if (!Number.isFinite(matchId)) return res.status(400).json({ error: '缺少 match_id' })
  const rows = db.prepare('SELECT * FROM messages WHERE match_id = ? ORDER BY id ASC').all(matchId)
  res.json(rows)
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log(`Wocon server listening on http://localhost:${PORT}`)
})

