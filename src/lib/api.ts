export const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${SERVER_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    ...init,
  })
  if (!res.ok) throw new Error(`请求失败：${res.status}`)
  return res.json()
}

export interface CreateIntentPayload {
  user_id?: number
  place_name: string
  lat: number
  lon: number
  date?: string
  purpose?: string
}

export async function createIntent(payload: CreateIntentPayload) {
  return request('/intents', { method: 'POST', body: JSON.stringify(payload) })
}

export async function listIntents() {
  return request('/intents')
}
