import type { SearchRequest } from './search-model';
const base =
  location.hostname === 'jameslovecs.github.io'
    ? 'https://awaywell-travel.jamesbonds520.chatgpt.site'
    : '';
export async function travelRequest<T>(
  action: string,
  query: SearchRequest,
  token = '',
  signal?: AbortSignal,
): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 145000);
  const onAbort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  else signal?.addEventListener('abort', onAbort, { once: true });
  try {
    const response = await fetch(`${base}/api/travel/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, ...(token ? { token } : {}) }),
      signal: controller.signal,
    });
    if (!response.headers.get('content-type')?.includes('application/json'))
      throw new Error(
        'Live search is unavailable on this host. Please open the main Awaywell site.',
      );
    const body = await response.json();
    if (!response.ok)
      throw new Error(
        typeof body.error === 'string' ? body.error : 'Search is unavailable. Please try again.',
      );
    return body as T;
  } catch (error) {
    if (timedOut)
      throw new Error('Search took too long. Try again or continue with a provider below.');
    throw error;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', onAbort);
  }
}

export async function searchStatus(signal: AbortSignal): Promise<boolean> {
  const response = await fetch(`${base}/api/travel/status`, { signal });
  if (!response.ok || !response.headers.get('content-type')?.includes('application/json'))
    return false;
  return (await response.json()).configured === true;
}
export function providerSearchLinks(q: SearchRequest) {
  const flightQuery = `Flights from ${q.origin} to ${q.destinationAirport} on ${q.start} returning ${q.end} ${q.adults} adults ${q.preferences.cabin}`;
  const hotelQuery = new URLSearchParams({
    ss: [q.area, q.destination].filter(Boolean).join(', '),
    checkin: q.checkIn,
    checkout: q.checkOut,
    group_adults: String(q.adults),
    no_rooms: String(q.rooms),
    group_children: '0',
    selected_currency: q.currency,
  });
  return {
    flights: `https://www.google.com/travel/flights?q=${encodeURIComponent(flightQuery)}`,
    hotels: `https://www.booking.com/searchresults.html?${hotelQuery}`,
  };
}
