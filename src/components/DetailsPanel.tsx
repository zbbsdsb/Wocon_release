import { useMemo, useState } from 'react'
import MatchForm from './MatchForm'
import { createIntent, listIntents } from '../lib/api'
import ChatPlaceholder from './ChatPlaceholder'
import { computeNewScore } from '../lib/scoring'
import { Place } from '../types'

type TabKey = '详情' | '人脉' | '我的'

interface Props {
  tab: TabKey
  onTabChange: (t: TabKey) => void
  place: Place | null
}

export default function DetailsPanel({ tab, onTabChange, place }: Props) {
  return (
    <div className="panel">
      {tab === '详情' && <DetailsTab place={place} />}
      {tab === '人脉' && <NetworkTab place={place} />}
      {tab === '我的' && <ProfileTab />}
    </div>
  )
}

function DetailsTab({ place }: { place: Place | null }) {
  const [currentScore, setCurrentScore] = useState(75)
  const [rating, setRating] = useState(3)
  const nextScore = useMemo(() => computeNewScore(currentScore, rating), [currentScore, rating])
  const [submitMsg, setSubmitMsg] = useState<string>('')

  return (
    <div className="tab">
      <h2>详情</h2>
      {!place && <p>在左侧地图搜索你即将去或想去的地方。</p>}
      {place && (
        <div className="place-card">
          <h3>{place.name}</h3>
          <p>
            位置：{place.lat.toFixed(4)}, {place.lon.toFixed(4)}
          </p>
          <div className="links">
            <a
              href={`https://www.google.com/maps?q=${place.lat},${place.lon}`}
              target="_blank"
              rel="noreferrer"
            >
              打开 Google 地图
            </a>
            <a
              href={`https://www.airbnb.com/s/homes?search_type=filter_change&place_id=&query=${encodeURIComponent(place.name)}`}
              target="_blank"
              rel="noreferrer"
            >
              打开 Airbnb
            </a>
          </div>
        </div>
      )}

      <MatchForm
        onSubmit={async (intent) => {
          if (!place) {
            setSubmitMsg('请先在左侧地图选择一个地点')
            return
          }
          try {
            setSubmitMsg('提交中…')
            await createIntent({
              user_id: 1,
              place_name: place.name,
              lat: place.lat,
              lon: place.lon,
              date: intent.date,
              purpose: intent.purpose,
            })
            setSubmitMsg('已提交匹配意图！可到“人脉”页查看。')
          } catch (e: any) {
            setSubmitMsg(e?.message || '提交失败，请稍后再试')
          }
        }}
      />
      {submitMsg && <p style={{ color: '#60a5fa' }}>{submitMsg}</p>}

      <div className="rating-box">
        <h4>关系解绑后评分示例</h4>
        <div className="rating-row">
          <label>
            当前分数：
            <input
              type="number"
              value={currentScore}
              onChange={(e) => setCurrentScore(Number(e.target.value))}
              min={0}
              max={100}
            />
          </label>
          <label>
            给出的评分：
            <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
              {[1, 2, 3, 4, 5].map((x) => (
                <option key={x} value={x}>
                  {x} 分
                </option>
              ))}
            </select>
          </label>
        </div>
        <p>评分规则：M = x - 3；新分数 = clamp(当前 + M, 0, 100)</p>
        <p>新分数：{nextScore}</p>
      </div>

      <ChatPlaceholder />
    </div>
  )
}

function NetworkTab({ place }: { place: Place | null }) {
  const [intents, setIntents] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')

  async function refresh() {
    setLoading(true)
    setMsg('')
    try {
      const data = await listIntents()
      setIntents(data)
    } catch (e: any) {
      setMsg(e?.message || '加载失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="tab">
      <h2>人脉</h2>
      <p>展示最近提交的匹配意图（来自后端）。</p>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={refresh} disabled={loading}>
          {loading ? '加载中…' : '刷新列表'}
        </button>
        {msg && <span style={{ color: '#fca5a5' }}>{msg}</span>}
      </div>
      <ul className="list">
        {intents.map((it) => (
          <li key={it.id}>
            {it.place_name} · {it.date || '未填写日期'} · {it.purpose || '未填写目的'}
          </li>
        ))}
      </ul>
      {!place && <p>提示：在“详情”页选择地点并提交意图，可更精准匹配。</p>}
    </div>
  )
}

function ProfileTab() {
  return (
    <div className="tab">
      <h2>我的</h2>
      <p>这里展示你的基础资料、账户安全与隐私设置（占位）。</p>
      <ul className="list">
        <li>绑定 Facebook/LinkedIn（可选）</li>
        <li>真实身份与资料核验（优先保障安全）</li>
        <li>消息通知与屏蔽设置</li>
      </ul>
    </div>
  )
}
