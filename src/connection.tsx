import { useEffect, useState } from 'react'
import { LoaderCircle, RefreshCw, CloudOff, ShieldAlert, DownloadCloud } from 'lucide-react'
import type { Progress, Stage } from './provider'
import type { Study } from './study'

export const sourceItem =
  'https://noaa.maps.arcgis.com/home/item.html?id=8f779d13d31449adb963837511bd5b95'
export const serviceTerms = 'https://www.esri.com/en-us/legal/terms/web-site-service'
export const sourceRecord = 'https://www.fisheries.noaa.gov/inport/item/72522'
export const loading = (stage: Stage) => ['loading', 'checking', 'drawing'].includes(stage)
export type Connection = Progress & { retry: () => void; local: boolean; waiting: number }
function conserve() {
  const net = (
    navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
  ).connection
  return !!(net?.saveData || net?.effectiveType?.includes('2g'))
}
export function useProvider(active: boolean, local: boolean, onStudy: (s: Study) => void) {
  const [started, start] = useState(() => active && !local && !conserve())
  const [progress, set] = useState<Progress>({ stage: started ? 'loading' : 'idle' })
  const [attempt, retry] = useState(0)
  const [now, tick] = useState(Date.now)
  useEffect(() => {
    if (!active || local || started || conserve()) return
    start(true)
  }, [active, local, started])
  const waiting = Math.max(0, Math.ceil(((progress.retryAt || 0) - now) / 1000))
  useEffect(() => {
    if (!waiting) return
    const id = setInterval(() => tick(Date.now()), 1000)
    return () => clearInterval(id)
  }, [!!waiting])
  useEffect(() => {
    if (local || !started) return
    if (!navigator.onLine) {
      set({ stage: 'offline' })
      return
    }
    set({ stage: 'loading' })
    let worker: Worker | undefined,
      closed = false
    const stop = () => {
      closed = true
      clearTimeout(timer)
      worker?.terminate()
    }
    const timer = setTimeout(() => {
      stop()
      set({ stage: 'timeout' })
    }, 60000)
    try {
      worker = new Worker(new URL('./provider.worker.ts', import.meta.url), { type: 'module' })
      worker.onerror = (e) => {
        e.preventDefault()
        stop()
        set({ stage: 'failed' })
      }
      worker.onmessage = ({ data }: { data: Progress & { study?: Study } }) => {
        if (closed) return
        if (!loading(data.stage)) stop()
        if (data.study) onStudy(data.study)
        tick(Date.now())
        set({ stage: data.stage, bytes: data.bytes, retryAt: data.retryAt })
      }
      worker.postMessage('load')
    } catch {
      stop()
      set({ stage: 'failed' })
    }
    return stop
  }, [started, attempt, local, onStudy])
  return {
    ...progress,
    local,
    waiting,
    retry() {
      if (!waiting) {
        start(true)
        retry((n) => n + 1)
      }
    },
  }
}
const messages: Record<Stage, [string, string]> = {
  idle: ['Load sightings', 'Load 445 quadrats directly from NOAA via Esri (about 4.4 MB).'],
  loading: ['Loading sighting records', 'NOAA Fisheries via ArcGIS Online · about 4.4 MB'],
  checking: ['Checking the source', 'Comparing the records and boundaries with the study.'],
  drawing: ['Drawing the map', 'Calculating seasonal ranks and checking neighborhoods.'],
  failed: ['NOAA layer unavailable', 'Check your connection or try again later.'],
  offline: ['You’re offline', 'Reconnect to load the NOAA layer.'],
  changed: [
    'Source verification failed',
    'The response differs from the verified study. Historical tests cannot be applied safely.',
  ],
  busy: ['Provider temporarily busy', 'NOAA’s service has asked us to wait.'],
  timeout: ['The request timed out', 'The connection to NOAA took too long.'],
  ready: ['', ''],
}
export function ConnectionPanel({ state }: { state: Connection }) {
  const { stage, bytes, waiting, retry } = state
  if (state.local || stage === 'ready') return null
  const [title, description] = messages[stage],
    running = loading(stage)
  const Icon = running
    ? LoaderCircle
    : stage === 'changed'
      ? ShieldAlert
      : stage === 'idle'
        ? DownloadCloud
        : CloudOff
  return (
    <div className="legend float connection" data-state={stage}>
      <div role="status" aria-live="polite">
        <strong>
          <Icon size={17} className={running ? 'spin' : ''} />
          {title}
        </strong>
        <small>{description}</small>
      </div>
      {running ? (
        <progress
          aria-label="Preparing study map"
          max={100}
          value={
            stage === 'checking'
              ? 94
              : stage === 'drawing'
                ? 98
                : bytes
                  ? Math.min(91, (92 * bytes) / 11732555)
                  : undefined
          }
        />
      ) : (
        <>
          <small>Study summaries remain available.</small>
          <div className="retry">
            <button className="textbtn" onClick={retry} disabled={!!waiting}>
              <RefreshCw size={14} />
              {waiting ? 'Retry in ' + waiting + 's' : stage === 'idle' ? 'Load map' : 'Retry'}
            </button>
            <a href={sourceItem} target="_blank" rel="noreferrer">
              NOAA source ↗
            </a>
          </div>
        </>
      )}
    </div>
  )
}
export function Credits() {
  return (
    <div className="mapcredit">
      <a href={serviceTerms} target="_blank" rel="noreferrer">
        Powered by Esri
      </a>
      <span>·</span>
      <a href={sourceItem} target="_blank" rel="noreferrer">
        The Whale Museum / NOAA Fisheries
      </a>
      <span>·</span>
      <a href="https://doi.org/10.25921/fd45-gt74" target="_blank" rel="noreferrer">
        ETOPO 2022
      </a>
    </div>
  )
}
