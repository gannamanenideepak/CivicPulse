# CivicPulse Week 1 wireframes

These are low fidelity screen layouts for review. They are not implemented yet. The same citizen flow adapts to mobile and desktop widths.

## Citizen entry

```text
┌─────────────────────────────────┐
│ CivicPulse              EN | తె │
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
│ │             📍              │ │
│ └─────────────────────────────┘ │
│ City and ward (auto detected)   │
│ [ Confirm this location ]       │
└─────────────────────────────────┘
```

## Describe and review

```text
┌─────────────────────────────────┐
│ What is the problem?            │
│ [ Type description           ]  │
│ [ 🎙 Record voice ] [ Add photo ]│
│ Transcript (editable)           │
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
│ [ Show on map ] [ Report full ] │
│                                 │
│ Other civic issue?              │
│ Review pin, description, image  │
│ [ Submit complaint ]            │
└─────────────────────────────────┘
```

Do not instruct someone to pick up sharp, contaminated, or hazardous material. The resident may always choose to report the issue.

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

