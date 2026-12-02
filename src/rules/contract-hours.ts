import type { Employee, Shift } from '../domain/types.ts'
import type { Rule } from './rule.ts'
import { isoWeekKey, shiftHours } from './week.ts'

// Totals are added up in whole minutes, so decimals never drift
// (floating point could turn 8h into 8.0000001h and fail the check).
function minutesOf(shift: Shift): number {
    return Math.round(shiftHours(shift) * 60)
}

// Minutes rounded back to hours with at most 2 decimals, for messages and responses.
function toHours(minutes: number): number {
    return Math.round((minutes / 60) * 100) / 100
}

// Minutes already assigned in the ISO week the shift starts in.
// A shift counts toward the week it starts in, so only start times are compared.
function assignedMinutesInWeekOf(shift: Shift, assignedShifts: Shift[]): number {
    const week = isoWeekKey(shift.start)
    return assignedShifts
        .filter((other) => isoWeekKey(other.start) === week)
        .reduce((total, other) => total + minutesOf(other), 0)
}

export function assignedHoursInWeekOf(shift: Shift, assignedShifts: Shift[]): number {
    return toHours(assignedMinutesInWeekOf(shift, assignedShifts))
}

// Contract hours left in the shift's week, before assigning it. Used by eligible-employees.
// Computed in minutes too, so 24h − 16.33h is 7.67h, not 7.670000000000002h.
export function remainingHoursInWeekOf(
    employee: Employee,
    shift: Shift,
    assignedShifts: Shift[],
): number {
    const contractMinutes = employee.contractHoursPerWeek * 60
    return toHours(contractMinutes - assignedMinutesInWeekOf(shift, assignedShifts))
}

// CONTRACT_HOURS: the week total after this assignment does not exceed the contract.
// Reaching the contract exactly is allowed.
export const contractHoursRule: Rule = ({ employee, shift, assignedShifts }) => {
    const totalMinutes = assignedMinutesInWeekOf(shift, assignedShifts) + minutesOf(shift)
    if (totalMinutes <= employee.contractHoursPerWeek * 60) {
        return null
    }
    return {
        rule: 'CONTRACT_HOURS',
        message: `Would bring week total to ${toHours(totalMinutes)}h, contract is ${employee.contractHoursPerWeek}h`,
    }
}
