import { useState } from 'react';
import { Check, MapPin, Search, CalendarDays, SlidersHorizontal, LoaderCircle } from 'lucide-react';
import { destinations, imagePath, interests } from '../data/destinations';
import { newTrip } from '../lib/planner';
import { addDays, daysBetween, today } from '../lib/dates';
import { tripSchema, type Destination, type Preferences, type Trip } from '../lib/model';
import { Field, Modal } from './UI';
export function TripForm({
  preferences,
  onSave,
  onClose,
  initialDestination,
  dates,
  existing,
}: {
  preferences: Preferences;
  onSave: (trip: Trip) => void;
  onClose: () => void;
  initialDestination?: Destination;
  dates?: { start: string; end: string };
  existing?: Trip;
}) {
  const [step, setStep] = useState(existing ? 1 : 0);
  const [destination, setDestination] = useState(
    existing?.destination || initialDestination || destinations[0],
  );
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [origin, setOrigin] = useState(existing?.origin || preferences.origin);
  const [start, setStart] = useState(existing?.start || dates?.start || addDays(today(), 30));
  const [end, setEnd] = useState(existing?.end || dates?.end || addDays(today(), 35));
  const [travelers, setTravelers] = useState(existing?.travelers || 2);
  const [rooms, setRooms] = useState(existing?.rooms || 1);
  const [budget, setBudget] = useState(existing?.budget ?? 2500);
  const [currency, setCurrency] = useState<Trip['currency']>(
    existing?.currency || preferences.currency,
  );
  const [pace, setPace] = useState<Trip['pace']>(existing?.pace || preferences.pace);
  const [selected, setSelected] = useState(existing?.interests || ['Culture', 'Food']);
  const [title, setTitle] = useState(existing?.title || '');
  async function search() {
    if (query.trim().length < 2) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query.trim())}&count=8&language=en&format=json`,
        { signal: AbortSignal.timeout(10000) },
      );
      if (!res.ok) throw new Error();
      const data = await res.json();
      const found = (data.results || []).map(
        (r: {
          id: number;
          name: string;
          country?: string;
          latitude: number;
          longitude: number;
          timezone?: string;
        }) => ({
          id: `custom-${r.id}`,
          name: r.name,
          country: r.country || '',
          airport: '',
          lat: r.latitude,
          lon: r.longitude,
          timezone: r.timezone || 'UTC',
          currency: 'USD',
          image: '',
          tagline: 'A new place. Your kind of adventure.',
        }),
      );
      setResults(found);
      if (!found.length)
        setError('No cities found. Try a nearby city or use a custom destination.');
    } catch {
      setError('City search is unavailable. You can still enter a custom destination.');
    } finally {
      setLoading(false);
    }
  }
  function advance() {
    setError('');
    if (step === 1) {
      if (!origin.trim()) {
        setError('Enter a departure city or airport.');
        return;
      }
      if (end < start || daysBetween(start, end) > 60) {
        setError('Choose a return date within 60 days of departure.');
        return;
      }
      if (start < today() && !existing) {
        setError('Choose today or a future departure date.');
        return;
      }
    }
    setStep(step + 1);
  }
  function save() {
    let t = newTrip(
      {
        destination,
        origin: origin.trim().toUpperCase(),
        start,
        end,
        travelers,
        rooms,
        budget,
        currency,
        pace,
        interests: selected,
        title: title.trim(),
      },
      preferences,
    );
    if (existing) {
      const shift = daysBetween(existing.start, start);
      t = {
        ...existing,
        ...t,
        id: existing.id,
        notes: existing.notes,
        offers: existing.offers,
        expenses: existing.expenses,
        tasks: existing.tasks,
        packing: existing.packing,
        createdAt: existing.createdAt,
        transport: existing.transport,
        airport: existing.airport,
        terminal: existing.terminal,
        departureTime: existing.departureTime,
        demo: existing.demo,
        activities: existing.activities
          .map((a) => ({ ...a, day: addDays(a.day, shift) }))
          .filter((a) => a.day <= end),
      };
    }
    const parsed = tripSchema.safeParse(t);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    onSave(parsed.data);
  }
  return (
    <Modal title={existing ? 'Edit your trip' : 'A good trip starts here.'} onClose={onClose} wide>
      <div className="wizard-steps">
        {['Where to?', 'The details', 'Your travel style'].map((s, i) => (
          <button
            key={s}
            disabled={i > step}
            className={step === i ? 'active' : ''}
            onClick={() => setStep(i)}
          >
            {i < step ? (
              <Check size={16} />
            ) : i === 0 ? (
              <MapPin size={16} />
            ) : i === 1 ? (
              <CalendarDays size={16} />
            ) : (
              <SlidersHorizontal size={16} />
            )}{' '}
            {s}
          </button>
        ))}
      </div>
      {step === 0 && (
        <>
          <p className="muted">Somewhere familiar, or somewhere entirely new.</p>
          <div className="search-row">
            <input
              aria-label="Search any city"
              placeholder="Search any city in the world"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  search();
                }
              }}
            />
            <button className="button secondary" onClick={search} disabled={loading}>
              {loading ? <LoaderCircle className="spin" size={18} /> : <Search size={18} />}Search
            </button>
          </div>
          {query.trim() && (
            <button
              className="text-link small"
              onClick={() => {
                setDestination({
                  id: `custom-${Date.now()}`,
                  name: query.trim(),
                  country: '',
                  airport: '',
                  lat: 0,
                  lon: 0,
                  timezone: '',
                  currency: 'USD',
                  image: '',
                  tagline: 'Make it your own.',
                });
                setStep(1);
              }}
            >
              Use “{query.trim()}” as a custom destination
            </button>
          )}
          <div className="destination-picker">
            {(results.length ? results : destinations).map((d) => (
              <button
                key={d.id}
                className={`destination-option ${destination.id === d.id ? 'selected' : ''}`}
                onClick={() => setDestination(d)}
              >
                {d.image ? (
                  <img src={imagePath(d)} alt="" />
                ) : (
                  <span className="city-placeholder">
                    <MapPin />
                  </span>
                )}
                <span>
                  <strong>{d.name}</strong>
                  <small>{d.country}</small>
                </span>
                {destination.id === d.id && (
                  <span className="selected-check">
                    <Check size={16} />
                  </span>
                )}
              </button>
            ))}
          </div>
          <p className="fineprint">
            Worldwide city search: Open-Meteo / GeoNames. Eight cities include researched starter
            guides.
          </p>
        </>
      )}
      {step === 1 && (
        <>
          <div className="destination-summary">
            <MapPin size={22} />
            <div>
              <strong>{destination.name}</strong>
              <span>{destination.country}</span>
            </div>
            <button className="text-link" onClick={() => setStep(0)}>
              Change
            </button>
          </div>
          <div className="form-grid">
            <Field label="Leaving from" hint="A city name or 3-letter airport code">
              <input
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                maxLength={100}
                placeholder="SFO"
              />
            </Field>
            <Field
              label="Destination airport (optional)"
              hint="Use a specific airport for better flight searches"
            >
              <input
                value={destination.airport}
                onChange={(e) =>
                  setDestination({ ...destination, airport: e.target.value.toUpperCase() })
                }
                maxLength={3}
                placeholder="e.g. LIS"
              />
            </Field>
            <Field label="Departure">
              <input
                type="date"
                value={start}
                onChange={(e) => setStart(e.target.value)}
                min={existing ? undefined : today()}
                required
              />
            </Field>
            <Field label="Return">
              <input
                type="date"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                min={start}
                max={addDays(start || today(), 60)}
                required
              />
            </Field>
            <Field label="Adults">
              <input
                type="number"
                min="1"
                max="20"
                value={travelers}
                onChange={(e) => setTravelers(Number(e.target.value))}
              />
            </Field>
            <Field label="Rooms">
              <input
                type="number"
                min="1"
                max="10"
                value={rooms}
                onChange={(e) => setRooms(Number(e.target.value))}
              />
            </Field>
            <Field label="Total trip budget" hint="For everyone, including flights and stays">
              <input
                type="number"
                min="0"
                max="100000000"
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
              />
            </Field>
            <Field label="Planning currency">
              <select
                disabled={
                  !!existing && (existing.offers.length > 0 || existing.expenses.length > 0)
                }
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Trip['currency'])}
              >
                {['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'MXN'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
          </div>
          {existing && (
            <p className="notice">
              Changing dates shifts itinerary items by the same number of days and removes items
              beyond the new return date. Saved quotes and packing quantities stay unchanged; review
              them afterward. Planning currency is locked once quotes or expenses exist, so saved
              amounts cannot be accidentally relabeled.
            </p>
          )}
        </>
      )}
      {step === 2 && (
        <>
          <Field label="Give your trip a name (optional)">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
              placeholder={`${destination.name}, at your pace`}
            />
          </Field>
          <p className="field-label">What makes a good trip for you?</p>
          <div className="chip-group">
            {interests.map((i) => (
              <button
                key={i}
                className={`chip ${selected.includes(i) ? 'active' : ''}`}
                aria-pressed={selected.includes(i)}
                onClick={() =>
                  setSelected(
                    selected.includes(i) ? selected.filter((s) => s !== i) : [...selected, i],
                  )
                }
              >
                {i}
                {selected.includes(i) && <Check size={14} />}
              </button>
            ))}
          </div>
          <p className="field-label">Leave room to…</p>
          <div className="pace-options">
            {(
              [
                {
                  id: 'relaxed',
                  name: 'Take it slow',
                  description: 'One main activity, lots of breathing room.',
                },
                {
                  id: 'balanced',
                  name: 'A little of both',
                  description: 'A couple of plans, a little spontaneity.',
                },
                {
                  id: 'packed',
                  name: 'See more',
                  description: 'Fuller days with three activity slots.',
                },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                className={pace === p.id ? 'selected' : ''}
                onClick={() => setPace(p.id)}
              >
                <strong>{p.name}</strong>
                <span>{p.description}</span>
              </button>
            ))}
          </div>
          <div className="notice">
            Your itinerary is an editable starting point. Nothing is booked automatically.
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="modal-actions">
        {step > 0 ? (
          <button className="button secondary" onClick={() => setStep(step - 1)}>
            Back
          </button>
        ) : (
          <span />
        )}
        {step < 2 ? (
          <button className="button primary" onClick={advance}>
            Continue
          </button>
        ) : (
          <button className="button primary" onClick={save}>
            {existing ? 'Save changes' : 'Create my trip'}
          </button>
        )}
      </div>
    </Modal>
  );
}
