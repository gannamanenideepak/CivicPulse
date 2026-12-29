# CivicPulse initial screen flows

These flows guide Week 1 wireframes. They describe intended behavior; only the landing screen scaffold exists today.

## Citizen

1. **Language then location:** Let the resident choose English or Telugu on the first screen, before the location request. Explain why location is needed. On denial, show retry and browser settings guidance.
2. **Coverage check:** Detect coordinates automatically. In production, continue only if the confirmed location lies within a verified GHMC or Vijayawada service boundary. A development-only preview may let the project team test from Karnal, but must never create a real complaint against a false city location.
3. **Map and pin:** Center on detected position. Show accuracy, a draggable issue pin, and registered dustbins as distinct icons on this same map. Confirm the issue location. Do not allow the pin to bypass the coverage check.
4. **Describe issue:** Let the resident capture or upload a photo or video, speak, and optionally type a description. While speaking, show interim Telugu or English transcription in the same editable text box. Confirm the final transcript before analysis. A clear photo alone is sufficient input.
5. **AI suggestion:** After the resident provides evidence, classify category, situation, and recommended action. The resident can correct the suggestion. Small safe litter leads to optional disposal guidance and the nearest registered dustbin on the map; a full or damaged bin leads to a complaint.
6. **Review and submit:** Show location, media, transcript or optional text, category, and recommendation. After submission, show the complaint ID and timeline.
7. **Track and verify:** Show status, updates, and resolution evidence. The resident can accept, partially accept, or reject a claimed resolution.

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
- Keep the language switch visible on the entry screen before location permission.
- A media-only report is valid if the AI can identify an actionable issue; if uncertain, ask one short clarifying question.

