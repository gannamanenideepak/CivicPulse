# CivicPulse

CivicPulse is a location-aware civic complaint and accountability platform for Phase 1. The planned product supports GHMC Hyderabad and Vijayawada through a web interface with mandatory location access, Telugu and English voice input, AI-assisted situation analysis, nearest-dustbin guidance, complaint tracking, and one admin dashboard.

The current repository is a Week 1 starter. The landing screen and API health endpoint are scaffolds; reporting, maps, voice, and AI workflows are not implemented yet.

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

1. Copy `.env.example` to `.env`.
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
   uvicorn app.main:app --reload --port 8000
   ```

4. Start the web application after its dependencies are installed:

   ```bash
   cd apps/web
   npm install
   npm run dev
   ```

## Week 1 target

The Week 1 target is a reproducible repository with a running web shell, a running API health endpoint, a PostGIS development database, and the initial domain model documented before feature implementation begins.

See [the data model](docs/data-model.md), [screen flows](docs/screen-flows.md), and [Week 1 checklist](docs/week-1-scope.md). No API keys, phone numbers, or real citizen data belong in Git.

