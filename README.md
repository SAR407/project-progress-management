# Duration-Based Project Progress Calculation

A full-stack enterprise web application for generic, multi-industry **Duration-Based Project Progress Calculation**. Create projects across any domain (software, infrastructure, website delivery, construction, business operations), organize arbitrary multi-level task hierarchies, configure project working calendars and holidays, and monitor **Planned Progress**, **Actual Progress**, and **Progress Variance** in real time against a locally running Docker MongoDB database.

---

## Key Features

- **Generic Portfolio Dashboard (No Login Required):** Opens directly on the main dashboard with portfolio KPIs, project comparison visualization, search filtering, project creation/editing, and soft deletion.
- **Dual Calculation Methodologies:** Select either **Duration-Based Progress Calculation** (working-day ratio + equal-child arithmetic mean) or **Milestone-Based Progress Calculation** (100% project-level value allocation + bottom-up SUM aggregation) at project creation.
- **Three Milestone Validation Modes:** Supports `STRICT`, `NORMALIZATION`, and `FLEXIBLE` allocation validation with controlled baseline finalization/reopen.
- **Multi-Level Project Hierarchy & Automatic Date Rollup:** Supports `Phase -> Task Group -> Leaf Task` out of the box and arbitrary deeper nesting, with recursive min/max schedule rollup from leaf tasks to parents and projects.
- **Duration-Based Planned Progress:** Calculates leaf task planned progress from inclusive working days, excluding configurable non-working weekdays and public holidays while respecting each project's IANA timezone.
- **Actual Progress & Estimation Transparency:** Uses explicit `activePercentage` (`0–100`, where `0%` is strictly preserved as valid) with a configurable status-based fallback (`NOT_STARTED: 0%`, `OPEN: 0%`, `IN_PROGRESS: 50%`, `COMPLETED: 100%`, `CLOSED: 100%`), explicitly distinguishing explicit values from estimated values.
- **Bottom-Up Post-Order DFS Aggregation:** Aggregates parent progress strictly as the arithmetic mean of immediate children (equal child weighting; never directly calculated from parent start/end dates or double-counting descendants).
- **Schedule Variance & Indicators:** Computes `Actual Progress - Planned Progress` and classifies `AHEAD_OF_SCHEDULE`, `ON_TRACK` (within configurable tolerance), `BEHIND_SCHEDULE`, or `NOT_APPLICABLE`.
- **Configurable Working Calendars:** Per-project working days of week, public holidays with names, and IANA timezone persisted in MongoDB.
- **Historical `asOfDate` Inspection:** Evaluate planned progress for past or future dates while clearly surfacing the limitation that historical actual progress snapshots are not fabricated.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Angular 19 (Standalone Components), TypeScript, Angular Material 19, Reactive Forms, Angular HttpClient |
| **Backend** | Node.js (v22+), Express.js, TypeScript |
| **Database** | MongoDB 8.0 (Local Docker container), Mongoose ODM |
| **Testing** | Jest, Supertest, Karma + Jasmine (ChromeHeadless), Postman Collection |

---

## Folder Structure

