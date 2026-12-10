import { z } from 'zod';
import {
  searchRequestSchema,
  type SearchRequest,
  type SearchResponse,
} from '../src/lib/search-model';
import {
  flightParameters,
  hotelParameters,
  normalizeFlights,
  normalizeHotels,
  normalizeBooking,
  normalizeHotelRates,
} from './provider';

export interface Env {
  SERPAPI_API_KEY?: string;
}
const allowedOrigins = new Set([
  'https://awaywell-travel.jamesbonds520.chatgpt.site',
  'https://jameslovecs.github.io',
  'http://127.0.0.1:5189',
  'http://localhost:5189',
]);
const inputSchema = z.object({
  query: searchRequestSchema,
  token: z.string().max(12000).optional(),
});
export class SearchError extends Error {
  constructor(
    message: string,
    public status = 503,
  ) {
    super(message);
  }
}
export function createTravelAPI(fetcher: typeof fetch = fetch) {
  const recent = new Map<string, { start: number; count: number }>(),
    cache = new Map<string, { at: number; data: unknown }>();
  const active = new Map<string, Promise<unknown>>();
  let inFlight = 0;
  async function provider(params: Record<string, string>, key: string): Promise<unknown> {
    const cacheKey = JSON.stringify(params),
      saved = cache.get(cacheKey);
    if (saved && Date.now() - saved.at < 300000) return saved.data;
    if (active.has(cacheKey)) return active.get(cacheKey)!;
    const task = (async () => {
      if (inFlight >= 4)
        throw new SearchError('Search is busy. Please try again in a moment.', 429);
      inFlight++;
      try {
        // Fail closed on paid plans. Account checks are free and never returned to the client.
        const accountUrl = new URL('https://serpapi.com/account.json');
        accountUrl.searchParams.set('api_key', key);
        const accountResponse = await fetcher(accountUrl, { signal: AbortSignal.timeout(12000) });
        if (!accountResponse.ok)
          throw new SearchError(
            'The search provider connection needs attention. Try the provider links below.',
          );
        const account = (await accountResponse.json()) as Record<string, unknown>;
        if (
          account.plan_monthly_price !== 0 ||
          !/free/i.test(String(account.plan_name || account.plan_id || ''))
        )
          throw new SearchError(
            'Live search is restricted to the free provider plan. No paid searches were made.',
          );
        if (typeof account.plan_searches_left !== 'number' || account.plan_searches_left < 1)
          throw new SearchError(
            'The shared free search allowance has been used. You can still search directly with the links below.',
            429,
          );
        const url = new URL('https://serpapi.com/search.json');
        for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
        url.searchParams.set('api_key', key);
        const response = await fetcher(url, { signal: AbortSignal.timeout(55000) });
        if (response.status === 429)
          throw new SearchError(
            'The search provider’s free limit has been reached. Please try later or open a provider directly.',
            429,
          );
        if (!response.ok)
          throw new SearchError(
            'The search provider is temporarily unavailable. Please try again.',
          );
        const providerReader = response.body?.getReader();
        if (!providerReader) throw new SearchError('The provider returned an empty response.');
        const decoder = new TextDecoder();
        let raw = '',
          size = 0;
        while (true) {
          const { value, done } = await providerReader.read();
          if (done) break;
          size += value.length;
          if (size > 2000000) {
            await providerReader.cancel();
            throw new SearchError(
              'The provider returned too much data. Narrow the search and try again.',
            );
          }
          raw += decoder.decode(value, { stream: true });
        }
        raw += decoder.decode();
        const data = JSON.parse(raw) as Record<string, unknown>;
        if (data.error) {
          if (
            /no results|hasn.t returned any results|no flights|no hotels/i.test(String(data.error))
          )
            return { search_metadata: data.search_metadata };
          throw new SearchError(
            'The provider could not complete this search. Check the route and dates, then try again.',
          );
        }
        // Cache is isolate-local, bounded and short-lived. Tokens and credentials never enter browser storage.
        cache.set(cacheKey, { at: Date.now(), data });
        if (cache.size > 20) cache.delete(cache.keys().next().value!);
        return data;
      } finally {
        inFlight--;
      }
    })();
    active.set(cacheKey, task);
    try {
      return await task;
    } finally {
      active.delete(cacheKey);
    }
  }
  return async function handleApi(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url),
      origin = request.headers.get('origin') || '';
    const allowed = allowedOrigins.has(origin) || origin === url.origin;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      Vary: 'Origin',
    };
    if (allowed && origin) {
      headers['Access-Control-Allow-Origin'] = origin;
      headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
      headers['Access-Control-Allow-Headers'] = 'Content-Type';
    }
    const json = (body: unknown, status = 200) =>
      new Response(JSON.stringify(body), { status, headers });
    if (request.method === 'OPTIONS')
      return new Response(null, { status: allowed ? 204 : 403, headers });
    if (url.pathname === '/api/travel/status' && request.method === 'GET')
      return json({ configured: !!env.SERPAPI_API_KEY, provider: 'SerpApi', freeOnly: true });
    if (
      ![
        '/api/travel/search',
        '/api/travel/return',
        '/api/travel/booking',
        '/api/travel/hotel',
      ].includes(url.pathname)
    )
      return json({ error: 'Not found' }, 404);
    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
    if (!allowed) return json({ error: 'This origin is not allowed.' }, 403);
    if (!request.headers.get('content-type')?.startsWith('application/json'))
      return json({ error: 'Send a JSON search request.' }, 415);
    if (!env.SERPAPI_API_KEY)
      return json(
        {
          error:
            'Live search is not connected yet. The site owner needs to connect the free search provider. Your preferences and provider searches still work.',
          code: 'not_configured',
        },
        503,
      );
    const client = request.headers.get('cf-connecting-ip') || 'local';
    const bucket = recent.get(client),
      now = Date.now();
    if (bucket && now - bucket.start < 60000 && bucket.count >= 6)
      return json({ error: 'Please wait a minute before searching again.' }, 429);
    recent.set(
      client,
      bucket && now - bucket.start < 60000
        ? { ...bucket, count: bucket.count + 1 }
        : { start: now, count: 1 },
    );
    if (recent.size > 1000) {
      for (const [k, v] of recent) if (now - v.start > 60000) recent.delete(k);
      if (recent.size > 1000) recent.delete(recent.keys().next().value!);
    }
    try {
      if (Number(request.headers.get('content-length') || 0) > 24000)
        return json({ error: 'Search request is too large.' }, 413);
      const reader = request.body?.getReader();
      if (!reader) return json({ error: 'Search request is missing.' }, 400);
      let text = '',
        bytes = 0;
      const decoder = new TextDecoder();
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        bytes += value.length;
        if (bytes > 24000) {
          await reader.cancel();
          return json({ error: 'Search request is too large.' }, 413);
        }
        text += decoder.decode(value, { stream: true });
      }
      text += decoder.decode();
      const parsed = inputSchema.safeParse(JSON.parse(text));
      if (!parsed.success) return json({ error: parsed.error.issues[0].message }, 400);
      const { query: q, token } = parsed.data;
      const yesterday = new Date(now - 86400000).toISOString().slice(0, 10),
        latest = new Date(now + 350 * 86400000).toISOString().slice(0, 10);
      if (
        (q.mode !== 'hotels' && (q.start < yesterday || q.end > latest)) ||
        (q.mode !== 'flights' && (q.checkIn < yesterday || q.checkOut > latest))
      )
        return json({ error: 'Search travel dates within the next 350 days.' }, 400);
      if (url.pathname !== '/api/travel/search') {
        if (url.pathname.endsWith('/hotel')) {
          if (!token) return json({ error: 'Select a hotel first.' }, 400);
          return json({
            rates: normalizeHotelRates(
              await provider({ ...hotelParameters(q), property_token: token }, env.SERPAPI_API_KEY),
            ),
          });
        }
        if (!token || q.mode === 'hotels')
          return json({ error: 'Select an outbound flight first.' }, 400);
        if (url.pathname.endsWith('/return'))
          return json({
            flights: normalizeFlights(
              await provider(flightParameters(q, token), env.SERPAPI_API_KEY),
              q,
              'return',
            ),
          });
        const params = flightParameters(q);
        params.booking_token = token;
        return json(normalizeBooking(await provider(params, env.SERPAPI_API_KEY)));
      }
      const response: SearchResponse = {};
      const run = async (kind: 'flights' | 'hotels', query: SearchRequest) => {
        try {
          if (kind === 'flights')
            response.flights = normalizeFlights(
              await provider(flightParameters(query), env.SERPAPI_API_KEY!),
              query,
              'outbound',
            );
          else {
            const hotels = normalizeHotels(
              await provider(hotelParameters(query), env.SERPAPI_API_KEY!),
              query,
            );
            if (query.preferences.freeCancellation) {
              // Check real offer terms for three leading properties; never infer them from a search filter.
              await Promise.all(
                hotels.items.slice(0, 3).map(async (h) => {
                  if (!h.propertyToken) return;
                  try {
                    h.rates = normalizeHotelRates(
                      await provider(
                        { ...hotelParameters(query), property_token: h.propertyToken },
                        env.SERPAPI_API_KEY!,
                      ),
                    );
                    const eligible = h.rates
                      .filter(
                        (r) =>
                          r.freeCancellation &&
                          r.guests !== null &&
                          r.guests >= h.occupancy &&
                          r.nightly !== null &&
                          (!query.preferences.hotelNightlyMax ||
                            r.nightly <= query.preferences.hotelNightlyMax),
                      )
                      .sort((a, b) => (a.nightly || 0) - (b.nightly || 0));
                    const rate = eligible[0];
                    if (rate) {
                      h.nightly = rate.nightly;
                      h.total = rate.total;
                      h.taxesIncluded = rate.taxesIncluded;
                      h.cancellation = 'free';
                      h.url = rate.url;
                    }
                  } catch {
                    /* Unverified properties remain visibly unverified. */
                  }
                }),
              );
            }
            response.hotels = hotels;
          }
        } catch (e) {
          response[kind] = {
            status: 'error',
            items: [],
            message:
              e instanceof SearchError
                ? e.message
                : 'Search timed out. Try again or open a provider directly.',
            fetchedAt: new Date().toISOString(),
            source: '',
            sourceUrl: '',
          };
        }
      };
      await Promise.all([
        ...(q.mode !== 'hotels' ? [run('flights', q)] : []),
        ...(q.mode !== 'flights' ? [run('hotels', q)] : []),
      ]);
      return json(response);
    } catch (e) {
      return json(
        {
          error:
            e instanceof SearchError
              ? e.message
              : e instanceof SyntaxError
                ? 'Invalid search request.'
                : 'Search timed out. Please try again.',
        },
        e instanceof SearchError ? e.status : e instanceof SyntaxError ? 400 : 503,
      );
    }
  };
}
export const handleApi = createTravelAPI();
