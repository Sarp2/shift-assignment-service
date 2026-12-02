import type { Violation } from './types.ts'

// Business errors thrown by services. The HTTP layer maps each one to a status code,
// so services stay free of HTTP details.

// → 404
export class NotFoundError extends Error {
    constructor(entity: 'Shift' | 'Employee', id: string) {
        super(`${entity} ${id} not found`)
        this.name = 'NotFoundError'
    }
}

// → 409
export class ShiftAlreadyAssignedError extends Error {
    constructor(shiftId: string) {
        super(`Shift ${shiftId} is already assigned`)
        this.name = 'ShiftAlreadyAssignedError'
    }
}

// → 422, carrying every violated rule
export class RuleViolationError extends Error {
    readonly violations: Violation[]

    constructor(violations: Violation[]) {
        super('Assignment violates one or more rules')
        this.name = 'RuleViolationError'
        this.violations = violations
    }
}
