# CivicPulse initial screen flows

These flows guide Week 1 wireframes. They describe intended behavior; only the landing screen scaffold exists today.

## Citizen

1. **Entry and permission:** Explain the reason for location access. Request the browser permission. On denial, show retry and browser settings guidance. Do not open reporting until location is available.
2. **Map and pin:** Center on detected position. Show accuracy and a draggable pin. Confirm the issue location. If coordinates fall outside GHMC or Vijayawada coverage, explain that the pilot does not cover the location.
3. **Describe issue:** Allow text, microphone recording, and image. Show transcript for correction before submitting. Keep form labels in Telugu and English.
4. **AI suggestion:** Show category, situation summary, and suggested action. The resident can correct the description or category. Small litter leads to safe disposal guidance and nearest registered dustbin; a full or damaged bin leads to a complaint.
5. **Review and submit:** Show location, description, category, and evidence. After submission, show the complaint ID and timeline.
6. **Track and verify:** Show status, updates, and resolution evidence. The resident can accept, partially accept, or reject a claimed resolution.

## Admin

1. **Queue:** Filter by city, ward, category, status, priority, and SLA age.
2. **Case detail:** Review original report, media, map pin, AI recommendation, duplicate hints, and audit timeline.
3. **Action:** Correct routing, assign, update status, add internal note, and upload resolution evidence.
4. **Verification:** See citizen decision; rejected cases return to the queue for review.
5. **Analytics:** Track volume, resolution time, reopened cases, repeat locations, and dustbin status.

## Wireframe constraints

- Design mobile width first, with a usable desktop layout for admins.
- Do not load a large map before permission is granted.
- Preserve a visible text input path if microphone access fails.
- AI guidance is advisory. Do not tell a user to touch sharp, contaminated, or hazardous waste.
- Show the detected location accuracy and let the resident adjust the issue pin.

