import type { Employee, Shift } from '../../src/domain/types.ts'

// A valid employee with the 'care' skill and a 40h contract. Tests override only what they test.
export function makeEmployee(overrides: Partial<Employee> = {}): Employee {
    return {
        id: 'e1',
        name: 'Anna',
        contractHoursPerWeek: 40,
        skills: ['care'],
        ...overrides,
    }
}

// Tests write times as ISO strings with an offset; the factory turns them into Dates.
type ShiftOverrides = Partial<Omit<Shift, 'start' | 'end'>> & { start?: string; end?: string }

let nextShiftId = 1

// A valid open shift (Monday 2 Nov 2026, 07:00–15:00, care). Tests override only what they test.
export function makeShift(overrides: ShiftOverrides = {}): Shift {
    const {
        start = '2026-11-02T07:00:00+01:00',
        end = '2026-11-02T15:00:00+01:00',
        ...rest
    } = overrides
    return {
        id: `s${nextShiftId++}`,
        requiredSkill: 'care',
        assignedEmployeeId: null,
        ...rest,
        start: new Date(start),
        end: new Date(end),
    }
}
