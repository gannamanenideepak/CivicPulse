# CivicPulse initial data model

This is the Week 1 schema draft. It is a design baseline, not a deployed migration. Each record has a UUID primary key unless stated otherwise. Store timestamps in UTC and display them in the user's local timezone.

## City and jurisdiction

| Entity | Important fields | Relationship |
| --- | --- | --- |
| City | name, state, slug, boundary polygon, active | Has many wards and departments |
| Ward | city_id, name, code, boundary polygon | Belongs to city; contains complaints and dustbins |
| Department | city_id, name, supported categories, active | Owns assigned complaints |
| Dustbin | city_id, ward_id, point, type, status, last_verified_at | Located within a ward |

The browser returns the user's coordinates and accuracy. The backend checks whether the confirmed pin falls inside a supported city and ward. The two cities are configurations of the same application. Jurisdiction boundaries must come from a verified source before public use; demonstration polygons can be labeled as sample data.

## People and cases

| Entity | Important fields | Relationship |
| --- | --- | --- |
| User | phone or external auth id, role, preferred_language, created_at | Creates complaints or performs admin actions |
| Complaint | reporter_id, city_id, ward_id, department_id, category, description, point, priority, status, created_at, updated_at | Central case record |
| Complaint media | complaint_id, storage_key, media_type, content_hash, captured_at | Original and resolution evidence |
| Assignment | complaint_id, admin_id, assigned_at, due_at, completed_at | Tracks operational ownership |
| Status event | complaint_id, from_status, to_status, actor_id, reason, created_at | Immutable timeline |
| Citizen feedback | complaint_id, reporter_id, decision, reason, created_at | Accept, reject, or partial acceptance |
| AI analysis | complaint_id, provider, model, transcript, language, structured_result, confidence, created_at | AI recommendation and provenance |
| Abuse signal | reporter_id, complaint_id, signal_type, score, reviewed_at | Supports rate limits and human review |

## Status rules

`submitted → assigned → in_progress → evidence_uploaded → awaiting_citizen → closed`

From `awaiting_citizen`, rejection creates a `reopened` event and returns the case to an admin queue. An SLA breach can create an `escalated` event without erasing the current work status. Every change records actor, time, and reason. Admins can override AI recommendations; the AI cannot close a case.

## Spatial and privacy rules

- Use PostGIS `geometry(Point, 4326)` for complaint and dustbin coordinates; use `geography` casts for distance in metres.
- Index complaint and dustbin points with GiST; index complaint city, status, category, and created_at for admin filters.
- Keep reporter contact data separate from public complaint views.
- Store media in private object storage, with file hashes for duplicate checks.
- Do not assume image EXIF location is present or trustworthy.

