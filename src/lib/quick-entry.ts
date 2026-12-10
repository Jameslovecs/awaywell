import airports from '../data/airports.json';
import type { SearchRequest } from './search-model';

export function resolveAirport(raw: string) {
  const text = raw.trim().toLowerCase();
  return (
    airports.find((a) => a.code.toLowerCase() === text) ||
    airports.find((a) => a.city.toLowerCase() === text) ||
    airports.find((a) => a.name.toLowerCase() === text)
  );
}
function parseClock(raw: string) {
  const m = raw.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
  if (!m) return '';
  let h = Number(m[1]);
  const minutes = Number(m[2] || 0);
  if (m[3]) {
    if (h < 1 || h > 12) return '';
    h = (h % 12) + (m[3].toLowerCase() === 'pm' ? 12 : 0);
  }
  return h < 24 && minutes < 60
    ? `${String(h).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
    : '';
}
export function parseQuickEntry(
  text: string,
  current: SearchRequest,
): { value: SearchRequest; changes: string[]; warnings: string[] } {
  const value = { ...current, preferences: { ...current.preferences } },
    changes: string[] = [],
    warnings: string[] = [];
  const group = text.match(/\b(\d+)\s*(?:adults?|travelers?|people|persons?)\b/i);
  if (group && Number(group[1]) >= 1 && Number(group[1]) <= 9) {
    value.adults = Number(group[1]);
    changes.push(`${value.adults} adults`);
  }
  const rooms = text.match(/\b(\d+)\s*rooms?\b/i);
  if (rooms && Number(rooms[1]) >= 1 && Number(rooms[1]) <= 4) {
    value.rooms = Number(rooms[1]);
    changes.push(`${value.rooms} rooms`);
  }
  const route = text.match(
    /(?:^|[,;]\s*|\bfrom\s+)([a-z][a-z .'-]{1,40}?)\s+(?:to|→)\s+([a-z][a-z .'-]{1,40})(?=,|;|\d|$)/i,
  );
  if (route) {
    const from = resolveAirport(route[1]),
      to = resolveAirport(route[2]);
    if (from) {
      value.origin = from.code;
      changes.push(`From ${from.code}`);
    } else warnings.push('Choose the departure airport below.');
    if (to) {
      value.destinationAirport = to.code;
      value.destination = to.city;
      changes.push(`To ${to.city} (${to.code})`);
    } else warnings.push('Choose the arrival airport below.');
  }
  const dates = text.match(/\b\d{4}-\d{2}-\d{2}\b/g);
  if (dates?.length === 2) {
    [value.start, value.end] = dates;
    [value.checkIn, value.checkOut] = dates;
    changes.push(`${dates[0]} to ${dates[1]}`);
  } else warnings.push('Use YYYY-MM-DD dates, or set dates below.');
  const area = text.match(/(?:stay in|near|neighbou?rhood[: ]+)\s*([^,;\n]+)/i);
  if (area) {
    value.area = area[1].trim().slice(0, 180);
    changes.push(`Area: ${value.area}`);
  }
  const after = text.match(
    /(?:depart|departure|leave)\s*(?:after|not before)\s*(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/i,
  );
  const before = text.match(
    /(?:arrive|arrival)\s*(?:before|by|not after)\s*(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/i,
  );
  if (after) {
    const time = parseClock(after[1]);
    if (time) {
      value.preferences.departAfter = time;
      value.preferences.returnDepartAfter = time;
      changes.push(`Depart after ${time}`);
    }
  }
  if (before) {
    const time = parseClock(before[1]);
    if (time) {
      value.preferences.arriveBefore = time;
      value.preferences.returnArriveBefore = time;
      changes.push(`Arrive by ${time}`);
    }
  }
  if (/\bnon[- ]?stop\b/i.test(text)) {
    value.preferences.maxStops = '0';
    changes.push('Nonstop only');
  }
  if (/\bfree cancellation\b/i.test(text)) {
    value.preferences.freeCancellation = true;
    changes.push('Free cancellation');
  }
  const price = text.match(
    /(?:under|max(?:imum)?|up to)\s*[$€£]?\s*(\d+)\s*(?:per\s*night|\/\s*night|a\s*night)/i,
  );
  if (price) {
    value.preferences.hotelNightlyMax = Number(price[1]);
    changes.push(`Up to ${price[1]} per night`);
  }
  return { value, changes, warnings };
}
