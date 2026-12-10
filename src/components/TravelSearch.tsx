import { useEffect, useId, useRef, useState } from 'react';
import {
  BedDouble,
  Bookmark,
  Check,
  ChevronDown,
  Plane,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import airports from '../data/airports.json';
import { guides, destinations } from '../data/destinations';
import type { Preferences } from '../lib/model';
import { addDays, today, money, prettyDate } from '../lib/dates';
import {
  searchRequestSchema,
  type SearchRequest,
  type FlightOption,
  type HotelOption,
  type SearchResponse,
  type SearchSection,
  type Match,
} from '../lib/search-model';
import {
  clockLabel,
  localTime,
  rankFlights,
  rankHotels,
  rememberChoice,
} from '../lib/recommendations';
import { parseQuickEntry, resolveAirport } from '../lib/quick-entry';
import { providerSearchLinks, searchStatus, travelRequest } from '../lib/search-client';
import { mapsLink } from '../lib/links';
import { External, Field, Modal } from './UI';
import { SearchPreferences } from './SearchPreferences';
import { FlightBooking, HotelRates } from './BookingDetails';

export interface FlightSelection {
  outbound: FlightOption;
  inbound: FlightOption;
}
interface Props {
  preferences: Preferences;
  onPreferences: (p: Preferences) => void;
  onSave: (q: SearchRequest, flight?: FlightSelection, hotel?: HotelOption) => void;
  seed?: SearchRequest;
  onCalendar: () => void;
}
export function defaultQuery(p: Preferences): SearchRequest {
  return {
    mode: 'both',
    origin: p.origin || 'SFO',
    destinationAirport: '',
    destination: '',
    area: '',
    start: addDays(today(), 30),
    end: addDays(today(), 35),
    checkIn: addDays(today(), 30),
    checkOut: addDays(today(), 35),
    adults: 2,
    rooms: 1,
    currency: p.currency,
    preferences: { ...p.search },
  };
}
function AirportInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (code: string, city?: string) => void;
}) {
  const id = useId(),
    [text, setText] = useState(value),
    [open, setOpen] = useState(false),
    [index, setIndex] = useState(0);
  useEffect(() => setText(value), [value]);
  const query = text.toLowerCase(),
    matches = airports
      .filter(
        (a) =>
          a.code.toLowerCase() === query ||
          `${a.code} ${a.city} ${a.name}`.toLowerCase().includes(query),
      )
      .sort(
        (a, b) => Number(b.code.toLowerCase() === query) - Number(a.code.toLowerCase() === query),
      )
      .slice(0, 8);
  const selected = airports.find((a) => a.code === value);
  const choose = (a: (typeof airports)[number]) => {
    onChange(a.code, a.city);
    setText(a.code);
    setOpen(false);
  };
  return (
    <div className="airport-input">
      <label className="field">
        <span>{label}</span>
        <input
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={id}
          aria-activedescendant={open && matches[index] ? `${id}-${index}` : undefined}
          autoComplete="off"
          placeholder="City or airport"
          value={text}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onChange={(e) => {
            setText(e.target.value);
            onChange(e.target.value.toUpperCase());
            setOpen(true);
            setIndex(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setOpen(true);
              setIndex((i) => Math.min(i + 1, matches.length - 1));
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              setIndex((i) => Math.max(0, i - 1));
            }
            if (e.key === 'Escape') setOpen(false);
            if (e.key === 'Enter' && open && matches[index]) {
              e.preventDefault();
              choose(matches[index]);
            }
          }}
        />
      </label>
      {selected && (
        <span className="airport-caption">
          {selected.city} · {selected.name}
        </span>
      )}
      {open && matches.length > 0 && (
        <div className="airport-options" role="listbox" id={id}>
          {matches.map((a, i) => (
            <button
              type="button"
              key={a.code}
              id={`${id}-${i}`}
              role="option"
              aria-label={`${a.code} ${a.city} ${a.name}`}
              aria-selected={i === index}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(a)}
            >
              <strong>{a.code}</strong>
              <span>
                {a.city}
                <small>{a.name}</small>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
function RouteLine({ flight }: { flight: FlightOption }) {
  const first = flight.segments[0],
    last = flight.segments.at(-1)!;
  const dateDifference = Math.round(
    (Date.parse(last.arrival.slice(0, 10)) - Date.parse(first.departure.slice(0, 10))) / 86400000,
  );
  return (
    <div className="flight-route">
      <div>
        <strong>{clockLabel(localTime(first.departure))}</strong>
        <span>
          {first.departureAirport} · {prettyDate(first.departure.slice(0, 10))}
        </span>
      </div>
      <div className="flight-duration">
        <span>
          {Math.floor(flight.duration / 60)}h {flight.duration % 60}m
        </span>
        <i />
        <span>
          {flight.stops ? `${flight.stops} stop${flight.stops === 1 ? '' : 's'}` : 'Nonstop'}
        </span>
      </div>
      <div>
        <strong>
          {clockLabel(localTime(last.arrival))}
          {dateDifference !== 0 && (
            <sup>
              {dateDifference > 0 ? '+' : ''}
              {dateDifference}d
            </sup>
          )}
        </strong>
        <span>
          {last.arrivalAirport} · {prettyDate(last.arrival.slice(0, 10))}
        </span>
      </div>
    </div>
  );
}
function FlightCard({
  match,
  onChoose,
  selected,
  index,
  query,
}: {
  match: Match<FlightOption>;
  onChoose: () => void;
  selected: boolean;
  index: number;
  query: SearchRequest;
}) {
  const f = match.item;
  return (
    <article className={`result-card flight-result ${selected ? 'chosen' : ''}`}>
      <div className="result-main">
        <div className="result-title">
          <span className="carrier-icon">
            <Plane size={19} />
          </span>
          <strong>{[...new Set(f.segments.map((s) => s.airline))].join(' + ')}</strong>
          {index === 0 && !match.conflicts.length && (
            <span className="recommend-label">Recommended</span>
          )}
        </div>
        <RouteLine flight={f} />
        <div className="match-reasons">
          {match.reasons.slice(0, 3).map((r) => (
            <span key={r}>
              <Check size={13} />
              {r}
            </span>
          ))}
          {match.conflicts.map((r) => (
            <span className="mismatch" key={r}>
              {r}
            </span>
          ))}
        </div>
        <details className="flight-details">
          <summary>Flight details</summary>
          {f.segments.map((s, i) => (
            <div key={i}>
              <strong>
                {s.airline} {s.flightNumber}
              </strong>
              <span>
                {s.departureAirport} {s.departure} — {s.arrivalAirport} {s.arrival} · {s.cabin}
              </span>
            </div>
          ))}
          <p>
            All times are local. Baggage and fare conditions must be confirmed with the booking
            provider.
          </p>
        </details>
      </div>
      <div className="result-action">
        <strong>{f.price === null ? 'Check price' : money(f.price, query.currency)}</strong>
        <span>Round-trip quote</span>
        <small>
          {query.adults} adult{query.adults === 1 ? '' : 's'} searched · confirm fare basis
        </small>
        <button
          type="button"
          className={`button ${selected ? 'secondary' : 'primary'}`}
          onClick={onChoose}
          disabled={f.direction === 'outbound' && !f.departureToken}
        >
          {selected ? 'Selected' : f.direction === 'outbound' ? 'Choose outbound' : 'Choose return'}
        </button>
      </div>
    </article>
  );
}
function HotelCard({
  match,
  onChoose,
  onRates,
  selected,
  index,
  query,
}: {
  match: Match<HotelOption>;
  onChoose: () => void;
  onRates: () => void;
  selected: boolean;
  index: number;
  query: SearchRequest;
}) {
  const h = match.item;
  return (
    <article className={`result-card hotel-result ${selected ? 'chosen' : ''}`}>
      <div className="hotel-photo">
        {h.image ? (
          <img src={h.image} alt={h.name} loading="lazy" referrerPolicy="no-referrer" />
        ) : (
          <BedDouble size={34} />
        )}
      </div>
      <div className="result-main">
        <div className="result-title">
          <h3>{h.name}</h3>
          {index === 0 && !match.conflicts.length && (
            <span className="recommend-label">Recommended</span>
          )}
        </div>
        <p className="hotel-meta">
          {h.stars ? `${h.stars}-star hotel` : 'Hotel'}
          {h.rating !== null && (
            <>
              {' '}
              · <strong>{h.rating}/5</strong> ({h.reviews.toLocaleString()} reviews)
            </>
          )}
        </p>
        <p className="hotel-description">{h.address || h.description}</p>
        <External
          href={mapsLink(
            h.lat !== null && h.lon !== null
              ? `${h.lat},${h.lon}`
              : `${h.name} ${query.destination}`,
          )}
        >
          View location
        </External>
        <div className="match-reasons">
          {match.reasons.slice(0, 3).map((r) => (
            <span key={r}>
              <Check size={13} />
              {r}
            </span>
          ))}
          {match.conflicts.map((r) => (
            <span className="mismatch" key={r}>
              {r}
            </span>
          ))}
        </div>
        <details className="flight-details">
          <summary>Amenities and nearby places</summary>
          <p>{h.amenities.join(' · ') || 'Amenities not supplied.'}</p>
          {h.nearby.length > 0 && <p>Nearby: {h.nearby.join(' · ')}</p>}
          <p>
            Area searches are approximate. Check the map and room-specific cancellation terms before
            booking.
          </p>
        </details>
      </div>
      <div className="result-action">
        <strong>{h.nightly === null ? 'Check rate' : money(h.nightly, query.currency)}</strong>
        <span>per night · 1 room</span>
        <small>
          {h.total !== null
            ? `${money(h.total, query.currency)} for the stay`
            : 'Stay total not supplied'}
          <br />
          {h.taxesIncluded ? 'Includes listed taxes and fees' : 'Tax inclusion not confirmed'}
          <br />
          {h.occupancy} adult{h.occupancy === 1 ? '' : 's'} in this room
        </small>
        <button
          type="button"
          className={`button ${selected ? 'secondary' : 'primary'}`}
          onClick={onChoose}
        >
          {selected ? 'Saved to shortlist' : 'Shortlist hotel'}
        </button>
        <button type="button" className="text-link" onClick={onRates}>
          View room rates
        </button>
      </div>
    </article>
  );
}
function SectionStatus({ data }: { data: SearchSection<unknown> }) {
  return (
    <>
      <p className="results-source">
        {data.source}
        {data.fetchedAt && (
          <>
            {' '}
            · Checked{' '}
            {new Date(data.fetchedAt).toLocaleTimeString([], {
              hour: 'numeric',
              minute: '2-digit',
            })}
          </>
        )}
      </p>
      {data.message && (
        <div className="search-message" role="status">
          {data.message}
        </div>
      )}
    </>
  );
}

export function TravelSearch({ preferences, onPreferences, onSave, seed, onCalendar }: Props) {
  const [q, setQ] = useState<SearchRequest>(() => seed || defaultQuery(preferences));
  const [submitted, setSubmitted] = useState<SearchRequest | null>(null),
    [results, setResults] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false),
    [error, setError] = useState(''),
    [configured, setConfigured] = useState<boolean | null>(null);
  const [remember, setRemember] = useState(false),
    [quick, setQuick] = useState(''),
    [quickStatus, setQuickStatus] = useState('');
  const [outbound, setOutbound] = useState<FlightOption | null>(null),
    [inbound, setInbound] = useState<FlightOption | null>(null),
    [hotel, setHotel] = useState<HotelOption | null>(null);
  const [returns, setReturns] = useState<SearchSection<FlightOption> | null>(null),
    [returnOpen, setReturnOpen] = useState(false),
    [returnLoading, setReturnLoading] = useState(false),
    [returnError, setReturnError] = useState('');
  const [bookingOpen, setBookingOpen] = useState(false),
    [rateHotel, setRateHotel] = useState<HotelOption | null>(null);
  const [showConflicts, setShowConflicts] = useState(false),
    [activeResults, setActiveResults] = useState<'flights' | 'hotels'>('flights');
  const abort = useRef<AbortController | null>(null),
    returnAbort = useRef<AbortController | null>(null),
    resultHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    searchStatus(controller.signal)
      .then(setConfigured)
      .catch(() => setConfigured(false));
    return () => {
      controller.abort();
      abort.current?.abort();
      returnAbort.current?.abort();
    };
  }, []);
  useEffect(() => {
    if (seed) {
      abort.current?.abort();
      returnAbort.current?.abort();
      setQ(seed);
      setResults(null);
      setSubmitted(null);
      setOutbound(null);
      setInbound(null);
      setHotel(null);
      setLoading(false);
    }
  }, [seed]);
  const set = <K extends keyof SearchRequest>(key: K, value: SearchRequest[K]) =>
    setQ((old) => ({ ...old, [key]: value }));
  const guide =
    guides[
      destinations.find(
        (d) =>
          d.airport === q.destinationAirport ||
          d.name.toLowerCase() === q.destination.toLowerCase(),
      )?.id || ''
    ];
  const learned = preferences.learnFromChoices ? preferences.choices : [];
  const rankedFlights =
    results?.flights && submitted
      ? rankFlights(results.flights.items, submitted.preferences, learned)
      : [];
  const rankedHotels =
    results?.hotels && submitted
      ? rankHotels(results.hotels.items, submitted.preferences, learned)
      : [];
  const flightMatches = rankedFlights.filter((m) => !m.conflicts.length),
    hotelMatches = rankedHotels.filter((m) => !m.conflicts.length);
  const links = providerSearchLinks(submitted || q);
  async function search(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setQuickStatus('');
    const candidate = {
      ...q,
      destination: q.destination || resolveAirport(q.destinationAirport)?.city || '',
      origin:
        resolveAirport(q.origin)?.code || (q.mode === 'hotels' ? '' : q.origin.trim().toUpperCase()),
      destinationAirport:
        resolveAirport(q.destinationAirport)?.code ||
        (q.mode === 'hotels' ? '' : q.destinationAirport.trim().toUpperCase()),
      ...(q.mode === 'hotels'
        ? {
            start: q.checkIn,
            end: q.checkOut,
          }
        : q.mode === 'flights'
          ? { checkIn: q.start, checkOut: q.end }
          : {}),
    };
    const valid = searchRequestSchema.safeParse(candidate);
    if (!valid.success) {
      setError(valid.error.issues[0].message);
      return;
    }
    if (
      (q.mode !== 'hotels' && q.start < today()) ||
      (q.mode !== 'flights' && q.checkIn < today())
    ) {
      setError('Choose travel dates today or later.');
      return;
    }
    const query = valid.data;
    setQ(query);
    setSubmitted(query);
    setResults(null);
    setOutbound(null);
    setInbound(null);
    setHotel(null);
    setReturns(null);
    setShowConflicts(false);
    setActiveResults(query.mode === 'hotels' ? 'hotels' : 'flights');
    if (remember)
      onPreferences({
        ...preferences,
        origin: query.origin || preferences.origin,
        currency: query.currency,
        search: query.preferences,
      });
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setLoading(true);
    try {
      const data = await travelRequest<SearchResponse>('search', query, '', controller.signal);
      if (!controller.signal.aborted) {
        setResults(data);
        setConfigured(true);
        requestAnimationFrame(() => resultHeading.current?.focus());
      }
    } catch (e) {
      if (!controller.signal.aborted)
        setError(e instanceof Error ? e.message : 'Search could not be completed.');
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }
  async function chooseOutbound(f: FlightOption) {
    if (!submitted) return;
    setOutbound(f);
    setInbound(null);
    setReturns(null);
    setReturnOpen(true);
    setReturnLoading(true);
    setReturnError('');
    returnAbort.current?.abort();
    const controller = new AbortController();
    returnAbort.current = controller;
    try {
      const data = await travelRequest<SearchResponse>(
        'return',
        submitted,
        f.departureToken,
        controller.signal,
      );
      if (!controller.signal.aborted) setReturns(data.flights || null);
    } catch (e) {
      if (!controller.signal.aborted)
        setReturnError(e instanceof Error ? e.message : 'Return flights unavailable.');
    } finally {
      if (!controller.signal.aborted) setReturnLoading(false);
    }
  }
  function chooseReturn(f: FlightOption) {
    setInbound(f);
    setReturnOpen(false);
    if (preferences.learnFromChoices && outbound)
      onPreferences({
        ...preferences,
        choices: rememberChoice(
          preferences.choices,
          'flight',
          outbound.segments[0].airline,
          `${submitted?.start}:${outbound.id}:${f.id}`,
        ),
      });
  }
  function chooseHotel(h: HotelOption) {
    setHotel(h);
    setResults((current) =>
      current?.hotels
        ? {
            ...current,
            hotels: {
              ...current.hotels,
              items: current.hotels.items.map((old) => (old.id === h.id ? h : old)),
            },
          }
        : current,
    );
    if (preferences.learnFromChoices)
      onPreferences({
        ...preferences,
        choices: rememberChoice(
          preferences.choices,
          'hotel',
          h.name,
          `${submitted?.checkIn}:${h.id}`,
        ),
      });
  }
  const selectedCount = Number(!!inbound) + Number(!!hotel);
  const hasChanges = submitted && JSON.stringify(q) !== JSON.stringify(submitted);
  return (
    <div className="search-page">
      <div className="search-heading">
        <h1>Where would you like to go?</h1>
        <p>Flights and hotels, with your preferences already considered.</p>
      </div>
      <form className="travel-search" onSubmit={search} noValidate>
        <div className="search-mode" role="group" aria-label="Search for">
          {(
            [
              { id: 'both', label: 'Flights + hotels', icon: Plane },
              { id: 'flights', label: 'Flights', icon: Plane },
              { id: 'hotels', label: 'Hotels', icon: BedDouble },
            ] as const
          ).map((m) => (
            <button
              type="button"
              key={m.id}
              aria-pressed={q.mode === m.id}
              className={q.mode === m.id ? 'active' : ''}
              onClick={() => set('mode', m.id)}
            >
              <m.icon size={18} />
              {m.label}
            </button>
          ))}
        </div>
        <div className="search-form-grid">
          {q.mode !== 'hotels' && (
            <AirportInput label="From" value={q.origin} onChange={(code) => set('origin', code)} />
          )}
          {q.mode !== 'hotels' ? (
            <AirportInput
              label="To"
              value={q.destinationAirport}
              onChange={(code, city) =>
                setQ((old) => ({
                  ...old,
                  destinationAirport: code,
                  ...(city || resolveAirport(code)?.city
                    ? {
                        destination: city || resolveAirport(code)!.city,
                        ...(old.destinationAirport !== code ? { area: '' } : {}),
                      }
                    : {}),
                }))
              }
            />
          ) : (
            <Field label="Destination">
              <input
                placeholder="City"
                required
                value={q.destination}
                maxLength={180}
                onChange={(e) => set('destination', e.target.value)}
              />
            </Field>
          )}
          <Field label={q.mode === 'hotels' ? 'Check-in' : 'Departure'}>
            <input
              type="date"
              required
              min={today()}
              value={q.mode === 'hotels' ? q.checkIn : q.start}
              onChange={(e) =>
                setQ((old) =>
                  q.mode === 'hotels'
                    ? { ...old, checkIn: e.target.value, start: e.target.value }
                    : {
                        ...old,
                        start: e.target.value,
                        ...(old.checkIn === old.start ? { checkIn: e.target.value } : {}),
                      },
                )
              }
            />
          </Field>
          <Field label={q.mode === 'hotels' ? 'Check-out' : 'Return'}>
            <input
              type="date"
              required
              min={q.mode === 'hotels' ? (q.checkIn ? addDays(q.checkIn, 1) : today()) : q.start}
              value={q.mode === 'hotels' ? q.checkOut : q.end}
              onChange={(e) =>
                setQ((old) =>
                  q.mode === 'hotels'
                    ? { ...old, checkOut: e.target.value, end: e.target.value }
                    : {
                        ...old,
                        end: e.target.value,
                        ...(old.checkOut === old.end ? { checkOut: e.target.value } : {}),
                      },
                )
              }
            />
          </Field>
          <Field label="Adults">
            <select value={q.adults} onChange={(e) => set('adults', Number(e.target.value))}>
              {Array.from({ length: 9 }, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  {i + 1} adult{i ? 's' : ''}
                </option>
              ))}
            </select>
          </Field>
          <button className="button primary search-submit" type="submit" disabled={loading}>
            <Search size={18} />
            {loading ? 'Searching…' : 'Search'}
          </button>
        </div>
        {q.mode !== 'flights' && (
          <div className="hotel-search-row">
            <Field label="Neighborhood or area" hint="Optional">
              <input
                list="hotel-areas"
                placeholder="e.g. Shinjuku"
                maxLength={180}
                value={q.area}
                onChange={(e) => set('area', e.target.value)}
              />
              <datalist id="hotel-areas">
                {guide?.neighborhoods.map((n) => (
                  <option key={n.name} value={n.name} />
                ))}
              </datalist>
            </Field>
            <Field label="Rooms">
              <select value={q.rooms} onChange={(e) => set('rooms', Number(e.target.value))}>
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n} room{n === 1 ? '' : 's'}
                  </option>
                ))}
              </select>
            </Field>
            {q.mode === 'both' && (
              <details className="hotel-date-detail">
                <summary>
                  Hotel dates <ChevronDown size={14} />
                </summary>
                <div className="form-grid">
                  <Field label="Hotel check-in">
                    <input
                      type="date"
                      min={today()}
                      required
                      value={q.checkIn}
                      onChange={(e) => set('checkIn', e.target.value)}
                    />
                  </Field>
                  <Field label="Hotel check-out">
                    <input
                      type="date"
                      min={q.checkIn ? addDays(q.checkIn, 1) : today()}
                      required
                      value={q.checkOut}
                      onChange={(e) => set('checkOut', e.target.value)}
                    />
                  </Field>
                </div>
                <small>Adjust check-in for overnight flights.</small>
              </details>
            )}
          </div>
        )}
        <div className="quick-preferences">
          <span>
            <SlidersHorizontal size={16} />
            Preferences
          </span>
          {q.mode !== 'hotels' && (
            <>
              <button
                type="button"
                aria-pressed={
                  q.preferences.departAfter === '08:00' &&
                  q.preferences.returnDepartAfter === '08:00'
                }
                className={
                  q.preferences.departAfter === '08:00' &&
                  q.preferences.returnDepartAfter === '08:00'
                    ? 'active'
                    : ''
                }
                onClick={() => {
                  const value =
                    q.preferences.departAfter === '08:00' &&
                    q.preferences.returnDepartAfter === '08:00'
                      ? ''
                      : '08:00';
                  set('preferences', {
                    ...q.preferences,
                    departAfter: value,
                    returnDepartAfter: value,
                  });
                }}
              >
                Depart after 8 AM
              </button>
              <button
                type="button"
                aria-pressed={
                  q.preferences.arriveBefore === '21:00' &&
                  q.preferences.returnArriveBefore === '21:00'
                }
                className={
                  q.preferences.arriveBefore === '21:00' &&
                  q.preferences.returnArriveBefore === '21:00'
                    ? 'active'
                    : ''
                }
                onClick={() => {
                  const value =
                    q.preferences.arriveBefore === '21:00' &&
                    q.preferences.returnArriveBefore === '21:00'
                      ? ''
                      : '21:00';
                  set('preferences', {
                    ...q.preferences,
                    arriveBefore: value,
                    returnArriveBefore: value,
                  });
                }}
              >
                Arrive by 9 PM
              </button>
              <button
                type="button"
                aria-pressed={q.preferences.maxStops === '0'}
                className={q.preferences.maxStops === '0' ? 'active' : ''}
                onClick={() =>
                  set('preferences', {
                    ...q.preferences,
                    maxStops: q.preferences.maxStops === '0' ? 'any' : '0',
                  })
                }
              >
                Nonstop
              </button>
            </>
          )}
          {q.mode !== 'flights' && (
            <button
              type="button"
              aria-pressed={q.preferences.freeCancellation}
              className={q.preferences.freeCancellation ? 'active' : ''}
              onClick={() =>
                set('preferences', {
                  ...q.preferences,
                  freeCancellation: !q.preferences.freeCancellation,
                })
              }
            >
              Free cancellation
            </button>
          )}
        </div>
        {q.mode !== 'hotels' && (
          <p className="quick-preference-note">
            Quick time preferences apply to both flights. Customize each direction below.
          </p>
        )}
        <details className="more-preferences">
          <summary>
            All flight and hotel preferences <ChevronDown size={16} />
          </summary>
          <SearchPreferences
            value={q.preferences}
            onChange={(p) => set('preferences', p)}
            mode={q.mode}
          />
          {q.mode === 'both' && (
            <Field label="Hotel city">
              <input
                required
                maxLength={180}
                placeholder="e.g. Tokyo"
                value={q.destination}
                onChange={(e) => set('destination', e.target.value)}
              />
            </Field>
          )}
          <div className="memory-controls">
            <label>
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              Use these preferences on future searches
            </label>
            <label>
              <input
                type="checkbox"
                checked={preferences.learnFromChoices}
                onChange={(e) =>
                  onPreferences({ ...preferences, learnFromChoices: e.target.checked })
                }
              />
              Improve ranking from my saved choices on this device
            </label>
            <small>
              Saved choices add a small preference boost. They never change your time, price, or
              amenity limits.
            </small>
          </div>
        </details>
        <div className="search-submit-row">
          <div className="search-utilities">
            <Field label="Currency">
              <select
                value={q.currency}
                onChange={(e) => set('currency', e.target.value as SearchRequest['currency'])}
              >
                {['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'MXN'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <button className="text-link" type="button" onClick={onCalendar}>
              Find dates in my calendar
            </button>
          </div>
        </div>
        {error && (
          <div className="search-message error" role="alert">
            {error}
          </div>
        )}
      </form>
      <details className="quick-entry">
        <summary>Fill the form from a short description</summary>
        <p>Use airport codes and YYYY-MM-DD dates. Review the filled fields before searching.</p>
        <textarea
          aria-label="Trip description"
          rows={2}
          maxLength={1000}
          value={quick}
          onChange={(e) => setQuick(e.target.value)}
          placeholder={`2 adults, SFO to Tokyo, ${addDays(today(), 30)} to ${addDays(today(), 35)}, stay in Shinjuku, depart after 8am, arrive before 9pm`}
        />
        <button
          type="button"
          className="button secondary"
          onClick={() => {
            const parsed = parseQuickEntry(quick, q);
            setQ(parsed.value);
            setQuickStatus(
              [
                parsed.changes.length
                  ? `Filled: ${parsed.changes.join(' · ')}.`
                  : 'No fields recognized.',
                ...parsed.warnings,
                'Review all fields before searching.',
              ].join(' '),
            );
          }}
        >
          Fill fields
        </button>
        {quickStatus && <p role="status">{quickStatus}</p>}
      </details>
      {!submitted && !loading && (
        <div className="search-bottom">
          <div>
            <h2>Saved preferences</h2>
            <p>
              Set your flight times, usual hotel standard, and budget. Reuse them on your next
              search.
            </p>
          </div>
          <div>
            <h2>Trip planning</h2>
            <p>Save a shortlist, then organize your itinerary, packing, and budget in My trips.</p>
          </div>
        </div>
      )}
      {configured === false && !loading && (
        <p className="connection-note">
          Live prices are awaiting the site’s provider connection. You can prepare a search and open
          the providers below.
        </p>
      )}
      {loading && (
        <div className="search-loading" role="status">
          <span className="loading-spinner" />
          <h2>Searching your dates</h2>
          <p>
            Checking {q.mode === 'both' ? 'flights and hotels' : q.mode} against your preferences.
            This can take up to a minute.
          </p>
          <button
            className="text-link"
            onClick={() => {
              abort.current?.abort();
              setLoading(false);
              setError('Search cancelled.');
            }}
          >
            Cancel search
          </button>
        </div>
      )}
      {submitted && !loading && (
        <section className="search-results" aria-label="Search results">
          <div className="results-heading">
            <div>
              <h2 ref={resultHeading} tabIndex={-1}>
                {submitted.destination}
              </h2>
              <p>
                {prettyDate(submitted.start)} – {prettyDate(submitted.end)} · {submitted.adults}{' '}
                adults{submitted.area ? ` · ${submitted.area}` : ''}
              </p>
            </div>
            <button
              className="button secondary"
              onClick={() =>
                onSave(
                  submitted,
                  inbound && outbound ? { outbound, inbound } : undefined,
                  hotel || undefined,
                )
              }
            >
              <Bookmark size={16} />
              {selectedCount ? 'Save shortlist as a trip' : 'Save trip details'}
            </button>
          </div>
          {hasChanges && (
            <p className="search-message">
              Search fields have changed. Search again to update the results below.
            </p>
          )}
          {selectedCount > 0 && (
            <div className="selection-summary">
              <Check size={17} />
              {inbound && outbound && (
                <span>
                  Flight: {outbound.segments[0].airline} ·{' '}
                  {clockLabel(localTime(outbound.segments[0].departure))} outbound /{' '}
                  {clockLabel(localTime(inbound.segments[0].departure))} return
                </span>
              )}
              {hotel && <span>Hotel: {hotel.name}</span>}
              {inbound && outbound && (
                <button className="text-link" onClick={() => setBookingOpen(true)}>
                  Check flight booking options
                </button>
              )}
            </div>
          )}
          {results && (
            <>
              <div className="results-toolbar">
                <div className="result-tabs">
                  {results.flights && (
                    <button
                      className={activeResults === 'flights' ? 'active' : ''}
                      onClick={() => setActiveResults('flights')}
                    >
                      Flights <span>{flightMatches.length}</span>
                    </button>
                  )}
                  {results.hotels && (
                    <button
                      className={activeResults === 'hotels' ? 'active' : ''}
                      onClick={() => setActiveResults('hotels')}
                    >
                      Hotels <span>{hotelMatches.length}</span>
                    </button>
                  )}
                </div>
                <label>
                  <input
                    type="checkbox"
                    checked={showConflicts}
                    onChange={(e) => setShowConflicts(e.target.checked)}
                  />
                  Show options needing a compromise
                </label>
              </div>
              {activeResults === 'flights' && results.flights && (
                <>
                  <SectionStatus data={results.flights} />
                  <p className="result-context">
                    Choose an outbound flight, then a return. Prices are search quotes and must be
                    confirmed before purchase.
                  </p>
                  {!flightMatches.length && rankedFlights.length > 0 && (
                    <div className="search-message">
                      No flights match every requirement. Widen a filter, or show options needing a
                      compromise.
                    </div>
                  )}
                  {(showConflicts ? rankedFlights : flightMatches).map((m, i) => (
                    <FlightCard
                      key={m.item.id}
                      match={m}
                      index={i}
                      query={submitted}
                      selected={outbound?.id === m.item.id}
                      onChoose={() => chooseOutbound(m.item)}
                    />
                  ))}
                </>
              )}
              {activeResults === 'hotels' && results.hotels && (
                <>
                  <SectionStatus data={results.hotels} />
                  <p className="result-context">
                    {prettyDate(submitted.checkIn)} – {prettyDate(submitted.checkOut)} · Rates for
                    one room with {Math.ceil(submitted.adults / submitted.rooms)} adults.
                    {submitted.rooms > 1
                      ? ` You requested ${submitted.rooms} rooms. Confirm availability and the full group total with the provider.`
                      : ''}
                    {submitted.area
                      ? ` Area search: ${submitted.area}; check the property’s map location.`
                      : ''}
                  </p>
                  {!hotelMatches.length && rankedHotels.length > 0 && (
                    <div className="search-message">
                      No hotel confirms every requirement in the returned data. Check options
                      needing a compromise, or adjust your preferences.
                    </div>
                  )}
                  {(showConflicts ? rankedHotels : hotelMatches).map((m, i) => (
                    <HotelCard
                      key={m.item.id}
                      match={m}
                      index={i}
                      query={submitted}
                      selected={hotel?.id === m.item.id}
                      onChoose={() => chooseHotel(m.item)}
                      onRates={() => setRateHotel(m.item)}
                    />
                  ))}
                </>
              )}
            </>
          )}
          <div className="provider-fallback">
            <div>
              <strong>Continue with a travel provider</strong>
              <p>
                Dates and travelers are included. Recheck time filters and room conditions on the
                provider’s site.
              </p>
            </div>
            <div>
              {submitted.mode !== 'hotels' && (
                <External className="button secondary" href={links.flights}>
                  Google Flights
                </External>
              )}
              {submitted.mode !== 'flights' && (
                <External className="button secondary" href={links.hotels}>
                  Booking.com
                </External>
              )}
            </div>
          </div>
        </section>
      )}
      {returnOpen && outbound && submitted && (
        <Modal
          title="Choose your return flight"
          wide
          onClose={() => {
            returnAbort.current?.abort();
            setReturnLoading(false);
            setReturnOpen(false);
          }}
        >
          <div className="selected-outbound">
            <span>Selected outbound</span>
            <RouteLine flight={outbound} />
          </div>
          {returnLoading && (
            <p className="inline" role="status">
              <span className="loading-spinner" />
              Finding return flights…
            </p>
          )}
          {returnError && (
            <p className="search-message error" role="alert">
              {returnError}
            </p>
          )}
          {returns && (
            <>
              <SectionStatus data={returns} />
              {rankFlights(returns.items, submitted.preferences, learned)
                .filter((m) => showConflicts || !m.conflicts.length)
                .map((m, i) => (
                  <FlightCard
                    key={m.item.id}
                    query={submitted}
                    match={m}
                    index={i}
                    selected={inbound?.id === m.item.id}
                    onChoose={() => chooseReturn(m.item)}
                  />
                ))}
              {returns.items.length > 0 &&
                rankFlights(returns.items, submitted.preferences).every(
                  (m) => m.conflicts.length > 0,
                ) && (
                  <p>
                    No return flights meet all your time limits. Close this window and change the
                    return preferences.
                  </p>
                )}
            </>
          )}
          <p className="small muted">
            The return result supplies the round-trip quote. Baggage, passenger pricing, and
            availability are confirmed at checkout.
          </p>
        </Modal>
      )}
      {bookingOpen && inbound && outbound && submitted && (
        <FlightBooking
          query={submitted}
          flight={{ outbound, inbound }}
          onClose={() => setBookingOpen(false)}
        />
      )}
      {rateHotel && submitted && (
        <HotelRates
          query={submitted}
          hotel={rateHotel}
          onClose={() => setRateHotel(null)}
          onSelect={chooseHotel}
        />
      )}
      <footer className="search-footer">
        <span>Saved on this device. No account required.</span>
        <External href="https://github.com/Jameslovecs/awaywell">About Awaywell</External>
      </footer>
    </div>
  );
}
