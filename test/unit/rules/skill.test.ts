import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { skillRule } from '../../../src/rules/skill.ts'
import { makeEmployee, makeShift } from '../../helpers/factories.ts'

describe('SKILL', () => {
    it('passes when the employee has the required skill', () => {
        const employee = makeEmployee({ skills: ['care'] })
        const shift = makeShift({ requiredSkill: 'care' })

        const violation = skillRule({ employee, shift, assignedShifts: [] })

        assert.equal(violation, null)
    })

    it('passes when the required skill is one of several', () => {
        const employee = makeEmployee({ skills: ['care', 'medication'] })
        const shift = makeShift({ requiredSkill: 'medication' })

        const violation = skillRule({ employee, shift, assignedShifts: [] })

        assert.equal(violation, null)
    })

    it('fails when the employee lacks the required skill', () => {
        const employee = makeEmployee({ name: 'Bram', skills: ['care'] })
        const shift = makeShift({ requiredSkill: 'medication' })

        const violation = skillRule({ employee, shift, assignedShifts: [] })

        assert.deepEqual(violation, {
            rule: 'SKILL',
            message: 'Bram does not have the required skill "medication"',
        })
    })

    it('fails when the employee has no skills', () => {
        const employee = makeEmployee({ skills: [] })
        const shift = makeShift({ requiredSkill: 'care' })

        const violation = skillRule({ employee, shift, assignedShifts: [] })

        assert.equal(violation?.rule, 'SKILL')
    })

    it('matches skills case-sensitively', () => {
        const employee = makeEmployee({ skills: ['Care'] })
        const shift = makeShift({ requiredSkill: 'care' })

        const violation = skillRule({ employee, shift, assignedShifts: [] })

        assert.equal(violation?.rule, 'SKILL')
    })
})
