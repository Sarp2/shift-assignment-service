import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { describeShift, formatShiftTime } from '../../../src/rules/format.ts'
import { makeShift } from '../../helpers/factories.ts'

describe('formatShiftTime', () => {
    it('shows the date once for a same-day shift', () => {
        const shift = makeShift({
            start: '2026-11-02T07:00:00+01:00',
            end: '2026-11-02T15:00:00+01:00',
        })

        assert.equal(formatShiftTime(shift), '2026-11-02 07:00–15:00')
    })

    it('adds the end date when the shift crosses midnight', () => {
        const shift = makeShift({
            start: '2026-11-02T23:00:00+01:00',
            end: '2026-11-03T07:00:00+01:00',
        })

        assert.equal(formatShiftTime(shift), '2026-11-02 23:00–2026-11-03 07:00')
    })

    it('shows Amsterdam time even when the input is in UTC', () => {
        // 05:00 UTC in summer is 07:00 in Amsterdam (+02:00).
        const shift = makeShift({ start: '2026-07-01T05:00:00Z', end: '2026-07-01T13:00:00Z' })

        assert.equal(formatShiftTime(shift), '2026-07-01 07:00–15:00')
    })
})

describe('describeShift', () => {
    it('combines the shift id and its time', () => {
        const shift = makeShift({ id: 's1' })

        assert.equal(describeShift(shift), 's1 (2026-11-02 07:00–15:00)')
    })
})
