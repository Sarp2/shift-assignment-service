import type { Violation } from '../domain/types.ts'
import { contractHoursRule } from './contract-hours.ts'
import { overlapRule } from './overlap.ts'
import { restRule } from './rest.ts'
import type { Rule, RuleInput } from './rule.ts'
import { skillRule } from './skill.ts'

// Order here is the order violations appear in the 422 response.
const RULES: Rule[] = [skillRule, overlapRule, restRule, contractHoursRule]

// Runs every rule and returns all violations.
export function checkAllRules(input: RuleInput): Violation[] {
    return RULES.map((rule) => rule(input)).filter((violation) => violation !== null)
}
