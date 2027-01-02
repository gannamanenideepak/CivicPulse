# Week 4: complaint submission

## Built

- Signed-in citizen can confirm a location, add a category, take/upload a JPEG, PNG or WebP photo, and optionally write a description in English or Telugu. A photo alone is sufficient; text alone also works. The web app previews and compresses photos to JPEG at no more than 1600 pixels on the longest side.
- Review step shows category, text, photo, location and a clear local-demo warning before submission.
- `POST /complaints` validates evidence and image bytes, reruns the PostGIS coverage check, and checks the city/ward polygons again in the insert statement. Unsupported areas and demo coordinates outside development are rejected. Only citizen accounts may submit.
- The API creates a unique `CP-000001` style reference, private media record, and initial `submitted` timeline event in one database transaction. The media file is removed if the transaction fails.
- Citizen can reopen a complaint using its `CP-...` reference in the citizen screen. The complaint and photo endpoints require an active session and enforce ownership. Photos are returned with `no-store` and `nosniff` headers.
- Demo reports are labeled as local test data. They do not go to a municipality. Real coverage still requires verified GHMC or Vijayawada polygons and non-demo wards.

## Local checks

- Applied migration `0002_complaint_submission` to local PostGIS. A disposable integration check submitted a photo-only demo complaint, reopened it by ID, retrieved its photo, denied another citizen with 404, denied an unsupported point with 403, and removed the test account and report afterward.
- Nine API unit tests passed, including image validation, unsupported location, empty evidence, demo production rejection and admin rejection. Web TypeScript and production build passed.
- Run `alembic upgrade head` from `services/api` after PostGIS is running.
- Run `PYTHONPATH=services/api python -m unittest discover -s services/api/tests -v` from the repository root.
- Run `npm run lint` and `npm run build` from `apps/web`.
- Manual acceptance: grant GPS, choose a demo city, confirm pin, sign in as citizen, submit a photo-only report, copy its reference, open the detail page, and confirm the initial timeline and private photo. Test both English and Telugu labels.

## Before public release

- Load and verify authoritative city and ward boundaries. Keep demo access disabled with `APP_ENV=production`.
- Replace local filesystem media with private durable object storage, such as an S3 bucket, and add image scanning, metadata stripping on the server, backups and retention policy.
- Add abuse controls and rate limits. Browser GPS can be spoofed; it cannot prove physical presence.
- Connect a real municipality only after an operational agreement. A saved report currently represents a CivicPulse record, not an official government submission.
- Voice, AI classification and video are outside this Week 4 text/photo milestone.
