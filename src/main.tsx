import { useEffect, useRef, useState, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Compass,
  BookOpen,
  ChartColumn,
  Network,
  Moon,
  Sun,
  ArrowUpRight,
  X,
  FolderOpen,
} from 'lucide-react'
import { useProvider } from './connection'
import { Explore } from './Explore'
import { loadAtlas, localReview, type Study } from './study'
import './style.css'
const Pages = lazy(() => import('./Pages'))
const nav = [
  ['Explorer', 'explore', Compass],
  ['Methods', 'methods', Network],
  ['Benchmarks', 'benchmarks', ChartColumn],
  ['Research', 'research', BookOpen],
] as const
function page() {
  return nav.find((x) => x[1] === location.hash.slice(1))?.[1] || 'explore'
}
function App() {
  const [view, setView] = useState(page)
  const [study, setStudy] = useState<Study | null>(null),
    [error, setError] = useState('')
  const [local, setLocal] = useState(localReview)
  const connection = useProvider(view === 'explore', local, setStudy)
  const [dark, setDark] = useState(() => {
    try {
      return localStorage.getItem('appearance') === 'dark'
    } catch {
      return false
    }
  })
  const file = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const change = () => {
      setView(page())
      window.scrollTo(0, 0)
      document.querySelector('main')?.focus({ preventScroll: true })
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    try {
      localStorage.setItem('appearance', dark ? 'dark' : 'light')
    } catch {}
  }, [dark])
  useEffect(() => {
    if (localReview)
      fetch('/private/research.atlas', { cache: 'no-store' })
        .then((r) => r.arrayBuffer())
        .then(loadAtlas)
        .then(setStudy)
        .catch(() =>
          setError(
            'Local research verification failed. Showing geography and study summaries only.',
          ),
        )
  }, [])
  const read = async (f: File) => {
    try {
      if (f.size > 8000000) throw new Error('File exceeds the 8 MB limit.')
      const imported = await loadAtlas(await f.arrayBuffer())
      setLocal(true)
      setStudy(imported)
      setError('')
      file.current?.close()
    } catch (err) {
      setError((err as Error).message)
    }
  }
  return (
    <>
      <a
        className="skip"
        href="#content"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('content')?.focus()
        }}
      >
        Skip to content
      </a>
      <header>
        <div className="wrap mast">
          <a className="brand" href="#explore">
            <img src="/mark.svg" width="44" height="40" alt="" />
            <span>
              Salish Sea<small>Research Atlas</small>
            </span>
          </a>
          <nav aria-label="Primary">
            {nav.map(([n, path, Icon]) => (
              <a href={'#' + path} key={path} aria-current={view === path ? 'page' : undefined}>
                <Icon size={17} />
                {n}
              </a>
            ))}
          </nav>
          <div className="actions">
            <button
              className="theme"
              aria-label={'Switch to ' + (dark ? 'light' : 'dark') + ' mode'}
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
          </div>
        </div>
      </header>
      <main tabIndex={-1} id="content">
        {localReview && error && (
          <div role="alert" className="wrap">
            {error}
          </div>
        )}
        <div hidden={view !== 'explore'}>
          <Explore
            connection={connection}
            study={study}
            dark={dark}
            openFile={() => file.current?.showModal()}
          />
        </div>
        {view !== 'explore' && (
          <Suspense fallback={<p className="wrap">Loading section…</p>}>
            <Pages view={view} />
          </Suspense>
        )}
      </main>
      <footer>
        <div className="wrap">
          <span>
            Salish Sea Research Atlas <b>·</b> Ayush Kamath
          </span>
          <a href="#research">
            Sources &amp; limitations <ArrowUpRight size={14} />
          </a>
        </div>
      </footer>
      <dialog ref={file} aria-labelledby="open-title">
        <button
          className="close"
          aria-label="Close file dialog"
          onClick={() => file.current?.close()}
        >
          <X />
        </button>
        <FolderOpen />
        <h2 id="open-title">Open a local research layer</h2>
        <p>
          For offline review, select the verified <strong>research.atlas</strong> export. The public
          map normally loads directly from NOAA Fisheries via ArcGIS Online.
        </p>
        <p>The browser checks its SHA-256 digest. Contents stay in this tab and clear on reload.</p>
        <input
          type="file"
          aria-label="Choose research file"
          accept=".atlas"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) read(f)
            e.target.value = ''
          }}
        />
        {error && <p role="alert">{error}</p>}
      </dialog>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
