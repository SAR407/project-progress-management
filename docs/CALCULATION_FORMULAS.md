# Calculation Formulas & Complexity Reference

## 1. Duration-Based Calculation (`DURATION_BASED`)

### Leaf Planned Progress
- If `evaluationDate < startDate`: `0%`
- If `evaluationDate >= endDate` (for valid nonzero working duration): `100%`
- Otherwise:
  $$\text{Planned Progress (\%)} = \frac{\text{Elapsed Working Days}}{\text{Total Planned Working Days}} \times 100$$
  (Inclusive counting of start/end dates; excludes non-working weekdays and configured project holidays in project's IANA timezone.)

### Leaf Actual Progress
- Primary: explicit `activePercentage` (`0–100`, where `0` is valid and non-estimated).
- Fallback when `activePercentage` is `null`:
  - `NOT_STARTED`: `0%`
  - `OPEN`: `0%`
  - `IN_PROGRESS`: `50%`
  - `COMPLETED`: `100%`
  - `CLOSED`: `100%`

### Parent & Project Aggregation
- **Parent Planned Progress:** Arithmetic mean of immediate children's planned progress.
- **Parent Actual Progress:** Arithmetic mean of immediate children's actual progress.
- **Project Progress:** Arithmetic mean of root-level phases' progress.

---

## 2. Milestone-Based Calculation (`MILESTONE_BASED`)

### Top-Down Percentage Distribution
For parent effective allocation $P$ and children $C = \{c_1, \dots, c_k\}$ partitioned into manual $M$ and automatic $A$:
- Manual child $c_i \in M$:
  - `STRICT` (or `NORMALIZATION` with $A \neq \emptyset$ and $\sum M \le P$, or `FLEXIBLE`): $E_i = \text{manualPercentage}_i$.
  - `NORMALIZATION` (when $A = \emptyset$ and $\sum M \neq P$, or $\sum M > P$):
    $$E_i = \frac{\text{manualPercentage}_i}{\sum_{j \in M} \text{manualPercentage}_j} \times P$$
- Automatic child $c_i \in A$:
  $$E_i = \frac{\max(0, P - \sum_{j \in M} \text{manualPercentage}_j)}{|A|}$$

### Leaf Planned & Actual Contributions
- **Local Planned Progress ($LP_i$):** Reuses duration-based working-day formula (`0–100%`).
- **Local Actual Progress ($LA_i$):** Explicit `activePercentage` or status fallback (`0–100%`).
- **Planned Contribution:**
  $$\text{Planned Contribution}_i = \frac{LP_i}{100} \times E_i$$
- **Actual Contribution:**
  $$\text{Actual Contribution}_i = \frac{LA_i}{100} \times E_i$$

### Bottom-Up SUM Aggregation
- **Parent Planned Contribution:** $\sum_{c \in \text{children}} \text{Planned Contribution}_c$
- **Parent Actual Contribution:** $\sum_{c \in \text{children}} \text{Actual Contribution}_c$
- **Parent Local Planned / Actual Completion** (for $E_{\text{parent}} > 0$):
  $$\text{Local Planned (\%)} = \frac{\text{Planned Contribution}}{E_{\text{parent}}} \times 100, \quad \text{Local Actual (\%)} = \frac{\text{Actual Contribution}}{E_{\text{parent}}} \times 100$$
  (Returns `null` when $E_{\text{parent}} = 0$.)
- **Project Progress:** Sum of root-level planned and actual contributions.

---

## 3. Variance & Schedule Indicators

- **Contribution Variance:** $\text{Actual Contribution} - \text{Planned Contribution}$
- **Local / Project Variance:** $\text{Actual (\%)} - \text{Planned (\%)}$
- Classification using configurable `ON_TRACK_TOLERANCE` ($\varepsilon = 0.01$):
  - `AHEAD_OF_SCHEDULE`: $\text{variance} > \varepsilon$
  - `ON_TRACK`: $|\text{variance}| \le \varepsilon$
  - `BEHIND_SCHEDULE`: $\text{variance} < -\varepsilon$
  - `NOT_APPLICABLE`: planned or actual progress is `null`.

---

## 4. Automatic Date Rollup (Both Methodologies)

- Only `LEAF_TASK` items accept manual `startDate` and `endDate`.
- For `PHASE` and `TASK_GROUP`: `startDate = min(valid child startDate)`, `endDate = max(valid child endDate)`.
- For `Project`: `startDate = min(valid root startDate)`, `endDate = max(valid root endDate)`.
- Soft-deleted tasks are excluded; parents with no valid scheduled descendants return `null`.

---

## 5. Deterministic Rounding

All recursive sums, means, ratios, and distributions preserve IEEE-754 double precision internally and round to 2 decimal places only at response serialization. Sibling display percentages in milestone mode use largest-remainder adjustment across `AUTO` / `NORMALIZED` siblings so displayed percentages match the parent allocation without modifying explicit `MANUAL` inputs.
