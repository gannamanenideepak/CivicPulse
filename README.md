# CivicPulse

CivicPulse is a location-aware civic complaint and accountability platform for Phase 1. The planned product supports GHMC Hyderabad and Vijayawada through a web interface with mandatory location access, Telugu and English voice input, AI-assisted situation analysis, nearest-dustbin guidance, complaint tracking, and one admin dashboard.

Week 2 adds email sign-in, protected citizen and admin areas, English/Telugu messages, a PostGIS migration, and labeled demo catalog records. Week 3 adds a GPS-led Leaflet street map, a movable issue pin, server-side coverage checks, and nearby-bin lookup. Week 4 adds citizen photo or text complaint submission, private photo retrieval, reference IDs, and an initial timeline. The landing screen can show a nearby place name when a self-hosted Nominatim geocoder is configured. Voice and AI workflows are scheduled for later weeks.

## Phase 1 principles

- Web first
- Location permission required at entry
- Telugu and English input
- Citizen and admin experiences in one web application
- No offline mode in Phase 1
- No direct municipal system integration in Phase 1
- AI recommends and structures information; admins retain control of case decisions

## Repository structure

```text
apps/web       Next.js web app scaffold
services/api   FastAPI backend and AI orchestration layer
docs           Product and engineering notes
```

## Local setup

1. Copy `.env.example` to `.env`. Keep real passwords and API keys in this ignored local file.
2. Start PostgreSQL with PostGIS:

   ```bash
   docker compose up -d postgres
   ```

3. Start the API:

   ```bash
   cd services/api
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   set -a; source ../../.env; set +a
   alembic upgrade head
   python -m app.seed
   uvicorn app.main:app --reload --port 8000
   ```

   The seed creates two pilot city records and clearly marked demo wards, departments, and bins. It leaves all jurisdiction boundaries unverified. To create a local admin, set `CIVICPULSE_ADMIN_EMAIL` and a 12+ character `CIVICPULSE_ADMIN_PASSWORD` in `.env` before running the seed. Existing admin credentials are never overwritten by the seed.

4. Start the web application after its dependencies are installed:

   ```bash
   cd apps/web
   npm ci
   npm run dev
   ```

   To enable readable place names, set `REVERSE_GEOCODER_URL` in `apps/web/.env.local` to the base URL of a self-hosted Nominatim instance and restart the web app. Leaflet shows OpenStreetMap street tiles for fixed demo cities, or for a live location after the resident chooses **Load street map**. This shares the approximate visible map area with OpenStreetMap. Set `NEXT_PUBLIC_MAP_TILE_URL` to a tile server you control before scaling the service. The app does not send the exact issue pin to the tile server.

5. Open the web app and create a citizen account from the sign-in screen. Open `/admin` only after signing in with the seeded admin credentials. The API checks the role on every admin request. Email/password is a free development login; production authentication, rate limits, and verified location boundaries remain release gates.

   For a Week 4 test, allow GPS, choose a sample pilot city, drag and confirm the pin, then start a report. Sign in as a citizen if prompted. Attach a photo or enter a description, review, submit, and open the generated complaint ID. These sample reports are local demo records and are not sent to any municipal office. Photos are stored under `services/api/data/complaint-media` and are served only to the reporting account. Keep this directory private and back it up if you need to preserve local reports.

## Week 1 target

The Week 1 target is a reproducible repository with a running web shell, a running API health endpoint, a PostGIS development database, and the initial domain model documented before feature implementation begins.

See [the data model](docs/data-model.md), [screen flows](docs/screen-flows.md), and [Week 1 checklist](docs/week-1-scope.md). No API keys, phone numbers, or real citizen data belong in Git.

See [Week 2 delivery](docs/week-2-delivery.md) for the implemented scope and checks.

See [Week 3 delivery](docs/week-3-delivery.md) for the location flow, local preview, checks, and release gates.

See [Week 4 delivery](docs/week-4-delivery.md) for the complaint flow, validation and remaining release gates.

