import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { checkAllRules } from '../../../src/rules/index.ts'
import { makeEmployee, makeShift } from '../../helpers/factories.ts'

// Existing shift: Monday 07:00–15:00, 8h.
const s1 = makeShift({
    id: 's1',
    start: '2026-11-02T07:00:00+01:00',
    end: '2026-11-02T15:00:00+01:00',
})

// New shift that overlaps s1: Monday 14:00–22:00, 8h, needs medication.
const s2 = makeShift({
    id: 's2',
    start: '2026-11-02T14:00:00+01:00',
    end: '2026-11-02T22:00:00+01:00',
    requiredSkill: 'medication',
})

describe('checkAllRules', () => {
    it('returns no violations when every rule passes', () => {
        const employee = makeEmployee({ skills: ['medication'], contractHoursPerWeek: 40 })

        const violations = checkAllRules({ employee, shift: s2, assignedShifts: [] })

        assert.deepEqual(violations, [])
    })

    it('returns every violation, not just the first', () => {
        const employee = makeEmployee({ skills: ['care'], contractHoursPerWeek: 8 })

        const violations = checkAllRules({ employee, shift: s2, assignedShifts: [s1] })

        assert.deepEqual(
            violations.map((v) => v.rule),
            ['SKILL', 'OVERLAP', 'REST', 'CONTRACT_HOURS'],
        )
    })

    it('returns only the rules that fail', () => {
        const employee = makeEmployee({ skills: ['care'], contractHoursPerWeek: 40 })

        const violations = checkAllRules({ employee, shift: s2, assignedShifts: [] })

        assert.deepEqual(
            violations.map((v) => v.rule),
            ['SKILL'],
        )
    })
})