```text
Duration-based-calculation/
│
├── frontend/                   # Standalone Angular 19 + Angular Material application
│   ├── proxy.conf.json         # Dev proxy forwarding /api -> http://localhost:3000
│   └── src/app/
│       ├── features/           # Main Dashboard & Project Workspace views
│       ├── shared/             # Dialogs, ScheduleBadge, ProgressComparisonBar
│       ├── services/           # ApiService & NotificationService
│       ├── pipes/              # PercentDisplayPipe, ScheduleLabelPipe, etc.
│       ├── validators/         # Date range, timezone, percentage validators
│       └── models/             # TypeScript DTO interfaces
│
├── backend/                    # Node.js + Express + TypeScript layered REST API
│   ├── postman/                # Importable Postman API collection
│   ├── src/
│   │   ├── config/             # Environment, MongoDB connection, progress rules
│   │   ├── controllers/        # Lightweight HTTP controllers
│   │   ├── middleware/         # Request validation & centralized error handler
│   │   ├── models/             # Mongoose schemas & compound indexes
│   │   ├── repositories/       # IProject/ITask/ICalendar repos (Mongo + InMemory)
│   │   ├── routes/             # Express routers
│   │   ├── seed/               # Sample data & idempotent seeder
│   │   ├── services/           # Business orchestration services
│   │   ├── types/              # Domain & progress DTO types
│   │   └── utils/              # Pure calculation engine & date utilities
│   └── tests/
│       ├── unit/               # Calculation engine unit tests
│       └── integration/        # Supertest REST API tests (In-Memory & MongoDB)
│
├── docker-compose.yml          # Local MongoDB 8.0 service with named persistent volume
├── .env.example                # Sample environment variables
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js:** v22.x (verified on `v22.22.0`) and **npm** (`10.x`)
- **Docker Desktop** (with Docker Engine and Docker Compose v2+/v5+)
- **Google Chrome** (for running Karma browser unit tests locally)

> **Note on Global Angular CLI:** The `frontend/` workspace ships its own local `@angular/cli` (`^19.2.27`). Always run frontend scripts via `npm start`, `npm run build`, or `npx ng ...` inside `frontend/` rather than relying on an older global `ng` installation.

---

## Docker & Local MongoDB Setup

This project uses a **local MongoDB container via Docker Compose** (no MongoDB Atlas or cloud credentials required).

### Start MongoDB

From the repository root (`Duration-based-calculation/`):

```bash
docker compose up -d
docker compose ps
```

Verify that `duration-calc-mongodb` shows `healthy` status and exposes `0.0.0.0:27017->27017/tcp`.

### Stop MongoDB (Preserving Data)

```bash
docker compose down
```

> **Important:** Do **not** run `docker compose down -v` during normal shutdown. The `-v` flag deletes the named volume (`duration_calc_mongo_data`) and wipes persisted project data.

---

## Environment Configuration

Root `.env.example` and `backend/.env.example` define the required backend configuration:

```env
PORT=3000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/duration_progress
CORS_ORIGIN=http://localhost:4200
ON_TRACK_TOLERANCE=0.01
```

Copy `backend/.env.example` to `backend/.env` if `backend/.env` does not already exist.

---

## Database Setup & Sample Data

### Indexes Created

- **Projects (`projects`)**
  - `{ projectId: 1 }` (unique)
  - `{ isDeleted: 1, updatedAt: -1 }`
- **Tasks (`tasks`)**
  - `{ taskId: 1 }` (unique)
  - `{ projectId: 1, taskId: 1 }` (unique)
  - `{ projectId: 1, parentId: 1 }`
  - `{ projectId: 1, isDeleted: 1 }`
- **Project Calendars (`projectcalendars`)**
  - `{ projectId: 1 }` (unique)

### Initial Sample Data

When the `projects` collection is completely empty, backend startup (or `npm run seed`) automatically seeds **Website Development Project** (`proj-website-dev`, 21 tasks across 3 Phases, 6 Task Groups, and 12 Leaf Tasks) along with a Monday–Friday UTC calendar and sample holidays (`2026-12-25`, `2027-01-01`):

- **Planning Phase:** Requirement Analysis (*Requirement Gathering*, *Requirement Documentation*) & Project Design (*UI Design*, *Database Design*)
- **Development Phase:** Frontend Development (*Dashboard Development*, *Form Development*) & Backend Development (*API Development*, *Database Integration* — uses status fallback estimation)
- **Testing Phase:** Functional Testing (*Unit Testing*, *Integration Testing*) & Deployment (*Production Setup*, *Final Deployment*)

Seeding only occurs when `countDocuments({}) === 0` (including soft-deleted documents), so soft-deleting the sample project prevents it from reappearing on restart. Users can create, edit, and delete any project or task structure freely.

---

## Running the Application

### 1. Start MongoDB

```bash
docker compose up -d
```

### 2. Start the Backend API

```bash
cd backend
npm install
npm run dev
```

For production mode:

```bash
cd backend
npm run build
npm start
```

The backend verifies the MongoDB connection on startup and refuses to start silently if MongoDB is unreachable. API base URL: `http://localhost:3000/api`.

### 3. Start the Frontend Application

In a separate terminal:

```bash
cd frontend
npm install
npm start
```

Open **`http://localhost:4200`** in your browser. The app opens directly on the Portfolio Dashboard.

---

## REST API Documentation

All endpoints return consistent JSON envelopes (`{ "success": true, "data": ... }` or `{ "success": false, "error": { "code", "message" } }`). A complete importable Postman collection is available at [Duration-Progress-API.postman_collection.json](backend/postman/Duration-Progress-API.postman_collection.json).

