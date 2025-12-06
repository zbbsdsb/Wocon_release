import { useState } from 'react'

interface Message {
  id: number
  text: string
  me: boolean
}

export default function ChatPlaceholder() {
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, text: '嗨！很高兴认识你～', me: false },
  ])

  function send() {
    const t = input.trim()
    if (!t) return
    setMessages((m) => [...m, { id: Date.now(), text: t, me: true }])
    setInput('')
  }

  return (
    <div className="chat-box">
      <h4>简易聊天（占位）</h4>
      <div className="chat-messages" aria-live="polite">
        {messages.map((m) => (
          <div key={m.id} className={`msg ${m.me ? 'me' : 'peer'}`}>{m.text}</div>
        ))}
      </div>
      <div className="chat-input">
        <input
          type="text"
          placeholder="输入消息…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button onClick={send}>发送</button>
      </div>
    </div>
  )
}
