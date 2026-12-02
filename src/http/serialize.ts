import { DateTime } from 'luxon'
import type { Shift } from '../domain/types.ts'
import { TIMEZONE } from '../rules/week.ts'

export type ShiftResponse = {
    id: string
    start: string
    end: string
    requiredSkill: string
    assignedEmployeeId: string | null
}

// ISO 8601 with the Amsterdam offset, same format as the seed data: "2026-11-02T07:00:00+01:00".
function toAmsterdamIso(moment: Date): string {
    return (
        DateTime.fromJSDate(moment, { zone: TIMEZONE }).toISO({ suppressMilliseconds: true }) ?? ''
    )
}

export function toShiftResponse(shift: Shift): ShiftResponse {
    return {
        id: shift.id,
        start: toAmsterdamIso(shift.start),
        end: toAmsterdamIso(shift.end),
        requiredSkill: shift.requiredSkill,
        assignedEmployeeId: shift.assignedEmployeeId,
    }
}
