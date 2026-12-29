# CivicPulse Week 1 Scope

## Goal

Create a reproducible foundation before feature development begins.

## Week 1 acceptance criteria

- [x] GitHub repository initialized and first code commit pushed
- [ ] Main and feature branch convention agreed with both students
- [x] Next.js web shell runs locally
- [x] FastAPI API runs locally
- [x] `/health` and `/health/db` return successful responses
- [x] PostGIS database starts with Docker Compose on local port 55432
- [x] `.env.example` exists and contains no secrets
- [x] Citizen and admin routes are planned in `screen-flows.md` and `wireframes.md`
- [x] Initial complaint, dustbin, city, ward, department, and user entities are documented
- [ ] First GitHub issues created
- [ ] Both team members can run the project locally

## Initial issue list

- CP-001 Repository and branching setup
- CP-002 Next.js web shell
- CP-003 FastAPI service and health endpoint
- CP-004 PostGIS development database
- CP-005 Initial domain model
- CP-006 Citizen entry flow wireframe
- CP-007 Admin dashboard wireframe
- CP-008 Telugu and English copy inventory

## Completed local verification

- Next.js TypeScript check and production build passed.
- Next.js development page returned HTTP 200 and the CivicPulse title.
- FastAPI returned HTTP 200 from `/health` and `/health/db`.
- PostgreSQL returned a PostGIS version from the Docker container.
- Telugu and English draft strings are listed in `copy-inventory.md` for human review.

## Remaining team actions

1. Invite the second student and have them clone the repository.
2. Review the wireframes, data model, and Telugu wording together.
3. Create the eight starter GitHub issues listed above. The connected GitHub integration could not create them due to an issue-write permission error.
4. Agree that `main` holds reviewed work and each task is developed in its own feature branch.

## Week 1 handoff

The student-led Week 1 foundation is complete. Collaborator invitation, second-laptop verification, and team review are scheduled for Week 2 because the second student is currently unavailable. These items remain open and should be completed before shared feature development.

