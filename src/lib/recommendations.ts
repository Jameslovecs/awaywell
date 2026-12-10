import type {
  FlightOption,
  HotelOption,
  Match,
  SavedChoice,
  SearchPreferences,
} from './search-model';

export const minutes = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};
export const localTime = (datetime: string) =>
  datetime.match(/\b(\d{2}:\d{2})(?::\d{2})?$/)?.[1] || '';
export const clockLabel = (time: string) => {
  if (!time) return 'Any time';
  const [h, m] = time.split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};
export function rankFlights(
  items: FlightOption[],
  p: SearchPreferences,
  choices: SavedChoice[] = [],
): Match<FlightOption>[] {
  const prices = items.flatMap((f) => (f.price === null ? [] : [f.price]));
  const minPrice = Math.min(...prices),
    minDuration = Math.min(...items.map((f) => f.duration).filter(Boolean));
  return items
    .map((item) => {
      const reasons: string[] = [],
        conflicts: string[] = [];
      const first = item.segments[0],
        last = item.segments.at(-1);
      const departure = localTime(first?.departure || ''),
        arrival = localTime(last?.arrival || '');
      const after = item.direction === 'return' ? p.returnDepartAfter : p.departAfter;
      const before = item.direction === 'return' ? p.returnArriveBefore : p.arriveBefore;
      if (after) {
        if (!departure) conflicts.push('Departure time unavailable');
        else if (minutes(departure) < minutes(after))
          conflicts.push(`Departs before ${clockLabel(after)}`);
        else reasons.push(`Departs after ${clockLabel(after)}`);
      }
      if (before) {
        if (!arrival) conflicts.push('Arrival time unavailable');
        else if (minutes(arrival) > minutes(before))
          conflicts.push(`Arrives after ${clockLabel(before)}`);
        else reasons.push(`Arrives by ${clockLabel(before)}`);
      }
      if (p.maxStops !== 'any' && item.stops > Number(p.maxStops))
        conflicts.push('More stops than requested');
      const cabin = p.cabin === 'premium' ? 'premium economy' : p.cabin;
      if (item.segments.some((s) => s.cabin.toLowerCase() !== cabin))
        conflicts.push('Cabin differs or is not confirmed on every segment');
      if (!item.stops) reasons.push('Nonstop');
      let score = 50;
      if (item.price !== null && Number.isFinite(minPrice))
        score += (minPrice / Math.max(1, item.price)) * (p.flightPriority === 'price' ? 48 : 26);
      if (item.duration > 0 && Number.isFinite(minDuration))
        score += (minDuration / item.duration) * (p.flightPriority === 'duration' ? 48 : 24);
      const airline = first?.airline || '';
      const preferred = p.preferredAirlines
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      if (
        preferred.some((name) => item.segments.some((f) => f.airline.toLowerCase().includes(name)))
      ) {
        score += 12;
        reasons.push('Preferred airline');
      }
      if (
        choices.filter(
          (c) => c.kind === 'flight' && c.value.toLowerCase() === airline.toLowerCase(),
        ).length >= 2
      ) {
        score += 6;
        reasons.push('Airline you have saved before');
      }
      return { item, score, reasons, conflicts };
    })
    .sort((a, b) => a.conflicts.length - b.conflicts.length || b.score - a.score);
}
const amenityWords: Record<string, RegExp> = {
  wifi: /wi.?fi|internet/i,
  breakfast: /free breakfast|breakfast included|complimentary breakfast/i,
  pool: /pool/i,
  gym: /fitness|gym/i,
  parking: /parking/i,
};
export function rankHotels(
  items: HotelOption[],
  p: SearchPreferences,
  choices: SavedChoice[] = [],
): Match<HotelOption>[] {
  const min = Math.min(...items.flatMap((h) => (h.nightly === null ? [] : [h.nightly])));
  return items
    .map((item) => {
      const reasons: string[] = [],
        conflicts: string[] = [];
      if (p.hotelNightlyMax) {
        if (item.nightly === null) conflicts.push('Nightly rate unavailable');
        else if (item.nightly > p.hotelNightlyMax) conflicts.push('Above your nightly budget');
        else reasons.push('Within your nightly budget');
      }
      if (p.hotelMinStars && (item.stars === null || item.stars < p.hotelMinStars))
        conflicts.push(item.stars === null ? 'Hotel class unavailable' : 'Below your hotel class');
      if (
        p.hotelMinRating !== 'any' &&
        (item.rating === null || item.rating < Number(p.hotelMinRating))
      )
        conflicts.push(
          item.rating === null ? 'Guest rating unavailable' : 'Below your guest rating',
        );
      const amenities = item.amenities.join(' ');
      p.hotelAmenities.forEach((a) => {
        if (!amenityWords[a].test(amenities))
          conflicts.push(`${a === 'wifi' ? 'Wi-Fi' : a} not confirmed`);
        else
          reasons.push(
            a === 'breakfast' ? 'Breakfast included' : `${a === 'wifi' ? 'Wi-Fi' : a} listed`,
          );
      });
      if (p.freeCancellation && item.cancellation !== 'free')
        conflicts.push('Free cancellation not confirmed for this rate');
      else if (item.cancellation === 'free') reasons.push('Free cancellation listed');
      let score = 20 + (item.rating || 0) * (p.hotelPriority === 'rating' ? 15 : 8);
      if (item.nightly !== null && Number.isFinite(min))
        score += (min / Math.max(1, item.nightly)) * (p.hotelPriority === 'price' ? 60 : 30);
      if (p.preferredHotel && item.name.toLowerCase().includes(p.preferredHotel.toLowerCase())) {
        score += 12;
        reasons.push('Preferred hotel or brand');
      }
      if (
        choices.filter(
          (c) => c.kind === 'hotel' && c.value.toLowerCase() === item.name.toLowerCase(),
        ).length >= 2
      ) {
        score += 6;
        reasons.push('A hotel you have saved before');
      }
      if (item.rating !== null && item.rating >= 4.5) reasons.push(`${item.rating}/5 guest rating`);
      return { item, score, reasons, conflicts };
    })
    .sort((a, b) => a.conflicts.length - b.conflicts.length || b.score - a.score);
}
export function rememberChoice(
  choices: SavedChoice[],
  kind: SavedChoice['kind'],
  value: string,
  id: string,
): SavedChoice[] {
  if (!value || choices.some((c) => c.id === id)) return choices;
  return [
    ...choices,
    {
      id,
      kind,
      value: value.slice(0, 180),
      label: value.slice(0, 180),
      selectedAt: new Date().toISOString(),
    },
  ].slice(-100);
}
