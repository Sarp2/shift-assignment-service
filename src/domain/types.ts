export type Employee = {
    id: string
    name: string
    contractHoursPerWeek: number
    skills: string[]
}

// start and end are exact moments in time. Converting to Europe/Amsterdam
// happens only where it matters: ISO week calculation and response formatting.
export type Shift = {
    id: string
    start: Date
    end: Date
    requiredSkill: string
    assignedEmployeeId: string | null
}

export type RuleCode = 'SKILL' | 'OVERLAP' | 'REST' | 'CONTRACT_HOURS'

export type Violation = {
    rule: RuleCode
    message: string
}
