import {
  inferenceHash,
  observedBytes,
  query,
  reconstruct,
  requireMatch,
  retryTime,
  sha256,
  type Progress,
} from './provider'
const status = (value: Progress) => self.postMessage(value)
let retryAt: number | undefined
const abort = new AbortController()
async function download() {
  const response = await fetch(query, {
    signal: abort.signal,
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
  })
  if (response.status === 429 || response.status === 503) {
    retryAt = retryTime(response.headers.get('retry-after'))
    throw Error('busy')
  }
  if (!response.ok || !response.body) throw Error('failed')
  const reader = response.body.getReader()
  let payload = new Uint8Array(observedBytes),
    bytes = 0,
    last = 0
  while (true) {
    const part = await reader.read()
    if (part.done) break
    bytes += part.value.byteLength
    requireMatch(bytes <= 18_000_000)
    if (bytes > payload.length) {
      const larger = new Uint8Array(18_000_000)
      larger.set(payload)
      payload = larger
    }
    payload.set(part.value, bytes - part.value.byteLength)
    if (bytes - last >= 500000) {
      status({ stage: 'loading', bytes })
      last = bytes
    }
  }
  status({ stage: 'checking' })
  return bytes === payload.length ? payload.buffer : payload.buffer.slice(0, bytes)
}
async function reference() {
  const response = await fetch('/inference.json', { signal: abort.signal, redirect: 'error' })
  if (!response.ok) throw Error('failed')
  const bytes = await response.arrayBuffer()
  requireMatch((await sha256(bytes)) === inferenceHash)
  return JSON.parse(new TextDecoder().decode(bytes))
}
self.onmessage = async () => {
  const timer = setTimeout(() => abort.abort(), 45000)
  try {
    const [data, ref] = await Promise.all([download(), reference()])
    const study = await reconstruct(data, ref, () => status({ stage: 'drawing' }))
    self.postMessage({ stage: 'ready', study })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'failed'
    if (message === 'busy' && !retryAt) retryAt = retryTime(null)
    status({
      stage: abort.signal.aborted
        ? 'timeout'
        : retryAt
          ? 'busy'
          : message === 'changed'
            ? 'changed'
            : navigator.onLine
              ? 'failed'
              : 'offline',
      retryAt,
    })
  } finally {
    clearTimeout(timer)
    abort.abort()
  }
}
