import { useState } from 'react'
import MapView from './components/MapView'
import DetailsPanel from './components/DetailsPanel'
import SafetyNotice from './components/SafetyNotice'
import { Place } from './types'

type TabKey = '详情' | '人脉' | '我的'

export default function App() {
  const [tab, setTab] = useState<TabKey>('详情')
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null)

  return (
    <div className="app-shell">
      <div className="content">
        <div className="left-map">
          <MapView onPlaceSelected={setSelectedPlace} />
        </div>
        <div className="right-panel">
          <DetailsPanel tab={tab} onTabChange={setTab} place={selectedPlace} />
        </div>
      </div>

      <div className="bottom-bar">
        {(['详情', '人脉', '我的'] as TabKey[]).map((t) => (
          <button
            key={t}
            className={`tab-btn ${tab === t ? 'active' : ''}`}
            onClick={() => setTab(t)}
            aria-pressed={tab === t}
          >
            {t}
          </button>
        ))}
      </div>

      <SafetyNotice />
    </div>
  )
}
