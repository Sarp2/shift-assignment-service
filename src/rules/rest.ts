import type { Shift } from '../domain/types.ts'
import { describeShift } from './format.ts'
import type { Rule } from './rule.ts'

export const MIN_REST_HOURS = 11

const MS_PER_HOUR = 60 * 60 * 1000

// Hours between two shifts, whichever comes first.
// Negative when they overlap, so overlapping shifts also fail REST.
function restHoursBetween(a: Shift, b: Shift): number {
    const aThenB = b.start.getTime() - a.end.getTime()
    const bThenA = a.start.getTime() - b.end.getTime()
    return Math.max(aThenB, bThenA) / MS_PER_HOUR
}

// "8h after s3 (…)", "4h before s5 (…)" or "no rest, overlaps s1 (…)"
function describeGap(shift: Shift, other: Shift): string {
    const hours = restHoursBetween(shift, other)
    if (hours < 0) {
        return `no rest, overlaps ${describeShift(other)}`
    }
    const direction = other.end <= shift.start ? 'after' : 'before'
    return `${hours}h ${direction} ${describeShift(other)}`
}

// REST: at least 11 hours between the shift and every other shift, before and after it.
// All shifts that are too close are listed in one violation.
export const restRule: Rule = ({ shift, assignedShifts }) => {
    const tooClose = assignedShifts.filter(
        (other) => restHoursBetween(shift, other) < MIN_REST_HOURS,
    )
    if (tooClose.length === 0) {
        return null
    }
    return {
        rule: 'REST',
        message: `Less than ${MIN_REST_HOURS}h rest: ${tooClose.map((other) => describeGap(shift, other)).join('; ')}`,
    }
}
