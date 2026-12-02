import type { Employee, Shift, Violation } from '../domain/types.ts'

export type RuleInput = {
    employee: Employee
    // The shift we want to assign.
    shift: Shift
    // Shifts already assigned to this employee (never includes `shift`).
    assignedShifts: Shift[]
}

// Every rule has the same shape: pure, no database, null when the rule passes.
export type Rule = (input: RuleInput) => Violation | null
