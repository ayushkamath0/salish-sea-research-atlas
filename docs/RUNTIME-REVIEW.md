# Provider-hosted Atlas · Decision record

24 December 2026 · Pre-implementation assessment

> The [final publication checklist](PREFLIGHT.md) and [candidate decision record](CANDIDATE.md) update the implementation choices below. The candidate includes the in-memory table, loads automatically on regular connections and uses version-checked analytical outputs. The previous public site is unchanged.

**Recommendation** — Keep the genuine interactive map in the design. A direct browser query of NOAA Fisheries' public ArcGIS layer is technically viable. The published terms support personal, noncommercial analysis and give a reasonable basis for attributed interactive visualization. I found no item-specific ban on maps or rule requiring written permission for every visualization. A site that promotes paid work presents a separate use question. The evidence does not establish an unrestricted sublicense to the underlying compilation.

This supplements [the static release review](PUBLICATION.md). It revises the earlier inference about public visualization. Owner approval is pending for any deployment. This is a practical terms review, not legal clearance or provider endorsement.

## Evidence by source

| Record checked | Observed terms and significance |
| --- | --- |
| [NOAA InPort 72522](https://www.fisheries.noaa.gov/inport/item/72522) and [field dictionary](https://www.fisheries.noaa.gov/inport/item/72545) | Public, unclassified record. Use constraints address warranty, accuracy, fitness and the need to consult metadata. No express ban on public rendering, analysis, derivatives or redistribution appears in this field. A disclaimer alone does not convey all rights. Use 1999–2022 despite the service path containing 1990. |
| [ArcGIS item](https://www.arcgis.com/sharing/rest/content/items/8f779d13d31449adb963837511bd5b95?f=json) and [item metadata](https://www.arcgis.com/sharing/rest/content/items/8f779d13d31449adb963837511bd5b95/info/metadata/metadata.xml) | Item 8f779d13d31449adb963837511bd5b95, NOAA account, access public. The item attributes the database to The Whale Museum and links to InPort. Both licenseInfo and accessInformation are empty. XML idCredit and useLimit are blank. |
| [Service](https://services2.arcgis.com/C8EMgrsFcRFL6LrL/arcgis/rest/services/TWM_SRKW_sightings_1990_2022/FeatureServer?f=json), [layer 0](https://services2.arcgis.com/C8EMgrsFcRFL6LrL/arcgis/rest/services/TWM_SRKW_sightings_1990_2022/FeatureServer/0?f=json) and [layer XML](https://services2.arcgis.com/C8EMgrsFcRFL6LrL/arcgis/rest/services/TWM_SRKW_sightings_1990_2022/FeatureServer/0/metadata) | Both return the same item ID, empty copyrightText and Query capability. The XML access and use constraints are unfilled metadata template instructions. They impose no specific operational condition. There is no item-specific mandated credit line. |
| [ArcGIS item guidance](https://doc.esri.com/en/arcgis-online/latest/reference/access-use-constraints.html) and [sharing terms](https://doc.esri.com/en/arcgis-online/latest/reference/terms-of-use.html) | Esri says absent item terms indicate no special restrictions, describes publication of maps incorporating others' layers with their terms passed through, and describes end-user rights arising from public sharing subject to supplied constraints. This is affirmative support for mapping. |
| [Esri service terms](https://www.esri.com/en-us/legal/terms/web-site-service), §§1.2, 2.1–2.7 and [additional data terms](https://www.esri.com/en-us/legal/terms/data-attributions) | Section 2.6 provides for end-user access and use of shared content subject to supplier terms. Sections 1.2, 2.1 and 2.5 reserve separate third-party rights. Section 2.2 permits specified noncommercial external uses, requires attribution and defines commercial advantage broadly. Section 2.3 forbids harvesting and removing notices. Section 2.7 addresses ownership and terms references. No TWM-specific supplement was identified. Public access does not waive the general conditions. |
| [The Whale Museum sightings network](https://whalemuseum.org/pages/the-whale-hotline-sightings-network) and [website terms](https://whalemuseum.org/pages/policies-and-terms-of-service) | The museum describes public API access for processing and analysis. Its website terms §2 restrict copying or exploiting its Service without written permission. The scope of those site terms for separately distributed NOAA aggregates is unclear. The proposed app uses NOAA's published aggregation, without scraping the museum website or calling its API. The museum statement is evidence of intended analysis, not the license for this feature service. |
| [NOAA policy](https://www.fisheries.noaa.gov/national/about-us/website-policies-and-disclaimers) | NOAA distinguishes government-created materials from external copyrighted works. Credit NOAA and the museum. No basis to label all contributed material public domain. |

### Third-party rights that remain uncertain

NOAA's lineage identifies external reports, scientific and vessel surveys, hydrophone detections and collaboration with the B.C. Cetaceans Sightings Network. The layer contains pooled monthly quadrat aggregates without contributor-specific records. The underlying agreements were unavailable.

- [Ocean Wise conditions §§1–5](https://ocean.org/whales/whales/ocean-wise-sightings-network/conditions-for-using-ocean-wise-sightings-network-owsn-data/) apply by their wording to parties requesting and receiving OWSN data. They restrict project reuse, sharing raw records and commercial use, while permitting non-reconstructable derived maps and summaries with credit, caveats and public-release obligations. The Atlas did not request that dataset. No term in the NOAA item established that these current direct-recipient duties flow through to users of this historical NOAA aggregate. If they do, obtain the prescribed attribution, figure text and delivery instructions before public use.
- [Lime Kiln / SeaSound terms](https://whalemuseum.org/pages/seasound-remote-sensing-network) cover hydrophone works and include specific language about prior agreement for research or commercial use. The Atlas would display no recordings, direct hydrophone dataset or images. No explicit incorporation of those terms into NOAA layer 0 was found. Do not apply their Creative Commons designation to the entire NOAA layer.
- Esri's noncommercial definition includes promotion of financial gain. An unpaid graduate research demonstration has a better basis than a product, paid consulting portfolio or client solicitation. Recruiter-facing use is an interpretive question even on free hosting. There is no explicit blanket portfolio prohibition. Ask Esri about the exact use if the site actively promotes employment or services. Use the distribution contact in NOAA's full metadata for questions about downstream conditions. No external correspondence was sent.

## What each release choice allows

| Surface | Recommendation and reason |
| --- | --- |
| Existing factual summaries, methods, benchmark and terrain | Keep. The project reports its own results and uses separately licensed relief. This assessment does not rely on a license to copy protected compilation expression. |
| Direct NOAA map, seasonal counts, rank shifts, selected-cell inspection | Retain in the candidate. Request only needed attributes and geometry for an interactive session. Render from the response in the user's tab. Browser delivery still entails display and temporary copying. Anyone can inspect the response. Direct service access avoids an Atlas-hosted copy, without overriding third-party rights. |
| Gi* overlays, overlap outlines and adjusted probabilities | Retain. These are independent analysis outputs. The service contains none of the project's graphs or p values. Use independently computed results keyed by Quad, version-locked to the input, or recompute in a browser worker. A downloadable full keyed results file deserves its own review. A minimal join could ship separate significance bitsets for each tested condition while leaving detailed results local pending approval. |
| Full row table, raw download, mirrored files, archive, PDF and screenshots | Keep the existing table for authorized local review. Bulk export, offline caches, hosted copies, detailed static captures and the paper are different distribution decisions. Defer pending their own assessment. This is precautionary scope control. No NOAA item clause explicitly forbids all these uses. |
| Failure or revised source | Preserve verified summaries, explain that detailed data is unavailable or changed, offer the existing local import and a link to NOAA. Never substitute invented observations. |

### Attribution and operation

Display **Powered by Esri** and visible data credits next to the map, including on mobile and in expanded mode. Link the Esri name and terms, the provider item and InPort. Preserve future owner notices. [Esri attribution guidance](https://developers.arcgis.com/documentation/glossary/esri-attribution/) and [data attribution guidance](https://developers.arcgis.com/documentation/glossary/data-attribution/) apply even with a custom renderer. A proposed credit is

> Powered by Esri · Sightings from The Whale Museum via NOAA Fisheries, West Coast Regional Office · 1999–2022 · Relief from NOAA NCEI ETOPO 2022

Include the NOAA courtesy acknowledgement, no-warranty and no-endorsement notes, retrieval date, observation-effort limits and [Esri service terms](https://www.esri.com/en-us/legal/terms/web-site-service) in the map information panel. Separate analysis overlays from NOAA data. Use reported counts. InPort's deduplication key includes marine area. A count above the calendar-day bound for a quadrat could reflect that extra grouping, but its contribution is unverified.

## Browser and scientific checks

The [public-access FAQ](https://developers.arcgis.com/documentation/portal-and-data-services/faq/) describes anonymous access to public items. Layer 0 advertises Query, JSON, GeoJSON and PBF with maxRecordCount 2,000. This is a result limit, not a rate quota. The tested [REST query](https://developers.arcgis.com/rest/services-reference/enterprise/query-feature-service-layer/) used a single GET to the layer's /query endpoint with these parameters.

```text
where=1=1
outFields=Quad,JAN,FEB,MAR,APR,MAY,JUN,JUL,AUG,SEP,OCT,NOV,DEC,TOTAL
returnGeometry=true
outSR=4326
f=geojson
```

- Chrome 159 on localhost, with a test-only Content Security Policy allowing the precise query endpoint, received HTTP 200 without cookies, API keys, sign-in or a proxy. CORS allowed all origins. The response contained exactly 445 unique cells. Every requested attribute and coordinate array matched the archived input by ID. All 445 raw SVG paths had nonempty bounds.
- The response was 4,393,732 bytes Brotli-compressed and 11,732,555 bytes decoded. The provider reported a 30-second public cache lifetime. An organization request-unit header showed a maximum of 57,600 units/minute at test time. This is not a guaranteed client allocation or requests/minute. [Esri performance guidance](https://support.esri.com/en-us/knowledge-base/diagnosing-performance-issues-in-arcgis-online-000035372) describes request-unit pressure.
- In a separate offline replay of the matched inputs, all 2,225 ranks and 120 threshold counts matched when joined to private analysis results. This demonstrates compatibility, not end-to-end public reconstruction. The raw data classified 1,129 holes, compared with 1,157 after repair. Both versions have 1,610 rings. Raw even-odd SVG fills passed 254/256 points placed for the simplified display, with two differences also observed against full-resolution geometry. Native-resolution checks passed 1,610/1,610 sampled points, one per repaired polygon part or hole. Sampling does not prove topology equality. Never recompute adjacency from the display paths.
- The tests used a private harness. No hosted-origin query, mobile network performance or provider-backed cross-browser certification is claimed. The production policy still has connect-src 'self'. It would block this request today.

## Candidate architecture and approval boundary

1. On an explicit map-load action, explain that the browser contacts Esri, revealing its IP and origin. Allow only the exact HTTPS query path in connect-src alongside self, in the candidate and its preview harness. Use credentials omitted, no referrer, redirect errors and a timeout. No token, server proxy or public file mirror is needed for the tested request.
2. Share one in-flight request per tab. Respect provider HTTP caching, avoid persistent copies, and handle 429 with Retry-After and bounded backoff. No polling, systematic archiving, broad retries or requests per filter change. Keep the 4.4 MB transfer off the initial view.
3. Reject REST error objects, partial results, duplicate IDs, unexpected schema, invalid bounds or totals and mismatched versions. The reduced response has a different digest from the archived full export. Validate a canonical digest of the sorted requested fields and complete coordinate arrays before attaching historical overlays. Revalidate if the provider changes geometry, terms or availability.
4. Run seasonal sums and deterministic ranks in a worker. Preserve multipart rings and independent overlapping cells. Use approved derived results for the full-resolution UTM graphs and the original seeded simulation. Label exact and overlap extensions separately. Avoid packaging the private .atlas file. Recheck rendering, attribution, touch, keyboard access, failures and memory on each target browser.
5. The narrow provider-backed map is a defensible candidate for a noncommercial research demonstration. For higher assurance, ask NOAA whether contributor conditions attach to browser display of item 8f779d13d31449adb963837511bd5b95 with independent overlays, and Esri how §2.2 applies to a free job-seeking portfolio. These are targeted uncertainties, not findings that visualization is forbidden. No deployment or public data expansion is authorized by this review.
