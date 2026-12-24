import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
const types = {
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.txt': 'text/plain',
  '.atlas': 'application/octet-stream',
}
export function serve(review = false, port = 0) {
  const privateFiles = {
    '/private/research.atlas': [
      '../atlas-private/research.atlas',
      'acaabc9572a11f116718e6895503f7a050d2bf456ad58b0691c6f1b3cc592d34',
    ],
  }
  const server = createServer((req, res) => {
    const url = req.url === '/' ? '/index.html' : req.url
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; connect-src 'self' https://services2.arcgis.com/C8EMgrsFcRFL6LrL/arcgis/rest/services/TWM_SRKW_sightings_1990_2022/FeatureServer/0/query; worker-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
    )
    if (
      req.headers.host !== '127.0.0.1:' + server.address().port ||
      req.method !== 'GET' ||
      req.headers['sec-fetch-site'] === 'cross-site'
    ) {
      res.writeHead(403).end()
      return
    }
    try {
      let bytes
      if (review && Object.hasOwn(privateFiles, url)) {
        const [p, hash] = privateFiles[url]
        bytes = readFileSync(p)
        if (createHash('sha256').update(bytes).digest('hex') !== hash)
          throw Error('Digest mismatch')
      } else {
        if (
          url !== '/inference.json' &&
          !/^\/assets\/provider\.worker-[\w-]+\.js$/.test(url) &&
          !/^\/(?:assets\/)?[\w-]+\.(?:html|js|css|woff2|webp|svg|txt)$/.test(url)
        )
          throw Error()
        bytes = readFileSync('dist' + url)
        if (review && url === '/index.html')
          bytes = bytes
            .toString()
            .replace('<head>', '<head><meta name="private-review" content="local"/>')
      }
      res.writeHead(200, { 'content-type': types[extname(url)] }).end(bytes)
    } catch {
      res.writeHead(404).end('Unavailable')
    }
  })
  return new Promise((ok, fail) =>
    server.once('error', fail).listen(port, '127.0.0.1', () => ok(server)),
  )
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const isPublic = process.argv.includes('--candidate')
  const server = await serve(!isPublic, isPublic ? 4176 : 4175)
  console.log('Atlas preview on http://127.0.0.1:' + server.address().port)
}
