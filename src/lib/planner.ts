import type { Activity, Offer, PackingItem, Preferences, Trip, Destination } from './model';
import { uid } from './model';
import { daysBetween, today, tripDays } from './dates';
import { guides } from '../data/destinations';
export function buildItinerary(
  t: Pick<Trip, 'start' | 'end' | 'destination' | 'interests' | 'pace'>,
): Activity[] {
  const dates = tripDays(t.start, t.end);
  const guide = guides[t.destination.id];
  const result: Activity[] = [];
  const add = (
    day: string,
    time: string,
    title: string,
    area: string,
    category: Activity['category'],
    notes = '',
  ) => result.push({ id: uid(), day, time, title, area, category, notes, done: false });
  add(
    dates[0],
    '',
    'Arrive, settle in & explore nearby',
    t.destination.name,
    'travel',
    'Adjust this around your actual arrival time.',
  );
  const ideas =
    guide?.activities.filter((a) => t.interests.map((s) => s.toLowerCase()).includes(a.category)) ??
    [];
  const pool = ideas.length
    ? ideas
    : (guide?.activities.filter((a) => a.category !== 'learning' && a.category !== 'social') ?? []);
  const perDay = t.pace === 'relaxed' ? 1 : t.pace === 'packed' ? 3 : 2;
  let cursor = 0;
  dates.forEach((day, i) => {
    if (i === dates.length - 1 && dates.length > 1) {
      add(
        day,
        '',
        'A slow morning & the journey home',
        t.destination.name,
        'travel',
        'Leave time for packing, checkout and the airport transfer.',
      );
      return;
    }
    for (let j = 0; j < (i === 0 ? 1 : perDay); j++) {
      const idea = pool[cursor++];
      if (idea)
        add(
          day,
          i === 0 ? '17:00' : ['10:00', '14:00', '18:00'][j],
          idea.title,
          idea.area,
          idea.category,
          'Suggested idea. Check opening hours, availability and travel time before booking.',
        );
      else if (i > 0 && j === 0)
        add(
          day,
          '10:00',
          'Make room for a local discovery',
          t.destination.name,
          'personal',
          'Choose a place nearby, or leave this time open.',
        );
    }
  });
  return result;
}
export function buildPacking(
  t: Pick<Trip, 'start' | 'end' | 'interests'>,
  template: string[] = [],
  weather?: { low: number; high: number; rain: number },
): PackingItem[] {
  const days = daysBetween(t.start, t.end) + 1;
  const items: PackingItem[] = [];
  const add = (label: string, category: string, quantity = 1) =>
    items.push({ id: uid(), label, category, quantity, packed: false, custom: false });
  [
    'Travel ID / passport',
    'Tickets & reservations',
    'Payment cards',
    'Travel insurance details',
    'Emergency contacts',
  ].forEach((s) => add(s, 'Essentials'));
  add('Underwear', 'Clothing', Math.min(days + 1, 8));
  add('Socks', 'Clothing', Math.min(days, 7));
  add('Tops', 'Clothing', Math.min(Math.ceil(days / 2) + 1, 6));
  add('Bottoms', 'Clothing', Math.min(Math.ceil(days / 3), 3));
  ['Comfortable walking shoes', 'Sleepwear', 'Light layer'].forEach((s) => add(s, 'Clothing'));
  ['Toothbrush & toothpaste', 'Toiletries', 'Personal medication', 'Sunscreen'].forEach((s) =>
    add(s, 'Toiletries'),
  );
  [
    'Phone & charger',
    'Power bank',
    'Check plug adapter needed',
    'Reusable water bottle',
    'Day bag',
  ].forEach((s) => add(s, 'Everyday'));
  if (t.interests.includes('Beach'))
    ['Swimwear', 'Beach towel', 'Sun hat'].forEach((s) => add(s, 'Beach'));
  if (t.interests.includes('Hiking') || t.interests.includes('Outdoors'))
    ['Trail shoes', 'Small first-aid kit', 'Waterproof layer'].forEach((s) => add(s, 'Outdoors'));
  if (t.interests.includes('Business'))
    ['Laptop & charger', 'Meeting outfit'].forEach((s) => add(s, 'Work'));
  if (t.interests.includes('Family'))
    ['Snacks for the journey', 'Travel games', 'Family travel documents'].forEach((s) =>
      add(s, 'Family'),
    );
  if (weather) {
    if (weather.low < 10) ['Warm jacket', 'Warm socks'].forEach((s) => add(s, 'Weather'));
    if (weather.high > 26) add('Sun hat', 'Weather');
    if (weather.rain > 35) add('Compact umbrella', 'Weather');
  }
  template.forEach((s) => {
    if (!items.some((i) => i.label.toLowerCase() === s.toLowerCase())) add(s, 'Your essentials');
  });
  return items;
}
export function mergePacking(old: PackingItem[], fresh: PackingItem[]) {
  const labels = new Set(old.map((i) => i.label.toLowerCase()));
  return [...old, ...fresh.filter((i) => !labels.has(i.label.toLowerCase()))];
}
export function newTrip(
  input: {
    destination: Destination;
    origin: string;
    start: string;
    end: string;
    travelers: number;
    rooms: number;
    budget: number;
    currency: Trip['currency'];
    pace: Trip['pace'];
    interests: string[];
    title?: string;
  },
  prefs: Preferences,
  demo = false,
): Trip {
  const trip: Trip = {
    ...input,
    id: uid(),
    title: input.title || `${input.destination.name}, at your pace`,
    notes: '',
    activities: [],
    packing: [],
    offers: [],
    expenses: [],
    tasks: [
      { id: uid(), label: 'Check entry requirements & travel documents', done: false },
      { id: uid(), label: 'Choose flights and save the booking details', done: false },
      { id: uid(), label: 'Book a place to stay', done: false },
      { id: uid(), label: 'Plan the airport transfer', done: false },
      { id: uid(), label: 'Check phone data & travel insurance', done: false },
    ],
    createdAt: today(),
    demo,
    transport: 'undecided',
    airport: input.origin.toUpperCase(),
    terminal: '',
    departureTime: '',
  };
  trip.activities = buildItinerary(trip);
  trip.packing = buildPacking(trip, prefs.packingTemplate);
  return trip;
}
export function offerTotal(o: Offer) {
  return Math.round((o.price * o.units + o.fees) * 100) / 100;
}
export function tripTotals(t: Trip) {
  const selected = t.offers.filter((o) => o.selected);
  const planned =
    selected.reduce((n, o) => n + offerTotal(o), 0) + t.expenses.reduce((n, e) => n + e.amount, 0);
  const committed =
    selected.filter((o) => o.booked).reduce((n, o) => n + offerTotal(o), 0) +
    t.expenses.filter((e) => e.paid).reduce((n, e) => n + e.amount, 0);
  return {
    planned,
    committed,
    remaining: t.budget - planned,
    flight: selected.filter((o) => o.kind === 'flight').reduce((n, o) => n + offerTotal(o), 0),
    stay: selected.filter((o) => o.kind === 'stay').reduce((n, o) => n + offerTotal(o), 0),
    car: selected.filter((o) => o.kind === 'car').reduce((n, o) => n + offerTotal(o), 0),
  };
}
export function selectOffer(offers: Offer[], id: string) {
  const chosen = offers.find((o) => o.id === id);
  if (!chosen) return offers;
  return offers.map((o) =>
    o.kind === chosen.kind
      ? {
          ...o,
          selected: o.id === id ? !chosen.selected : false,
          booked: o.id === id && !chosen.selected ? o.booked : false,
        }
      : o,
  );
}
