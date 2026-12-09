import ICAL from 'ical.js';
import type { BusyEvent } from './model';
import { addDays, daysBetween, localDate, today } from './dates';
export function parseCalendar(
  raw: string,
  from = today(),
  until = addDays(from, 550),
): { events: BusyEvent[]; warnings: string[] } {
  if (raw.length > 3000000) throw new Error('Please choose a calendar under 3 MB.');
  if (!raw.includes('BEGIN:VCALENDAR'))
    throw new Error('This does not look like an .ics calendar file.');
  const root = new ICAL.Component(ICAL.parse(raw));
  const warnings: string[] = [];
  root.getAllSubcomponents('vtimezone').forEach((c) => {
    const id = c.getFirstPropertyValue('tzid');
    if (typeof id === 'string') ICAL.TimezoneService.register(new ICAL.Timezone(c), id);
  });
  const components = root.getAllSubcomponents('vevent');
  if (components.length > 10000)
    throw new Error('This calendar contains too many events. Export a smaller range.');
  const exceptions = new Map<string, ICAL.Component[]>();
  for (const item of components) {
    if (item.hasProperty('recurrence-id')) {
      const id = String(item.getFirstPropertyValue('uid'));
      exceptions.set(id, [...(exceptions.get(id) || []), item]);
    }
  }
  const events: BusyEvent[] = [];
  const lower = new Date(from + 'T00:00:00');
  const upper = new Date(until + 'T23:59:59');
  let iterations = 0;
  for (const c of components) {
    if (
      c.hasProperty('recurrence-id') ||
      c.getFirstPropertyValue('status') === 'CANCELLED' ||
      c.getFirstPropertyValue('transp') === 'TRANSPARENT'
    )
      continue;
    const tz = c.getFirstProperty('dtstart')?.getParameter('tzid');
    if (typeof tz === 'string' && !ICAL.TimezoneService.has(tz))
      warnings.push(
        `Timezone ${tz} was not embedded; those event times use your browser timezone. Check dates before booking.`,
      );
    const e = new ICAL.Event(c);
    if (!e.startDate) continue;
    (exceptions.get(e.uid) || []).forEach((o) => e.relateException(new ICAL.Event(o)));
    const push = (start: ICAL.Time, end: ICAL.Time, title: string, key: string) => {
      const s = start.toJSDate();
      const en = end.toJSDate();
      if (en < lower || s > upper) return;
      events.push({
        id: key,
        title: title || 'Busy',
        start: s.toISOString(),
        end: (en > s ? en : new Date(s.getTime() + 3600000)).toISOString(),
        allDay: start.isDate,
      });
    };
    if (e.isRecurring()) {
      const iter = e.iterator();
      let next;
      while ((next = iter.next())) {
        if (++iterations > 50000)
          throw new Error(
            'This calendar has too many recurring instances. Export a smaller date range.',
          );
        if (next.toJSDate() > upper) break;
        const details = e.getOccurrenceDetails(next);
        if (details.item.component.getFirstPropertyValue('status') === 'CANCELLED') continue;
        push(
          details.startDate,
          details.endDate,
          details.item.summary,
          `${e.uid}-${next.toString()}`,
        );
      }
    } else push(e.startDate, e.endDate, e.summary, e.uid || String(events.length));
    if (events.length > 10000)
      throw new Error('This calendar has too many events. Export a smaller date range.');
  }
  return {
    events: [...new Map(events.map((e) => [e.id, e])).values()],
    warnings: [...new Set(warnings)],
  };
}
export function conflicts(events: BusyEvent[], start: string, end: string) {
  const s = new Date(start + 'T00:00:00').getTime();
  const e = new Date(addDays(end, 1) + 'T00:00:00').getTime();
  return events.filter((b) => Date.parse(b.start) < e && Date.parse(b.end) > s);
}
export function findWindows(
  events: BusyEvent[],
  from: string,
  to: string,
  nights: number,
  offDays: number[] = [0, 6],
) {
  const results: { start: string; end: string; daysOff: number; conflicts: number }[] = [];
  const span = Math.min(daysBetween(from, to), 366);
  for (let n = 0; n <= span - nights; n++) {
    const start = addDays(from, n),
      end = addDays(start, nights);
    let daysOff = 0;
    for (let k = 0; k <= nights; k++)
      if (!offDays.includes(new Date(addDays(start, k) + 'T12:00:00').getDay())) daysOff++;
    results.push({ start, end, daysOff, conflicts: conflicts(events, start, end).length });
  }
  return results
    .sort(
      (a, b) =>
        a.conflicts - b.conflicts || a.daysOff - b.daysOff || a.start.localeCompare(b.start),
    )
    .slice(0, 8);
}
function escapeICS(value: string) {
  return value
    .replaceAll('\\', '\\\\')
    .replaceAll('\n', '\\n')
    .replaceAll(',', '\\,')
    .replaceAll(';', '\\;')
    .replaceAll('\r', '');
}
function fold(line: string) {
  const chunks: string[] = [];
  let chunk = '';
  for (const char of line) {
    if (new TextEncoder().encode(chunk + char).length > 73) {
      chunks.push(chunk);
      chunk = ' ' + char;
    } else chunk += char;
  }
  chunks.push(chunk);
  return chunks.join('\r\n');
}
export function itineraryICS(trip: {
  title: string;
  start: string;
  end: string;
  destination: { name: string; timezone?: string };
  activities: {
    id: string;
    day: string;
    time: string;
    title: string;
    area: string;
    notes: string;
  }[];
}) {
  const stamp = new Date()
    .toISOString()
    .replaceAll('-', '')
    .replaceAll(':', '')
    .replace(/\.\d{3}/, '');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Awaywell//Trip Planner//EN',
    'CALSCALE:GREGORIAN',
  ];
  lines.push(
    'BEGIN:VEVENT',
    `UID:trip-${trip.start}-${encodeURIComponent(trip.title)}@awaywell`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${trip.start.replaceAll('-', '')}`,
    `DTEND;VALUE=DATE:${addDays(trip.end, 1).replaceAll('-', '')}`,
    `SUMMARY:${escapeICS(trip.title)}`,
    'END:VEVENT',
  );
  for (const a of trip.activities) {
    const date = a.day.replaceAll('-', '');
    const utc =
      a.time && trip.destination.timezone
        ? localTimeUTC(a.day, a.time, trip.destination.timezone)
        : null;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${a.id}@awaywell`,
      `DTSTAMP:${stamp}`,
      utc
        ? `DTSTART:${utc}`
        : a.time
          ? `DTSTART:${date}T${a.time.replace(':', '')}00`
          : `DTSTART;VALUE=DATE:${date}`,
      `SUMMARY:${escapeICS(a.title)}`,
      `LOCATION:${escapeICS(a.area + ', ' + trip.destination.name)}`,
      `DESCRIPTION:${escapeICS(a.notes + (a.time ? (utc ? `\nDestination local time: ${a.time} (${trip.destination.timezone}).` : '\nFloating local time: verify the destination timezone before importing.') : ''))}`,
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n');
}
export function eventDate(e: BusyEvent) {
  return localDate(new Date(e.start));
}

// Anchor destination wall-clock times to a real UTC instant without relying on
// the traveler’s current timezone. Nonexistent DST times stay floating.
export function localTimeUTC(day: string, time: string, timezone: string): string | null {
  try {
    const target = Date.parse(`${day}T${time}:00Z`);
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    const wall = (instant: number) => {
      const p = Object.fromEntries(
        formatter.formatToParts(new Date(instant)).map((p) => [p.type, p.value]),
      );
      return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`);
    };
    let guess = target;
    for (let i = 0; i < 4; i++) {
      const difference = target - wall(guess);
      if (!difference)
        return new Date(guess)
          .toISOString()
          .replaceAll('-', '')
          .replaceAll(':', '')
          .replace(/\.\d{3}/, '');
      guess += difference;
    }
    return null;
  } catch {
    return null;
  }
}
