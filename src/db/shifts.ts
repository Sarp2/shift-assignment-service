import type { Shift } from '../domain/types.ts'
import type { Db } from './pool.ts'

type ShiftRow = {
    id: string
    start_at: Date // pg returns timestamptz as a Date
    end_at: Date
    required_skill: string
    assigned_employee_id: string | null
}

function toShift(row: ShiftRow): Shift {
    return {
        id: row.id,
        start: row.start_at,
        end: row.end_at,
        requiredSkill: row.required_skill,
        assignedEmployeeId: row.assigned_employee_id,
    }
}

export async function findShiftById(
    db: Db,
    id: string,
    options = { forUpdate: false },
): Promise<Shift | null> {
    const lock = options.forUpdate ? 'FOR UPDATE' : ''
    const { rows } = await db.query<ShiftRow>(`SELECT * FROM shifts WHERE id = $1 ${lock}`, [id])
    return rows[0] ? toShift(rows[0]) : null
}

// Shifts assigned to any of `employeeIds` that touch the time window [from, to).
// The window is chosen by the caller to cover what the rules need, so old shifts are never loaded.
export async function findAssignedShiftsInWindow(
    db: Db,
    employeeIds: string[],
    window: { from: Date; to: Date },
): Promise<Shift[]> {
    const { rows } = await db.query<ShiftRow>(
        `SELECT * FROM shifts
         WHERE assigned_employee_id = ANY ($1)
           AND start_at < $3
           AND end_at > $2
         ORDER BY start_at`,
        [employeeIds, window.from, window.to],
    )
    return rows.map(toShift)
}

// Assigns only if the shift is still open. Returns null if someone else assigned it first,
// so the same shift can never be assigned twice, even under concurrent requests.
export async function assignShift(
    db: Db,
    shiftId: string,
    employeeId: string,
): Promise<Shift | null> {
    const { rows } = await db.query<ShiftRow>(
        `UPDATE shifts
         SET assigned_employee_id = $2
         WHERE id = $1 AND assigned_employee_id IS NULL
         RETURNING *`,
        [shiftId, employeeId],
    )
    return rows[0] ? toShift(rows[0]) : null
}
