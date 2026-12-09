import { useState } from 'react';
import {
  Check,
  CloudSun,
  Plus,
  Plane,
  BedDouble,
  CalendarDays,
  Luggage,
  Wallet,
  Sparkles,
  MapPin,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import { guides } from '../data/destinations';
import { daysBetween, money, prettyDate, today } from '../lib/dates';
import { tripTotals } from '../lib/planner';
import { uid, type BusyEvent } from '../lib/model';
import { conflicts } from '../lib/calendar';
import { mapsLink } from '../lib/links';
import { weatherLabel, type Weather } from '../lib/weather';
import { CheckButton, External, Progress, SectionHeading, Tag } from './UI';
import type { TripProps } from './Offers';
export function Overview({
  trip,
  update,
  busy,
  navigate,
  weather,
  loadWeather,
  weatherState,
}: TripProps & {
  busy: BusyEvent[];
  navigate: (tab: string) => void;
  weather?: Weather;
  loadWeather: () => void;
  weatherState: string;
}) {
  const [task, setTask] = useState('');
  const totals = tripTotals(trip);
  const packed = trip.packing.filter((i) => i.packed).length;
  const flight = trip.offers.find((o) => o.kind === 'flight' && o.selected);
  const stay = trip.offers.find((o) => o.kind === 'stay' && o.selected);
  const overlapping = conflicts(busy, trip.start, trip.end);
  const daysLeft = daysBetween(today(), trip.start);
  const guide = guides[trip.destination.id];
  const suggestions = [
    ...(!flight
      ? [
          {
            icon: Plane,
            title: 'Start with the journey.',
            text: 'Compare flight options for your dates and save a shortlist.',
            tab: 'flights',
          },
        ]
      : !stay
        ? [
            {
              icon: BedDouble,
              title: 'Find your home away.',
              text: 'Choose a neighborhood, then compare all-in hotel quotes.',
              tab: 'stays',
            },
          ]
        : [
            {
              icon: CalendarDays,
              title: 'Make these days your own.',
              text: 'Check the itinerary, add a class, or leave a little breathing room.',
              tab: 'itinerary',
            },
          ]),
    ...(overlapping.length
      ? [
          {
            icon: CalendarDays,
            title: `${overlapping.length} calendar event(s) overlap.`,
            text: 'Review your busy dates before making a booking.',
            tab: 'calendar',
          },
        ]
      : []),
    ...(totals.remaining < 0
      ? [
          {
            icon: Wallet,
            title: 'Your plan is over budget.',
            text: `You are ${money(-totals.remaining, trip.currency)} above your budget. Review the biggest expenses.`,
            tab: 'budget',
          },
        ]
      : []),
    ...(daysLeft <= 7 && daysLeft >= 0 && packed < trip.packing.length
      ? [
          {
            icon: Luggage,
            title: 'Departure is getting close.',
            text: `${trip.packing.length - packed} packing items left. A few minutes now will help later.`,
            tab: 'packing',
          },
        ]
      : []),
  ];
  return (
    <>
      <div className="overview-stats">
        <button onClick={() => navigate('flights')}>
          <span className="stat-icon">
            <Plane size={19} />
          </span>
          <span>
            Flights
            <strong>
              {flight ? (flight.booked ? 'Booked' : 'Choice saved') : 'Ready to explore'}
            </strong>
          </span>
          <Tag tone={flight ? 'green' : 'neutral'}>
            {trip.offers.filter((o) => o.kind === 'flight').length} quotes
          </Tag>
        </button>
        <button onClick={() => navigate('stays')}>
          <span className="stat-icon">
            <BedDouble size={19} />
          </span>
          <span>
            Your stay
            <strong>{stay ? (stay.booked ? 'Booked' : 'Choice saved') : 'Find your base'}</strong>
          </span>
          <Tag tone={stay ? 'green' : 'neutral'}>
            {trip.offers.filter((o) => o.kind === 'stay').length} quotes
          </Tag>
        </button>
        <button onClick={() => navigate('budget')}>
          <span className="stat-icon">
            <Wallet size={19} />
          </span>
          <span>
            Planned spend<strong>{money(totals.planned, trip.currency)}</strong>
          </span>
          <small>of {money(trip.budget, trip.currency)}</small>
        </button>
        <button onClick={() => navigate('packing')}>
          <span className="stat-icon">
            <Luggage size={19} />
          </span>
          <span>
            Packing
            <strong>
              {packed} / {trip.packing.length} ready
            </strong>
          </span>
          <span className="mini-ring">
            {Math.round((packed / (trip.packing.length || 1)) * 100)}%
          </span>
        </button>
      </div>
      <div className="overview-grid">
        <div>
          <section className="next-move">
            <div className="inline between">
              <span className="eyebrow">
                <Sparkles size={14} /> YOUR PLANNING COMPANION
              </span>
              <Tag tone="green">A little guidance</Tag>
            </div>
            {suggestions.map((s) => (
              <button className="suggestion" key={s.title} onClick={() => navigate(s.tab)}>
                <s.icon size={22} />
                <span>
                  <strong>{s.title}</strong>
                  <small>{s.text}</small>
                </span>
                <span className="suggestion-open">Open</span>
              </button>
            ))}
          </section>
          <section className="panel section-spacer">
            <SectionHeading
              title="Before you go"
              action={
                <span className="muted small">
                  {trip.tasks.filter((t) => t.done).length}/{trip.tasks.length} complete
                </span>
              }
            />
            {trip.tasks.map((t) => (
              <div className={`task-row ${t.done ? 'complete' : ''}`} key={t.id}>
                <CheckButton
                  checked={t.done}
                  label={`Complete ${t.label}`}
                  onClick={() =>
                    update({
                      ...trip,
                      tasks: trip.tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)),
                    })
                  }
                />
                <span>{t.label}</span>
                <button
                  className="icon-button"
                  aria-label={`Remove task ${t.label}`}
                  onClick={() =>
                    update({ ...trip, tasks: trip.tasks.filter((x) => x.id !== t.id) })
                  }
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            <form
              className="add-task"
              onSubmit={(e) => {
                e.preventDefault();
                if (task.trim()) {
                  update({
                    ...trip,
                    tasks: [...trip.tasks, { id: uid(), label: task.trim(), done: false }],
                  });
                  setTask('');
                }
              }}
            >
              <Plus size={17} />
              <input
                value={task}
                maxLength={200}
                onChange={(e) => setTask(e.target.value)}
                aria-label="New pre-trip task"
                placeholder="Add something to remember"
              />
              <button className="text-link" disabled={!task.trim()}>
                Add
              </button>
            </form>
          </section>
          <section className="panel section-spacer">
            <SectionHeading
              title="Trip notes"
              description="The little details you will be glad you wrote down."
            />
            <textarea
              className="trip-notes"
              aria-label="Trip notes"
              value={trip.notes}
              maxLength={10000}
              onChange={(e) => update({ ...trip, notes: e.target.value })}
              placeholder="Hotel address, a restaurant someone recommended, a question for later…"
              rows={4}
            />
            <p className="fineprint">
              <Check size={12} /> Auto-saved on this device. Notes are excluded from shared links.
            </p>
          </section>
        </div>
        <aside>
          <section className="panel weather-card">
            <div className="inline between">
              <CloudSun size={28} />
              <span className="eyebrow">PACK FOR THE PLACE</span>
            </div>
            <h3>{trip.destination.name}, a little closer.</h3>
            {weather?.days.length ? (
              <>
                <div className="weather-temperature">
                  {Math.round(Math.min(...weather.days.map((d) => d.low)))}–
                  {Math.round(Math.max(...weather.days.map((d) => d.high)))}
                  <small>°C</small>
                </div>
                <p className="muted small">
                  Forecast across {weather.days.length} day(s) of your trip
                </p>
                <div className="weather-days">
                  {weather.days.slice(0, 5).map((d) => (
                    <div key={d.date}>
                      <span>{prettyDate(d.date, { weekday: 'short' })}</span>
                      <CloudSun size={18} />
                      <strong>{Math.round(d.high)}°</strong>
                      <small>{weatherLabel(d.code)}</small>
                    </div>
                  ))}
                </div>
                <p className="fineprint">
                  Updated{' '}
                  {new Date(weather.fetchedAt).toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                  . Partial coverage if your return is beyond 16 days.
                </p>
                <button className="text-link" onClick={() => navigate('packing')}>
                  Review weather-aware packing
                </button>
              </>
            ) : (
              <p className="muted">
                {trip.destination.lat === 0 && trip.destination.lon === 0
                  ? 'Search and select a city in Edit trip to enable location-based weather.'
                  : daysLeft > 15
                    ? 'Your forecast will be available closer to departure. For now, plan layers and a little flexibility.'
                    : 'Load a fresh forecast for your trip and get weather-aware packing suggestions.'}
              </p>
            )}
            {daysLeft <= 15 &&
              trip.end >= today() &&
              !(trip.destination.lat === 0 && trip.destination.lon === 0) && (
                <button
                  className="button secondary small"
                  onClick={loadWeather}
                  disabled={weatherState === 'loading'}
                >
                  <RefreshCw size={14} className={weatherState === 'loading' ? 'spin' : ''} />
                  {weatherState === 'loading'
                    ? 'Loading…'
                    : weather
                      ? 'Refresh forecast'
                      : 'Load forecast'}
                </button>
              )}
            {weatherState && weatherState !== 'loading' && (
              <p className="fineprint" role="status">
                {weatherState}
              </p>
            )}
            <p className="fineprint">
              Forecast by <External href="https://open-meteo.com/">Open-Meteo</External>
            </p>
          </section>
          <section className="panel section-spacer">
            <span className="eyebrow">A LOCAL PERSPECTIVE</span>
            <h3>A good place to start.</h3>
            <p className="muted small">
              {guide?.transport ||
                'Explore nearby neighborhoods, plan transport, and leave time for a local discovery.'}
            </p>
            <External href={mapsLink(trip.destination.name + ', ' + trip.destination.country)}>
              <MapPin size={15} />
              Explore the city map
            </External>
            {guide && (
              <div className="section-spacer">
                <External href={guide.sources[0]}>Official destination guide</External>
              </div>
            )}
          </section>
          <div className="quiet-note">
            <span className="eyebrow">YOUR TIME AWAY</span>
            <h3>
              Not every moment
              <br />
              needs a plan.
            </h3>
            <p>Leave a little space for the things you didn’t know you were looking for.</p>
          </div>
        </aside>
      </div>
      <div className="bottom-readiness">
        <span>{trip.activities.length} itinerary ideas</span>
        <Progress
          value={
            trip.tasks.length
              ? (trip.tasks.filter((t) => t.done).length / trip.tasks.length) * 100
              : 0
          }
          label="Pre-trip task progress"
        />
        <span>
          {trip.tasks.filter((t) => t.done).length}/{trip.tasks.length} pre-trip tasks done
        </span>
      </div>
    </>
  );
}
