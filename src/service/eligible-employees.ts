import { findEmployeesWithSkill } from '../db/employees.ts'
import type { Pool } from '../db/pool.ts'
import { findAssignedShiftsInWindow, findShiftById } from '../db/shifts.ts'
import { NotFoundError, ShiftAlreadyAssignedError } from '../domain/errors.ts'
import type { Shift } from '../domain/types.ts'
import { remainingHoursInWeekOf } from '../rules/contract-hours.ts'
import { checkAllRules } from '../rules/index.ts'
import { ruleWindowFor } from '../rules/window.ts'

export type EligibleEmployee = {
    id: string
    name: string
    remainingHours: number
}

// Employees who could be assigned to the shift without breaking any rule,
// most remaining contract hours first. Throws NotFoundError (404) or
// ShiftAlreadyAssignedError (409, nobody can be assigned to a taken shift).
//
// Uses 2 queries no matter how many employees there are:
//   1. employees with the required skill
//   2. their assigned shifts inside the rule window
// The rules then run in memory, the same checkAllRules that assign uses.
export async function findEligibleEmployees(
    pool: Pool,
    shiftId: string,
): Promise<EligibleEmployee[]> {
    const shift = await findShiftById(pool, shiftId)
    if (!shift) {
        throw new NotFoundError('Shift', shiftId)
    }
    if (shift.assignedEmployeeId !== null) {
        throw new ShiftAlreadyAssignedError(shiftId)
    }

    const candidates = await findEmployeesWithSkill(pool, shift.requiredSkill)
    if (candidates.length === 0) {
        return []
    }

    const shifts = await findAssignedShiftsInWindow(
        pool,
        candidates.map((e) => e.id),
        ruleWindowFor(shift),
    )
    const shiftsByEmployee = groupByEmployee(shifts)

    return candidates
        .map((employee) => ({ employee, assignedShifts: shiftsByEmployee.get(employee.id) ?? [] }))
        .filter(
            ({ employee, assignedShifts }) =>
                checkAllRules({ employee, shift, assignedShifts }).length === 0,
        )
        .map(({ employee, assignedShifts }) => ({
            id: employee.id,
            name: employee.name,
            remainingHours: remainingHoursInWeekOf(employee, shift, assignedShifts),
        }))
        .sort((a, b) => b.remainingHours - a.remainingHours || a.id.localeCompare(b.id))
}

function groupByEmployee(shifts: Shift[]): Map<string, Shift[]> {
    const groups = new Map<string, Shift[]>()
    for (const shift of shifts) {
        if (shift.assignedEmployeeId === null) {
            continue
        }
        const group = groups.get(shift.assignedEmployeeId) ?? []
        group.push(shift)
        groups.set(shift.assignedEmployeeId, group)
    }
    return groups
}
