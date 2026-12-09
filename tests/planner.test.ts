import { describe, it, expect } from 'vitest';
import ICAL from 'ical.js';
import { destinations } from '../src/data/destinations';
import {
  defaultPreferences,
  emptyStore,
  safeURL,
  storeSchema,
  tripSchema,
  type Offer,
} from '../src/lib/model';
import {
  newTrip,
  buildPacking,
  mergePacking,
  offerTotal,
  tripTotals,
  selectOffer,
} from '../src/lib/planner';
import { addDays, daysBetween, tripDays } from '../src/lib/dates';
import {
  conflicts,
  findWindows,
  itineraryICS,
  parseCalendar,
  localTimeUTC,
} from '../src/lib/calendar';
import { decodeTrip, parseBackup, publicSnapshot } from '../src/lib/sharing';
import { flightLinks, stayLinks } from '../src/lib/links';
import LZString from 'lz-string';
const create = () =>
  newTrip(
    {
      destination: destinations[0],
      origin: 'SFO',
      start: '2027-03-06',
      end: '2027-03-11',
      travelers: 2,
      rooms: 2,
      budget: 3000,
      currency: 'USD',
      pace: 'balanced',
      interests: ['Culture', 'Learning', 'Hiking'],
    },
    defaultPreferences,
  );
const quote = (
  id: string,
  kind: Offer['kind'],
  price: number,
  units: number,
  fees = 0,
  selected = false,
  booked = false,
): Offer => ({
  id,
  kind,
  name: id,
  price,
  units,
  fees,
  selected,
  booked,
  url: '',
  notes: '',
  addedAt: '2026-12-08T12:00:00Z',
});
const cal = (events: string) =>
  `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Test//EN\r\n${events}\r\nEND:VCALENDAR`;
