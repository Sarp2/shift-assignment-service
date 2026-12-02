import { findEmployeeById } from '../db/employees.ts'
import { type Pool, withTransaction } from '../db/pool.ts'
import { assignShift, findAssignedShiftsInWindow, findShiftById } from '../db/shifts.ts'
import { NotFoundError, RuleViolationError, ShiftAlreadyAssignedError } from '../domain/errors.ts'
import type { Shift } from '../domain/types.ts'
import { checkAllRules } from '../rules/index.ts'
import { ruleWindowFor } from '../rules/window.ts'

// Assigns an employee to an open shift, or throws:
//   NotFoundError (404), ShiftAlreadyAssignedError (409), RuleViolationError (422).
//
// Everything runs in one transaction. The shift and employee rows are locked with
// FOR UPDATE, so if two planners assign the same employee at the same moment, the second
// waits until the first commits, then checks the rules against fresh data.
// Locks are always taken in the same order (shift, then employee) to avoid deadlocks.
export async function assignShiftToEmployee(
    pool: Pool,
    shiftId: string,
    employeeId: string,
): Promise<Shift> {
    return withTransaction(pool, async (tx) => {
        const shift = await findShiftById(tx, shiftId, { forUpdate: true })
        if (!shift) {
            throw new NotFoundError('Shift', shiftId)
        }
        if (shift.assignedEmployeeId !== null) {
            throw new ShiftAlreadyAssignedError(shiftId)
        }

        const employee = await findEmployeeById(tx, employeeId, { forUpdate: true })
        if (!employee) {
            throw new NotFoundError('Employee', employeeId)
        }

        const assignedShifts = await findAssignedShiftsInWindow(
            tx,
            [employee.id],
            ruleWindowFor(shift),
        )
        const violations = checkAllRules({ employee, shift, assignedShifts })
        if (violations.length > 0) {
            throw new RuleViolationError(violations)
        }

        const updated = await assignShift(tx, shift.id, employee.id)
        if (!updated) {
            // Safety net: the shift lock makes this unreachable, but never assign twice.
            throw new ShiftAlreadyAssignedError(shiftId)
        }
        return updated
    })
}
