# Problem Management

## Overview

**Problem Management** identifies and resolves root causes of incidents. It includes a robust **Known Error Database (KEDB)** to help agents deflect incidents and accelerate resolution.

---

## Key Features

### Problem Investigation

- **Root cause analysis** tracking
- **Trend analysis** from linked incidents
- **Impact assessment** documentation
- **Resolution planning** and tracking

### Known Error Database (KEDB)

- **Searchable repository** of documented errors
- **Workaround documentation** with step-by-step instructions
- **Copilot integration** for intelligent retrieval
- **Status workflow**: Draft → Active → Retired

---

## Architecture

### Data Models

| Model         | SharePoint List   | Purpose                          |
| ------------- | ----------------- | -------------------------------- |
| `IProblem`    | `ProblemRequests` | Root cause investigation records |
| `IKnownError` | `KnownErrors`     | Documented workaround/fix pairs  |

### Key Components

| Component                | Purpose                                |
| ------------------------ | -------------------------------------- |
| `ProblemHome.tsx`        | Central dashboard for Problem Managers |
| `KnownErrorDatabase.tsx` | KEDB browsing and search               |
| `KnownErrorForm.tsx`     | Create/edit Known Error entries        |

---

## Problem Home Dashboard

The central hub for Problem Managers with two main tabs:

**All Problems Tab:**

- Customizable view of open investigations
- Status colors and priority icons
- Command bar with "New Problem" action

**KEDB Tab:**

- List of all active Known Errors
- Quick search functionality
- "New Known Error" action

---

## Known Error Form

### Fields

| Field           | Type      | Description                          |
| --------------- | --------- | ------------------------------------ |
| Title           | Text      | Short error message description      |
| Workaround      | Rich Text | Step-by-step resolution instructions |
| Root Cause      | Rich Text | Technical explanation                |
| Related Problem | Lookup    | Link to parent Problem record        |
| Status          | Choice    | Draft → Active → Retired             |

### Status Workflow

```
Draft → Active → Retired
  ↑       │
  └───────┘ (Revise)
```

---

## Data Provider Methods

| Method             | Operation     | Description                                    |
| ------------------ | ------------- | ---------------------------------------------- |
| `getKnownErrors()` | READ          | CAML query filtering (e.g., Status = 'Active') |
| `saveKnownError()` | CREATE/UPDATE | Handles POST and MERGE operations              |

---

## Relationships

### Incident to Problem

- Manual linking via ID (current)
- "Promote Incident to Problem" (planned)

### Copilot Integration

KEDB is a prime data source for Copilot Retrieval. Users asking "How do I fix X?" will receive results from the Known Errors list.

---

## Permissions

| Role                 | ProblemRequests | KnownErrors       |
| -------------------- | --------------- | ----------------- |
| **Problem Managers** | Full Control    | Full Control      |
| **Agents**           | Read            | Read              |
| **End Users**        | No Access       | Read (if exposed) |

---

## Best Practices

### For Problem Managers

1. **Link incidents** to problems for trend analysis
2. **Document thoroughly** - include error messages, symptoms
3. **Keep workarounds current** - retire outdated entries
4. **Review regularly** - audit KEDB for accuracy

### For Agents

1. **Search KEDB first** before escalating
2. **Report missing entries** to Problem Management
3. **Verify workarounds** work before closing incidents
4. **Note variations** in incident comments

---

## Related Documentation

- [Incident Management](./incident-management.md)
- [Knowledge Base](./knowledge-base.md)
- [Copilot Integration](./copilot.md)
