# CivicPulse Week 2 product decisions

These decisions update the earlier wireframes. Implementation and testing remain Week 2 work.

## Pilot coverage and testing

- The production pilot covers verified GHMC Hyderabad and Vijayawada municipal boundaries.
- Automatically request browser location. Do not offer city selection or manual location entry.
- Show detected location, estimated accuracy, and a draggable issue pin. Recheck the confirmed pin against the service boundary on the server.
- Outside coverage, show a clear explanation and disable complaint submission.
- During local development only, provide an explicit **simulation mode** so the project team can preview the experience while in Karnal. Simulation must use labeled sample coordinates and sample records. It must not appear in production builds or write a complaint pretending to originate in a supported city.
- The production server must reject out-of-coverage coordinates even if the browser interface is modified. Browser geolocation can be spoofed, so GPS alone cannot prove physical presence; treat it as a location claim with accuracy and abuse checks.

## Entry and languages

- Place the English/Telugu language switch on the first screen, before the location permission button and map.
- After location permission, show an approximate nearby area and city, such as “Near Thandrapadu, Kurnool.” Outside the pilot, show a localized “coming soon” message rather than raw coordinates. Place names depend on map data and may be approximate.
- The place lookup uses a configurable self-hosted reverse geocoder. Round coordinates before lookup, cache responses, and display OpenStreetMap attribution when OSM data is used. Do not send user coordinates to a public third-party geocoder without a separate privacy decision. The preview reports that naming is unavailable until a geocoder is configured. Production enforces pilot boundaries independently of place names.
- Translate navigation, permissions, errors, form labels, status messages, and AI explanations.
- Preserve the chosen language through the full flow.

## Evidence and description

- Offer camera capture or file upload for a photo or short video.
- Offer microphone input. Display interim Telugu or English speech transcription in the same editable description box while the user speaks, then replace it with the final transcript.
- Detect Telugu, English, and code-mixed speech. Do not force the user to select a speech language.
- Typed description is optional. A media-only report may proceed to AI analysis.
- If media and speech are insufficient to identify the issue, ask one specific clarification before creating a complaint.
- Set media size and duration limits, compress before upload, and show upload progress.

## Location map and dustbins

- Show registered dustbins as small, clearly labeled icons on the issue-location map itself.
- Distinguish the issue pin from dustbin markers and show dustbin status if known.
- For small safe litter, offer the nearest registered bin and a route from the user location. Do not force a citizen to handle waste.
- For full, missing, or damaged bins, allow a complaint with linked bin location and evidence.
- Do not show unverified or stale bin data as certain; include last-verified information.

## Acceptance checks

1. From Karnal in local development, the simulation banner permits a preview using sample city coordinates.
2. With production configuration, Karnal coordinates are rejected by both frontend flow and API.
3. With production configuration, a confirmed pin inside a verified pilot boundary is accepted.
4. The entry screen can switch between English and Telugu before location permission.
4a. Outside the pilot, the entry screen shows an approximate area and city plus “coming soon” in the selected UI language.
5. A photo-only report can reach AI analysis without typed text.
6. Spoken Telugu and English appear progressively in the editable description field.
7. Dustbin markers appear on the location-confirmation map and the nearest eligible bin can be selected.

## Team handoff

Invite the second student, have them clone and run the repository, review these decisions together, and create the eight starter GitHub tasks. Then begin implementation in small reviewed changes.
