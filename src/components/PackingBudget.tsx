import { useState } from 'react';
import { CurrencyHelper } from './CurrencyHelper';
import { Plus, Trash2, RotateCcw, Download, Luggage, Wallet, Check, Sparkles } from 'lucide-react';
import type { Expense, Preferences } from '../lib/model';
import { uid } from '../lib/model';
import { buildPacking, mergePacking, tripTotals, offerTotal } from '../lib/planner';
import { money } from '../lib/dates';
import { downloadFile } from '../lib/sharing';
import type { Weather } from '../lib/weather';
import { CheckButton, Empty, Field, Modal, Progress, SectionHeading, Tag } from './UI';
import type { TripProps } from './Offers';
export function Packing({
  trip,
  update,
  notify,
  preferences,
  weather,
}: { preferences: Preferences; weather?: Weather } & TripProps) {
  const [filter, setFilter] = useState('all');
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState('Your essentials');
  const [reset, setReset] = useState(false);
  const checked = trip.packing.filter((i) => i.packed).length;
  const categories = [...new Set(trip.packing.map((i) => i.category))];
  const items = trip.packing.filter(
    (i) =>
      filter === 'all' ||
      (filter === 'remaining' && !i.packed) ||
      (filter === 'packed' && i.packed),
  );
  const weatherInfo = weather?.days.length
    ? {
        low: Math.min(...weather.days.map((d) => d.low)),
        high: Math.max(...weather.days.map((d) => d.high)),
        rain: Math.max(...weather.days.map((d) => d.rain)),
      }
    : undefined;
  function refresh() {
    const fresh = buildPacking(trip, preferences.packingTemplate, weatherInfo);
    const merged = mergePacking(trip.packing, fresh);
    update({ ...trip, packing: merged });
    notify(
      `${merged.length - trip.packing.length} new items added. Your checked items are preserved.`,
    );
  }
  return (
    <>
      <SectionHeading
        eyebrow="LESS TO REMEMBER"
        title="Pack once. Breathe easier."
        description="A checklist based on your trip length, interests and saved essentials. Quantities are per person."
        action={
          <button
            className="button secondary"
            onClick={() =>
              downloadFile(
                'awaywell-packing-list.txt',
                `${trip.title}\n${trip.start} to ${trip.end}\nQuantities per person\n\n` +
                  trip.packing
                    .map((i) => `${i.packed ? '[x]' : '[ ]'} ${i.label} × ${i.quantity}`)
                    .join('\n'),
                'text/plain',
              )
            }
          >
            <Download size={17} />
            Export list
          </button>
        }
      />
      <div className="packing-banner">
        <div className="packing-icon">
          <Luggage size={34} />
        </div>
        <div>
          <h3>
            {checked === trip.packing.length && trip.packing.length
              ? 'All packed. You’re going places.'
              : 'A little preparation. A lighter mind.'}
          </h3>
          <p>
            {checked} of {trip.packing.length} items packed
          </p>
          <Progress
            value={trip.packing.length ? (checked / trip.packing.length) * 100 : 0}
            label="Packing progress"
          />
        </div>
        <strong>
          {Math.round(trip.packing.length ? (checked / trip.packing.length) * 100 : 0)}
          <small>%</small>
        </strong>
      </div>
      <div className="inline between wrap section-spacer">
        <div className="chip-group">
          {['all', 'remaining', 'packed'].map((f) => (
            <button
              key={f}
              className={`chip ${filter === f ? 'active' : ''}`}
              onClick={() => setFilter(f)}
            >
              {f === 'all' ? 'Everything' : f[0].toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        <div className="inline">
          <button className="text-link" onClick={refresh}>
            <Sparkles size={16} />
            Refresh suggestions
          </button>
          <button
            className="icon-button"
            aria-label="Uncheck all packing items"
            onClick={() => setReset(true)}
          >
            <RotateCcw size={17} />
          </button>
        </div>
      </div>
      {weatherInfo && (
        <p className="notice">
          Forecast-aware suggestions available: {Math.round(weatherInfo.low)}–
          {Math.round(weatherInfo.high)}°C, up to {weatherInfo.rain}% chance of rain. Refresh
          suggestions to add relevant items.
        </p>
      )}
      <form
        className="add-item-row"
        onSubmit={(e) => {
          e.preventDefault();
          if (!label.trim()) return;
          update({
            ...trip,
            packing: [
              ...trip.packing,
              {
                id: uid(),
                label: label.trim(),
                category,
                quantity: 1,
                packed: false,
                custom: true,
              },
            ],
          });
          setLabel('');
          notify('Item added');
        }}
      >
        <input
          aria-label="New packing item"
          value={label}
          maxLength={200}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Something you never travel without…"
        />
        <select
          aria-label="Packing category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {[...new Set(['Your essentials', ...categories])].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <button className="button primary">
          <Plus size={17} />
          Add item
        </button>
      </form>
      <div className="packing-columns">
        {categories.map((c) => {
          const group = items.filter((i) => i.category === c);
          if (!group.length) return null;
          return (
            <section className="packing-group" key={c}>
              <h3>
                {c}
                <span>
                  {trip.packing.filter((i) => i.category === c && i.packed).length}/
                  {trip.packing.filter((i) => i.category === c).length}
                </span>
              </h3>
              {group.map((i) => (
                <div className={`packing-item ${i.packed ? 'complete' : ''}`} key={i.id}>
                  <CheckButton
                    checked={i.packed}
                    label={`Pack ${i.label}`}
                    onClick={() =>
                      update({
                        ...trip,
                        packing: trip.packing.map((x) =>
                          x.id === i.id ? { ...x, packed: !x.packed } : x,
                        ),
                      })
                    }
                  />
                  <span>{i.label}</span>
                  <input
                    aria-label={`Quantity for ${i.label}`}
                    type="number"
                    min="1"
                    max="99"
                    value={i.quantity}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      if (n >= 1 && n <= 99)
                        update({
                          ...trip,
                          packing: trip.packing.map((x) =>
                            x.id === i.id ? { ...x, quantity: n } : x,
                          ),
                        });
                    }}
                  />
                  <button
                    className="icon-button"
                    aria-label={`Remove ${i.label}`}
                    onClick={() => {
                      update({ ...trip, packing: trip.packing.filter((x) => x.id !== i.id) });
                      notify('Packing item removed');
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </section>
          );
        })}
      </div>
      {!items.length && (
        <Empty title={filter === 'remaining' ? 'Everything is packed.' : 'Nothing here yet.'}>
          Add an item or change the filter.
        </Empty>
      )}
      {reset && (
        <Modal title="Uncheck your packing list?" onClose={() => setReset(false)}>
          <p>Keep all your items and quantities, and mark everything as unpacked.</p>
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setReset(false)}>
              Cancel
            </button>
            <button
              className="button primary"
              onClick={() => {
                update({ ...trip, packing: trip.packing.map((i) => ({ ...i, packed: false })) });
                setReset(false);
              }}
            >
              Uncheck all
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
export function Budget({ trip, update, notify }: TripProps) {
  const total = tripTotals(trip);
  const [editing, setEditing] = useState<Expense | null>(null);
  const categories: Expense['category'][] = [
    'food',
    'activities',
    'transport',
    'shopping',
    'other',
  ];
  const breakdown = [
    { label: 'Flights', value: total.flight, color: '#174d42' },
    { label: 'Stays', value: total.stay, color: '#80a994' },
    { label: 'Rental car', value: total.car, color: '#beca85' },
    ...categories.map((c, i) => ({
      label: c[0].toUpperCase() + c.slice(1),
      value: trip.expenses.filter((e) => e.category === c).reduce((n, e) => n + e.amount, 0),
      color: ['#c1855b', '#7494ad', '#a199bb', '#c0ab68', '#aeb5bd'][i],
    })),
  ];
  return (
    <>
      <SectionHeading
        eyebrow="SPEND ON WHAT MATTERS"
        title="A little clarity goes a long way."
        description="All amounts are in your planning currency. Chosen quotes plus other expenses make up your planned total."
        action={
          <button
            className="button primary"
            onClick={() =>
              setEditing({ id: uid(), title: '', category: 'food', amount: 0, paid: false })
            }
          >
            <Plus size={17} />
            Add expense
          </button>
        }
      />
      <div className="budget-summary">
        <div className="budget-main">
          <span className="eyebrow">PLANNED TOTAL</span>
          <h2>{money(total.planned, trip.currency)}</h2>
          <span>
            of {money(trip.budget, trip.currency)} budget · {trip.travelers} adults
          </span>
          <Progress
            value={trip.budget ? (total.planned / trip.budget) * 100 : 0}
            label="Budget used"
          />
          <div className="inline between">
            <strong className={total.remaining < 0 ? 'danger-text' : ''}>
              {money(Math.abs(total.remaining), trip.currency)}{' '}
              {total.remaining < 0 ? 'over budget' : 'unallocated'}
            </strong>
            <span>{money(total.planned / trip.travelers, trip.currency)} / person</span>
          </div>
        </div>
        <div className="budget-mini">
          <Wallet size={25} />
          <strong>{money(total.committed, trip.currency)}</strong>
          <span>Booked or marked paid</span>
          <small>Based on your entries, not bank transactions</small>
        </div>
      </div>
      <div className="budget-bar" aria-label="Expense breakdown">
        {breakdown
          .filter((b) => b.value > 0)
          .map((b) => (
            <span
              key={b.label}
              title={`${b.label}: ${money(b.value, trip.currency)}`}
              style={{ width: `${(b.value / (total.planned || 1)) * 100}%`, background: b.color }}
            />
          ))}
      </div>
      <div className="budget-legend">
        {breakdown.map((b) => (
          <div key={b.label}>
            <span style={{ background: b.color }} />
            {b.label}
            <strong>{money(b.value, trip.currency)}</strong>
          </div>
        ))}
      </div>
      <SectionHeading
        title="Chosen bookings"
        description="These totals come from your selected flight, hotel and rental quotes."
      />
      {trip.offers.some((o) => o.selected) ? (
        <div className="expense-list">
          {trip.offers
            .filter((o) => o.selected)
            .map((o) => (
              <div className="expense-row" key={o.id}>
                <div>
                  <strong>{o.name}</strong>
                  <small>
                    {o.kind} · {o.units} × {money(o.price, trip.currency)} +{' '}
                    {money(o.fees, trip.currency)} fees
                  </small>
                </div>
                <Tag tone={o.booked ? 'green' : 'neutral'}>{o.booked ? 'Booked' : 'Planned'}</Tag>
                <strong>{money(offerTotal(o), trip.currency)}</strong>
              </div>
            ))}
        </div>
      ) : (
        <p className="notice">
          Choose a quote in Flights, Stays or Transport to include it here. Saving a quote alone
          does not affect the budget.
        </p>
      )}
      <SectionHeading
        title="Everything else"
        description="Meals, activities, local transport and the unexpected little things."
      />
      {!trip.expenses.length ? (
        <Empty title="Leave room for the good stuff">
          Add estimated or paid expenses to keep your total realistic.
        </Empty>
      ) : (
        <div className="expense-list">
          {trip.expenses.map((e) => (
            <div className="expense-row" key={e.id}>
              <CheckButton
                checked={e.paid}
                label={`Mark ${e.title} paid`}
                onClick={() =>
                  update({
                    ...trip,
                    expenses: trip.expenses.map((x) =>
                      x.id === e.id ? { ...x, paid: !x.paid } : x,
                    ),
                  })
                }
              />
              <button className="expense-edit" onClick={() => setEditing(e)}>
                <strong>{e.title}</strong>
                <small>
                  {e.category} · {e.paid ? 'paid' : 'estimated'} · click to edit
                </small>
              </button>
              <strong>{money(e.amount, trip.currency)}</strong>
              <button
                className="icon-button"
                aria-label={`Remove expense ${e.title}`}
                onClick={() => {
                  update({ ...trip, expenses: trip.expenses.filter((x) => x.id !== e.id) });
                  notify('Expense removed');
                }}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
      <CurrencyHelper to={trip.currency} defaultFrom={trip.destination.currency} />
      <p className="fineprint">
        No automatic currency conversion. Convert quotes to {trip.currency} before entering them.
        Avoid adding bookings again as expenses.
      </p>
      {editing && (
        <Modal
          title={trip.expenses.some((e) => e.id === editing.id) ? 'Edit expense' : 'Add an expense'}
          onClose={() => setEditing(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editing.title.trim()) return;
              update({
                ...trip,
                expenses: trip.expenses.some((x) => x.id === editing.id)
                  ? trip.expenses.map((x) => (x.id === editing.id ? editing : x))
                  : [...trip.expenses, editing],
              });
              setEditing(null);
              notify('Expense saved');
            }}
          >
            <Field label="What is it for?">
              <input
                required
                maxLength={150}
                autoFocus
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                placeholder="e.g. Food budget for two"
              />
            </Field>
            <div className="form-grid">
              <Field label={`Total amount (${trip.currency})`}>
                <input
                  type="number"
                  required
                  min="0"
                  max="100000000"
                  step="0.01"
                  value={editing.amount}
                  onChange={(e) => setEditing({ ...editing, amount: Number(e.target.value) })}
                />
              </Field>
              <Field label="Category">
                <select
                  value={editing.category}
                  onChange={(e) =>
                    setEditing({ ...editing, category: e.target.value as Expense['category'] })
                  }
                >
                  {categories.map((c) => (
                    <option value={c} key={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <label className="inline">
              <input
                type="checkbox"
                checked={editing.paid}
                onChange={(e) => setEditing({ ...editing, paid: e.target.checked })}
              />
              <Check size={16} />
              Already paid
            </label>
            <div className="modal-actions">
              <button className="button secondary" type="button" onClick={() => setEditing(null)}>
                Cancel
              </button>
              <button className="button primary">Save expense</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
