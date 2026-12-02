import type { Shift } from '../domain/types.ts'
import { describeShift } from './format.ts'
import type { Rule } from './rule.ts'

// Two time ranges overlap when each starts before the other ends.
// Strict `<` means shifts that only touch (15:00 end, 15:00 start) do not overlap.
function overlaps(a: Shift, b: Shift): boolean {
    return a.start < b.end && b.start < a.end
}

// OVERLAP: the shift does not overlap any shift already assigned to the employee.
// All overlapping shifts are listed in one violation.
export const overlapRule: Rule = ({ shift, assignedShifts }) => {
    const clashes = assignedShifts.filter((other) => overlaps(shift, other))
    if (clashes.length === 0) {
        return null
    }
    const label = clashes.length === 1 ? 'shift' : 'shifts'
    return {
        rule: 'OVERLAP',
        message: `Overlaps ${label} ${clashes.map(describeShift).join(', ')}`,
    }
}
