# Week 2 delivery

The Phase 1 execution plan defines Week 2 as authentication, base database, localization, and role-specific routes. The map is Week 3, complaint submission Week 4, voice Week 6, AI analysis Week 7, and dustbin guidance Week 8.

## Implemented

| Target | Implementation |
| --- | --- |
| Login and protected routes | Citizen self-registration and sign-in with a 12+ character password. Server-stored, hashed session tokens in an HttpOnly cookie. Citizen and admin screens redirect users to the correct route; FastAPI enforces admin role independently. |
| English and Telugu | Message catalogs for entry, login, citizen, and admin views via next-intl. First-screen language switch persists in local storage across pages. Telugu wording is a draft for teammate review. |
| Base database | Alembic revision 0001 creates PostGIS-enabled cities, wards, departments, dustbins, users, sessions, and complaints, with indexes and foreign keys. |
| Pilot seed data | Development-only idempotent seed creates GHMC Hyderabad and Vijayawada city records plus clearly labeled demo wards, departments, and unverified dustbins. No official boundaries or real bin locations are claimed. |
| Admin foundation | Admin can sign in only with locally provided credentials and view catalog counts. Citizen accounts cannot access the admin API. |

## Local verification

- Web TypeScript check and production build pass.
- Python modules compile; Alembic generates migration SQL offline.
- Password hashing, password verification, email normalization, and API route registration checks pass.
- PostGIS migration applied to the local Docker database. The development seed created two cities, two demo wards, two demo departments, and two unverified demo bins.
- Live API integration check passed: citizen registration, session lookup, catalog retrieval, citizen rejection from admin API (403), logout invalidation (401), admin login, and admin summary. Temporary test accounts were removed.
- Web entry, login, and admin routes returned HTTP 200 from the local development server. Browser interaction remains for the team review.

## Important release gates

- Email/password is a free development login. Before public deployment, decide on production identity verification, login abuse protection, account recovery, and cookie domain strategy.
- Verified GHMC and Vijayawada boundary polygons are required before enabling public complaint submission. The demo seed intentionally leaves `boundary_verified=false`.
- Demo wards and bins must never be presented as verified civic infrastructure.
- A self-hosted geocoder is needed to turn GPS into place names. The app does not send user coordinates to a public geocoder by default.
- Teammate review and acceptance of the GitHub invitation are still needed before merging Week 2 work.

## Team workflow

Keep `main` stable. Review Week 2 on a feature branch and merge after the second student checks the migration, local login, and Telugu copy. Add real municipal data only after verifying its source.
