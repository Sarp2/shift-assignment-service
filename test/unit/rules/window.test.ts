import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ruleWindowFor } from '../../../src/rules/window.ts'
import { makeShift } from '../../helpers/factories.ts'

describe('ruleWindowFor', () => {
    it('covers the whole ISO week for a mid-week shift', () => {
        const shift = makeShift({
            start: '2026-11-04T07:00:00+01:00',
            end: '2026-11-04T15:00:00+01:00',
        })

        const window = ruleWindowFor(shift)

        assert.deepEqual(window, {
            from: new Date('2026-11-02T00:00:00+01:00'),
            to: new Date('2026-11-09T00:00:00+01:00'),
        })
    })

    it('reaches 11h before an early Monday shift', () => {
        const shift = makeShift({
            start: '2026-11-02T07:00:00+01:00',
            end: '2026-11-02T15:00:00+01:00',
        })

        const window = ruleWindowFor(shift)

        assert.deepEqual(window.from, new Date('2026-11-01T20:00:00+01:00'))
    })

    it('reaches 11h after a Sunday night shift that ends in the next week', () => {
        const shift = makeShift({
            start: '2026-11-08T23:00:00+01:00',
            end: '2026-11-09T07:00:00+01:00',
        })

        const window = ruleWindowFor(shift)

        assert.deepEqual(window.to, new Date('2026-11-09T18:00:00+01:00'))
    })

    it('uses Amsterdam week boundaries across a DST change', () => {
        // Clocks go back on Sunday 25 Oct, so the week before starts at +02:00.
        const shift = makeShift({
            start: '2026-10-21T07:00:00+02:00',
            end: '2026-10-21T15:00:00+02:00',
        })

        const window = ruleWindowFor(shift)

        assert.deepEqual(window, {
            from: new Date('2026-10-19T00:00:00+02:00'),
            to: new Date('2026-10-26T00:00:00+01:00'),
        })
    })
})
