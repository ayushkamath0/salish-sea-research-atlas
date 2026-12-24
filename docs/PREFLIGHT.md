# Publication checklist · Salish Sea Research Atlas

**Publication authorized** · 24 December 2026

[Technical results](CANDIDATE.md) · [Browser evidence](CANDIDATE.json) · [Provider investigation](RUNTIME-REVIEW.md) · [Role-specific bullets](RESUME.md)

## Rights and release decisions

**Decision** · Retain the full interactive experience in the candidate. The evidence supports attributed, noncommercial use of NOAA's published layer. Public accessibility alone would be insufficient. The explicit ArcGIS sharing language, item constraints, provenance and purpose all matter. No separate permission email or contributor agreement was supplied. This assessment is limited to the project as implemented.

| Material or activity | Evidence and decision |
| --- | --- |
| Direct query and browser display | [NOAA's full distribution record](https://www.fisheries.noaa.gov/inport/item/72522/full-list) names the West Coast Regional Office as distributor and points to [this exact item](https://noaa.maps.arcgis.com/home/item.html?id=8f779d13d31449adb963837511bd5b95). Its use constraints disclaim warranties. They do not expressly prohibit interactive maps. The item's license and credit fields and the layer copyright field were empty when checked. [ArcGIS sharing terms](https://doc.esri.com/en/arcgis-online/latest/reference/terms-of-use.html) expressly address derivative use and distribution, subject to the contributor's constraints. [Item guidance](https://doc.esri.com/en/arcgis-online/latest/reference/access-use-constraints.html) explains how to pass through layer terms. These support displaying the verified service response. |
| Attribution and operation | [Esri terms §§2.2–2.7](https://www.esri.com/en-us/legal/terms/web-site-service) require attribution, restrict harvesting and preserve third-party rights. Map credits link to Esri, the NOAA item and ETOPO. Research and notices credit The Whale Museum, NMFS Protected Resources Division, NMFS Central Puget Sound and NOAA Fisheries WCRO. They link to the terms and cover warranty and endorsement. One query per ordinary Explorer load with no bulk export, polling or persistent mirror. Server access limits can change. |
| Derived results | Include independently calculated numerical findings, benchmark timings and method descriptions. The inference file contains the source fingerprint, graph indices and adjusted probabilities. Visitors can reconstruct cell-level results using matching provider records. [US Copyright Office guidance](https://www.copyright.gov/help/faq/faq-protect.html) distinguishes facts from protected expression. The stronger basis for the map is the ArcGIS sharing language. Neither basis overrides enforceable contributor conditions. The decision below covers these joinable results and the browser table. |
| The Whale Museum | [The Whale Hotline](https://whalemuseum.org/pages/the-whale-hotline-sightings-network) supports processing and analysis via its public API and describes annual submissions to NOAA. Its [general terms §2](https://whalemuseum.org/pages/policies-and-terms-of-service) require permission for copying or exploiting the museum's Service. This application uses the NOAA distribution. No museum API responses, text, logos or images are republished. The Hotline statement supplies no blanket compilation license. |
| Other contributors | NOAA identifies [Orca Network](https://orcanetwork.org/our-programs/whale-sighting-network/), [Soundwatch](https://whalemuseum.org/pages/soundwatch-boater-education-program), research and vessel surveys, hydrophones and B.C. contributors. [Ocean Wise conditions](https://ocean.org/whales/whales/ocean-wise-sightings-network/conditions-for-using-ocean-wise-sightings-network-owsn-data/) constrain direct recipients, including raw-data redistribution, project reuse and credit for derived figures. [SeaSound](https://whalemuseum.org/pages/seasound-remote-sensing-network) specifies prior agreement for research and commercial uses of its works. No direct contributor dataset or recording is included. The NOAA record does not establish whether those obligations follow the pooled aggregates. Do not assign those licenses to the whole study. |
| Academic and map assets | Exclude the original report, archive, source dataset, outputs containing source fields, precise map screenshots and the local study file. Sharing paper figures or the dataset would require its own review. The six repository screenshots cover the independent interface, terrain and summaries. [ETOPO 2022](https://www.ncei.noaa.gov/access/metadata/landing-page/bin/iso?id=gov.noaa.ngdc.mgg.dem%3Aetopo_2022) is CC0. The masthead is AI-generated. Software and font notices ship in the static build. |
| Hosting | [Vercel Hobby §4](https://vercel.com/legal/terms) limits use to personal or noncommercial projects. The proposed site is a free personal research portfolio with no client services, ads, sales or paywall. The [configuration](../vercel.json) serves static output and limits third-party data connections. Reassess both provider and hosting terms before monetizing. |

## Final assessment of the two licensing questions

**Passed** means the published terms support the described activity on the facts reviewed. Neither provider has issued an individual ruling. The earlier correspondence drafts remain optional. No requirement for a separate written clearance for this use was identified.

### Esri · Passed for the personal research portfolio

**Grant.** [Esri §2.2](https://www.esri.com/en-us/legal/terms/web-site-service) allows external noncommercial use with attribution. Section 2.6 covers access to shared content subject to supplier terms. The app displays the provider's service directly and credits Esri. A recruiter can evaluate academic work free of charge. The owner provides no paid service through the map, solicits no clients and earns no advertising, subscription or sales revenue. There is no service transaction of the kind described in §2.2.1.

**Limit.** Section 2.2 also covers promotion of income, commercial advantage and private gain. A free price alone would be insufficient. Esri retains classification discretion. Section 2.3 bars harvesting and removing notices. The single interactive request, attribution, absence of an archive or export facility and manual retry support ordinary viewing. The grant does not authorize a mirror of Esri services or commercial retransmission.

**Judgment.** A possible future salary is an indirect benefit. The Atlas demonstrates completed research and offers no commercial service. Esri's [published portfolio guidance](https://www.esri.com/about/newsroom/arcuser/gis-portfolio) expressly encourages applicants to share GIS projects with employers. That guidance supports this reading without creating an exception to §2.2. The terms do not specifically classify job applications. Reassess before adding consulting offers, monetization, client delivery or employer-operated use, or if Esri supplies a contrary determination.

### NOAA and contributors · Passed for visualization and analytical outputs

**Grant.** NOAA identifies the exact ArcGIS item as its distribution channel. The [sharing terms](https://doc.esri.com/en/arcgis-online/latest/reference/terms-of-use.html) address end-user use, reproduction, adaptation and distribution of publicly shared content subject to supplied constraints. [Item guidance](https://doc.esri.com/en/arcgis-online/latest/reference/access-use-constraints.html) specifically discusses incorporating layers in maps. The [NOAA record](https://www.fisheries.noaa.gov/inport/item/72522/full-list) supplies a warranty disclaimer. The current item check identified no further reuse condition. The disclaimer itself grants no rights.

**Scope.** The browser receives the source geometry and monthly fields from NOAA. The project publishes its own seasonal summaries, graph relationships, statistical probabilities, classifications and benchmarks. Joining those results to the matching layer requires separately obtaining that layer. The statistical file contains neither the original geometry nor the monthly records. Its availability and joinability were considered explicitly.

**Limits and uncertainty.** Esri §§1.2, 2.1 and 2.5 reserve separate rights. The museum's website conditions, Ocean Wise recipient agreement and SeaSound research restrictions apply to the services, requests or works they describe. The Atlas did not request the Ocean Wise database, republish the museum website or use hydrophone recordings. No reviewed NOAA or item term incorporates those separate conditions into the pooled layer. Assuming every upstream agreement binds downstream users would go beyond the evidence. Reopen this decision if a binding contributor condition emerges, the item terms change or direct contributor materials are added. The source archive, paper and detailed static captures remain outside this decision.

## Technical checklist

- [x] Retain the named academic author and separate P5 from subsequent AI-assisted work. Verify all 97 originals.
- [x] Recompute the study checks and validate the original seeded results separately from exact and overlap sensitivity analyses.
- [x] Review the opening question, seasonal ranking result, citation, attribution, mobile layout and dark-mode inference view.
- [x] Run unit, geometry, responsiveness, accessibility, failure and clean production checks. See [results and limits](CANDIDATE.md).
- [x] Prepare a local standalone Git history with only reviewed files. Exclude the private research workspace, environment files, generated test output and build directory.
- [x] Check the static allowlist, asset digests, package notices, credentials, personal information, screenshot inventory and excluded routes.
- [x] Esri use review passed for the free research portfolio shown to recruiters.
- [x] NOAA and contributor review passed for browser visualization, the table and independently computed analytical results.
- [x] Engineering candidate approved. No email sent or individual permission claimed.
- [x] Owner authorized the public repository and Vercel Hobby release within the documented scope.
- [ ] After authorization, validate hosted-origin CORS, response headers, cache behavior, private-path 404s, production hashes, physical-device interaction and screen-reader navigation. Recheck provider terms on source changes.

## Suggested GitHub listing

**Name** · `salish-sea-research-atlas`

**Description** · Interactive GIS study of Southern Resident orca sighting reports in the Salish Sea. Compare seasonal rankings, test hotspot sensitivity and inspect PostGIS benchmarks with Python, React and D3.

**Topics** · `gis` `spatial-analysis` `geospatial` `postgis` `python` `shapely` `typescript` `react` `d3` `vite` `spatial-statistics` `data-visualization` `reproducible-research` `salish-sea` `marine-ecology`
