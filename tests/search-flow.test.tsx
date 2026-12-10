// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';
import App from '../src/App';
import { STORAGE_KEY } from '../src/lib/model';
import type { SearchRequest } from '../src/lib/search-model';
import { normalizeFlights, normalizeHotels } from '../server/provider';
import { flightFixture, hotelFixture } from './search-fixtures';

beforeAll(() => {
  class MemoryStorage {
    data = new Map<string, string>();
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
  history.replaceState(null, '', '/');
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
async function fillRoute() {
  const user = userEvent.setup();
  await user.type(screen.getByRole('combobox', { name: 'To' }), 'HND');
  await user.click(screen.getByRole('option', { name: /HND Tokyo/ }));
  return user;
}

describe('search to shortlist product flow', () => {
  it('searches hotels after leaving an unfinished airport field', async () => {
    const requests: SearchRequest[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      if (String(input).endsWith('/status')) return json({ configured: true });
      const q = JSON.parse(String(init?.body)).query as SearchRequest;
      requests.push(q);
      return json({ hotels: normalizeHotels(hotelFixture(), q) });
    });
    render(<App />);
    const user = userEvent.setup();
    await user.type(screen.getByRole('combobox', { name: 'To' }), 'unfinished airport');
    await user.click(screen.getByRole('button', { name: 'Hotels' }));
    await user.type(screen.getByLabelText('Destination', { exact: true }), 'Tokyo');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByText('Test Shinjuku Hotel')).toBeInTheDocument();
    expect(requests[0].destinationAirport).toBe('');
    expect(requests[0].mode).toBe('hotels');
  });
  it('ignores hidden room-count and hotel-date fields in flights-only mode', async () => {
    const requests: SearchRequest[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      if (String(input).endsWith('/status')) return json({ configured: true });
      const q = JSON.parse(String(init?.body)).query as SearchRequest;
      requests.push(q);
      return json({ flights: normalizeFlights(flightFixture(q), q, 'outbound') });
    });
    render(<App />);
    const user = await fillRoute();
    await user.selectOptions(screen.getByLabelText('Rooms'), '4');
    await user.click(screen.getByText('Hotel dates'));
    fireEvent.change(screen.getByLabelText('Hotel check-out'), { target: { value: '' } });
    await user.click(screen.getByRole('button', { name: 'Flights' }));
    await user.selectOptions(screen.getByLabelText('Adults'), '1');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByText('Test Preferred Air')).toBeInTheDocument();
    expect(requests[0].mode).toBe('flights');
    expect(requests[0].checkOut).toBe(requests[0].end);
  });
  it('finds matching flights, resolves a return, shortlists a hotel, and persists the trip and preferences', async () => {
    const requests: Array<{ query: SearchRequest; token?: string; action: string }> = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const path = String(input);
      if (path.endsWith('/status')) return json({ configured: true });
      const data = JSON.parse(String(init?.body)) as { query: SearchRequest; token?: string };
      requests.push({ ...data, action: path });
      if (path.endsWith('/return'))
        return json({
          flights: normalizeFlights(flightFixture(data.query, 'return'), data.query, 'return'),
        });
      return json({
        flights: normalizeFlights(flightFixture(data.query), data.query, 'outbound'),
        hotels: normalizeHotels(hotelFixture(), data.query),
      });
    });
    render(<App />);
    const user = await fillRoute();
    await user.click(screen.getByRole('button', { name: 'Depart after 8 AM' }));
    await user.click(screen.getByRole('button', { name: 'Arrive by 9 PM' }));
    await user.click(screen.getByText('All flight and hotel preferences'));
    fireEvent.change(screen.getByLabelText('Return: depart after'), { target: { value: '08:00' } });
    fireEvent.change(screen.getByLabelText('Return: arrive by'), { target: { value: '21:00' } });
    await user.click(screen.getByLabelText('Use these preferences on future searches'));
    await user.click(screen.getByLabelText('Improve ranking from my saved choices on this device'));
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByText('Test Preferred Air')).toBeInTheDocument();
    expect(screen.queryByText('Test Early Air')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Choose outbound' }));
    const dialog = await screen.findByRole('dialog', { name: 'Choose your return flight' });
    await user.click(await within(dialog).findByRole('button', { name: 'Choose return' }));
    const results = screen.getByRole('region', { name: 'Search results' });
    await user.click(within(results).getByRole('button', { name: /Hotels/ }));
    expect(screen.getByText('Test Shinjuku Hotel')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Shortlist hotel' }));
    await user.click(screen.getByRole('button', { name: 'Save shortlist as a trip' }));
    expect(await screen.findByRole('heading', { name: 'Tokyo trip' })).toBeInTheDocument();
    await waitFor(() =>
      expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).trips).toHaveLength(1),
    );
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(saved.trips[0].offers).toHaveLength(2);
    expect(saved.trips[0].offers[0].price).toBe(800);
    expect(saved.trips[0].offers.every((o: { selected: boolean }) => !o.selected)).toBe(true);
    expect(saved.preferences.search.departAfter).toBe('08:00');
    expect(saved.preferences.choices).toHaveLength(2);
    expect(saved.trips[0].search.destinationAirport).toBe('HND');
    expect(requests[1].token).toBe('test-good');
    expect(requests[1].query.preferences.returnArriveBefore).toBe('21:00');
    await user.click(screen.getByRole('button', { name: 'Search travel' }));
    expect(screen.getByRole('button', { name: 'Depart after 8 AM' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
  it('shows a provider connection failure without fake recommendations and still saves trip details', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) =>
      String(input).endsWith('/status')
        ? json({ configured: false })
        : json({ error: 'Live search is not connected yet.' }, 503),
    );
    render(<App />);
    const user = await fillRoute();
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('not connected');
    expect(screen.queryByText('Recommended')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save trip details' }));
    expect(await screen.findByRole('heading', { name: 'Tokyo trip' })).toBeInTheDocument();
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(saved.trips[0].offers).toHaveLength(0);
  });
  it('validates incomplete inputs and does not send a search request', async () => {
    const fetcher = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json({ configured: true }));
    render(<App />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/destination|airport/i);
    expect(fetcher.mock.calls.filter(([url]) => String(url).endsWith('/search'))).toHaveLength(0);
  });
});
