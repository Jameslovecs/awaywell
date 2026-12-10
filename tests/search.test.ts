import { describe, expect, it, vi } from 'vitest';
import { createTravelAPI } from '../server/api';
import {
  flightParameters,
  hotelParameters,
  normalizeFlights,
  normalizeHotels,
  normalizeHotelRates,
  providerTimeWindow,
  publicURL,
} from '../server/provider';
import { rankFlights, rankHotels, rememberChoice } from '../src/lib/recommendations';
import { defaultSearchPreferences, searchRequestSchema } from '../src/lib/search-model';
import { parseQuickEntry } from '../src/lib/quick-entry';
import { preferencesSchema, defaultPreferences } from '../src/lib/model';
import { publicSnapshot } from '../src/lib/sharing';
import { newTrip } from '../src/lib/planner';
import { destinations } from '../src/data/destinations';
import {
  flightFixture,
  hotelFixture,
  hotelRatesFixture,
  queryFixture,
  freeAccount,
} from './search-fixtures';

describe('flight and hotel recommendations', () => {
  it('keeps explicit departure and arrival limits ahead of price and learned preferences', () => {
    const q = queryFixture(),
      flights = normalizeFlights(flightFixture(q), q, 'outbound').items;
    let choices = rememberChoice([], 'flight', 'Test Early Air', 'choice-one');
    choices = rememberChoice(choices, 'flight', 'Test Early Air', 'choice-two');
    const ranked = rankFlights(flights, q.preferences, choices);
    expect(ranked[0].item.segments[0].airline).toBe('Test Preferred Air');
    expect(ranked[0].conflicts).toEqual([]);
    expect(ranked.filter((r) => !r.conflicts.length)).toHaveLength(1);
    expect(ranked.find((r) => r.item.segments[0].airline === 'Test Late Air')!.conflicts).toContain(
      'Arrives after 9:00 PM',
    );
  });
  it('accepts exact time boundaries and checks return preferences independently', () => {
    const q = queryFixture(),
      f = normalizeFlights(flightFixture(q), q, 'outbound').items[0];
    f.segments[0].departure = `${q.start} 08:00`;
    f.segments[0].arrival = `${q.checkIn} 21:00`;
    expect(rankFlights([f], q.preferences)[0].conflicts).toEqual([]);
    f.segments[0].arrival = `${q.checkIn} 21:01`;
    expect(rankFlights([f], q.preferences)[0].conflicts).toHaveLength(1);
    f.direction = 'return';
    expect(
      rankFlights([f], { ...q.preferences, returnArriveBefore: '22:00' })[0].conflicts,
    ).toEqual([]);
  });
  it('does not interpret overnight arrival as a same-day deadline', () => {
    const q = queryFixture(),
      f = normalizeFlights(flightFixture(q), q, 'outbound').items[0];
    expect(f.segments[0].arrival.slice(0, 10)).not.toBe(q.start);
    expect(rankFlights([f], q.preferences)[0].conflicts).toEqual([]);
  });
  it('flags mixed or unknown cabins instead of claiming a business match', () => {
    const q = queryFixture(),
      f = normalizeFlights(flightFixture(q), q, 'outbound').items[0];
    expect(rankFlights([f], { ...q.preferences, cabin: 'business' })[0].conflicts).toContain(
      'Cabin differs or is not confirmed on every segment',
    );
  });
  it('never assumes unreported amenities or cancellation terms are included', () => {
    const q = queryFixture(),
      hotels = normalizeHotels(hotelFixture(), q).items;
    const match = rankHotels(hotels, {
      ...q.preferences,
      freeCancellation: true,
      hotelAmenities: ['pool'],
      hotelNightlyMax: 100,
    })[0];
    expect(match.conflicts).toEqual(
      expect.arrayContaining([
        'Above your nightly budget',
        'pool not confirmed',
        'Free cancellation not confirmed for this rate',
      ]),
    );
  });
  it('maps room occupancy without inventing a multi-room total', () => {
    const q = { ...queryFixture(), adults: 5, rooms: 2 };
    expect(hotelParameters(q).adults).toBe('3');
    const h = normalizeHotels(hotelFixture(), q).items[0];
    expect(h.total).toBe(600);
    expect(h.roomsQuoted).toBe(1);
    expect(h.occupancy).toBe(3);
  });
  it('keeps provider hour buckets broad enough for exact minute filtering', () => {
    expect(providerTimeWindow('08:30', '21:00')).toBe('8,23,0,21');
    expect(flightParameters(queryFixture()).return_times).toBe('8,23,0,21');
  });
  it('rejects wrong routes and dates, deduplicates flights, and retains missing prices', () => {
    const q = queryFixture(),
      raw = flightFixture(q);
    raw.best_flights[0].price = NaN;
    raw.other_flights.push(raw.other_flights[0]);
    raw.other_flights[1].flights[0].arrival_airport.id = 'LAX';
    const normalized = normalizeFlights(raw, q, 'outbound').items;
    expect(normalized).toHaveLength(2);
    expect(normalized[0].price).toBeNull();
  });
  it('sanitizes provider links and never forwards an API-key link', () => {
    expect(publicURL('javascript:alert(1)')).toBe('');
    expect(publicURL('https://serpapi.com/search?api_key=secret')).toBe('');
    expect(publicURL('https://example.org/?api_key=secret')).toBe('');
    expect(publicURL('https://user:pass@example.org')).toBe('');
  });
  it('uses offer-level cancellation and tax fields without treating missing as false facts', () => {
    const rates = normalizeHotelRates(hotelRatesFixture());
    expect(rates[0].freeCancellation).toBe(true);
    expect(rates[0].taxesIncluded).toBe(true);
    expect(rates[1].freeCancellation).toBe(false);
    expect(rates[1].taxesIncluded).toBe(false);
  });
  it('requires repeated distinct choices before a learned boost and caps history', () => {
    let choices = rememberChoice([], 'flight', 'Test Preferred Air', 'same');
    choices = rememberChoice(choices, 'flight', 'Test Preferred Air', 'same');
    expect(choices).toHaveLength(1);
    for (let i = 0; i < 110; i++)
      choices = rememberChoice(choices, 'flight', 'Test Preferred Air', String(i));
    expect(choices).toHaveLength(100);
  });
  it('migrates old preferences with learning off and does not share private search preferences', () => {
    const { search: _s, choices: _c, learnFromChoices: _l, ...legacy } = defaultPreferences;
    const p = preferencesSchema.parse(legacy);
    expect(p.search).toEqual(defaultSearchPreferences());
    expect(p.learnFromChoices).toBe(false);
    const q = queryFixture(),
      t = newTrip(
        {
          destination: destinations[1],
          origin: q.origin,
          start: q.start,
          end: q.end,
          travelers: 2,
          rooms: 1,
          budget: 0,
          currency: 'USD',
          pace: 'balanced',
          interests: [],
        },
        p,
      );
    t.search = q;
    expect(publicSnapshot(t).search).toBeUndefined();
  });
  it('fills supported short descriptions for review without silently inventing dates', () => {
    const q = queryFixture(),
      parsed = parseQuickEntry(
        `3 adults, SFO to Tokyo, ${q.start} to ${q.end}, stay in Shinjuku, depart after 8am, arrive before 9pm, nonstop`,
        q,
      );
    expect(parsed.value.adults).toBe(3);
    expect(parsed.value.destinationAirport).toBe('HND');
    expect(parsed.value.preferences.arriveBefore).toBe('21:00');
    expect(parsed.value.area).toBe('Shinjuku');
    expect(parseQuickEntry('Go somewhere next month', q).warnings.join(' ')).toContain(
      'YYYY-MM-DD',
    );
  });
  it('validates group size, airports, impossible dates, and room counts', () => {
    const q = queryFixture();
    expect(searchRequestSchema.safeParse({ ...q, adults: 0 }).success).toBe(false);
    expect(searchRequestSchema.safeParse({ ...q, origin: 'SFO, LAX' }).success).toBe(false);
    expect(searchRequestSchema.safeParse({ ...q, checkIn: '2027-02-30' }).success).toBe(false);
    expect(searchRequestSchema.safeParse({ ...q, rooms: 3 }).success).toBe(false);
  });
});

