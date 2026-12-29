# CivicPulse Week 1 wireframes

These are low fidelity screen layouts for review. They are not implemented yet. The same citizen flow adapts to mobile and desktop widths.

## Citizen entry

```text
┌─────────────────────────────────┐
│ CivicPulse       [ English | తెలుగు ]│
│                                 │
│ Report a civic issue near you   │
│ We use your location to find    │
│ the right city and ward.        │
│                                 │
│ [ Allow location access ]       │
│                                 │
│ If denied: How to enable access │
└─────────────────────────────────┘
```

## Confirm issue location

```text
┌─────────────────────────────────┐
│ < Back     Confirm location     │
│ Detected position ± accuracy    │
│ ┌─────────────────────────────┐ │
│ │ Map with draggable pin      │ │
│ │   bin ▣     📍     bin ▣    │ │
│ └─────────────────────────────┘ │
│ City and ward (auto detected)   │
│ [ Confirm this location ]       │
└─────────────────────────────────┘
```

## Describe and review

```text
┌─────────────────────────────────┐
│ What is the problem?            │
│ [ Transcript appears here    ]  │
│ [ as you speak; type optional ] │
│ [ 🎙 Speak ] [ Photo ] [ Video ] │
│ Media-only report is allowed    │
│                                 │
│ AI suggestion                  │
│ Category • priority • action    │
│ [ Correct ]      [ Continue ]   │
└─────────────────────────────────┘
```

## Dustbin guidance or complaint

```text
┌─────────────────────────────────┐
│ Small safe litter?              │
│ Nearest verified dustbin 180 m  │
│ [ Route on map ] [ Report full ]│
│                                 │
│ Other civic issue?              │
│ Review pin, description, image  │
│ [ Submit complaint ]            │
└─────────────────────────────────┘
```

Do not instruct someone to pick up sharp, contaminated, or hazardous material. The resident may always choose to report the issue.

In production, a location outside verified GHMC and Vijayawada boundaries shows a coverage message and disables complaint submission. The local development preview can be used from Karnal with an explicit simulation banner.

## Complaint tracking and verification

```text
┌─────────────────────────────────┐
│ Complaint CP-2027-0001          │
│ Submitted → Assigned → Working  │
│ → Evidence uploaded             │
│                                 │
│ Original image | Resolution     │
│ [ Resolved ] [ Partly ] [ No ]  │
│ [ Explain or add evidence ]     │
└─────────────────────────────────┘
```

## Admin dashboard

```text
┌───────────────────────────────────────────────────────┐
│ CivicPulse Admin  City | Ward | Status | Category     │
├──────────────────────────┬────────────────────────────┤
│ Case queue               │ Map and selected case      │
│ ID, category, age, SLA    │ Pin • evidence • timeline  │
│ Duplicate and abuse flags│ AI suggestion and override │
│                          │ Assign • update • resolve  │
├──────────────────────────┴────────────────────────────┤
│ Metrics: open • overdue • reopened • resolution time  │
└───────────────────────────────────────────────────────┘
```

