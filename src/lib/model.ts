import { z } from 'zod';
import {
  searchPreferencesSchema,
  defaultSearchPreferences,
  choiceSchema,
  searchRequestSchema,
} from './search-model';
const text = z.string().max(10000);
const short = z.string().max(300);
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(
    (s) => !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s,
    'Enter a valid date',
  );
const amount = z.number().finite().min(0).max(100000000);
export const destinationSchema = z.object({
  id: short,
  name: short,
  country: short,
  airport: short,
  lat: z.number().min(-90).max(90),
  lon: z.number().min(-180).max(180),
  timezone: short,
  currency: short,
  image: short,
  tagline: short,
});
export const activitySchema = z.object({
  id: short,
  day: date,
  time: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$|^$/),
  title: short,
  area: short,
  category: z.enum(['culture', 'food', 'outdoors', 'learning', 'social', 'travel', 'personal']),
  notes: text,
  done: z.boolean(),
});
export const packingSchema = z.object({
  id: short,
  label: short,
  category: short,
  quantity: z.number().int().min(1).max(999),
  packed: z.boolean(),
  custom: z.boolean(),
});
export const offerSchema = z.object({
  id: short,
  kind: z.enum(['flight', 'stay', 'car']),
  name: short,
  price: amount,
  fees: amount,
  units: z.number().min(1).max(366),
  url: text,
  notes: text,
  selected: z.boolean(),
  booked: z.boolean(),
  addedAt: short,
});
export const expenseSchema = z.object({
  id: short,
  title: short,
  category: z.enum(['food', 'activities', 'transport', 'shopping', 'other']),
  amount,
  paid: z.boolean(),
});
export const tripSchema = z
  .object({
    id: short,
    title: short,
    destination: destinationSchema,
    origin: short,
    start: date,
    end: date,
    travelers: z.number().int().min(1).max(20),
    rooms: z.number().int().min(1).max(10),
    budget: amount,
    currency: z.enum(['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'MXN']),
    pace: z.enum(['relaxed', 'balanced', 'packed']),
    interests: z.array(short).max(12),
    notes: text,
    activities: z.array(activitySchema).max(1000),
    packing: z.array(packingSchema).max(500),
    offers: z.array(offerSchema).max(200),
    expenses: z.array(expenseSchema).max(1000),
    tasks: z.array(z.object({ id: short, label: short, done: z.boolean() })).max(100),
    createdAt: short,
    demo: z.boolean(),
    transport: z.enum(['undecided', 'transit', 'car', 'mixed']),
    airport: short,
    terminal: short,
    departureTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$|^$/),
    search: searchRequestSchema.optional(),
  })
  .refine((t) => t.end >= t.start && (Date.parse(t.end) - Date.parse(t.start)) / 86400000 <= 60, {
    message: 'Trips must be between 1 and 61 days',
    path: ['end'],
  });
export const busySchema = z.object({
  id: short,
  title: short,
  start: z.string().datetime(),
  end: z.string().datetime(),
  allDay: z.boolean(),
});
export const preferencesSchema = z.object({
  name: short,
  origin: short,
  currency: z.enum(['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'MXN']),
  pace: z.enum(['relaxed', 'balanced', 'packed']),
  networks: z.array(short).max(20),
  packingTemplate: z.array(short).max(100),
  homeDays: z.array(z.number().int().min(0).max(6)).max(7),
  search: searchPreferencesSchema.default(defaultSearchPreferences),
  learnFromChoices: z.boolean().default(false),
  choices: z.array(choiceSchema).max(100).default([]),
});
export const storeSchema = z.object({
  version: z.literal(1),
  trips: z.array(tripSchema).max(100),
  busy: z.array(busySchema).max(10000),
  preferences: preferencesSchema,
});
export type Destination = z.infer<typeof destinationSchema>;
export type Activity = z.infer<typeof activitySchema>;
export type PackingItem = z.infer<typeof packingSchema>;
export type Offer = z.infer<typeof offerSchema>;
export type Expense = z.infer<typeof expenseSchema>;
export type Trip = z.infer<typeof tripSchema>;
export type BusyEvent = z.infer<typeof busySchema>;
export type Preferences = z.infer<typeof preferencesSchema>;
export type AppStore = z.infer<typeof storeSchema>;
export const defaultPreferences: Preferences = {
  name: '',
  origin: 'SFO',
  currency: 'USD',
  pace: 'balanced',
  networks: [],
  packingTemplate: [],
  homeDays: [0, 6],
  search: defaultSearchPreferences(),
  learnFromChoices: false,
  choices: [],
};
export const emptyStore = (): AppStore => ({
  version: 1,
  trips: [],
  busy: [],
  preferences: { ...defaultPreferences },
});
export const uid = () => crypto.randomUUID();
export const STORAGE_KEY = 'awaywell.v1';
export function readStore(): { data: AppStore; error: string } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { data: emptyStore(), error: '' };
    const result = storeSchema.safeParse(JSON.parse(raw));
    if (result.success) return { data: result.data, error: '' };
    return {
      data: emptyStore(),
      error:
        'Your saved data could not be read. It has not been overwritten. Export a recovery copy in Settings before resetting.',
    };
  } catch {
    return {
      data: emptyStore(),
      error: 'Browser storage is unavailable or damaged. Export a backup to keep your work.',
    };
  }
}
export function safeURL(raw: string): string {
  try {
    const u = new URL(raw);
    return ['https:', 'http:'].includes(u.protocol) ? u.href : '';
  } catch {
    return '';
  }
}
