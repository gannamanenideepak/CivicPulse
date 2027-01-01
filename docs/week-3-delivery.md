# Week 3: location and map preview

## Implemented

- Browser GPS permission remains the first step. The screen now shows estimated accuracy and lazy-loads a Leaflet map after permission is granted.
- The red issue pin can be dragged. Each move triggers a fresh server-side city, ward, and nearby-bin query. Confirmation is disabled for unsupported or unchecked points.
- `GET /locations/resolve` uses PostGIS `ST_Covers` against **verified** city and non-demo ward polygons. Place names from reverse geocoding never authorize coverage.
- Registered bins appear on the same map as square markers. The API orders bins by geographic distance and identifies the nearest one. Real results require active, non-demo bins with `available` status and a verification date.
- Local development can preview either pilot city using fixed sample coordinates **after GPS permission**. Sample ward and bin records are labeled throughout. Demo endpoints return 404 unless `APP_ENV=development`; a moved sample pin outside its vicinity becomes unsupported. There is no complaint submission path in this preview.
- English and Telugu text covers the new location flow.
- Leaflet uses raster street tiles and works when WebGL is disabled. Fixed demo city coordinates load OpenStreetMap tiles automatically. Live GPS locations show a clear **Load street map** choice before the tile service receives the approximate visible area.

## Local verification

- Next.js TypeScript check and production build pass.
- API module compilation and production-mode demo rejection check pass.
- Live PostGIS queries: Kurnool and unverified real Hyderabad are unsupported; both demo city points resolve to the labeled demo ward and bin; a far-away demo point is unsupported.
- Browser preview in Telugu: GPS permission, out-of-coverage state, labeled Hyderabad sample, bin marker, and location confirmation were tested. Hyderabad and Vijayawada OpenStreetMap street tiles, map attribution, and separate issue/bin markers were visually verified in Brave without WebGL.

## Data and infrastructure still needed

- Obtain and verify GHMC and Vijayawada service-boundary polygons and ward polygons. Load them through a reviewed data migration, then set `boundary_verified=true` only after source and geometry checks. Until then, **all real locations are blocked**.
- Obtain permission and provenance for real dustbin locations; verify their status and update `last_verified_at`. The current bins are samples and must not be used for citizen disposal guidance.
- Replace the community OpenStreetMap tile server with a scalable tile service before public launch. A self-hosted reverse geocoder is also needed for nearby place names.
- Production must set `APP_ENV=production` and build Next.js in production mode. Recheck jurisdiction on the server when Week 4 adds complaint submission; a location preview response is not an authorization token.
- Browser GPS can be spoofed. Add abuse checks before public reporting; GPS alone cannot establish physical presence.
