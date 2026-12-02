# Shift Assignment Service

Decides whether an employee may be assigned to a shift, and which employees are eligible for an open shift.

TypeScript on Node 24 (run directly, no build step), Fastify, PostgreSQL 17, raw SQL with `pg`, Luxon, built-in `node:test`.

## Run it

Needs Node 24+ and Docker.

```bash
npm run setup   # install, start Postgres (port 5433), create tables, load seed data
npm run dev     # API on http://localhost:3000
npm test        # unit + integration tests (Postgres must be running)
```

```bash
curl -X POST localhost:3000/shifts/s5/assign -H 'content-type: application/json' -d '{"employeeId":"e2"}'
curl localhost:3000/shifts/s5/eligible-employees
```

Other scripts: `test:unit` (no database needed), `test:integration`, `db:reset`, `lint`, `typecheck`. No `.env` is needed; defaults match `docker-compose.yml` (see `.env.example`).

## Key decisions

- **Rules are pure functions** (`src/rules/`): `{ employee, shift, assignedShifts } → Violation | null`. No database, so every edge case is a fast unit test. `checkAllRules` runs all four and returns every violation.
- **One rule engine for both endpoints.** Assign and eligible-employees call the same `checkAllRules`, so they cannot disagree.
- **Times are exact moments** (`timestamptz` → `Date`). Durations and rest are real elapsed time; Amsterdam time is applied only for ISO weeks and output.
- **Hours are summed in whole minutes** to avoid floating-point drift (8h never becomes 8.0000001h).
- **Load only what the rules need.** `ruleWindowFor` covers the shift's ISO week plus 11h either side. Eligible-employees uses 2 queries in total, whatever the number of employees.
- **Layers:** `rules` (pure) → `service` (transactions) → `db` (raw SQL) → `http` (routes, status codes). Services throw domain errors; one handler maps them to 404/409/422.
- **Raw SQL, no ORM.** About five queries, and `FOR UPDATE` and transactions are plain SQL.

## Assumptions

- Rules are independent: an overlapping shift fails both OVERLAP and REST.
- Exactly 11h rest passes; reaching the contract exactly passes.
- Contract hours and shift lengths may be decimals.
- Skills match case-sensitively.
- Seed data is trusted; existing assignments are not re-validated.
- `remainingHours` = contract minus hours already assigned that week, before the new shift.
- Eligible-employees for an already-assigned shift returns 409, like assign.

## Concurrency: two planners, same employee, overlapping shifts, same moment

Assignment runs in one transaction that locks the shift row and the employee row with `SELECT … FOR UPDATE` (always in that order, so no deadlocks). The second request waits for the first to commit, then reads the employee's shifts again, sees the new one, and gets a 422 OVERLAP. The final `UPDATE … WHERE assigned_employee_id IS NULL` also guarantees a shift is never assigned twice. An integration test sends both requests at once and expects one 200 and one 422; it shows the outcome, but cannot force the exact timing of a race.

For production I would add a database-level guard as well: an exclusion constraint on `(assigned_employee_id, tstzrange(start_at, end_at))` with `btree_gist`, so overlaps are rejected even if application code has a bug. REST and contract hours cannot be expressed as a constraint, so the row lock (or `SERIALIZABLE` isolation with retries) stays the main protection.

## What I cut, and what's next

- No unassign or create endpoints, no auth, no pagination.
- Errors are a simple `{ error }` body; next would be a consistent error format with codes.
- No migration tool; `schema.sql` is idempotent. Next: versioned migrations.
- Eligible-employees reads without locks; a result can be stale for a moment, but assign re-checks everything.
- Next: the exclusion constraint above, an index on `employees.skills` (GIN) at scale, structured logging, and a Dockerfile for the API.

## AI tools

Claude Code (Anthropic) was used for planning, scaffolding, writing code and tests, and review. The work was done in small steps, and I reviewed every commit before it was made.
