import type { Rule } from './rule.ts'

// SKILL: the employee has the shift's required skill.
export const skillRule: Rule = ({ employee, shift }) => {
    if (employee.skills.includes(shift.requiredSkill)) {
        return null
    }
    return {
        rule: 'SKILL',
        message: `${employee.name} does not have the required skill "${shift.requiredSkill}"`,
    }
}
