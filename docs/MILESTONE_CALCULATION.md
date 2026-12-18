# Milestone-Based Progress Calculation Methodology

## 1. Feature Overview

The **Duration-Based Project Progress Calculation** application supports two independent, immutable calculation methodologies selectable when creating a project:

1. **Duration-Based Progress Calculation (`DURATION_BASED`)** — Default methodology. Calculates leaf planned progress from elapsed working days and aggregates parent/project progress using the equal-weighted arithmetic mean of immediate children.
2. **Milestone-Based Progress Calculation (`MILESTONE_BASED`)** — Business-value-driven methodology inspired by PRINCE2 product-based planning and SAP Activate phase-gate governance. Allocates **100%** total project weight across the hierarchy (manual or automatic) and aggregates planned and actual contributions bottom-up via **SUM**.

---

## 2. Absolute Project-Level Percentage Allocation

All percentages assigned in a milestone-based project represent **absolute percentages of the entire 100% project**, not relative shares of their immediate parent:

```text
Project                                  100%
├── Strategy & Planning                   20%
├── Technology Implementation             60%
│   ├── Infrastructure Setup              25%
│   ├── Application Development           17.5%
│   └── Integration & Testing             17.5%
└── Change Management                     20%
```

- `Infrastructure Setup` contributes up to **25 percentage points** to the total project.
- Sibling effective percentages always sum to their parent's effective allocation (`25% + 17.5% + 17.5% = 60%`).
- Root-level phases sum to `100%` (`20% + 60% + 20% = 100%`).
- Child allocations are never multiplied by their parent's percentage again.

---

## 3. Manual vs. Automatic Distribution

Each task stores a nullable `manualPercentage` in MongoDB:

- `null` / `undefined`: **Automatic** — receives an equal share of its parent's remaining unallocated percentage.
- `0`: **Explicit Manual Zero** — contributes `0%` to the project while preserving its independent local completion.
- `> 0`: **Manual** — explicitly assigned contribution ceiling.

Effective percentages (`effectivePercentage`) and sources (`MANUAL`, `AUTO`, `NORMALIZED`) are computed dynamically on every evaluation so database records never hold stale derived weights.

---

## 4. Percentage Validation Modes

### 4.1 `STRICT` (Default)
- Rejects negative, `> 100`, `NaN`, `Infinity`, or non-numeric manual inputs.
- Rejects any task mutation that causes a parent's manual children (or root phases) to exceed the parent's effective allocation (`400 Bad Request`).
- Distributes remaining allocation equally among automatic children.
- Permits incomplete draft hierarchies during incremental task creation, flagging unallocated percentages and empty allocated parents as `INCOMPLETE` / `isProvisional: true`.
- Blocks allocation baseline finalization (`POST /api/projects/:projectId/allocation/finalize`) until every hierarchy level is 100% allocated with no errors or empty allocated parents.

### 4.2 `NORMALIZATION`
- Preserves original `manualPercentage` inputs in MongoDB while proportionally scaling effective allocations when manual children do not match their parent allocation:
  - Pure manual children: `Normalized = (Manual / Sum of Manual) * Parent Effective`.
  - Mixed manual + automatic where manual total `<=` parent: preserves manual values and distributes remainder among automatic children.
  - Mixed manual + automatic where manual total `>` parent: normalizes manual values to fit parent and assigns `0%` to automatic children.
  - Zero-sum manual children under positive parent: marks allocation `INVALID` instead of dividing by zero.

### 4.3 `FLEXIBLE`
- Preserves valid manual values even when under-allocated or over-allocated.
- Positive remaining allocation is distributed equally to automatic children; negative remaining allocation gives `0%` to automatic children (never negative weights).
- Marks results as `isProvisional: true` and excludes provisional projects from finalized portfolio KPI averages while displaying raw calculated percentages (visual progress bars remain clamped to `[0, 100]`%).

---

## 5. Controlled Finalization & Dynamic Recalculation

- All hierarchy mutations (create, edit, move, delete, manual/auto switches, validation mode changes) are serialized per `projectId` (`withProjectLock`) and trigger immediate recalculation of siblings, descendants, ancestors, and rolled-up schedules.
- Once a milestone allocation is finalized (`POST /api/projects/:projectId/allocation/finalize`), structural/allocation edits (`POST /tasks`, `DELETE /tasks/:id`, `manualPercentage`, `parentId`, `taskType`, `percentageValidationMode`) return `409 Conflict` until explicitly reopened via `POST /api/projects/:projectId/allocation/reopen`. Leaf progress updates (`PATCH /tasks/:id/progress`) remain enabled.
