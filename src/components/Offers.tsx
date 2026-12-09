import { useState } from 'react';
import { CurrencyHelper } from './CurrencyHelper';
import { Plus, Plane, BedDouble, Car, Check, Pencil, Trash2, Clock3 } from 'lucide-react';
import type { BusyEvent, Offer, Trip } from '../lib/model';
import { safeURL, uid } from '../lib/model';
import { addDays, daysBetween, money, prettyDate } from '../lib/dates';
import { flightLinks, stayLinks, mapsLink, searchLink } from '../lib/links';
import { offerTotal, selectOffer } from '../lib/planner';
import { conflicts } from '../lib/calendar';
import { guides } from '../data/destinations';
import { Empty, External, Field, Modal, SectionHeading, Tag } from './UI';
export type TripProps = {
  trip: Trip;
  update: (trip: Trip) => void;
  notify: (message: string) => void;
};
export function OfferForm({
  trip,
  kind,
  initial,
  onSave,
  onClose,
}: {
  trip: Trip;
  kind: Offer['kind'];
  initial?: Offer;
  onSave: (o: Offer) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(initial?.name || '');
  const [price, setPrice] = useState(initial?.price ?? 0);
  const [fees, setFees] = useState(initial?.fees ?? 0);
  const [units, setUnits] = useState(
    initial?.units ??
      (kind === 'flight'
        ? trip.travelers
        : kind === 'stay'
          ? Math.max(1, daysBetween(trip.start, trip.end)) * trip.rooms
          : Math.max(1, daysBetween(trip.start, trip.end))),
  );
  const [url, setUrl] = useState(initial?.url || '');
  const [notes, setNotes] = useState(initial?.notes || '');
  const [error, setError] = useState('');
  return (
    <Modal
      title={`${initial ? 'Edit' : 'Save'} ${kind === 'stay' ? 'hotel' : kind === 'car' ? 'rental car' : 'flight'} quote`}
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (url && !safeURL(url)) {
            setError('Enter an http or https booking link.');
            return;
          }
          if (
            !name.trim() ||
            !Number.isFinite(price * units + fees) ||
            price < 0 ||
            fees < 0 ||
            units < 1
          ) {
            setError('Enter a name and valid non-negative amounts.');
            return;
          }
          onSave({
            id: initial?.id || uid(),
            kind,
            name: name.trim(),
            price,
            fees,
            units,
            url,
            notes,
            selected: initial?.selected || false,
            booked: initial?.booked || false,
            addedAt: new Date().toISOString(),
          });
        }}
      >
        <Field
          label={
            kind === 'stay'
              ? 'Hotel name'
              : kind === 'flight'
                ? 'Airline / flight option'
                : 'Rental company / car'
          }
        >
          <input
            required
            value={name}
            maxLength={150}
            onChange={(e) => setName(e.target.value)}
            placeholder={
              kind === 'stay'
                ? 'e.g. Riverside Hotel · refundable'
                : kind === 'flight'
                  ? 'e.g. TAP · nonstop · morning departure'
                  : 'e.g. Compact · airport pickup'
            }
          />
        </Field>
        <div className="form-grid">
          <Field
            label={`Base price (${trip.currency})`}
            hint={
              kind === 'flight'
                ? 'Round-trip price per adult'
                : kind === 'stay'
                  ? 'Rate per room per night'
                  : 'Rate per rental day'
            }
          >
            <input
              type="number"
              required
              min="0"
              max="10000000"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(Number(e.target.value))}
            />
          </Field>
          <Field
            label={
              kind === 'flight'
                ? 'Number of adults'
                : kind === 'stay'
                  ? 'Room-nights'
                  : 'Rental days'
            }
            hint={
              kind === 'stay'
                ? `${trip.rooms} room(s) × ${daysBetween(trip.start, trip.end)} nights`
                : undefined
            }
          >
            <input
              type="number"
              required
              min="1"
              max="366"
              step="1"
              value={units}
              onChange={(e) => setUnits(Number(e.target.value))}
            />
          </Field>
        </div>
        <CurrencyHelper
          to={trip.currency}
          defaultFrom={trip.destination.currency}
          onUse={(amount, note) => {
            setPrice(amount);
            setNotes((old) => [old, note].filter(Boolean).join('\n'));
          }}
        />
        <Field
          label={`Extra fees, total (${trip.currency})`}
          hint="Include any taxes, baggage, parking or other charges not already in the base price."
        >
          <input
            type="number"
            required
            min="0"
            max="10000000"
            step="0.01"
            value={fees}
            onChange={(e) => setFees(Number(e.target.value))}
          />
        </Field>
        <Field label="Booking link (optional)">
          <input
            type="url"
            maxLength={3000}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://…"
          />
        </Field>
        <Field label="What matters about this option?">
          <textarea
            value={notes}
            maxLength={5000}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Cancellation terms, baggage, location, loyalty perks, or arrival time…"
            rows={3}
          />
        </Field>
        <div className="quote-total">
          <span>All-in quote</span>
          <strong>{money(price * units + fees, trip.currency)}</strong>
        </div>
        <p className="fineprint">
          Quotes are manually recorded, not live prices. Enter all amounts in {trip.currency};
          verify the final price with the provider.
        </p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="modal-actions">
          <button type="button" className="button secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="button primary">Save quote</button>
        </div>
      </form>
    </Modal>
  );
}
export function OfferList({ trip, update, notify, kind }: { kind: Offer['kind'] } & TripProps) {
  const [edit, setEdit] = useState<Offer | 'new' | null>(null);
  const [remove, setRemove] = useState<Offer | null>(null);
  const offers = trip.offers
    .filter((o) => o.kind === kind)
    .sort((a, b) => offerTotal(a) - offerTotal(b));
  const Icon = kind === 'flight' ? Plane : kind === 'stay' ? BedDouble : Car;
  return (
    <>
      <SectionHeading
        title="Your shortlist"
        description="Save real quotes, compare the total, then choose your favorite."
        action={
          <button className="button secondary" onClick={() => setEdit('new')}>
            <Plus size={17} />
            Add quote
          </button>
        }
      />
      {offers.length === 0 ? (
        <Empty
          title="Make a little shortlist"
          action={
            <button className="button secondary" onClick={() => setEdit('new')}>
              Save your first quote
            </button>
          }
        >
          Search a provider above, then save the options you like here. Choosing a quote adds it to
          your planned budget.
        </Empty>
      ) : (
        <div className="offers">
          {offers.map((o, i) => (
            <article className={`offer-card ${o.selected ? 'is-selected' : ''}`} key={o.id}>
              <div className="offer-icon">
                <Icon size={22} />
              </div>
              <div className="offer-details">
                <div className="inline wrap">
                  <h3>{o.name}</h3>
                  {o.selected ? (
                    <Tag tone="green">{o.booked ? 'Booked' : 'Your choice'}</Tag>
                  ) : i === 0 && offers.length > 1 ? (
                    <Tag tone="blue">Lowest saved total</Tag>
                  ) : null}
                </div>
                <p>
                  {money(o.price, trip.currency)} × {o.units}
                  {o.fees ? ` + ${money(o.fees, trip.currency)} fees` : ''}
                </p>
                {o.notes && <p className="offer-notes">{o.notes}</p>}
                <div className="inline wrap small muted">
                  <Clock3 size={13} />
                  Saved {new Date(o.addedAt).toLocaleDateString('en-US')}
                  {safeURL(o.url) && <External href={safeURL(o.url)}>Recheck quote</External>}
                </div>
              </div>
              <div className="offer-right">
                <strong>{money(offerTotal(o), trip.currency)}</strong>
                <span className="fineprint">total · {trip.currency}</span>
                <button
                  className={`button small ${o.selected ? 'secondary' : 'primary'}`}
                  onClick={() => {
                    update({ ...trip, offers: selectOffer(trip.offers, o.id) });
                    notify(
                      o.selected
                        ? 'Removed from planned budget'
                        : 'Choice added to your planned budget',
                    );
                  }}
                >
                  {o.selected ? (
                    <>
                      <Check size={15} />
                      Selected
                    </>
                  ) : (
                    'Choose this'
                  )}
                </button>
                {o.selected && (
                  <label className="inline small">
                    <input
                      type="checkbox"
                      checked={o.booked}
                      onChange={(e) =>
                        update({
                          ...trip,
                          offers: trip.offers.map((x) =>
                            x.id === o.id ? { ...x, booked: e.target.checked } : x,
                          ),
                        })
                      }
                    />
                    I booked this
                  </label>
                )}
              </div>
              <div className="offer-tools">
                <button
                  className="icon-button"
                  aria-label={`Edit ${o.name}`}
                  onClick={() => setEdit(o)}
                >
                  <Pencil size={16} />
                </button>
                <button
                  className="icon-button danger-text"
                  aria-label={`Delete ${o.name}`}
                  onClick={() => setRemove(o)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      {edit && (
        <OfferForm
          trip={trip}
          kind={kind}
          initial={edit === 'new' ? undefined : edit}
          onClose={() => setEdit(null)}
          onSave={(o) => {
            update({
              ...trip,
              offers:
                edit === 'new'
                  ? [...trip.offers, o]
                  : trip.offers.map((old) => (old.id === o.id ? o : old)),
            });
            setEdit(null);
            notify('Quote saved');
          }}
        />
      )}
      {remove && (
        <Modal title="Delete this quote?" onClose={() => setRemove(null)}>
          <p>“{remove.name}” will be removed from your shortlist and budget.</p>
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setRemove(null)}>
              Keep quote
            </button>
            <button
              className="button danger"
              onClick={() => {
                update({ ...trip, offers: trip.offers.filter((o) => o.id !== remove.id) });
                setRemove(null);
              }}
            >
              Delete quote
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
export function Flights(props: TripProps & { busy: BusyEvent[] }) {
  const { trip, busy } = props;
  const [flex, setFlex] = useState(0);
  const start = addDays(trip.start, flex),
    end = addDays(trip.end, flex);
  return (
    <>
      <SectionHeading
        eyebrow="THE JOURNEY THERE"
        title="A good flight is more than a fare."
        description="Compare the same dates across providers, then keep your best options together."
      />
      <div className="route-card">
        <div>
          <span className="eyebrow">FROM</span>
          <h2>{trip.origin}</h2>
        </div>
        <div className="flight-route">
          <span />
          <Plane size={22} />
          <span />
        </div>
        <div>
          <span className="eyebrow">TO</span>
          <h2>{trip.destination.airport || trip.destination.name}</h2>
        </div>
        <div className="route-meta">
          <strong>
            {prettyDate(start)} – {prettyDate(end)}
          </strong>
          <span>
            {trip.travelers} adult{trip.travelers > 1 ? 's' : ''} · round trip
          </span>
        </div>
      </div>
      <div className="flex-dates">
        <div>
          <strong>A little flexibility?</strong>
          <span className="muted small">
            Shift both dates to compare. Your trip dates stay unchanged.
          </span>
        </div>
        <div className="chip-group">
          {[-3, -2, -1, 0, 1, 2, 3].map((n) => (
            <button
              className={`chip ${flex === n ? 'active' : ''}`}
              key={n}
              onClick={() => setFlex(n)}
            >
              {n === 0 ? 'My dates' : `${n > 0 ? '+' : ''}${n}d`}
            </button>
          ))}
        </div>
      </div>
      {busy.length > 0 && (
        <p className={`notice ${conflicts(busy, start, end).length ? 'amber' : ''}`}>
          {conflicts(busy, start, end).length
            ? `${conflicts(busy, start, end).length} calendar event(s) overlap these dates.`
            : 'No conflicts in your imported calendar for these dates.'}
        </p>
      )}
      <div className="provider-grid">
        {flightLinks(trip, start, end).map((p) => (
          <External className="provider-card" key={p.name} href={p.url}>
            <div>
              <strong>{p.name}</strong>
              <span>{p.detail}</span>
            </div>
          </External>
        ))}
      </div>
      <p className="fineprint">
        Provider searches open in a new tab. Confirm dates, airports, passenger ages, baggage and
        currency on the provider. We do not retrieve live fares or book tickets.
      </p>
      <OfferList {...props} kind="flight" />
    </>
  );
}
export function Stays(props: TripProps) {
  const { trip } = props;
  const [area, setArea] = useState('');
  const guide = guides[trip.destination.id];
  return (
    <>
      <SectionHeading
        eyebrow="YOUR HOME AWAY"
        title="Start with the neighborhood."
        description="Choose the right part of town. Then compare the places you would actually want to stay."
      />
      {guide ? (
        <div className="neighborhood-grid">
          {guide.neighborhoods.map((n, i) => (
            <button
              className={`neighborhood ${area === n.name ? 'selected' : ''}`}
              key={n.name}
              onClick={() => setArea(area === n.name ? '' : n.name)}
            >
              <div className={`area-art area-${i}`}>
                <MapPinMark />
                <span>{area === n.name ? 'SELECTED AREA' : 'EXPLORE THE AREA'}</span>
              </div>
              <div className="neighborhood-body">
                <h3>{n.name}</h3>
                <p>{n.bestFor}</p>
                <small>{n.caveat}</small>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="notice">
          No researched neighborhood guide for this destination yet. Explore the map and choose an
          area that fits your itinerary.
        </div>
      )}
      <div className="inline between wrap">
        <Field label="Search area (optional)">
          <input
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="Neighborhood or landmark"
          />
        </Field>
        <External href={mapsLink(`hotels ${area} ${trip.destination.name}`)}>
          Explore on the map
        </External>
      </div>
      <div className="provider-grid">
        {stayLinks(trip, area).map((p) => (
          <External className="provider-card" key={p.name} href={p.url}>
            <div>
              <strong>{p.name}</strong>
              <span>{p.detail}</span>
            </div>
          </External>
        ))}
      </div>
      <p className="fineprint">
        Compare final taxes, cancellation terms and member rates. Loyalty accounts are not
        connected. {guide && <External href={guide.sources[0]}>Local tourism source</External>}
      </p>
      <OfferList {...props} kind="stay" />
    </>
  );
}
function MapPinMark() {
  return (
    <svg width="70" height="70" viewBox="0 0 70 70" aria-hidden="true">
      <path
        d="M-5 55 75 5M0 10 70 60M10 0 40 70M55 0 25 70M0 40 70 30"
        stroke="currentColor"
        strokeWidth="7"
        opacity=".12"
      />
      <path
        d="M35 16a12 12 0 0 0-12 12c0 9 12 23 12 23s12-14 12-23a12 12 0 0 0-12-12Z"
        fill="currentColor"
      />
      <circle cx="35" cy="28" r="4" fill="white" />
    </svg>
  );
}
export function Transport(props: TripProps) {
  const { trip, update } = props;
  const guide = guides[trip.destination.id];
  return (
    <>
      <SectionHeading
        eyebrow="GETTING AROUND"
        title="Do you actually need a car?"
        description="Choose a plan for your city days, then compare the full cost of any rental."
      />
      <div className="transport-advice">
        <Car size={28} />
        <div>
          <h3>Think door to door.</h3>
          <p>
            {guide?.transport ||
              'Compare transit, walking distances, airport transfers and excursions. Consider parking and pickup logistics before renting.'}
          </p>
        </div>
      </div>
      <div className="pace-options">
        {(
          [
            {
              id: 'transit',
              name: 'Walk & transit',
              description: 'City stays, fewer parking decisions.',
            },
            { id: 'car', name: 'Rent a car', description: 'Road trips and flexible excursions.' },
            {
              id: 'mixed',
              name: 'A bit of both',
              description: 'Transit in town, a car for day trips.',
            },
          ] as const
        ).map((o) => (
          <button
            className={trip.transport === o.id ? 'selected' : ''}
            key={o.id}
            onClick={() => update({ ...trip, transport: o.id })}
          >
            <strong>{o.name}</strong>
            <span>{o.description}</span>
            {trip.transport === o.id && <Tag tone="green">Your plan</Tag>}
          </button>
        ))}
      </div>
      <div className="provider-grid">
        <External
          className="provider-card"
          href={mapsLink(
            `${trip.destination.airport || trip.destination.name + ' airport'} to ${trip.destination.name} city center`,
          )}
        >
          <div>
            <strong>Airport transfer</strong>
            <span>Check routes and journey times</span>
          </div>
        </External>
        <External
          className="provider-card"
          href={searchLink(`${trip.destination.name} official public transport visitor tickets`)}
        >
          <div>
            <strong>Local transit</strong>
            <span>Find the official tickets & routes</span>
          </div>
        </External>
        <External
          className="provider-card"
          href={searchLink(`car rental ${trip.destination.name} ${trip.start} ${trip.end} KAYAK`)}
        >
          <div>
            <strong>Rental cars</strong>
            <span>Compare options for your dates</span>
          </div>
        </External>
      </div>
      <div className="notice">
        For an apples-to-apples car comparison, include insurance, taxes, parking, fuel, tolls and
        any one-way fee in each quote. Confirm license and deposit requirements with the rental
        company.
      </div>
      <OfferList {...props} kind="car" />
    </>
  );
}