### Health

- `GET /api/health` — Returns service health and MongoDB connection state (`200` when connected, `503` when disconnected).

### Projects

- `GET /api/projects` — Fetch all active projects. Supports optional `?search=<term>`, `?includeProgress=true`, and `?asOfDate=YYYY-MM-DD`.
- `POST /api/projects` — Create a project (`projectName` required; `description`, `timezone`, `calculationMethod`, `percentageValidationMode` optional) and initialize a default Monday–Friday calendar. Manual project dates are rejected.
- `GET /api/projects/:projectId` — Fetch active project details with calculated schedule window.
- `PUT /api/projects/:projectId` — Update project metadata (`calculationMethod` is immutable after creation) and sync timezone changes.
- `POST /api/projects/:projectId/allocation/finalize` — Finalize a complete `MILESTONE_BASED` allocation baseline.
- `POST /api/projects/:projectId/allocation/reopen` — Reopen a finalized milestone allocation for structural or weight edits.
- `DELETE /api/projects/:projectId` — Soft-delete project (`isDeleted: true`) and cascade soft-delete its active tasks.

### Overall Project Progress

- `GET /api/projects/:projectId/progress` — Calculate planned progress, actual progress, progress variance, schedule indicator, task counts, calculation methodology metadata, actual progress data timestamp, and hierarchy breakdown.
  - Optional query params: `asOfDate=YYYY-MM-DD` (or ISO timestamp), `includeHierarchy=true|false` (default `true`).

### Task Management

- `POST /api/projects/:projectId/tasks` — Create a `PHASE`, `TASK_GROUP`, or `LEAF_TASK`. Validates same-project parent ownership and prevents attaching children to `LEAF_TASK` nodes or manual percentage on parent tasks.
- `GET /api/projects/:projectId/tasks` — Bulk-fetch all active tasks for the project.
- `PUT /api/projects/:projectId/tasks/:taskId` — Update task attributes (prevents circular parent assignments and manual percentages on parent tasks).
- `DELETE /api/projects/:projectId/tasks/:taskId` — Soft-delete a task and cascade soft-delete all active descendants.
- `GET /api/projects/:projectId/tasks/:taskId/progress` — Retrieve evaluated progress and working-day breakdown for an individual task or subtree.
- `PATCH /api/projects/:projectId/tasks/:taskId/progress` — Update `activePercentage` (`0–100` or `null`) and/or `status` on a `LEAF_TASK` and return recalculated task & project progress.

### Project Calendar

- `GET /api/projects/:projectId/calendar` — Retrieve project working days (`0=Sun..6=Sat`), holidays, and timezone.
- `PUT /api/projects/:projectId/calendar` — Update `workingDaysOfWeek`, `holidays` (`YYYY-MM-DD` strings or `{ date, name }` objects), and `timezone`.

---

## Calculation Methodology & Complexity

### 1. Leaf Planned Progress

```text
Planned Progress (%) = (Elapsed Working Days / Total Planned Working Days) * 100
```

- Counting is **inclusive** of `startDate` and `endDate` (and `asOfDate` within the task window).
- Excludes non-working weekdays and configured public holidays.
- Defaults to Monday–Friday (`[1, 2, 3, 4, 5]`) when unmodified.
- Uses the project's local current calendar date in its configured IANA `timezone` when `asOfDate` is omitted.
- Returns `0%` before `startDate`; caps elapsed days at `endDate` (`100%` on or after `endDate` for valid nonzero working durations).
- Handles invalid date ranges (`endDate < startDate`), missing dates, and zero working-day spans explicitly with `plannedProgress: null` and `NOT_APPLICABLE`.

### 2. Leaf Actual Progress

- Uses explicit `activePercentage` (`0–100`, finite) as the primary source (`0%` is treated as valid).
- Rejects negative numbers, numbers `> 100`, `NaN`, and `Infinity` explicitly instead of silently falling back.
- Falls back to status estimation only when `activePercentage` is `null` or omitted:
  - `NOT_STARTED`: `0%`
  - `OPEN`: `0%`
  - `IN_PROGRESS`: `50%`
  - `COMPLETED`: `100%`
  - `CLOSED`: `100%`
- Responses distinguish explicit vs. estimated progress (`actualProgressSource` and `isEstimated`).
- For historical `asOfDate` queries, historical actual progress is never fabricated; the response surfaces `isHistoricalAsOfDate: true` and an explicit limitation message noting that actual progress reflects the latest recorded state.

