// Synthetic provider fixtures used only by tests. These are never imported into the application.
import { addDays, today } from '../src/lib/dates';
import { defaultSearchPreferences, type SearchRequest } from '../src/lib/search-model';
export const queryFixture = (): SearchRequest => ({
  mode: 'both',
  origin: 'SFO',
  destinationAirport: 'HND',
  destination: 'Tokyo',
  area: 'Shinjuku',
  start: addDays(today(), 30),
  end: addDays(today(), 35),
  checkIn: addDays(today(), 31),
  checkOut: addDays(today(), 35),
  adults: 2,
  rooms: 1,
  currency: 'USD',
  preferences: {
    ...defaultSearchPreferences(),
    departAfter: '08:00',
    arriveBefore: '21:00',
    returnDepartAfter: '08:00',
    returnArriveBefore: '21:00',
  },
});
export function flightFixture(q: SearchRequest, direction: 'outbound' | 'return' = 'outbound') {
  const make = (name: string, dep: string, arrival: string, price: number, token: string) => ({
    flights: [
      {
        airline: name,
        flight_number: 'TEST 101',
        travel_class: 'Economy',
        departure_airport: {
          id: direction === 'outbound' ? 'SFO' : 'HND',
          time: `${direction === 'outbound' ? q.start : q.end} ${dep}`,
        },
        arrival_airport: {
          id: direction === 'outbound' ? 'HND' : 'SFO',
          time: `${direction === 'outbound' ? addDays(q.start, 1) : q.end} ${arrival}`,
        },
        duration: 600,
      },
    ],
    total_duration: 600,
    price,
    type: 'Round trip',
    ...(direction === 'outbound' ? { departure_token: token } : { booking_token: token }),
  });
  return {
    search_metadata: {
      processed_at: new Date().toISOString(),
      google_flights_url: 'https://www.google.com/travel/flights?test_itinerary=1',
    },
    best_flights: [make('Test Preferred Air', '09:30', '16:00', 800, 'test-good')],
    other_flights: [
      make('Test Early Air', '06:00', '12:00', 600, 'test-early'),
      make('Test Late Air', '12:30', '22:15', 550, 'test-late'),
    ],
  };
}
export function hotelFixture() {
  return {
    search_metadata: {
      processed_at: new Date().toISOString(),
      google_hotels_url: 'https://www.google.com/travel/hotels?test_query=1',
    },
    properties: [
      {
        name: 'Test Shinjuku Hotel',
        description: 'Synthetic hotel fixture',
        property_token: 'hotel-test-token',
        extracted_hotel_class: 4,
        overall_rating: 4.7,
        reviews: 400,
        rate_per_night: { extracted_after_taxes_fees: 150 },
        total_rate: { extracted_after_taxes_fees: 600 },
        amenities: ['Free Wi-Fi', 'Fitness center', 'Free breakfast'],
        gps_coordinates: { latitude: 35.69, longitude: 139.7 },
        link: 'https://example.org/hotel',
      },
    ],
  };
}
export const hotelRatesFixture = () => ({
  prices: [
    {
      source: 'Test Hotel Direct',
      link: 'https://example.org/rate',
      num_guests: 2,
      rate_per_night: { extracted_after_taxes_fees: 175 },
      total_rate: { extracted_after_taxes_fees: 700 },
      free_cancellation: true,
      free_cancellation_until_date: 'Jan 1',
      free_cancellation_until_time: '6:00 PM',
    },
    {
      source: 'Test OTA',
      link: 'https://example.org/nonrefundable',
      num_guests: 2,
      rate_per_night: { extracted_lowest: 150 },
      total_rate: { extracted_lowest: 600 },
    },
  ],
});
export const freeAccount = {
  plan_name: 'Free',
  plan_id: 'free',
  plan_monthly_price: 0,
  plan_searches_left: 250,
};