describe('trip planning', () => {
  it('creates a valid complete trip without fake quotes', () => {
    const t = create();
    expect(tripSchema.safeParse(t).success).toBe(true);
    expect(t.offers).toEqual([]);
    expect(t.activities.every((a) => a.day >= t.start && a.day <= t.end)).toBe(true);
    expect(t.activities.some((a) => a.category === 'learning')).toBe(true);
    expect(t.packing.some((i) => i.label === 'Trail shoes')).toBe(true);
  });
  it('produces a valid day trip with one date', () => {
    const t = create();
    t.end = t.start;
    expect(tripSchema.safeParse(t).success).toBe(true);
    expect(tripDays(t.start, t.end)).toHaveLength(1);
  });
  it('uses calendar dates across DST and year boundaries', () => {
    expect(daysBetween('2027-03-13', '2027-03-15')).toBe(2);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(tripDays('2027-03-13', '2027-03-15')).toEqual([
      '2027-03-13',
      '2027-03-14',
      '2027-03-15',
    ]);
  });
  it('rejects invalid dates, reversed dates, excessive lengths and non-finite amounts', () => {
    expect(tripSchema.safeParse({ ...create(), end: '2027-02-30' }).success).toBe(false);
    expect(tripSchema.safeParse({ ...create(), end: '2027-03-01' }).success).toBe(false);
    expect(tripSchema.safeParse({ ...create(), end: '2027-12-01' }).success).toBe(false);
    expect(tripSchema.safeParse({ ...create(), budget: Infinity }).success).toBe(false);
  });
  it('merges relevant weather and personal items without erasing packing progress', () => {
    const t = create();
    t.packing[0].packed = true;
    const fresh = buildPacking(t, ['Earplugs'], { low: 3, high: 8, rain: 90 });
    const merged = mergePacking(t.packing, fresh);
    expect(merged[0].packed).toBe(true);
    expect(merged.filter((i) => i.label === 'Warm jacket')).toHaveLength(1);
    expect(merged.some((i) => i.label === 'Compact umbrella')).toBe(true);
    expect(merged.some((i) => i.label === 'Earplugs')).toBe(true);
    expect(mergePacking(merged, fresh)).toHaveLength(merged.length);
  });
});
describe('all-in budgeting', () => {
  it('multiplies room-nights before adding total fees', () => {
    expect(offerTotal(quote('stay', 'stay', 125, 10, 80))).toBe(1330);
    expect(offerTotal(quote('round', 'flight', 0.1, 3, 0.2))).toBe(0.5);
  });
  it('counts only selected quotes, plus estimated expenses', () => {
    const t = create();
    t.offers = [
      quote('a', 'flight', 500, 2, 80, true, true),
      quote('b', 'flight', 400, 2),
      quote('c', 'stay', 100, 10, 25, true),
    ];
    t.expenses = [
      { id: 'food', title: 'Meals', category: 'food', amount: 300, paid: false },
      { id: 'taxi', title: 'Taxi', category: 'transport', amount: 40, paid: true },
    ];
    expect(tripTotals(t)).toMatchObject({
      planned: 2445,
      committed: 1120,
      remaining: 555,
      flight: 1080,
      stay: 1025,
    });
  });
  it('replaces choices within a category without affecting other categories', () => {
    const offers = [
      quote('a', 'flight', 500, 2, 0, true, true),
      quote('b', 'flight', 400, 2),
      quote('c', 'stay', 100, 10, 0, true, true),
    ];
    const next = selectOffer(offers, 'b');
    expect(next[0].selected).toBe(false);
    expect(next[0].booked).toBe(false);
    expect(next[1].selected).toBe(true);
    expect(next[2].booked).toBe(true);
    expect(selectOffer(next, 'b')[1].selected).toBe(false);
  });
  it('reports an over-budget plan accurately', () => {
    const t = create();
    t.offers = [quote('a', 'flight', 2000, 2, 0, true)];
    expect(tripTotals(t).remaining).toBe(-1000);
  });
});
describe('calendar interoperability', () => {
  it('respects exclusive all-day DTEND and ignores transparent events', () => {
    const { events } = parseCalendar(
      cal(
        'BEGIN:VEVENT\r\nUID:busy\r\nDTSTART;VALUE=DATE:20270110\r\nDTEND;VALUE=DATE:20270112\r\nSUMMARY:Conference\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:free\r\nDTSTART;VALUE=DATE:20270113\r\nTRANSP:TRANSPARENT\r\nSUMMARY:Reminder\r\nEND:VEVENT',
      ),
      '2027-01-01',
      '2027-02-01',
    );
    expect(events).toHaveLength(1);
    expect(conflicts(events, '2027-01-11', '2027-01-11')).toHaveLength(1);
    expect(conflicts(events, '2027-01-12', '2027-01-12')).toHaveLength(0);
  });
  it('expands recurring events and respects EXDATE', () => {
    const { events } = parseCalendar(
      cal(
        'BEGIN:VEVENT\r\nUID:repeat\r\nDTSTART:20270104T090000Z\r\nDTEND:20270104T100000Z\r\nRRULE:FREQ=WEEKLY;COUNT=4\r\nEXDATE:20270111T090000Z\r\nSUMMARY:Weekly meeting\r\nEND:VEVENT',
      ),
      '2027-01-01',
      '2027-02-01',
    );
    expect(events).toHaveLength(3);
    expect(events.map((e) => e.start.slice(0, 10))).toEqual([
      '2027-01-04',
      '2027-01-18',
      '2027-01-25',
    ]);
  });
  it('honors overridden and cancelled recurrence instances', () => {
    const { events } = parseCalendar(
      cal(
        'BEGIN:VEVENT\r\nUID:repeat\r\nDTSTART:20270104T090000Z\r\nDTEND:20270104T100000Z\r\nRRULE:FREQ=WEEKLY;COUNT=3\r\nSUMMARY:Meeting\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:repeat\r\nRECURRENCE-ID:20270111T090000Z\r\nDTSTART:20270112T090000Z\r\nDTEND:20270112T100000Z\r\nSUMMARY:Moved meeting\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nUID:repeat\r\nRECURRENCE-ID:20270118T090000Z\r\nDTSTART:20270118T090000Z\r\nSTATUS:CANCELLED\r\nEND:VEVENT',
      ),
      '2027-01-01',
      '2027-02-01',
    );
    expect(events).toHaveLength(2);
    expect(events[1].title).toBe('Moved meeting');
    expect(events[1].start).toContain('2027-01-12');
  });
  it('does not block a flight date for a previous event ending at midnight', () => {
    const events = [
      {
        id: '1',
        title: 'Busy',
        start: new Date('2027-01-01T12:00:00').toISOString(),
        end: new Date('2027-01-02T00:00:00').toISOString(),
        allDay: false,
      },
    ];
    expect(conflicts(events, '2027-01-02', '2027-01-04')).toHaveLength(0);
  });
  it('ranks zero conflicts first, then smallest time-off cost', () => {
    const windows = findWindows([], '2027-01-01', '2027-01-15', 2, [0, 6]);
    expect(windows[0].daysOff).toBe(1);
    const w = windows[0];
    const events = [
      {
        id: '1',
        title: 'Busy',
        start: new Date(w.start + 'T12:00:00').toISOString(),
        end: new Date(w.start + 'T14:00:00').toISOString(),
        allDay: false,
      },
    ];
    expect(findWindows(events, '2027-01-01', '2027-01-15', 2)[0].conflicts).toBe(0);
  });
  it('returns no windows for an impossible date range', () => {
    expect(findWindows([], '2027-01-10', '2027-01-11', 5)).toEqual([]);
  });
  it('exports a valid calendar with escaped punctuation and exclusive trip end', () => {
    const t = create();
    t.title = 'Trip, special;\nline';
    const output = itineraryICS(t);
    const parsed = new ICAL.Component(ICAL.parse(output));
    const events = parsed.getAllSubcomponents('vevent');
    expect(events).toHaveLength(t.activities.length + 1);
    expect(events[0].getFirstPropertyValue('summary')).toBe(t.title);
    expect(String(events[0].getFirstPropertyValue('dtend'))).toBe('2027-03-12');
  });
  it('rejects non-calendar uploads', () => {
    expect(() => parseCalendar('not a calendar')).toThrow();
  });
});
describe('privacy and data portability', () => {
  it('removes every private field from a shared snapshot', () => {
    const t = create();
    t.notes = 'PRIVATE SECRET';
    t.activities[0].notes = 'RESERVATION SECRET';
    t.offers = [quote('PRIVATE QUOTE', 'flight', 999, 1)];
    t.expenses = [{ id: 'x', title: 'PRIVATE EXPENSE', category: 'other', amount: 99, paid: true }];
    t.terminal = 'PRIVATE TERMINAL';
    const raw = JSON.stringify(publicSnapshot(t));
    expect(raw).not.toMatch(/PRIVATE|RESERVATION/);
    expect(publicSnapshot(t).budget).toBe(0);
    expect(publicSnapshot(t).packing).toHaveLength(0);
  });
  it('roundtrips a shared trip and rejects bad or oversized payloads', () => {
    const t = publicSnapshot(create());
    expect(decodeTrip(LZString.compressToEncodedURIComponent(JSON.stringify(t))).title).toBe(
      t.title,
    );
    expect(() => decodeTrip('not-a-trip')).toThrow();
    expect(() => decodeTrip('a'.repeat(20001))).toThrow();
  });
  it('validates backups before replacing state and strips unknown properties', () => {
    const store = { ...emptyStore(), trips: [create()] };
    expect(parseBackup(JSON.stringify(store)).trips).toHaveLength(1);
    expect(() => parseBackup('{"version":6}')).toThrow();
    expect(storeSchema.parse({ ...store, secret: 'test' })).not.toHaveProperty('secret');
  });
  it('rejects dangerous external URL schemes', () => {
    expect(safeURL('javascript:alert(1)')).toBe('');
    expect(safeURL('data:text/html,hello')).toBe('');
    expect(safeURL('https://example.com')).toBe('https://example.com/');
  });
  it('prefills flight and accommodation details in external searches', () => {
    const t = create();
    expect(flightLinks(t)[1].url).toContain('/SFO-LIS/2027-03-06/2027-03-11/2adults');
    const u = new URL(stayLinks(t, 'Chiado')[0].url);
    expect(u.searchParams.get('checkin')).toBe(t.start);
    expect(u.searchParams.get('no_rooms')).toBe('2');
    expect(u.searchParams.get('ss')).toContain('Chiado');
  });
});

describe('destination-local calendar exports', () => {
  it('anchors Tokyo and New York activities to correct UTC instants', () => {
    expect(localTimeUTC('2027-03-15', '10:00', 'Asia/Tokyo')).toBe('20270315T010000Z');
    expect(localTimeUTC('2027-03-15', '10:00', 'America/New_York')).toBe('20270315T140000Z');
    expect(localTimeUTC('2027-01-15', '10:00', 'America/New_York')).toBe('20270115T150000Z');
  });
  it('does not invent instants for invalid zones or nonexistent DST times', () => {
    expect(localTimeUTC('2027-03-14', '02:30', 'America/New_York')).toBeNull();
    expect(localTimeUTC('2027-03-15', '10:00', 'Invalid/Zone')).toBeNull();
  });
});
