import { useState } from 'react'

interface Intent {
  date?: string
  purpose?: string
}

export default function MatchForm({ onSubmit }: { onSubmit: (i: Intent) => void }) {
  const [date, setDate] = useState<string>('')
  const [purpose, setPurpose] = useState<string>('')

  return (
    <form
      className="match-form"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit({ date, purpose })
      }}
    >
      <h4>填写匹配意图</h4>
      <div className="form-row">
        <label>
          大概日期：
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      <div className="form-row">
        <label>
          主要目的：
          <input
            type="text"
            placeholder="如：徒步、潜水、艺术展…"
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
          />
        </label>
      </div>
      <button type="submit">提交匹配意图</button>
    </form>
  )
}
