import { useState } from 'react';
import { Armchair, Clock3, ShieldCheck, Plane, ExternalLink } from 'lucide-react';
import type { Preferences } from '../lib/model';
import { networks } from '../data/destinations';
import { searchLink, mapsLink } from '../lib/links';
import { External, Field, SectionHeading, Tag } from './UI';
import type { TripProps } from './Offers';
export function Airport({
  trip,
  update,
  preferences,
  onPreferences,
}: TripProps & { preferences: Preferences; onPreferences: () => void }) {
  const [minutes, setMinutes] = useState(90);
  const [walk, setWalk] = useState(15);
  const [buffer, setBuffer] = useState(20);
  const available = minutes - walk - buffer;
  const relevant = networks.filter((n) => preferences.networks.includes(n.id));
  return (
    <>
      <SectionHeading
        eyebrow="THE AIRPORT, A LITTLE CALMER"
        title="Make the most of the wait."
        description="Keep your departure details handy, find the right lounge network, and leave enough time for your gate."
      />
      <div className="airport-details panel">
        <div className="inline">
          <Plane size={22} />
          <h3>Your departure</h3>
        </div>
        <div className="form-grid three">
          <Field label="Departure airport">
            <input
              value={trip.airport}
              maxLength={100}
              onChange={(e) => update({ ...trip, airport: e.target.value.toUpperCase() })}
              placeholder="e.g. SFO"
            />
          </Field>
          <Field label="Terminal">
            <input
              value={trip.terminal}
              maxLength={100}
              onChange={(e) => update({ ...trip, terminal: e.target.value })}
              placeholder="e.g. International A"
            />
          </Field>
          <Field label="Departure time (airport local)">
            <input
              type="time"
              value={trip.departureTime}
              onChange={(e) => update({ ...trip, departureTime: e.target.value })}
            />
          </Field>
        </div>
        <div className="inline wrap">
          <External
            href={searchLink(
              `${trip.airport} airport official terminal map lounge ${trip.terminal}`,
            )}
          >
            Find the official terminal map
          </External>
          <External href={mapsLink(`${trip.airport} airport`)}>Airport directions</External>
        </div>
      </div>
      <div className="two-column section-spacer">
        <div>
          <SectionHeading
            title="Your lounge networks"
            action={
              <button className="text-link" onClick={onPreferences}>
                Edit preferences
              </button>
            }
          />
          <p className="muted">
            {relevant.length
              ? 'Start with the memberships you saved.'
              : 'Add memberships in Preferences, or explore a network below.'}{' '}
            A saved membership is not a confirmation of entry.
          </p>
          <div className="lounge-list">
            {(relevant.length ? relevant : networks).map((n) => (
              <div className="lounge-card" key={n.id}>
                <span className="lounge-logo">
                  <Armchair size={24} />
                </span>
                <div>
                  <h3>{n.name}</h3>
                  <p>{n.note}</p>
                  <div className="inline wrap">
                    <External href={n.url}>Verify access & locations</External>
                    <External
                      href={searchLink(
                        `site:${new URL(n.url).hostname} ${trip.airport} ${trip.terminal} lounge`,
                      )}
                    >
                      Search this airport
                    </External>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div>
          <section className="panel lounge-calculator">
            <Clock3 size={25} />
            <h3>Is there time to enjoy it?</h3>
            <p className="muted small">
              Use your actual boarding time, not the flight departure time.
            </p>
            <Field label="Minutes until boarding">
              <input
                type="number"
                min="0"
                max="1440"
                value={minutes}
                onChange={(e) => setMinutes(Math.max(0, Number(e.target.value)))}
              />
            </Field>
            <div className="form-grid">
              <Field label="Walk to gate (min)">
                <input
                  type="number"
                  min="0"
                  max="180"
                  value={walk}
                  onChange={(e) => setWalk(Math.max(0, Number(e.target.value)))}
                />
              </Field>
              <Field label="Extra buffer (min)">
                <input
                  type="number"
                  min="0"
                  max="180"
                  value={buffer}
                  onChange={(e) => setBuffer(Math.max(0, Number(e.target.value)))}
                />
              </Field>
            </div>
            <div className={`lounge-time ${available < 30 ? 'tight' : ''}`}>
              <strong>
                {Math.max(0, available)}
                <small> min</small>
              </strong>
              <p>
                {available >= 30
                  ? 'Potential lounge time, after your walk and buffer.'
                  : 'A short window. Going to the gate may be the calmer choice.'}
              </p>
            </div>
            <p className="fineprint">
              Assumes you are already through security and near the lounge. Allow additional time
              for queues, immigration, terminal changes and entry checks.
            </p>
          </section>
        </div>
      </div>
      <section className="notice">
        <div className="inline">
          <ShieldCheck size={20} />
          <strong>Check before you walk over</strong>
        </div>
        <p>
          Exact card and cardholder role · membership enrollment · same-day boarding pass · terminal
          and airside access · opening hours · guest charges · capacity.
        </p>
        <Tag>Operator rules are the source of truth</Tag>
      </section>
      <p className="fineprint inline">
        <ExternalLink size={13} />
        Network links were reviewed December 8, 2026. Awaywell does not verify live eligibility,
        crowding or lounge availability.
      </p>
    </>
  );
}
