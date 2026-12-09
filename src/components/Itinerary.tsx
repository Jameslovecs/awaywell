import { useState } from 'react';
import {
  Plus,
  MapPin,
  Pencil,
  Trash2,
  Coffee,
  Palette,
  Trees,
  GraduationCap,
  Users,
  Plane,
  Clock3,
  CalendarPlus,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import type { Activity } from '../lib/model';
import { uid } from '../lib/model';
import { prettyDate, tripDays } from '../lib/dates';
import { mapsLink, searchLink } from '../lib/links';
import { guides } from '../data/destinations';
import { itineraryICS } from '../lib/calendar';
import { downloadFile } from '../lib/sharing';
import { CheckButton, Empty, External, Field, Modal, SectionHeading, Tag } from './UI';
import type { TripProps } from './Offers';
const icons = {
  culture: Palette,
  food: Coffee,
  outdoors: Trees,
  learning: GraduationCap,
  social: Users,
  travel: Plane,
  personal: MapPin,
};
export function Itinerary({ trip, update, notify }: TripProps) {
  const days = tripDays(trip.start, trip.end);
  const [day, setDay] = useState(days[0]);
  const [editing, setEditing] = useState<Activity | null>(null);
  const [remove, setRemove] = useState<Activity | null>(null);
  const [showIdeas, setShowIdeas] = useState(false);
  const [filter, setFilter] = useState('all');
  const selected = days.includes(day) ? day : days[0];
  const list = trip.activities.filter((a) => a.day === selected);
  const guide = guides[trip.destination.id];
  function add(idea?: { title: string; area: string; category: Activity['category'] }) {
    setEditing({
      id: uid(),
      day: selected,
      time: '',
      title: idea?.title || '',
      area: idea?.area || '',
      category: idea?.category || 'personal',
      notes: '',
      done: false,
    });
    setShowIdeas(false);
  }
  function move(id: string, direction: number) {
    const i = trip.activities.findIndex((a) => a.id === id);
    const same = trip.activities.map((a, n) => (a.day === selected ? n : -1)).filter((n) => n >= 0);
    const target = same[same.indexOf(i) + direction];
    if (target === undefined) return;
    const activities = [...trip.activities];
    [activities[i], activities[target]] = [activities[target], activities[i]];
    update({ ...trip, activities });
  }
  return (
    <>
      <SectionHeading
        eyebrow="YOUR DAYS, YOUR WAY"
        title="A plan with room to wander."
        description="Edit, reorder or leave space. Suggested activities are ideas, not reservations."
        action={
          <button
            className="button secondary"
            onClick={() => {
              downloadFile('awaywell-itinerary.ics', itineraryICS(trip), 'text/calendar');
              notify(
                'Calendar exported. Timed activities use the destination timezone when available.',
              );
            }}
          >
            <CalendarPlus size={17} />
            Export calendar
          </button>
        }
      />
      <div className="day-tabs" role="tablist" aria-label="Trip days">
        {days.map((d, i) => (
          <button
            key={d}
            role="tab"
            aria-selected={selected === d}
            className={selected === d ? 'active' : ''}
            onClick={() => setDay(d)}
          >
            <strong>
              {i === 0 ? 'Arrival' : i === days.length - 1 ? 'Last day' : `Day ${i + 1}`}
            </strong>
            <span>{prettyDate(d, { weekday: 'short', month: 'short', day: 'numeric' })}</span>
            <small>{trip.activities.filter((a) => a.day === d).length} plans</small>
          </button>
        ))}
      </div>
      <div className="inline between wrap section-spacer">
        <div>
          <h3>{prettyDate(selected, { weekday: 'long', month: 'long', day: 'numeric' })}</h3>
          <p className="muted small">
            Times are local to {trip.destination.name}. Reorder with the up/down controls.
          </p>
        </div>
        <div className="inline">
          <button className="button secondary" onClick={() => setShowIdeas(true)}>
            Find ideas
          </button>
          <button className="button primary" onClick={() => add()}>
            <Plus size={17} />
            Add a plan
          </button>
        </div>
      </div>
      {list.length === 0 ? (
        <Empty
          title="A beautifully open day"
          action={
            <button className="button secondary" onClick={() => setShowIdeas(true)}>
              Find something to do
            </button>
          }
        >
          Add a favorite place, a workshop, a meal, or simply leave it open.
        </Empty>
      ) : (
        <div className="timeline">
          {list.map((a, i) => {
            const Icon = icons[a.category];
            return (
              <article className={`activity ${a.done ? 'complete' : ''}`} key={a.id}>
                <div className="activity-time">
                  {a.time || 'Any time'}
                  <div className={`category-icon ${a.category}`}>
                    <Icon size={20} />
                  </div>
                </div>
                <div className="activity-main">
                  <div className="inline between">
                    <Tag>{a.category}</Tag>
                    <div className="inline">
                      <button
                        className="icon-button"
                        aria-label={`Move ${a.title} up`}
                        disabled={i === 0}
                        onClick={() => move(a.id, -1)}
                      >
                        <ChevronUp size={16} />
                      </button>
                      <button
                        className="icon-button"
                        aria-label={`Move ${a.title} down`}
                        disabled={i === list.length - 1}
                        onClick={() => move(a.id, 1)}
                      >
                        <ChevronDown size={16} />
                      </button>
                      <button
                        className="icon-button"
                        aria-label={`Edit ${a.title}`}
                        onClick={() => setEditing(a)}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        className="icon-button"
                        aria-label={`Delete ${a.title}`}
                        onClick={() => setRemove(a)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  <h3>{a.title}</h3>
                  {a.area && (
                    <External href={mapsLink(`${a.area} ${trip.destination.name}`)}>
                      <MapPin size={14} />
                      {a.area}
                    </External>
                  )}
                  {a.notes && <p className="activity-notes">{a.notes}</p>}
                  <div className="inline between">
                    <External href={searchLink(`${a.title} ${trip.destination.name}`)}>
                      Check details & availability
                    </External>
                    <label className="inline small">
                      <CheckButton
                        checked={a.done}
                        label={`Mark ${a.title} done`}
                        onClick={() =>
                          update({
                            ...trip,
                            activities: trip.activities.map((x) =>
                              x.id === a.id ? { ...x, done: !x.done } : x,
                            ),
                          })
                        }
                      />
                      Done
                    </label>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      <div className="notice inline">
        <Clock3 size={18} />
        <span>
          Leave room for transit, meals and rest. Check opening days and reserve any time-sensitive
          activities directly.
        </span>
      </div>
      {editing && (
        <Modal
          title={trip.activities.some((a) => a.id === editing.id) ? 'Edit your plan' : 'Add a plan'}
          onClose={() => setEditing(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editing.title.trim()) return;
              update({
                ...trip,
                activities: trip.activities.some((a) => a.id === editing.id)
                  ? trip.activities.map((a) =>
                      a.id === editing.id ? { ...editing, title: editing.title.trim() } : a,
                    )
                  : [...trip.activities, { ...editing, title: editing.title.trim() }],
              });
              setDay(editing.day);
              setEditing(null);
              notify('Itinerary saved');
            }}
          >
            <Field label="What would you like to do?">
              <input
                required
                maxLength={200}
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                autoFocus
              />
            </Field>
            <div className="form-grid">
              <Field label="Day">
                <select
                  value={editing.day}
                  onChange={(e) => setEditing({ ...editing, day: e.target.value })}
                >
                  {days.map((d) => (
                    <option key={d} value={d}>
                      {prettyDate(d, { weekday: 'short', month: 'short', day: 'numeric' })}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Time (optional)">
                <input
                  type="time"
                  value={editing.time}
                  onChange={(e) => setEditing({ ...editing, time: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Place or neighborhood">
              <input
                value={editing.area}
                maxLength={200}
                onChange={(e) => setEditing({ ...editing, area: e.target.value })}
              />
            </Field>
            <Field label="Type">
              <select
                value={editing.category}
                onChange={(e) =>
                  setEditing({ ...editing, category: e.target.value as Activity['category'] })
                }
              >
                {Object.keys(icons).map((c) => (
                  <option key={c} value={c}>
                    {c[0].toUpperCase() + c.slice(1)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Notes">
              <textarea
                value={editing.notes}
                maxLength={5000}
                onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                rows={4}
                placeholder="Reservation time, meeting point, or things to remember…"
              />
            </Field>
            <div className="modal-actions">
              <button className="button secondary" type="button" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button className="button primary">Save plan</button>
            </div>
          </form>
        </Modal>
      )}
      {showIdeas && (
        <Modal
          title={`A little more ${trip.destination.name}.`}
          onClose={() => setShowIdeas(false)}
          wide
        >
          <div className="chip-group">
            {['all', 'culture', 'food', 'outdoors', 'learning', 'social'].map((c) => (
              <button
                className={`chip ${filter === c ? 'active' : ''}`}
                key={c}
                onClick={() => setFilter(c)}
              >
                {c[0].toUpperCase() + c.slice(1)}
              </button>
            ))}
          </div>
          <div className="idea-grid">
            {(guide?.activities || [])
              .filter((a) => filter === 'all' || a.category === filter)
              .map((a) => {
                const Icon = icons[a.category];
                return (
                  <div className="idea-card" key={a.title}>
                    <Icon size={22} />
                    <Tag>{a.category}</Tag>
                    <h3>{a.title}</h3>
                    <p>{a.area}</p>
                    <div className="inline between">
                      <External href={searchLink(`${a.title} ${trip.destination.name}`)}>
                        Explore
                      </External>
                      <button className="button secondary small" onClick={() => add(a)}>
                        <Plus size={14} />
                        Add
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
          <div className="discovery-links">
            <h3>Learn something. Meet someone.</h3>
            <p className="muted">
              Find a real workshop or hosted activity. Check dates, host reviews and meeting details
              before booking.
            </p>
            <div className="provider-grid">
              <External
                className="provider-card"
                href={`https://www.meetup.com/find/?keywords=${encodeURIComponent(trip.destination.name)}`}
              >
                <div>
                  <strong>Meetup</strong>
                  <span>Local groups & shared interests</span>
                </div>
              </External>
              <External
                className="provider-card"
                href={searchLink(
                  `site:eventbrite.com ${trip.destination.name} workshops ${trip.start}`,
                )}
              >
                <div>
                  <strong>Workshops & events</strong>
                  <span>Search events near your dates</span>
                </div>
              </External>
              <External
                className="provider-card"
                href={searchLink(
                  `${trip.destination.name} ${filter === 'all' ? 'cooking photography language class' : filter} small group experience`,
                )}
              >
                <div>
                  <strong>Local experiences</strong>
                  <span>Find a class or small-group outing</span>
                </div>
              </External>
            </div>
          </div>
          {guide && (
            <p className="fineprint">
              Starter ideas researched from{' '}
              <External href={guide.sources[0]}>the local tourism guide</External>. Availability is
              not verified.
            </p>
          )}
        </Modal>
      )}
      {remove && (
        <Modal title="Remove this plan?" onClose={() => setRemove(null)}>
          <p>Remove “{remove.title}” from your itinerary?</p>
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setRemove(null)}>
              Keep it
            </button>
            <button
              className="button danger"
              onClick={() => {
                update({ ...trip, activities: trip.activities.filter((a) => a.id !== remove.id) });
                setRemove(null);
              }}
            >
              Remove plan
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
