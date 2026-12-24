import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import assert from 'node:assert/strict'
const allow = {
  'inference.json': '50365778abc9475232a42732474db21b0cc9811cd0700cb155fd25d39fa9f792',
  'dusk.webp': 'b49030076c5f3f1229e51f4f16513024ec3066293a9e5b007878323b20b31cb8',
  'mark.svg': '008b9b4b4c1567056256ae72af4125563c6b187ac346907e0dbbd676cdef2906',
  'masthead.webp': 'd7689f4056865a5ea563a8ada2490485131adc011b058bdcd8a3ee5453d72ff6',
  'relief.webp': '5af7e1eb3be328abe2b2944ca91e1daec5ac1a67dd55c1132d20b07f4322112d',
}
// Include notices for the locked runtime packages, including both local font faces.
const notices = new Map()
for (const [folder, meta] of Object.entries(
  JSON.parse(readFileSync('package-lock.json')).packages,
)) {
  if (!folder || meta.dev) continue
  const file = readdirSync(folder).find((name) => /^license(\.|$)/i.test(name))
  assert(file, 'License missing for ' + folder)
  const license = readFileSync(folder + '/' + file, 'utf8')
    .replaceAll('\r\n', '\n')
    .trim()
  if (!notices.has(license)) notices.set(license, [])
  notices.get(license).push(folder.slice(13) + ' ' + meta.version)
}
const attribution = `Salish Sea Research Atlas
Graduate study by Ayush Kamath. Subsequent analyses and software are AI-assisted.
The masthead is an AI-generated illustration.

Study provenance
The Whale Museum, Southern Resident orca reports, pooled by month across 1999–2022.
Data credits include NMFS Protected Resources Division and NMFS Central Puget Sound.
Distributed by NOAA Fisheries, West Coast Regional Office. NOAA provides the data
without warranty. Read the source record for scope, lineage and use constraints.
https://www.fisheries.noaa.gov/inport/item/72522
https://www.fisheries.noaa.gov/inport/item/72545
Source platform owned by Esri, ArcGIS Online. Terms of use follow.
https://www.esri.com/en-us/legal/terms/web-site-service
https://doc.esri.com/en/arcgis-online/latest/reference/terms-of-use.html
This site requests the study layer directly from NOAA via Esri. The hosted files
contain independent analyses, without the original dataset. No endorsement
or license to redistribute the underlying compilation is implied.

Map relief
Courtesy: National Oceanic and Atmospheric Administration
NOAA National Centers for Environmental Information (2022).
ETOPO 2022 15 Arc-Second Global Relief Model. Accessed 24 December 2026.
https://doi.org/10.25921/fd45-gt74
CC0 1.0 Universal. Local crop, shading and color treatment. Unsuitable for navigation.
https://creativecommons.org/publicdomain/zero/1.0/

Software and font notices

`
const notice =
  attribution +
  Array.from(notices, ([license, names]) => names.join(', ') + '\n\n' + license).join(
    '\n\n-----\n\n',
  )
writeFileSync('dist/notices.txt', notice)
let raw = 0,
  js = 0
const seen = new Set()
function inspect(sub = '') {
  for (const entry of readdirSync('dist/' + sub, { withFileTypes: true })) {
    const file = sub + entry.name
    if (entry.isDirectory() && file === 'assets') {
      inspect('assets/')
      continue
    }
    assert(entry.isFile(), 'Unexpected directory or link: ' + file)
    const bytes = readFileSync('dist/' + file)
    raw += bytes.length
    seen.add(file)
    if (Object.hasOwn(allow, file)) {
      const normalized = file.endsWith('.svg') ? bytes.toString().replaceAll('\r\n', '\n') : bytes
      assert.equal(createHash('sha256').update(normalized).digest('hex'), allow[file], file)
      continue
    }
    if (file === 'notices.txt') {
      assert.equal(bytes.toString(), notice)
      continue
    }
    assert(
      file === 'index.html' ||
        /^assets\/(?:(?:Pages|index|provider\.worker)-[\w-]+\.(?:js|css)|(?:dm-sans|source-serif-4)-latin-wght-normal-[\w-]+\.woff2)$/.test(
          file,
        ),
      'Non-allowlisted output: ' + file,
    )
    if (file.endsWith('.js')) {
      js += gzipSync(bytes).length
      // Cell-specific flags belong in the verified private export.
      assert(
        !/\[\d+(?:,\d+)*\]\.includes\(\w+\.id\)/.test(bytes.toString()),
        'Hardcoded study identifiers in ' + file,
      )
    }
    if (!file.endsWith('.woff2'))
      assert(
        !/FeatureCollection|Shape__Area|Fish_Area|geometry_wkt|C:[\\/]+Users|sourceMappingURL|\.geojson|M-?\d+\.\d{3},-?\d+\.\d{3} |"cells":\[|%PDF-/.test(
          bytes.toString(),
        ),
        'Possible data leakage in ' + file,
      )
  }
}
inspect()
for (const file of [...Object.keys(allow), 'index.html']) assert(seen.has(file), file)
assert(raw < 1450000 && js < 180000, 'Asset budget exceeded')
console.log('Static inventory passed.', { files: seen.size, rawBytes: raw, allJsGzip: js })
