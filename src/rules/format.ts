import { DateTime } from 'luxon'
import type { Shift } from '../domain/types.ts'
import { TIMEZONE } from './week.ts'

// Human-readable shift time in Amsterdam time, for violation messages.
// Same day:      "2026-11-02 07:00–15:00"
// Crosses midnight: "2026-11-02 23:00–2026-11-03 07:00"
export function formatShiftTime(shift: Pick<Shift, 'start' | 'end'>): string {
    const start = DateTime.fromJSDate(shift.start, { zone: TIMEZONE })
    const end = DateTime.fromJSDate(shift.end, { zone: TIMEZONE })
    const endFormat = start.hasSame(end, 'day') ? 'HH:mm' : 'yyyy-MM-dd HH:mm'
    return `${start.toFormat('yyyy-MM-dd HH:mm')}–${end.toFormat(endFormat)}`
}

// "s1 (2026-11-02 07:00–15:00)"
export function describeShift(shift: Shift): string {
    return `${shift.id} (${formatShiftTime(shift)})`
}
