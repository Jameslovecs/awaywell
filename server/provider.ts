import type {
  FlightOption,
  HotelOption,
  HotelRate,
  SearchRequest,
  SearchSection,
} from '../src/lib/search-model';

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {};
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown, limit = 500): string => (typeof v === 'string' ? v.slice(0, limit) : '');
const num = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null;
export const publicURL = (v: unknown) => {
  try {
    const url = new URL(str(v, 12000));
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.searchParams.has('api_key') ||
      url.hostname === 'serpapi.com'
    )
      return '';
    return url.href;
  } catch {
    return '';
  }
};
const stringArray = (v: unknown) =>
  arr(v)
    .map((x) => str(x, 250))
    .filter(Boolean)
    .slice(0, 30);
const localDateTime = (v: unknown) => {
  const s = str(v, 30);
  return /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2})?$/.test(s) ? s : '';
};
const id = (value: string) => {
  let hash = 2166136261;
  for (const c of value) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  return (hash >>> 0).toString(36);
};

// Provider windows are inclusive hour buckets. Keep them broad enough, then enforce exact minutes locally.
export function providerTimeWindow(after: string, before: string) {
  if (!after && !before) return undefined;
  return `${after ? Number(after.slice(0, 2)) : 0},23,0,${before ? Number(before.slice(0, 2)) : 23}`;
}
export function flightParameters(q: SearchRequest, departureToken = '') {
  const p = q.preferences;
  const params: Record<string, string> = {
    engine: 'google_flights',
    departure_id: q.origin,
    arrival_id: q.destinationAirport,
    outbound_date: q.start,
    return_date: q.end,
    type: '1',
    adults: String(q.adults),
    currency: q.currency,
    hl: 'en',
    gl: 'us',
    travel_class: String({ economy: 1, premium: 2, business: 3, first: 4 }[p.cabin]),
    sort_by: String(p.flightPriority === 'price' ? 2 : p.flightPriority === 'duration' ? 5 : 1),
    stops: p.maxStops === 'any' ? '0' : String(Number(p.maxStops) + 1),
    no_cache: 'true',
  };
  const outbound = providerTimeWindow(p.departAfter, p.arriveBefore),
    inbound = providerTimeWindow(p.returnDepartAfter, p.returnArriveBefore);
  if (outbound) params.outbound_times = outbound;
  if (inbound) params.return_times = inbound;
  if (departureToken) params.departure_token = departureToken;
  return params;
}
export function hotelParameters(q: SearchRequest) {
  const p = q.preferences;
  const params: Record<string, string> = {
    engine: 'google_hotels',
    q: `Hotels in ${[q.area, q.destination].filter(Boolean).join(', ')}`,
    check_in_date: q.checkIn,
    check_out_date: q.checkOut,
    adults: String(Math.ceil(q.adults / q.rooms)),
    children: '0',
    currency: q.currency,
    hl: 'en',
    gl: 'us',
    no_cache: 'true',
  };
  if (p.hotelMinStars)
    params.hotel_class = Array.from({ length: 6 - p.hotelMinStars }, (_, i) =>
      String(p.hotelMinStars + i),
    ).join(',');
  if (p.hotelMinRating !== 'any') params.rating = p.hotelMinRating === '4' ? '8' : '9';
  if (p.hotelNightlyMax) params.max_price = String(p.hotelNightlyMax);
  if (p.hotelAmenities.length)
    params.amenities = p.hotelAmenities
      .map((a) => ({ wifi: '35', breakfast: '9', pool: '6', gym: '7', parking: '3' })[a])
      .join(',');
  if (p.freeCancellation) params.free_cancellation = 'true';
  if (p.hotelPriority !== 'balanced') params.sort_by = p.hotelPriority === 'price' ? '3' : '8';
  return params;
}
function source(data: Obj, kind: 'flights' | 'hotels') {
  const meta = obj(data.search_metadata);
  const value = str(meta.processed_at || meta.created_at, 60)
    .replace(' UTC', 'Z')
    .replace(' ', 'T');
  return {
    fetchedAt: Number.isNaN(Date.parse(value))
      ? new Date().toISOString()
      : new Date(value).toISOString(),
    source: `Google ${kind === 'flights' ? 'Flights' : 'Hotels'} via SerpApi`,
    sourceUrl: publicURL(meta[`google_${kind}_url`]),
  };
}
export function normalizeFlights(
  raw: unknown,
  q: SearchRequest,
  direction: 'outbound' | 'return',
): SearchSection<FlightOption> {
  const data = obj(raw),
    meta = source(data, 'flights');
  const seen = new Set<string>();
  const items: FlightOption[] = [];
  for (const rawItem of [...arr(data.best_flights), ...arr(data.other_flights)].slice(0, 80)) {
    const row = obj(rawItem);
    const segments = arr(row.flights)
      .slice(0, 8)
      .map((rawSegment) => {
        const f = obj(rawSegment),
          dep = obj(f.departure_airport),
          dest = obj(f.arrival_airport);
        return {
          airline: str(f.airline, 150),
          flightNumber: str(f.flight_number, 50),
          departureAirport: str(dep.id, 10),
          arrivalAirport: str(dest.id, 10),
          departure: localDateTime(dep.time),
          arrival: localDateTime(dest.time),
          duration: num(f.duration) || 0,
          cabin: str(f.travel_class, 60),
        };
      });
    if (
      !segments.length ||
      segments.some((s) => !s.departure || !s.arrival || !s.departureAirport || !s.arrivalAirport)
    )
      continue;
    const first = segments[0],
      last = segments.at(-1)!;
    // Tokens must not change the requested route or departure date.
    if (
      first.departureAirport !== (direction === 'outbound' ? q.origin : q.destinationAirport) ||
      last.arrivalAirport !== (direction === 'outbound' ? q.destinationAirport : q.origin) ||
      first.departure.slice(0, 10) !== (direction === 'outbound' ? q.start : q.end)
    )
      continue;
    const identity = id(JSON.stringify(segments) + String(row.price));
    if (seen.has(identity)) continue;
    seen.add(identity);
    items.push({
      id: identity,
      segments,
      duration: num(row.total_duration) || segments.reduce((n, s) => n + s.duration, 0),
      stops: segments.length - 1,
      price: num(row.price),
      currency: q.currency,
      departureToken: str(row.departure_token, 12000),
      bookingToken: str(row.booking_token, 12000),
      extensions: stringArray(row.extensions),
      sourceUrl: meta.sourceUrl,
      direction,
    });
  }
  return {
    ...meta,
    status: 'ok',
    items,
    message: items.length
      ? ''
      : 'No flights were returned for these dates and filters. Try a wider time window or allow a stop.',
  };
}
export function normalizeHotels(raw: unknown, q: SearchRequest): SearchSection<HotelOption> {
  const data = obj(raw),
    meta = source(data, 'hotels');
  const items: HotelOption[] = [];
  for (const rawItem of arr(data.properties).slice(0, 50)) {
    const h = obj(rawItem),
      night = obj(h.rate_per_night),
      total = obj(h.total_rate),
      gps = obj(h.gps_coordinates);
    const name = str(h.name, 180);
    if (!name) continue;
    const after = num(night.extracted_after_taxes_fees),
      totalAfter = num(total.extracted_after_taxes_fees);
    const image = publicURL(obj(arr(h.images)[0]).thumbnail);
    const lat =
      typeof gps.latitude === 'number' && Math.abs(gps.latitude) <= 90 ? gps.latitude : null;
    const lon =
      typeof gps.longitude === 'number' && Math.abs(gps.longitude) <= 180 ? gps.longitude : null;
    items.push({
      id: id(str(h.property_token, 12000) || name),
      name,
      description: str(h.description, 500),
      address: str(h.address, 300),
      stars: num(h.extracted_hotel_class) ?? num(h.hotel_class),
      rating: num(h.overall_rating),
      reviews: num(h.reviews) || 0,
      nightly: after ?? num(night.extracted_lowest) ?? num(night.extracted_display_price),
      total: totalAfter ?? num(total.extracted_lowest) ?? num(total.extracted_display_price),
      taxesIncluded: after !== null && totalAfter !== null,
      currency: q.currency,
      amenities: stringArray(h.amenities),
      nearby: arr(h.nearby_places)
        .map((p) => str(obj(p).name, 150))
        .filter(Boolean)
        .slice(0, 6),
      lat,
      lon,
      image: /^https:\/\/(?:[^/]+\.)?(?:googleusercontent\.com|gstatic\.com)\//.test(image)
        ? image
        : '',
      url: publicURL(h.link) || meta.sourceUrl,
      // A hotel-search filter alone does not prove cancellation terms for the displayed rate.
      cancellation: 'unknown',
      occupancy: Math.ceil(q.adults / q.rooms),
      roomsQuoted: 1,
      propertyToken: str(h.property_token, 12000),
      rates: [],
    });
  }
  return {
    ...meta,
    status: 'ok',
    items,
    message: items.length
      ? ''
      : 'No hotel rates were returned. Try another area, wider budget, or fewer required amenities.',
  };
}
export function normalizeHotelRates(raw: unknown): HotelRate[] {
  return arr(obj(raw).prices)
    .slice(0, 30)
    .flatMap((value) => {
      const rate = obj(value),
        night = obj(rate.rate_per_night),
        total = obj(rate.total_rate);
      const url = publicURL(rate.link);
      if (!url) return [];
      return [
        {
          provider: str(rate.source, 180) || 'Booking provider',
          url,
          nightly:
            num(night.extracted_after_taxes_fees) ??
            num(night.extracted_lowest) ??
            num(night.extracted_display_price),
          total:
            num(total.extracted_after_taxes_fees) ??
            num(total.extracted_lowest) ??
            num(total.extracted_display_price),
          taxesIncluded:
            num(night.extracted_after_taxes_fees) !== null &&
            num(total.extracted_after_taxes_fees) !== null,
          freeCancellation: rate.free_cancellation === true,
          cancellationUntil: [
            str(rate.free_cancellation_until_date, 100),
            str(rate.free_cancellation_until_time, 100),
          ]
            .filter(Boolean)
            .join(' '),
          guests: num(rate.num_guests),
        },
      ];
    });
}
export interface BookingOption {
  name: string;
  price: number | null;
  url: string;
  baggage: string[];
}
export function normalizeBooking(raw: unknown): { items: BookingOption[]; sourceUrl: string } {
  const data = obj(raw),
    items: BookingOption[] = [];
  for (const option of arr(data.booking_options).slice(0, 20)) {
    const root = obj(option),
      together = obj(root.together);
    // Separate tickets are not a single protected booking; leave them on the source page.
    if (!Object.keys(together).length) continue;
    const request = obj(together.booking_request),
      url = publicURL(request.url);
    if (
      !url ||
      (request.post_data && (typeof request.post_data !== 'string' || request.post_data.length > 0))
    )
      continue;
    items.push({
      name: str(together.book_with, 180) || 'Booking provider',
      price: num(together.price),
      url,
      baggage: stringArray(together.baggage_prices),
    });
  }
  return { items, sourceUrl: source(data, 'flights').sourceUrl };
}
