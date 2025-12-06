import { useEffect, useRef, useState } from 'react'
import * as L from 'leaflet'
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'
import { Place } from '../types'
import { createIntent } from '../lib/api'

interface MapViewProps {
  onPlaceSelected?: (place: Place) => void
}

export default function MapView({ onPlaceSelected }: MapViewProps) {
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)
  const markLayerRef = useRef<L.LayerGroup | null>(null)
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [error, setError] = useState<string | null>(null)
  type MarkType = 'traveler' | 'local'
  interface UserMark { id: string; lat: number; lon: number; title?: string; type: MarkType }
  const [userMarks, setUserMarks] = useState<UserMark[]>([])
  const [markType, setMarkType] = useState<MarkType>('traveler')
  const [intentDate, setIntentDate] = useState<string>('')
  const [intentPurpose, setIntentPurpose] = useState<string>('')
  const [actionMsg, setActionMsg] = useState<string>('')

  useEffect(() => {
    if (mapRef.current) return
    // 修正默认图标资源路径，避免打包后图标缺失
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: markerIcon2x,
      iconUrl: markerIcon,
      shadowUrl: markerShadow,
    })
    const map = L.map('wocon-map', {
      center: [20, 0],
      zoom: 2,
      worldCopyJump: true,
      attributionControl: true,
    })
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> 贡献者',
      maxZoom: 19,
    }).addTo(map)
    mapRef.current = map

    // 用户标注图层
    const layer = L.layerGroup().addTo(map)
    markLayerRef.current = layer

    // 点击地图添加标注
    map.on('click', (e) => {
      addUserMarker(e.latlng.lat, e.latlng.lng, markType)
    })

    // 加载本地已保存标注
    try {
      const saved = JSON.parse(localStorage.getItem('wocon.userMarks') || '[]')
      if (Array.isArray(saved)) {
        saved.forEach((m: any) => {
          if (m && typeof m.lat === 'number' && typeof m.lon === 'number') {
            addUserMarker(m.lat, m.lon, m.type === 'local' ? 'local' : 'traveler', m.title, m.id, false)
          }
        })
        setUserMarks(saved)
      }
    } catch {}
  }, [])

  function iconFor(type: MarkType) {
    return L.divIcon({
      className: 'wocon-divicon',
      html: `<span class="marker-dot ${type}"></span>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
      popupAnchor: [0, -8],
    })
  }

  function addUserMarker(
    lat: number,
    lon: number,
    type: MarkType = 'traveler',
    title?: string,
    id?: string,
    pushState: boolean = true,
  ) {
    if (!mapRef.current || !markLayerRef.current) return
    const mkId = id || `m-${Date.now()}-${Math.round(Math.random() * 1e6)}`
    const mk = L.marker([lat, lon], { icon: iconFor(type), draggable: true })
      .bindPopup(
        `<div>
          <strong>${title || '未命名标注'}</strong>
          <div style="margin:4px 0;">${lat.toFixed(5)}, ${lon.toFixed(5)}</div>
          <div style="display:flex; gap:6px;">
            <button id="edit-${mkId}">编辑名称</button>
            <button id="type-${mkId}">${type === 'traveler' ? '设为当地' : '设为旅者'}</button>
            <button id="del-${mkId}" style="color:#fca5a5">删除</button>
            <button id="match-${mkId}" style="color:#0b0e12; background:#60a5fa; border:none; border-radius:6px; padding:2px 6px;">发起匹配</button>
            <button id="fav-${mkId}" style="color:#0b0e12; background:#ffd166; border:none; border-radius:6px; padding:2px 6px;">收藏</button>
          </div>
          <div style="margin-top:6px; display:flex; gap:8px;">
            <a href="https://www.google.com/maps?q=${lat},${lon}" target="_blank" rel="noreferrer">Google 地图</a>
            <a href="https://www.airbnb.com/s/homes?search_type=filter_change&query=${encodeURIComponent(title || '标注位置')}" target="_blank" rel="noreferrer">Airbnb</a>
          </div>
        </div>`
      )
      .addTo(markLayerRef.current)

    // 右键删除该标注
    mk.on('contextmenu', () => {
      markLayerRef.current!.removeLayer(mk)
      setUserMarks((arr) => arr.filter((p) => p.id !== mkId))
    })

    // 拖拽更新坐标
    mk.on('dragend', () => {
      const pos = mk.getLatLng()
      setUserMarks((arr) => arr.map((p) => (p.id === mkId ? { ...p, lat: pos.lat, lon: pos.lng } : p)))
    })

    // 绑定弹窗按钮事件
    mk.on('popupopen', () => {
      const editBtn = document.getElementById(`edit-${mkId}`)
      const delBtn = document.getElementById(`del-${mkId}`)
      const typeBtn = document.getElementById(`type-${mkId}`)
      const matchBtn = document.getElementById(`match-${mkId}`)
      const favBtn = document.getElementById(`fav-${mkId}`)
      editBtn?.addEventListener('click', () => {
        const name = window.prompt('输入标注名称：', title || '')
        if (name != null) {
          mk.setPopupContent(
            `<div>
              <strong>${name || '未命名标注'}</strong>
              <div style="margin:4px 0;">${lat.toFixed(5)}, ${lon.toFixed(5)}</div>
              <div style="display:flex; gap:6px;">
                <button id="edit-${mkId}">编辑名称</button>
                <button id="type-${mkId}">${type === 'traveler' ? '设为当地' : '设为旅者'}</button>
                <button id="del-${mkId}" style="color:#fca5a5">删除</button>
              </div>
            </div>`
          )
          setUserMarks((arr) => arr.map((p) => (p.id === mkId ? { ...p, title: name } : p)))
        }
      })
      delBtn?.addEventListener('click', () => {
        markLayerRef.current!.removeLayer(mk)
        setUserMarks((arr) => arr.filter((p) => p.id !== mkId))
      })
      typeBtn?.addEventListener('click', () => {
        const next: MarkType = type === 'traveler' ? 'local' : 'traveler'
        mk.setIcon(iconFor(next))
        mk.setPopupContent(
          `<div>
            <strong>${title || '未命名标注'}</strong>
            <div style="margin:4px 0;">${lat.toFixed(5)}, ${lon.toFixed(5)}</div>
            <div style="display:flex; gap:6px;">
              <button id="edit-${mkId}">编辑名称</button>
              <button id="type-${mkId}">${next === 'traveler' ? '设为当地' : '设为旅者'}</button>
              <button id="del-${mkId}" style="color:#fca5a5">删除</button>
              <button id="match-${mkId}" style="color:#0b0e12; background:#60a5fa; border:none; border-radius:6px; padding:2px 6px;">发起匹配</button>
              <button id="fav-${mkId}" style="color:#0b0e12; background:#ffd166; border:none; border-radius:6px; padding:2px 6px;">收藏</button>
            </div>
            <div style="margin-top:6px; display:flex; gap:8px;">
              <a href="https://www.google.com/maps?q=${lat},${lon}" target="_blank" rel="noreferrer">Google 地图</a>
              <a href="https://www.airbnb.com/s/homes?search_type=filter_change&query=${encodeURIComponent(title || '标注位置')}" target="_blank" rel="noreferrer">Airbnb</a>
            </div>
          </div>`
        )
        setUserMarks((arr) => arr.map((p) => (p.id === mkId ? { ...p, type: next } : p)))
      })

      matchBtn?.addEventListener('click', async () => {
        try {
          setActionMsg('匹配提交中…')
          await createIntent({
            user_id: 1,
            place_name: title || '用户标注',
            lat,
            lon,
            date: intentDate || undefined,
            purpose: intentPurpose || undefined,
          })
          setActionMsg('已提交匹配意图！请在“人脉”页查看。')
        } catch (e: any) {
          setActionMsg(e?.message || '匹配提交失败')
        }
      })
      favBtn?.addEventListener('click', () => {
        setActionMsg('已收藏该标注（示例）')
      })
    })

    if (pushState) {
      setUserMarks((arr) => [...arr, { id: mkId, lat, lon, title, type }])
    }
  }

  // 持久化用户标注
  useEffect(() => {
    try {
      localStorage.setItem('wocon.userMarks', JSON.stringify(userMarks))
    } catch {}
  }, [userMarks])

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (!query.trim()) return
    setSearching(true)
    setError(null)
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query.trim())}`
      const res = await fetch(url, {
        headers: {
          'Accept-Language': 'zh-CN,zh;q=0.9',
          // Nominatim 要求提供有效的 User-Agent 以便识别客户端
          'User-Agent': 'Wocon/@preview (contact: wocon.example)'
        },
      })
      if (!res.ok) {
        throw new Error(`搜索服务响应异常：${res.status}`)
      }
      const data: any[] = await res.json()
      if (data.length === 0) return
      const item = data[0]
      const lat = parseFloat(item.lat)
      const lon = parseFloat(item.lon)
      const name: string = item.display_name || query.trim()

      if (mapRef.current) {
        mapRef.current.setView([lat, lon], 12)
      }
      if (markerRef.current) {
        markerRef.current.remove()
        markerRef.current = null
      }
      // 修正默认图标资源路径，避免打包后图标缺失
      const marker = L.marker([lat, lon])
      marker.addTo(mapRef.current!)
      marker.bindPopup(`<strong>${name}</strong>`).openPopup()
      markerRef.current = marker

      onPlaceSelected?.({ name, lat, lon })
    } catch (err: any) {
      setError(err?.message || '搜索失败，请稍后重试')
    } finally {
      setSearching(false)
    }
  }

  return (
    <div className="map-wrapper">
      <div id="wocon-map" className="map-canvas" />

      <form className="map-search" onSubmit={handleSearch} role="search">
        <input
          type="text"
          placeholder="搜索目的地或城市…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="submit" disabled={searching}>
          {searching ? '搜索中…' : '搜索'}
        </button>
        <span style={{ marginLeft: 8, display: 'inline-flex', gap: 6 }}>
          <button
            type="button"
            className={markType === 'traveler' ? 'active' : ''}
            onClick={() => setMarkType('traveler')}
            title="以旅者样式添加标注"
          >旅者标注</button>
          <button
            type="button"
            className={markType === 'local' ? 'active' : ''}
            onClick={() => setMarkType('local')}
            title="以当地样式添加标注"
          >当地标注</button>
        </span>
        <div style={{ display:'inline-flex', gap:6, marginLeft:8 }}>
          <input
            type="date"
            value={intentDate}
            onChange={(e) => setIntentDate(e.target.value)}
            title="行程日期"
          />
          <input
            type="text"
            placeholder="目标类型/目的：徒步、学习、探访…"
            value={intentPurpose}
            onChange={(e) => setIntentPurpose(e.target.value)}
            title="出行目的"
          />
        </div>
        <button
          type="button"
          onClick={() => {
            // 清空所有用户标注
            if (markLayerRef.current) {
              markLayerRef.current.clearLayers()
            }
            setUserMarks([])
          }}
          style={{ marginLeft: 8 }}
        >
          清空标注
        </button>
        {error && (
          <span style={{ color: '#fca5a5', marginLeft: 8 }}>
            {error}
          </span>
        )}
        <div style={{ marginTop: 6, fontSize: 12, opacity: 0.8 }}>
          提示：单击地图添加标注（可拖拽），右键或弹窗可删除；支持命名与切换类型。
        </div>
        {actionMsg && (
          <div style={{ marginTop: 6, fontSize: 12, color: '#60a5fa' }}>{actionMsg}</div>
        )}
      </form>

      {/* 漂浮功能按钮 */}
      <div className="floating-actions">
        <button onClick={() => setActionMsg('打开我的行程（占位）')}>我的行程</button>
        <button onClick={() => setActionMsg('创建愿望（占位）')}>创建愿望</button>
      </div>
    </div>
  )
}
