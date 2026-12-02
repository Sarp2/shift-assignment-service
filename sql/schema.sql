-- Safe to run more than once: every statement uses IF NOT EXISTS.

CREATE TABLE IF NOT EXISTS employees (
    id                      text PRIMARY KEY,
    name                    text NOT NULL,
    contract_hours_per_week numeric NOT NULL CHECK (contract_hours_per_week >= 0),
    skills                  text[] NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS shifts (
    id                   text PRIMARY KEY,
    start_at             timestamptz NOT NULL,
    end_at               timestamptz NOT NULL,
    required_skill       text NOT NULL,
    assigned_employee_id text REFERENCES employees (id),
    CHECK (end_at > start_at)
);

-- Rules look up an employee's shifts by time, so index both columns together.
CREATE INDEX IF NOT EXISTS shifts_assigned_employee_start_idx
    ON shifts (assigned_employee_id, start_at);
