# Implementation Summary: Dual Calculation Methodologies

## Overview

Milestone-Based Progress Calculation has been implemented alongside the existing Duration-Based Progress Calculation in the `feature/milestone-calculation` branch without disrupting legacy data, duration-based math, or existing API contracts.

## Key Architectural Decisions

1. **Non-Destructive Backward Compatibility:**
   - Added optional `calculationMethod` (`DURATION_BASED` default), `percentageValidationMode` (`STRICT` default), `isAllocationFinalized`, and `allocationFinalizedAt` to `Project`.
   - Added nullable `manualPercentage` to `Task` (`null` = automatic distribution in milestone mode; unused in duration mode).
   - Legacy MongoDB documents missing `calculationMethod` automatically resolve to `DURATION_BASED`.

2. **Dynamic Calculation, No Stale Derived State:**
   - MongoDB stores only raw inputs (`manualPercentage`, `activePercentage`, `status`, `startDate`, `endDate`, `workingDaysOfWeek`, `holidays`).
   - `effectivePercentage`, `percentageSource`, `localPlannedProgress`, `localActualProgress`, `plannedContribution`, `actualContribution`, `wbsCode`, and rolled-up parent/project `startDate` / `endDate` are computed dynamically per request.

3. **Separate Reusable Pure Utilities:**
   - `dateRollup.ts` — shared recursive min/max date rollup for both methodologies.
   - `percentageDistribution.ts` — recursive top-down absolute percentage distribution (`STRICT`, `NORMALIZATION`, `FLEXIBLE`) + deterministic remainder rounding.
   - `percentageValidation.ts` — editability lock checks, strict mutation validation, and finalization readiness checks.
   - `milestoneCalculation.ts` — post-order DFS SUM contribution aggregation and local completion calculation.
   - `projectLock.ts` — per-project async mutex serializing allocation-sensitive mutations to prevent concurrency races.

4. **Controlled Baseline Finalization:**
   - Added `POST /api/projects/:projectId/allocation/finalize` and `POST /api/projects/:projectId/allocation/reopen`.
   - Finalized milestone projects block structural/weight modifications (`409 Conflict`) while permitting ongoing leaf execution progress updates (`PATCH /api/projects/:projectId/tasks/:taskId/progress`).