### 3. Bottom-Up Parent-Child Aggregation

- Tree is built via `Map` lookup and traversed via **post-order DFS** (`Leaf Task -> Task Group -> Phase -> Overall Project`, supporting arbitrary nesting depth).
- Parent planned and actual progress equal the **arithmetic mean of immediate children's calculable progress** (equal weighting per child).
- Parent start/end dates are never used to compute parent progress, and grandchildren are never double-counted.
- Empty parent groups return `null` progress (`NOT_APPLICABLE`, `isEmptyParent: true`).
- Percentages retain full floating-point precision during DFS and are rounded to 2 decimal places only when formatting the final response.
- **Limitation of Equal-Child Averaging:** Sibling task groups receive equal weight regardless of calendar duration or number of leaf tasks (e.g., a 2-day group with 1 task and a 30-day group with 10 tasks each contribute 50% to their parent). Duration-weighted or leaf-weighted aggregation may be preferable when effort varies widely across sibling workstreams.

### 4. Progress Variance & Tolerance

```text
Progress Variance = Actual Progress - Planned Progress
```

- `AHEAD_OF_SCHEDULE`: `variance > ON_TRACK_TOLERANCE`
- `ON_TRACK`: `|variance| <= ON_TRACK_TOLERANCE` (default `0.01` percentage points, configurable via `ON_TRACK_TOLERANCE`)
- `BEHIND_SCHEDULE`: `variance < -ON_TRACK_TOLERANCE`
- `NOT_APPLICABLE`: planned or actual progress cannot be calculated.

### 5. Algorithm Complexity Analysis

Let $N$ be the number of active tasks in a project, $H$ be the number of configured holidays, and $D$ be the inclusive calendar span in days across all project tasks and `asOfDate`.

| Step | Time Complexity | Space Complexity | Notes |
|---|---|---|---|
| **Bulk DB Fetch** | $O(N + H)$ | $O(N + H)$ | Single indexed query by `projectId` with field projection & `.lean()` |
| **Holiday Lookup Index** | $O(H)$ build, $O(1)$ lookup | $O(H)$ | Stored in a `Set<number>` of integer day indices |
| **Working-Day Index** | $O(D)$ build, $O(1)$ query | $O(D)$ | `Int32Array` prefix sums for spans $\le 400{,}000$ days; closed-form $O(H)$ fallback for multi-millennium spans |
| **Hierarchy Construction** | $O(N)$ | $O(N)$ | Map-based parent-child linking, cycle & mismatch validation |
| **Post-Order DFS Traversal** | $O(N)$ | $O(N)$ | Evaluates each node once; stack depth bounded by tree height $\le N$ |
| **Response Serialization** | $O(N)$ | $O(N)$ | Single pass rounding leaf and parent nodes |
| **Total End-to-End** | **$O(N + H + D)$** | **$O(N + H + D)$** | Falls back to $O(N \cdot H)$ if span exceeds $400{,}000$ days |

> **Future Optimizations:** Caching per-project `WorkingCalendarIndex` prefix-sum arrays (invalidated on calendar updates) reduces repeated calculation CPU cost to $O(N)$, and incremental ancestor-path recalculation can update a single leaf edit in $O(\text{tree depth})$ when only actual percentage or status changes.

---

## Testing

### Backend Unit & Integration Tests

Run all unit tests, in-memory repository API tests, and real MongoDB integration tests (requires local Docker MongoDB running on port `27017`):

```bash
cd backend
npm test
```

Run only calculation unit tests (no database required):

```bash
cd backend
npm run test:unit
```

Run only API integration tests:

```bash
cd backend
npm run test:integration
```

### Frontend Automated Tests

Run Angular component, service, and validator tests in headless Chrome:

```bash
cd frontend
npx ng test --watch=false --browsers=ChromeHeadless
```

---

## Additional Documentation

- [Milestone Calculation Guide](docs/MILESTONE_CALCULATION.md)
- [Calculation Formulas & Complexity](docs/CALCULATION_FORMULAS.md)
- [Test Cases Matrix](docs/TEST_CASES.md)
- [Test Results](docs/TEST_RESULTS.md)
- [Implementation Summary](docs/IMPLEMENTATION_SUMMARY.md)
