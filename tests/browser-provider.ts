// Explicit local QA mode only. Never part of a client or Worker production bundle.
import { createTravelAPI } from '../server/api';
import {
  queryFixture,
  flightFixture,
  hotelFixture,
  hotelRatesFixture,
  freeAccount,
} from './search-fixtures';
const json = (value: unknown) =>
  new Response(JSON.stringify(value), { headers: { 'Content-Type': 'application/json' } });
export const qaAPI = createTravelAPI(async (input) => {
  const u = new URL(String(input));
  if (u.pathname === '/account.json') return json(freeAccount);
  const q = {
    ...queryFixture(),
    start: u.searchParams.get('outbound_date') || queryFixture().start,
    end: u.searchParams.get('return_date') || queryFixture().end,
  };
  if (u.searchParams.has('property_token')) return json(hotelRatesFixture());
  if (u.searchParams.has('booking_token'))
    return json({
      booking_options: [
        {
          together: {
            book_with: 'Synthetic booking provider',
            price: 800,
            booking_request: { url: 'https://example.org/test-booking' },
          },
        },
      ],
    });
  if (u.searchParams.get('engine') === 'google_hotels') return json(hotelFixture());
  return json(flightFixture(q, u.searchParams.has('departure_token') ? 'return' : 'outbound'));
});
