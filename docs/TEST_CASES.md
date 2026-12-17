# Comprehensive Test Cases Matrix

## 1. Backend Unit Tests (`backend/tests/unit/`)

| Suite | Coverage Area | Key Scenarios Verified |
|---|---|---|
| `plannedProgress.test.ts` | Working days & Duration planned % | Before start, on start, mid-duration, on end, after end, weekends, holidays, custom weekdays (Sun–Thu), zero working days, invalid ranges, IANA timezones, prefix-sum vs closed-form parity |
| `actualProgress.test.ts` | Actual progress & fallback | Explicit 0%, 50%, 100%, null/undefined status fallback, custom fallback map, rejection of `<0`, `>100`, `NaN`, `Infinity`, historical `asOfDate` limitation notice |
| `variance.test.ts` | Variance & tolerance | Ahead of schedule, behind schedule, exact 0, within configurable tolerance, `NOT_APPLICABLE`, invalid negative/NaN tolerance |
| `aggregation.test.ts` | Duration-based DFS mean | Single leaf, multi-leaf, unequal descendants (equal child weighting), multi-phase, empty parents, deleted exclusion, cross-project rejection, deep nesting, serialization-only rounding |
| `milestoneDistribution.test.ts` | Distribution & validation modes | Scenario A (all auto), Scenario B (mixed 25%+auto+auto under 60%), Scenario C/D (nested recursive depth), Strict over-allocation & incomplete draft, Normalization (70/40/30 -> 50/28.57/21.43, mixed over-allocated, zero-manual guard), Flexible provisional over/under-allocation, deterministic 25/3 rounding (`8.33, 8.33, 8.34`), invalid input rejection |
| `milestoneCalculation.test.ts` | Milestone math & mandatory examples | Section 20 Technology Implementation (60% phase: 26.5% planned, 28.75% actual, +2.25 pp, 44.17% / 47.92% local), Section 21 SAP Activate (Discover 10%, Prepare 12%, Explore 14%, Realize 0%, Deploy 0% -> 36%), Section 22 Multi-level hierarchy (58.25% planned, 48.25% actual, -10 pp), zero-allocation parent/leaf, Flexible >100% provisional, status fallback & explicit 0% |
| `dateRollupAndPerformance.test.ts` | Date rollup & scale | Recursive earliest start / latest end across both methods, soft-deleted exclusion, 1,110-task hierarchy deterministic execution & input immutability |

## 2. Backend Integration & Persistence Tests (`backend/tests/integration/`)

| Suite | Coverage Area | Key Scenarios Verified |
|---|---|---|
| `api.memory.test.ts` | Duration-based REST API regression | Health check, seeded Website Development Project, search & portfolio overview, CRUD & soft deletion, manual project date rejection, hierarchy rules, leaf progress recalculation, calendar holidays, cascading delete |
| `api.milestone.test.ts` | Milestone REST API & concurrency | Immutable `calculationMethod`, invalid method/mode rejection, manual parent/project date rejection, dynamic add/edit/delete redistribution & date rollup, Strict rejection, Finalize/Reopen lock (`409 Conflict`), concurrent request locking, SAP Activate E2E API flow, Normalization & Flexible portfolio exclusion |
| `api.mongo.test.ts` | Real Docker MongoDB persistence | Required compound indexes (`projectId`, `taskId`, `parentId`, `isDeleted`), idempotent seeding after soft delete, Duration-based persistence, Milestone persistence (`manualPercentage`, `isAllocationFinalized`), legacy project backward compatibility (`DURATION_BASED` default) |

## 3. Frontend Angular Unit Tests (`frontend/src/app/**/*.spec.ts`)

| Spec | Component / Service | Key Scenarios Verified |
|---|---|---|
| `app.component.spec.ts` | `AppComponent` | Shell creation & top navigation toolbar |
| `api.service.spec.ts` | `ApiService` | Portfolio overview request & PATCH progress + API error surfacing |
| `main-dashboard.component.spec.ts` | `MainDashboardComponent` | KPI rendering, Duration-Based & Milestone-Based project rows |
| `project-form-dialog.component.spec.ts` | `ProjectFormDialogComponent` | Default `DURATION_BASED`, conditional milestone config visibility, validation mode submission, no manual dates |
| `task-form-dialog.component.spec.ts` | `TaskFormDialogComponent` | Manual/Automatic toggle, parent/remaining/estimated allocation metrics, Strict warning preview, hiding milestone/date fields appropriately |
| `hierarchy-tree.component.spec.ts` | `HierarchyTreeComponent` | Initial expansion, collapse/expand all, task selection, milestone WBS/Effective/Contribution columns |
| `task-detail-panel.component.spec.ts` | `TaskDetailPanelComponent` | Working-day breakdown, leaf progress form validation, milestone value/contribution display, parent read-only lock |