describe('public search API boundaries', () => {
  const request = (
    q = queryFixture(),
    path = 'search',
    token = '',
    origin = 'https://awaywell-travel.jamesbonds520.chatgpt.site',
  ) =>
    new Request(`https://awaywell-travel.jamesbonds520.chatgpt.site/api/travel/${path}`, {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: q, ...(token ? { token } : {}) }),
    });
  const response = (data: unknown, status = 200) =>
    new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
  it('returns an honest unavailable state without a key and makes no provider requests', async () => {
    const fetcher = vi.fn(),
      api = createTravelAPI(fetcher as typeof fetch);
    const result = await api(request(), {});
    expect(result.status).toBe(503);
    expect((await result.json()).code).toBe('not_configured');
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('rejects unexpected origins before touching a provider', async () => {
    const fetcher = vi.fn(),
      api = createTravelAPI(fetcher as typeof fetch);
    expect(
      (
        await api(request(queryFixture(), 'search', '', 'https://evil.example'), {
          SERPAPI_API_KEY: 'test-not-real',
        })
      ).status,
    ).toBe(403);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('refuses paid accounts before performing any search', async () => {
    const fetcher = vi.fn(async () =>
        response({ ...freeAccount, plan_name: 'Starter', plan_monthly_price: 25 }),
      ),
      api = createTravelAPI(fetcher as typeof fetch);
    const result = await api(request(), { SERPAPI_API_KEY: 'test-not-real' }),
      data = await result.json();
    expect(data.flights.status).toBe('error');
    expect(data.flights.message).toContain('free provider plan');
    expect(fetcher.mock.calls).toHaveLength(2);
  });
  it('returns independently normalized results and never echoes the secret', async () => {
    const q = queryFixture();
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.pathname === '/account.json')
        return response({ ...freeAccount, api_key: 'DO-NOT-EXPOSE-TEST-KEY' });
      return response(
        url.searchParams.get('engine') === 'google_flights' ? flightFixture(q) : hotelFixture(),
      );
    });
    const api = createTravelAPI(fetcher as typeof fetch),
      result = await api(request(q), { SERPAPI_API_KEY: 'DO-NOT-EXPOSE-TEST-KEY' }),
      text = await result.text();
    expect(text).not.toContain('DO-NOT-EXPOSE');
    const data = JSON.parse(text);
    expect(data.flights.items).toHaveLength(3);
    expect(data.hotels.items).toHaveLength(1);
    expect(result.headers.get('Cache-Control')).toContain('no-store');
  });
  it('continues hotel results when the flight provider fails', async () => {
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.pathname === '/account.json') return response(freeAccount);
      return url.searchParams.get('engine') === 'google_flights'
        ? response({}, 503)
        : response(hotelFixture());
    });
    const result = await createTravelAPI(fetcher as typeof fetch)(request(), {
        SERPAPI_API_KEY: 'test-not-real',
      }),
      data = await result.json();
    expect(data.flights.status).toBe('error');
    expect(data.hotels.status).toBe('ok');
  });
  it('resolves a return token using the original request instead of fabricating a round trip', async () => {
    const q = queryFixture();
    let observed = '';
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.pathname === '/account.json') return response(freeAccount);
      observed = url.searchParams.get('departure_token') || '';
      return response(flightFixture(q, 'return'));
    });
    const data = await (
      await createTravelAPI(fetcher as typeof fetch)(request(q, 'return', 'test-good'), {
        SERPAPI_API_KEY: 'test-not-real',
      })
    ).json();
    expect(observed).toBe('test-good');
    expect(data.flights.items[0].direction).toBe('return');
    expect(data.flights.items[0].segments[0].departureAirport).toBe('HND');
  });
  it('checks free cancellation against a real rate and uses that rate’s price', async () => {
    const q = queryFixture();
    q.preferences.freeCancellation = true;
    const fetcher = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.pathname === '/account.json') return response(freeAccount);
      if (url.searchParams.has('property_token')) return response(hotelRatesFixture());
      return response(
        url.searchParams.get('engine') === 'google_flights' ? flightFixture(q) : hotelFixture(),
      );
    });
    const data = await (
      await createTravelAPI(fetcher as typeof fetch)(request(q), {
        SERPAPI_API_KEY: 'test-not-real',
      })
    ).json();
    expect(data.hotels.items[0].nightly).toBe(175);
    expect(data.hotels.items[0].cancellation).toBe('free');
    expect(data.hotels.items[0].url).toBe('https://example.org/rate');
  });
  it('stops at the free quota and rate-limits repeat requests', async () => {
    const fetcher = vi.fn(async () => response({ ...freeAccount, plan_searches_left: 0 }));
    const api = createTravelAPI(fetcher as typeof fetch);
    const first = await (await api(request(), { SERPAPI_API_KEY: 'test-not-real' })).json();
    expect(first.flights.message).toContain('allowance');
    for (let i = 0; i < 5; i++) await api(request(), { SERPAPI_API_KEY: 'test-not-real' });
    expect((await api(request(), { SERPAPI_API_KEY: 'test-not-real' })).status).toBe(429);
  });
  it('bounds request sizes and rejects an invalid request before search', async () => {
    const fetcher = vi.fn(),
      api = createTravelAPI(fetcher as typeof fetch);
    const bad = new Request(
      'https://awaywell-travel.jamesbonds520.chatgpt.site/api/travel/search',
      {
        method: 'POST',
        headers: {
          Origin: 'https://awaywell-travel.jamesbonds520.chatgpt.site',
          'Content-Type': 'application/json',
        },
        body: 'x'.repeat(25000),
      },
    );
    expect((await api(bad, { SERPAPI_API_KEY: 'test-not-real' })).status).toBe(413);
    expect(fetcher).not.toHaveBeenCalled();
  });
});
