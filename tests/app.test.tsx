// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';
import App from '../src/App';
import { STORAGE_KEY, emptyStore, defaultPreferences } from '../src/lib/model';
import { newTrip } from '../src/lib/planner';
import { destinations } from '../src/data/destinations';
import { addDays, today } from '../src/lib/dates';
import { decodeTrip } from '../src/lib/sharing';
const seeded = () =>
  newTrip(
    {
      destination: destinations[0],
      origin: 'SFO',
      start: addDays(today(), 30),
      end: addDays(today(), 35),
      travelers: 2,
      rooms: 1,
      budget: 3000,
      currency: 'USD',
      pace: 'balanced',
      interests: ['Culture', 'Food'],
    },
    defaultPreferences,
  );
beforeAll(() => {
  const style = document.createElement('style');
  style.textContent = '.print-summary {display:none}';
  document.head.append(style);
  class MemoryStorage {
    data = new Map<string, string>();
    get length() {
      return this.data.size;
    }
    key(i: number) {
      return [...this.data.keys()][i] ?? null;
    }
    getItem(k: string) {
      return this.data.get(k) ?? null;
    }
    setItem(k: string, v: string) {
      this.data.set(k, String(v));
    }
    removeItem(k: string) {
      this.data.delete(k);
    }
    clear() {
      this.data.clear();
    }
  }
  vi.stubGlobal('localStorage', new MemoryStorage());
  vi.stubGlobal('sessionStorage', new MemoryStorage());
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open');
  };
  window.scrollTo = vi.fn();
});
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  history.replaceState(null, '', '/');
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
function seed() {
  const trip = seeded();
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...emptyStore(), trips: [trip] }));
  history.replaceState(null, '', `#trip=${trip.id}&tab=overview`);
  return trip;
}
async function nav(label: string) {
  await userEvent.click(
    within(screen.getByRole('navigation', { name: 'Trip sections' })).getByRole('button', {
      name: label,
    }),
  );
}
describe('complete product workflows', () => {
  it('creates a real trip through the three-step wizard and persists it', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'My trips' }));
    await user.click(screen.getByRole('button', { name: 'Add a trip manually' }));
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    const dep = screen.getByLabelText('Departure', { exact: true });
    fireEvent.change(dep, { target: { value: addDays(today(), 20) } });
    fireEvent.change(screen.getByLabelText('Return', { exact: true }), {
      target: { value: addDays(today(), 25) },
    });
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await user.type(screen.getByLabelText('Give your trip a name (optional)'), 'My Lisbon escape');
    await user.click(screen.getByRole('button', { name: 'Create my trip' }));
    expect(screen.getByRole('heading', { name: 'My Lisbon escape' })).toBeInTheDocument();
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(data.trips).toHaveLength(1);
    expect(data.trips[0].demo).toBe(false);
    expect(data.trips[0].packing.length).toBeGreaterThan(10);
  });
  it('quotes, selections, bookings and expenses reconcile in the budget', async () => {
    seed();
    const user = userEvent.setup();
    render(<App />);
    await nav('Flights');
    await user.click(screen.getByRole('button', { name: 'Add quote' }));
    await user.type(screen.getByLabelText('Airline / flight option'), 'Airline A · nonstop');
    fireEvent.change(screen.getByLabelText(/Base price/), { target: { value: '540' } });
    fireEvent.change(screen.getByLabelText(/Extra fees/), { target: { value: '60' } });
    await user.click(screen.getByRole('button', { name: 'Save quote' }));
    await user.click(screen.getByRole('button', { name: 'Choose this' }));
    await user.click(screen.getByLabelText('I booked this'));
    await nav('Budget');
    expect(screen.getByRole('heading', { name: '$1,140' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add expense' }));
    await user.type(screen.getByLabelText('What is it for?'), 'Meals for two');
    fireEvent.change(screen.getByLabelText('Total amount (USD)'), { target: { value: '300' } });
    await user.click(screen.getByRole('button', { name: 'Save expense' }));
    expect(screen.getByRole('heading', { name: '$1,440' })).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).trips[0].offers[0].booked).toBe(true);
  });
  it('preserves packing changes on reload and adds custom items', async () => {
    seed();
    const user = userEvent.setup();
    const mounted = render(<App />);
    await nav('Packing');
    await user.click(screen.getByRole('checkbox', { name: 'Pack Travel ID / passport' }));
    await user.type(screen.getByLabelText('New packing item'), 'Noise-cancelling headphones');
    await user.click(screen.getByRole('button', { name: 'Add item' }));
    mounted.unmount();
    render(<App />);
    expect(screen.getByRole('checkbox', { name: 'Pack Travel ID / passport' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(screen.getByText('Noise-cancelling headphones')).toBeInTheDocument();
  });
  it('adds, edits and completes an itinerary plan', async () => {
    seed();
    const user = userEvent.setup();
    render(<App />);
    await nav('Itinerary');
    await user.click(screen.getByRole('button', { name: 'Add a plan' }));
    await user.type(screen.getByLabelText('What would you like to do?'), 'Photography workshop');
    await user.type(screen.getByLabelText('Place or neighborhood'), 'Chiado');
    await user.click(screen.getByRole('button', { name: 'Save plan' }));
    expect(screen.getByRole('heading', { name: 'Photography workshop' })).toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: 'Mark Photography workshop done' }));
    expect(
      screen.getByRole('checkbox', { name: 'Mark Photography workshop done' }),
    ).toHaveAttribute('aria-checked', 'true');
  });
  it('shares an itinerary without private notes or quote information', async () => {
    const trip = seed();
    trip.notes = 'private reservation';
    trip.activities[0].notes = 'private activity';
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...emptyStore(), trips: [trip] }));
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Share itinerary' }));
    const link = (screen.getByLabelText('Your itinerary link') as HTMLTextAreaElement).value;
    const shared = decodeTrip(link.split('#share=')[1]);
    expect(shared.notes).toBe('');
    expect(shared.activities.every((a) => !a.notes)).toBe(true);
    expect(shared.budget).toBe(0);
  });
  it('finds available calendar dates and carries them into trip creation', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'Calendar' }));
    await user.click(screen.getByRole('button', { name: 'Block dates manually' }));
    fireEvent.change(screen.getByLabelText('From', { exact: true }), {
      target: { value: addDays(today(), 7) },
    });
    fireEvent.change(screen.getByLabelText('Through (inclusive)'), {
      target: { value: addDays(today(), 10) },
    });
    await user.click(screen.getByRole('button', { name: 'Block dates' }));
    await user.click(screen.getByRole('button', { name: 'Find available dates' }));
    const window = screen.getAllByRole('button', { name: 'Plan these dates' })[0];
    await user.click(window);
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    const departure = (screen.getByLabelText('Departure', { exact: true }) as HTMLInputElement)
      .value;
    expect(departure > addDays(today(), 10)).toBe(true);
  });
  it('retains malformed storage without overwriting it', async () => {
    localStorage.setItem(STORAGE_KEY, 'BROKEN-USER-DATA');
    render(<App />);
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('unavailable or damaged'),
    );
    expect(localStorage.getItem(STORAGE_KEY)).toBe('BROKEN-USER-DATA');
  });
  it('prevents changing the currency after amounts have been recorded', async () => {
    const trip = seed();
    trip.expenses = [{ id: 'x', title: 'Paid', amount: 50, category: 'other', paid: true }];
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...emptyStore(), trips: [trip] }));
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'More trip actions' }));
    await user.click(screen.getByRole('button', { name: 'Edit trip details' }));
    expect(screen.getByLabelText('Planning currency')).toBeDisabled();
  });
});
