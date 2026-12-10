import { useEffect, useState } from 'react';
import type { HotelOption, HotelRate, SearchRequest } from '../lib/search-model';
import type { FlightSelection } from './TravelSearch';
import { travelRequest, providerSearchLinks } from '../lib/search-client';
import { money } from '../lib/dates';
import { External, Modal } from './UI';

type Booking = { name: string; price: number | null; url: string; baggage: string[] };
export function FlightBooking({
  query,
  flight,
  onClose,
}: {
  query: SearchRequest;
  flight: FlightSelection;
  onClose: () => void;
}) {
  const [data, setData] = useState<{ items: Booking[]; sourceUrl: string } | null>(null),
    [error, setError] = useState('');
  useEffect(() => {
    const c = new AbortController();
    if (!flight.inbound.bookingToken) {
      setError('This itinerary must be checked on Google Flights.');
      return;
    }
    travelRequest<{ items: Booking[]; sourceUrl: string }>(
      'booking',
      query,
      flight.inbound.bookingToken,
      c.signal,
    )
      .then(setData)
      .catch((e) => {
        if (!c.signal.aborted)
          setError(e instanceof Error ? e.message : 'Booking options unavailable.');
      });
    return () => c.abort();
  }, [query, flight.inbound.bookingToken]);
  const link = data?.sourceUrl || flight.inbound.sourceUrl || providerSearchLinks(query).flights;
  return (
    <Modal title="Check flight booking options" onClose={onClose} wide>
      <p className="muted">
        Review passenger pricing, baggage, and fare rules with the provider. Awaywell does not take
        payment or make a reservation.
      </p>
      {!data && !error && <p role="status">Checking booking options…</p>}
      {error && (
        <p role="alert" className="search-message">
          {error}
        </p>
      )}
      {data?.items.map((b, i) => (
        <div className="booking-rate" key={`${b.name}-${i}`}>
          <div>
            <h3>{b.name}</h3>
            <p>{b.baggage.join(' · ') || 'Check baggage and ticket conditions at checkout.'}</p>
          </div>
          <div>
            <strong>{b.price === null ? 'Check price' : money(b.price, query.currency)}</strong>
            <External className="button primary" href={b.url}>
              Continue to provider
            </External>
          </div>
        </div>
      ))}
      {data && !data.items.length && (
        <p className="search-message">
          No direct booking link was returned. Google Flights may provide additional options,
          including bookings that require a form submission.
        </p>
      )}
      <External className="button secondary" href={link}>
        Review on Google Flights
      </External>
    </Modal>
  );
}
export function HotelRates({
  query,
  hotel,
  onClose,
  onSelect,
}: {
  query: SearchRequest;
  hotel: HotelOption;
  onClose: () => void;
  onSelect: (hotel: HotelOption) => void;
}) {
  const [rates, setRates] = useState<HotelRate[] | null>(hotel.rates.length ? hotel.rates : null),
    [error, setError] = useState('');
  useEffect(() => {
    if (hotel.rates.length) return;
    const c = new AbortController();
    if (!hotel.propertyToken) {
      setError('Room rates must be checked on the provider’s website.');
      return;
    }
    travelRequest<{ rates: HotelRate[] }>('hotel', query, hotel.propertyToken, c.signal)
      .then((data) => setRates(data.rates))
      .catch((e) => {
        if (!c.signal.aborted) setError(e instanceof Error ? e.message : 'Room rates unavailable.');
      });
    return () => c.abort();
  }, [query, hotel.propertyToken, hotel.rates]);
  return (
    <Modal title={hotel.name} onClose={onClose} wide>
      <p className="muted">
        Rates for one room and {hotel.occupancy} adults, {query.checkIn} to {query.checkOut}.{' '}
        {query.rooms > 1
          ? `Confirm all ${query.rooms} rooms with the provider.`
          : 'Final price and availability are confirmed at checkout.'}
      </p>
      {!rates && !error && <p role="status">Checking room rates and cancellation terms…</p>}
      {error && (
        <p role="alert" className="search-message">
          {error}
        </p>
      )}
      {rates?.map((r, i) => {
        const conflict =
          (query.preferences.freeCancellation && !r.freeCancellation) ||
          (!!query.preferences.hotelNightlyMax &&
            (r.nightly === null || r.nightly > query.preferences.hotelNightlyMax));
        const enough = r.guests !== null && r.guests >= hotel.occupancy;
        return (
          <div className="booking-rate" key={`${r.provider}-${i}`}>
            <div>
              <h3>{r.provider}</h3>
              <p>
                {r.freeCancellation
                  ? `Free cancellation${r.cancellationUntil ? ` until ${r.cancellationUntil}` : ''}`
                  : 'Cancellation terms not supplied'}
                <br />
                {r.guests !== null ? `${r.guests} guests` : 'Occupancy not supplied'} ·{' '}
                {r.taxesIncluded ? 'Includes listed taxes and fees' : 'Tax inclusion not confirmed'}
              </p>
              {(conflict || !enough) && (
                <p className="rate-caution">
                  {conflict ? 'Does not confirm every preference. ' : ''}
                  {!enough ? 'Room occupancy needs confirmation.' : ''}
                </p>
              )}
            </div>
            <div>
              <strong>
                {r.nightly === null ? 'Check rate' : `${money(r.nightly, query.currency)} / night`}
              </strong>
              <small>
                {r.total !== null ? `${money(r.total, query.currency)} for the stay` : ''}
              </small>
              <External className="button primary" href={r.url}>
                Continue to provider
              </External>
              <button
                className="text-link"
                onClick={() => {
                  onSelect({
                    ...hotel,
                    nightly: r.nightly,
                    total: r.total,
                    taxesIncluded: r.taxesIncluded,
                    cancellation: r.freeCancellation && enough ? 'free' : 'unknown',
                    url: r.url,
                    rates: rates || [],
                  });
                  onClose();
                }}
              >
                Save this rate
              </button>
            </div>
          </div>
        );
      })}
      {rates && !rates.length && (
        <p className="search-message">
          No detailed room rates were returned. Check availability with the provider.
        </p>
      )}
      {hotel.url && (
        <External className="button secondary" href={hotel.url}>
          View hotel website
        </External>
      )}
    </Modal>
  );
}
