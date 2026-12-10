import { z } from 'zod';

const short = z.string().trim().max(180);
const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$|^$/);
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(
    (s) => !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s,
    'Enter a valid date',
  );
export const searchPreferencesSchema = z.object({
  departAfter: time.default(''),
  arriveBefore: time.default(''),
  returnDepartAfter: time.default(''),
  returnArriveBefore: time.default(''),
  maxStops: z.enum(['any', '0', '1']).default('any'),
  cabin: z.enum(['economy', 'premium', 'business', 'first']).default('economy'),
  flightPriority: z.enum(['balanced', 'price', 'duration']).default('balanced'),
  preferredAirlines: short.default(''),
  hotelNightlyMax: z.number().finite().min(0).max(100000).default(0),
  hotelMinStars: z.number().int().min(0).max(5).default(0),
  hotelMinRating: z.enum(['any', '4', '4.5']).default('any'),
  hotelAmenities: z
    .array(z.enum(['wifi', 'breakfast', 'pool', 'gym', 'parking']))
    .max(5)
    .default([]),
  freeCancellation: z.boolean().default(false),
  hotelPriority: z.enum(['balanced', 'price', 'rating']).default('balanced'),
  preferredHotel: short.default(''),
});
export type SearchPreferences = z.infer<typeof searchPreferencesSchema>;
export const defaultSearchPreferences = (): SearchPreferences => searchPreferencesSchema.parse({});
export const choiceSchema = z.object({
  id: z.string().max(160),
  kind: z.enum(['flight', 'hotel']),
  label: short,
  value: short,
  selectedAt: z.string().datetime(),
});
export type SavedChoice = z.infer<typeof choiceSchema>;
export const searchRequestSchema = z
  .object({
    mode: z.enum(['both', 'flights', 'hotels']),
    origin: z.string().trim().max(3),
    destinationAirport: z.string().trim().max(3),
    destination: short.min(2, 'Enter a destination city'),
    area: short,
    start: date,
    end: date,
    checkIn: date,
    checkOut: date,
    adults: z.number().int().min(1).max(9),
    rooms: z.number().int().min(1).max(4),
    currency: z.enum(['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'MXN']),
    preferences: searchPreferencesSchema,
  })
  .superRefine((q, ctx) => {
    const add = (path: string, message: string) =>
      ctx.addIssue({ code: 'custom', path: [path], message });
    if (
      q.mode !== 'hotels' &&
      (!/^[A-Z]{3}$/.test(q.origin) || !/^[A-Z]{3}$/.test(q.destinationAirport))
    )
      add('origin', 'Choose departure and arrival airports (three-letter airport codes).');
    if (q.mode !== 'hotels' && q.origin === q.destinationAirport)
      add('destinationAirport', 'Choose a different arrival airport.');
    if (q.end < q.start || (Date.parse(q.end) - Date.parse(q.start)) / 86400000 > 60)
      add('end', 'Return must be within 60 days after departure.');
    if (
      q.mode !== 'flights' &&
      (q.checkOut <= q.checkIn || (Date.parse(q.checkOut) - Date.parse(q.checkIn)) / 86400000 > 60)
    )
      add('checkOut', 'Choose a hotel stay of 1–60 nights.');
    if (q.mode !== 'flights' && q.rooms > q.adults)
      add('rooms', 'Each room needs at least one adult.');
  });
export type SearchRequest = z.infer<typeof searchRequestSchema>;
export interface FlightSegment {
  airline: string;
  flightNumber: string;
  departureAirport: string;
  arrivalAirport: string;
  departure: string;
  arrival: string;
  duration: number;
  cabin: string;
}
export interface FlightOption {
  id: string;
  segments: FlightSegment[];
  duration: number;
  stops: number;
  price: number | null;
  currency: string;
  departureToken: string;
  bookingToken: string;
  extensions: string[];
  sourceUrl: string;
  direction: 'outbound' | 'return';
}
export interface HotelOption {
  id: string;
  name: string;
  description: string;
  address: string;
  stars: number | null;
  rating: number | null;
  reviews: number;
  nightly: number | null;
  total: number | null;
  taxesIncluded: boolean;
  currency: string;
  amenities: string[];
  nearby: string[];
  lat: number | null;
  lon: number | null;
  image: string;
  url: string;
  cancellation: 'free' | 'unknown';
  occupancy: number;
  roomsQuoted: 1;
  propertyToken: string;
  rates: HotelRate[];
}
export interface HotelRate {
  provider: string;
  url: string;
  nightly: number | null;
  total: number | null;
  taxesIncluded: boolean;
  freeCancellation: boolean;
  cancellationUntil: string;
  guests: number | null;
}
export interface SearchSection<T> {
  status: 'ok' | 'unavailable' | 'error';
  items: T[];
  message: string;
  fetchedAt: string;
  source: string;
  sourceUrl: string;
  cached?: boolean;
}
export interface SearchResponse {
  flights?: SearchSection<FlightOption>;
  hotels?: SearchSection<HotelOption>;
}
export interface Match<T> {
  item: T;
  score: number;
  reasons: string[];
  conflicts: string[];
}
