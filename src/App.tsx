import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Armchair,
  BedDouble,
  CalendarDays,
  Car,
  Check,
  Compass,
  Copy,
  Download,
  ExternalLink,
  LayoutDashboard,
  Leaf,
  LockKeyhole,
  Luggage,
  Menu,
  MoreHorizontal,
  Plane,
  Plus,
  Printer,
  Search,
  Settings2,
  Share2,
  Sparkles,
  Wallet,
  X,
  MapPin,
  Pencil,
  Trash2,
  Heart,
} from 'lucide-react';
import {
  emptyStore,
  readStore,
  STORAGE_KEY,
  uid,
  tripSchema,
  preferencesSchema,
  type AppStore,
  type Destination,
  type Trip,
} from './lib/model';
import { addDays, dateRange, daysBetween, money, today, tripDays, prettyDate } from './lib/dates';
import { destinations, imagePath } from './data/destinations';
import { newTrip, buildPacking, tripTotals } from './lib/planner';
import { decodeTrip, downloadFile, encodeTrip } from './lib/sharing';
import { fetchWeather, type Weather } from './lib/weather';
import { itineraryICS } from './lib/calendar';
import { Empty, External, Modal, SectionHeading, Tag } from './components/UI';
import { TripForm } from './components/TripForm';
import { Flights, Stays, Transport } from './components/Offers';
import { Itinerary } from './components/Itinerary';
import { Packing, Budget } from './components/PackingBudget';
import { CalendarPage } from './components/CalendarPage';
import { Settings } from './components/Settings';
import { Airport } from './components/Airport';
import { Overview } from './components/Overview';
const tabs = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'flights', label: 'Flights', icon: Plane },
  { id: 'stays', label: 'Stays', icon: BedDouble },
  { id: 'transport', label: 'Transport', icon: Car },
  { id: 'itinerary', label: 'Itinerary', icon: MapPin },
  { id: 'packing', label: 'Packing', icon: Luggage },
  { id: 'budget', label: 'Budget', icon: Wallet },
  { id: 'airport', label: 'Airport', icon: Armchair },
];
function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark">
        <svg width="25" height="25" viewBox="0 0 64 64" aria-hidden="true">
          <path d="M10 50 30 12l22 38H38l-8-16-8 16Z" fill="currentColor" />
          <circle cx="50" cy="13" r="5" fill="currentColor" />
        </svg>
      </span>
      awaywell<span className="brand-period">.</span>
    </span>
  );
}
export default function App() {
  const [offline, setOffline] = useState(!navigator.onLine);
  useEffect(() => {
    const on = () => setOffline(false),
      off = () => setOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  const [initial] = useState(readStore);
  const [store, setStore] = useState<AppStore>(initial.data);
  const [storageError, setStorageError] = useState(initial.error);
  const [saveBlocked, setSaveBlocked] = useState(!!initial.error);
  const [page, setPage] = useState('trips');
  const [activeId, setActiveId] = useState('');
  const [tab, setTab] = useState('overview');
  const [menu, setMenu] = useState(false);
  const [form, setForm] = useState<{
    destination?: Destination;
    dates?: { start: string; end: string };
    existing?: Trip;
  } | null>(null);
  const [toast, setToast] = useState('');
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [remove, setRemove] = useState<Trip | null>(null);
  const [share, setShare] = useState('');
  const [sharedTrip, setSharedTrip] = useState<Trip | null>(null);
  const [shareError, setShareError] = useState('');
  const [weather, setWeather] = useState<Record<string, Weather>>({});
  const [weatherState, setWeatherState] = useState('');
  const [more, setMore] = useState(false);
  const [tripSearch, setTripSearch] = useState('');
  const [viewFilter, setViewFilter] = useState('all');
  const active = store.trips.find((t) => t.id === activeId);
  const firstLoad = useRef(true);
  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 5000);
  }, []);
  useEffect(() => {
    if (firstLoad.current) {
      firstLoad.current = false;
      return;
    }
    if (saveBlocked) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
      setStorageError('');
    } catch {
      setStorageError(
        'Changes are only in memory: browser storage is full or unavailable. Export a backup in Preferences now.',
      );
    }
  }, [store, saveBlocked]);
  useEffect(() => {
    function readHash() {
      const hash = location.hash.slice(1);
      if (hash === 'main-content') {
        document.getElementById('main-content')?.focus();
        return;
      }
      if (hash.startsWith('share=')) {
        try {
          setSharedTrip(decodeTrip(hash.slice(6)));
        } catch (e) {
          setShareError(e instanceof Error ? e.message : 'Shared trip could not be opened.');
        }
      } else if (hash.startsWith('trip=')) {
        const params = new URLSearchParams(hash);
        setActiveId(params.get('trip') || '');
        setTab(tabs.some((t) => t.id === params.get('tab')) ? params.get('tab')! : 'overview');
        setPage('trip');
      } else if (hash === 'calendar' || hash === 'settings') {
        setPage(hash);
      } else setPage('trips');
    }
    readHash();
    window.addEventListener('hashchange', readHash);
    return () => window.removeEventListener('hashchange', readHash);
  }, []);
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setSaveBlocked(true);
        setStorageError(
          'Awaywell data changed in another tab. Export any unsaved work here, then reload this page before continuing.',
        );
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  function navigate(next: string, id?: string, nextTab = 'overview') {
    setMenu(false);
    setMore(false);
    setWeatherState('');
    if (next === 'trip') {
      setPage('trip');
      setActiveId(id || activeId);
      setTab(nextTab);
      history.replaceState(null, '', `#trip=${id || activeId}&tab=${nextTab}`);
    } else {
      setPage(next);
      history.replaceState(null, '', next === 'trips' ? location.pathname : `#${next}`);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function goTab(next: string) {
    if (next === 'calendar' || next === 'settings') navigate(next);
    else navigate('trip', activeId, next);
  }
  function updateTrip(t: Trip) {
    const valid = tripSchema.safeParse(t);
    if (!valid.success) {
      notify('This change could not be saved: ' + valid.error.issues[0].message);
      return;
    }
    setStore((s) => ({ ...s, trips: s.trips.map((old) => (old.id === t.id ? t : old)) }));
  }
  function addTrip(t: Trip) {
    if (store.trips.length >= 100) {
      notify('This device has 100 trips. Export a backup and remove a trip before adding another.');
      return;
    }
    setStore((s) => ({ ...s, trips: [...s.trips, t] }));
    setForm(null);
    navigate('trip', t.id);
    notify('Your trip is ready. Make it your own.');
  }
  function example() {
    const existing = store.trips.find((t) => t.demo);
    if (existing) {
      navigate('trip', existing.id);
      return;
    }
    const demo = newTrip(
      {
        destination: destinations[0],
        origin: store.preferences.origin || 'SFO',
        start: addDays(today(), 35),
        end: addDays(today(), 40),
        travelers: 2,
        rooms: 1,
        budget: 3000,
        currency: store.preferences.currency,
        pace: 'balanced',
        interests: ['Culture', 'Food', 'Learning'],
        title: 'A slower kind of Lisbon',
      },
      store.preferences,
      true,
    );
    addTrip(demo);
  }
  function duplicate(t: Trip) {
    const copy = {
      ...t,
      id: uid(),
      title: t.title + ' · copy',
      demo: false,
      createdAt: today(),
      packing: t.packing.map((i) => ({ ...i, id: uid(), packed: false })),
      activities: t.activities.map((a) => ({ ...a, id: uid(), done: false })),
      tasks: t.tasks.map((a) => ({ ...a, id: uid(), done: false })),
      offers: [],
      expenses: [],
    };
    addTrip(copy);
    notify('Trip duplicated. Quotes and expenses start fresh.');
  }
  async function loadWeather() {
    if (!active) return;
    const id = active.id;
    setWeatherState('loading');
    try {
      const result = await fetchWeather(active.destination, active.start, active.end);
      setWeather((w) => ({ ...w, [id]: result }));
      setWeatherState(result.days.length ? '' : 'No forecast is available for these dates yet.');
    } catch (e) {
      setWeatherState(e instanceof Error ? e.message : 'Forecast unavailable.');
    }
  }
  function shareTrip() {
    if (!active) return;
    try {
      setShare(encodeTrip(active));
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Could not create a share link.');
    }
  }
  const tripProps = active ? { trip: active, update: updateTrip, notify } : null;
  const visibleTrips = store.trips.filter(
    (t) =>
      (viewFilter === 'all' || (viewFilter === 'upcoming' ? t.end >= today() : t.end < today())) &&
      `${t.title} ${t.destination.name}`.toLowerCase().includes(tripSearch.toLowerCase()),
  );
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <div
        onKeyDown={(e) => {
          if (e.key === 'Escape') setMenu(false);
        }}
        className={`app-shell ${menu ? 'menu-open' : ''}`}
      >
        <aside id="sidebar" className="sidebar">
          <button
            className="icon-button close-mobile-menu"
            aria-label="Close navigation"
            onClick={() => setMenu(false)}
          >
            <X size={20} />
          </button>
          <button
            className="brand-button"
            onClick={() => navigate('trips')}
            aria-label="Awaywell home"
          >
            <Brand />
          </button>
          <div className="sidebar-tagline">YOUR TIME AWAY, WELL PLANNED.</div>
          <button
            className="button primary new-trip"
            onClick={() => {
              setForm({});
              setMenu(false);
            }}
          >
            <Plus size={18} />
            Plan a trip
          </button>
          <nav className="primary-nav" aria-label="Main navigation">
            <button
              className={page === 'trips' || page === 'trip' ? 'active' : ''}
              onClick={() => navigate('trips')}
            >
              <Compass size={20} />
              My trips{store.trips.length > 0 && <span>{store.trips.length}</span>}
            </button>
            <button
              className={page === 'calendar' ? 'active' : ''}
              onClick={() => navigate('calendar')}
            >
              <CalendarDays size={20} />
              My calendar
            </button>
            <button
              className={page === 'settings' ? 'active' : ''}
              onClick={() => navigate('settings')}
            >
              <Settings2 size={20} />
              Preferences
            </button>
          </nav>
          {store.trips.length > 0 && (
            <div className="sidebar-trips">
              <p className="eyebrow">ON THE HORIZON</p>
              {[...store.trips]
                .filter((t) => t.end >= today())
                .slice(-4)
                .reverse()
                .map((t) => (
                  <button
                    key={t.id}
                    className={page === 'trip' && activeId === t.id ? 'active' : ''}
                    onClick={() => navigate('trip', t.id)}
                  >
                    <img src={imagePath(t.destination)} alt="" />
                    <span>
                      <strong>{t.destination.name}</strong>
                      <small>
                        {prettyDate(t.start)} – {prettyDate(t.end)}
                      </small>
                    </span>
                  </button>
                ))}
            </div>
          )}
          <div className="sidebar-bottom">
            <div className="sidebar-note">
              <Leaf size={20} />
              <p>
                More moments.
                <br />
                Fewer open tabs.
              </p>
            </div>
            <div className="local-status">
              <LockKeyhole size={14} />
              <span>Saved on this device</span>
            </div>
            <button className="profile-button" onClick={() => navigate('settings')}>
              <span>
                {store.preferences.name ? store.preferences.name.slice(0, 1).toUpperCase() : 'A'}
              </span>
              <div>
                <strong>{store.preferences.name || 'Your travel space'}</strong>
                <small>No account needed</small>
              </div>
              <Settings2 size={16} />
            </button>
          </div>
        </aside>
        {menu && (
          <button
            className="menu-scrim"
            aria-label="Close navigation"
            onClick={() => setMenu(false)}
          />
        )}
        <div className="main-shell">
          <header className="topbar">
            <div className="inline">
              <button
                className="icon-button mobile-menu"
                onClick={() => setMenu(!menu)}
                aria-label="Open navigation"
                aria-expanded={menu}
                aria-controls="sidebar"
              >
                <Menu size={22} />
              </button>
              <span className="breadcrumbs">
                <button onClick={() => navigate('trips')}>My travel space</button>
                <span>/</span>
                <strong>
                  {page === 'trip' && active
                    ? active.destination.name
                    : page === 'calendar'
                      ? 'My calendar'
                      : page === 'settings'
                        ? 'Preferences'
                        : 'My trips'}
                </strong>
              </span>
            </div>
            <div className="topbar-right">
              <span className="save-label">
                <Check size={14} />
                {storageError ? 'Check storage' : 'Local auto-save'}
              </span>
              <button
                className="avatar"
                onClick={() => navigate('settings')}
                aria-label="Preferences"
              >
                {store.preferences.name?.slice(0, 1).toUpperCase() || 'A'}
              </button>
            </div>
          </header>
          <main id="main-content" tabIndex={-1}>
            {offline && (
              <div className="notice" role="status">
                You’re offline. Keep working on your saved trip; searches, forecasts and exchange
                rates need an internet connection.
              </div>
            )}
            {storageError && (
              <div className="storage-alert" role="alert">
                {storageError}
                <button className="text-link" onClick={() => navigate('settings')}>
                  Manage backups
                </button>
              </div>
            )}
            {page === 'trips' && (
              <>
                <div className="home-heading">
                  <div>
                    <p className="eyebrow">A LITTLE SOMETHING TO LOOK FORWARD TO</p>
                    <h1>
                      {store.preferences.name
                        ? `Where to next, ${store.preferences.name}?`
                        : 'Make room for your next adventure.'}
                    </h1>
                    <p className="muted">All the little details. One lovely trip.</p>
                  </div>
                  <span className="home-spark">
                    <Sparkles size={25} />
                  </span>
                </div>
                {!store.trips.length && (
                  <section
                    className="welcome-hero"
                    style={{
                      backgroundImage: `linear-gradient(90deg,rgba(17,44,39,.85),rgba(17,44,39,.18)),url(${imagePath(destinations[0])})`,
                    }}
                  >
                    <div>
                      <span className="hero-kicker">
                        <span /> LESS PLANNING. MORE BEING THERE.
                      </span>
                      <h2>
                        Your time away,
                        <br />
                        <em>well planned.</em>
                      </h2>
                      <p>
                        From finding a free weekend to that final suitcase check. A thoughtful place
                        for every part of your trip.
                      </p>
                      <div className="inline wrap">
                        <button className="button lime" onClick={() => setForm({})}>
                          <Plus size={18} />
                          Plan my first trip
                        </button>
                        <button className="hero-example" onClick={example}>
                          Explore an example
                          <ExternalLink size={15} />
                        </button>
                      </div>
                    </div>
                    <div className="hero-location">
                      <MapPin size={14} />
                      Lisbon, Portugal
                    </div>
                  </section>
                )}
                {store.trips.length > 0 && (
                  <>
                    <SectionHeading
                      title="Your trips"
                      action={
                        <button className="button primary" onClick={() => setForm({})}>
                          <Plus size={17} />
                          New trip
                        </button>
                      }
                    />
                    <div className="inline between wrap trip-filters">
                      <div className="chip-group">
                        {['all', 'upcoming', 'past'].map((f) => (
                          <button
                            className={`chip ${viewFilter === f ? 'active' : ''}`}
                            key={f}
                            onClick={() => setViewFilter(f)}
                          >
                            {f === 'all'
                              ? 'All trips'
                              : f === 'upcoming'
                                ? 'Upcoming'
                                : 'Past trips'}
                          </button>
                        ))}
                      </div>
                      <label className="trip-search">
                        <Search size={17} />
                        <input
                          aria-label="Search trips"
                          placeholder="Find a trip"
                          value={tripSearch}
                          onChange={(e) => setTripSearch(e.target.value)}
                        />
                      </label>
                    </div>
                    <div className="trip-grid">
                      {visibleTrips.map((t) => (
                        <button
                          className="trip-card"
                          key={t.id}
                          onClick={() => navigate('trip', t.id)}
                        >
                          <div className="trip-card-photo">
                            <img
                              src={imagePath(t.destination)}
                              alt={
                                t.destination.image
                                  ? `${t.destination.name} cityscape`
                                  : 'Travel inspiration'
                              }
                            />
                            <Tag tone="white">
                              {t.demo
                                ? 'Example trip'
                                : t.end < today()
                                  ? 'Memories'
                                  : daysBetween(today(), t.start) <= 0
                                    ? 'You’re away'
                                    : `${daysBetween(today(), t.start)} days to go`}
                            </Tag>
                          </div>
                          <div className="trip-card-body">
                            <p className="eyebrow">{t.destination.country || 'YOUR DESTINATION'}</p>
                            <h3>{t.title}</h3>
                            <p>
                              <CalendarDays size={14} />
                              {dateRange(t.start, t.end)}
                            </p>
                            <div className="inline between">
                              <span>
                                {t.travelers} adults · {daysBetween(t.start, t.end)} nights
                              </span>
                              <strong>{money(t.budget, t.currency)} budget</strong>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                    {!visibleTrips.length && (
                      <Empty title="No trips here yet">
                        Try another filter or start planning something new.
                      </Empty>
                    )}
                  </>
                )}
                <SectionHeading
                  eyebrow="A LITTLE INSPIRATION"
                  title="Somewhere that feels like you."
                  description="Choose a destination. We’ll help with the details."
                  action={
                    <button className="text-link" onClick={() => setForm({})}>
                      Explore all destinations
                    </button>
                  }
                />
                <div className="inspiration-grid">
                  {[destinations[0], destinations[1], destinations[2], destinations[6]].map((d) => (
                    <button
                      className="inspiration-card"
                      key={d.id}
                      onClick={() => setForm({ destination: d })}
                    >
                      <img src={imagePath(d)} alt={`${d.name} cityscape`} loading="lazy" />
                      <div>
                        <span>{d.country}</span>
                        <h3>{d.name}</h3>
                        <p>{d.tagline}</p>
                      </div>
                      <span className="destination-save">
                        <Plus size={18} />
                      </span>
                    </button>
                  ))}
                </div>
                <div className="home-features">
                  <div>
                    <CalendarDays size={23} />
                    <h3>Find the time.</h3>
                    <p>Bring your calendar. Find a window that actually works.</p>
                    <button className="text-link" onClick={() => navigate('calendar')}>
                      Find my free dates
                    </button>
                  </div>
                  <div>
                    <Wallet size={23} />
                    <h3>See the whole picture.</h3>
                    <p>Compare all-in quotes, keep your budget in view.</p>
                    <button className="text-link" onClick={example}>
                      Try an example trip
                    </button>
                  </div>
                  <div>
                    <Heart size={23} />
                    <h3>Make it yours.</h3>
                    <p>Your pace, your essentials, your kind of good day.</p>
                    <button className="text-link" onClick={() => navigate('settings')}>
                      Set my preferences
                    </button>
                  </div>
                </div>
                <footer className="page-footer">
                  <span>Made for getting out there.</span>
                  <div>
                    <span>Free · No account · No ads</span>
                    <External href="https://github.com/Jameslovecs/awaywell">Open source</External>
                  </div>
                </footer>
              </>
            )}
            {page === 'trip' && active && tripProps && (
              <>
                {active.demo && (
                  <div className="demo-banner">
                    <Sparkles size={15} />
                    You’re exploring an example. Change anything, or start your own trip.
                    <button onClick={() => setForm({})}>Plan my trip</button>
                  </div>
                )}
                <section
                  className="trip-hero"
                  style={{
                    backgroundImage: `linear-gradient(90deg,rgba(17,37,35,.82),rgba(17,37,35,.12)),url(${imagePath(active.destination)})`,
                  }}
                >
                  <div>
                    <p className="hero-kicker">
                      <MapPin size={14} />
                      {active.destination.name.toUpperCase()},{' '}
                      {active.destination.country.toUpperCase()}
                    </p>
                    <h1>{active.title}</h1>
                    <p className="trip-hero-meta">
                      <CalendarDays size={16} />
                      {dateRange(active.start, active.end)}
                      <span>·</span>
                      {daysBetween(active.start, active.end)} nights<span>·</span>
                      {active.travelers} adults
                    </p>
                    <div className="inline wrap">
                      {active.interests.slice(0, 4).map((i) => (
                        <span className="hero-chip" key={i}>
                          {i}
                        </span>
                      ))}
                      <span className="hero-chip">{active.pace} pace</span>
                    </div>
                  </div>
                  <div className="hero-actions">
                    <button onClick={shareTrip}>
                      <Share2 size={16} />
                      Share itinerary
                    </button>
                    <button
                      className="icon-button"
                      aria-label="More trip actions"
                      onClick={() => setMore(!more)}
                      aria-expanded={more}
                    >
                      <MoreHorizontal size={20} />
                    </button>
                    {more && (
                      <div className="dropdown">
                        <button
                          onClick={() => {
                            setForm({ existing: active });
                            setMore(false);
                          }}
                        >
                          <Pencil size={16} />
                          Edit trip details
                        </button>
                        <button
                          onClick={() => {
                            duplicate(active);
                            setMore(false);
                          }}
                        >
                          <Copy size={16} />
                          Duplicate trip
                        </button>
                        <button
                          onClick={() => {
                            setMore(false);
                            window.print();
                          }}
                        >
                          <Printer size={16} />
                          Print trip summary
                        </button>
                        <button
                          onClick={() => {
                            setMore(false);
                            downloadFile(
                              'awaywell-itinerary.ics',
                              itineraryICS(active),
                              'text/calendar',
                            );
                          }}
                        >
                          <Download size={16} />
                          Export calendar
                        </button>
                        <button
                          className="danger-text"
                          onClick={() => {
                            setRemove(active);
                            setMore(false);
                          }}
                        >
                          <Trash2 size={16} />
                          Delete trip
                        </button>
                      </div>
                    )}
                  </div>
                </section>
                <nav className="trip-tabs" aria-label="Trip sections">
                  {tabs.map((t) => (
                    <button
                      key={t.id}
                      className={tab === t.id ? 'active' : ''}
                      aria-current={tab === t.id ? 'page' : undefined}
                      onClick={() => goTab(t.id)}
                    >
                      <t.icon size={17} />
                      {t.label}
                    </button>
                  ))}
                </nav>
                <div className="trip-content">
                  {tab === 'overview' && (
                    <Overview
                      {...tripProps}
                      busy={store.busy}
                      navigate={goTab}
                      weather={weather[active.id]}
                      loadWeather={loadWeather}
                      weatherState={weatherState}
                    />
                  )}{' '}
                  {tab === 'flights' && <Flights {...tripProps} busy={store.busy} />}{' '}
                  {tab === 'stays' && <Stays {...tripProps} />}{' '}
                  {tab === 'transport' && <Transport {...tripProps} />}{' '}
                  {tab === 'itinerary' && <Itinerary {...tripProps} />}{' '}
                  {tab === 'packing' && (
                    <Packing
                      {...tripProps}
                      preferences={store.preferences}
                      weather={weather[active.id]}
                    />
                  )}{' '}
                  {tab === 'budget' && <Budget {...tripProps} />}{' '}
                  {tab === 'airport' && (
                    <Airport
                      {...tripProps}
                      preferences={store.preferences}
                      onPreferences={() => navigate('settings')}
                    />
                  )}
                </div>
              </>
            )}
            {page === 'trip' && !active && (
              <Empty
                title="This trip isn’t on this device"
                action={
                  <button className="button primary" onClick={() => navigate('trips')}>
                    Go to my trips
                  </button>
                }
              >
                Trip data is saved per browser. Restore a backup, or ask for a shared itinerary
                link.
              </Empty>
            )}
            {page === 'calendar' && (
              <CalendarPage
                events={store.busy}
                preferences={store.preferences}
                onChange={(busy) => {
                  if (busy.length > 10000) {
                    notify('Calendar limit reached. Clear old events before importing more.');
                    return;
                  }
                  setStore((s) => ({ ...s, busy }));
                }}
                onPlan={(dates) => setForm({ dates })}
                notify={notify}
              />
            )}
            {page === 'settings' && (
              <Settings
                store={store}
                onPreferences={(preferences) => {
                  const result = preferencesSchema.safeParse(preferences);
                  if (!result.success) {
                    notify('Preference limit reached. Remove an item before adding another.');
                    return;
                  }
                  setStore((s) => ({ ...s, preferences }));
                }}
                onRestore={(s) => {
                  setSaveBlocked(false);
                  setStorageError('');
                  setStore(s);
                }}
                onReset={() => {
                  setSaveBlocked(false);
                  setStorageError('');
                  setStore(emptyStore());
                  navigate('trips');
                  notify('Local data deleted');
                }}
                notify={notify}
                storageError={storageError}
              />
            )}
          </main>
        </div>
      </div>
      {form && (
        <TripForm
          preferences={store.preferences}
          initialDestination={form.destination}
          dates={form.dates}
          existing={form.existing}
          onClose={() => setForm(null)}
          onSave={(t) => {
            if (form.existing) {
              updateTrip(t);
              setWeather((w) => {
                const next = { ...w };
                delete next[t.id];
                return next;
              });
              setForm(null);
              notify('Trip updated');
            } else addTrip(t);
          }}
        />
      )}
      {remove && (
        <Modal title="Delete this trip?" onClose={() => setRemove(null)}>
          <p>
            “{remove.title}” and its quotes, notes, itinerary and packing list will be removed from
            this device. Export a backup first if you want to keep a copy.
          </p>
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setRemove(null)}>
              Keep trip
            </button>
            <button
              className="button danger"
              onClick={() => {
                setStore((s) => ({ ...s, trips: s.trips.filter((t) => t.id !== remove.id) }));
                setRemove(null);
                navigate('trips');
                notify('Trip deleted');
              }}
            >
              Delete trip
            </button>
          </div>
        </Modal>
      )}
      {share && (
        <Modal title="Good plans are worth sharing." onClose={() => setShare('')}>
          <p>
            Anyone with this link can view and save a copy of your itinerary. Changes you make later
            won’t update their copy.
          </p>
          <div className="notice">
            <strong>Included:</strong> trip title, destination, origin, dates, travelers, interests
            and itinerary titles, times and places.
            <br />
            <strong>Kept private:</strong> notes, quotes, budget, expenses, packing list, calendar
            and memberships.
          </div>
          <label className="field">
            <span>Your itinerary link</span>
            <textarea readOnly rows={3} value={share} onFocus={(e) => e.target.select()} />
          </label>
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setShare('')}>
              Done
            </button>
            <button
              className="button primary"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(share);
                  notify('Itinerary link copied');
                } catch {
                  notify('Select the link above and copy it manually.');
                }
              }}
            >
              <Copy size={17} />
              Copy link
            </button>
          </div>
        </Modal>
      )}
      {sharedTrip && (
        <Modal
          title="A trip worth looking forward to."
          onClose={() => {
            setSharedTrip(null);
            navigate('trips');
          }}
          wide
        >
          <div className="shared-preview">
            <img src={imagePath(sharedTrip.destination)} alt="Destination inspiration" />
            <div>
              <Tag tone="green">Shared itinerary · snapshot</Tag>
              <h2>{sharedTrip.title}</h2>
              <p>
                {dateRange(sharedTrip.start, sharedTrip.end)} · {sharedTrip.travelers} adults
              </p>
              <p>
                {sharedTrip.destination.name}, {sharedTrip.destination.country}
              </p>
            </div>
          </div>
          <div className="shared-days">
            {tripDays(sharedTrip.start, sharedTrip.end).map((d) => (
              <div key={d}>
                <h3>{prettyDate(d, { weekday: 'short', month: 'short', day: 'numeric' })}</h3>
                {sharedTrip.activities
                  .filter((a) => a.day === d)
                  .map((a) => (
                    <p key={a.id}>
                      <strong>{a.time || 'Any time'}</strong> {a.title} <small>{a.area}</small>
                    </p>
                  ))}
              </div>
            ))}
          </div>
          <p className="notice">
            Save your own editable copy on this device. The sender’s private notes, quotes, budget
            and calendar are not included. No bookings are transferred.
          </p>
          <div className="modal-actions">
            <button
              className="button secondary"
              onClick={() => {
                setSharedTrip(null);
                navigate('trips');
              }}
            >
              Close preview
            </button>
            <button
              className="button primary"
              onClick={() => {
                const t = {
                  ...sharedTrip,
                  id: uid(),
                  packing: buildPacking(sharedTrip, store.preferences.packingTemplate),
                  createdAt: today(),
                };
                setSharedTrip(null);
                addTrip(t);
              }}
            >
              Save my own copy
            </button>
          </div>
        </Modal>
      )}
      {shareError && (
        <Modal
          title="This link couldn’t be opened"
          onClose={() => {
            setShareError('');
            navigate('trips');
          }}
        >
          <p>{shareError}</p>
          <p>Ask the sender to create a fresh itinerary link.</p>
          <button
            className="button primary"
            onClick={() => {
              setShareError('');
              navigate('trips');
            }}
          >
            Continue to Awaywell
          </button>
        </Modal>
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={17} />
          {toast}
          <button aria-label="Dismiss notification" onClick={() => setToast('')}>
            <X size={16} />
          </button>
        </div>
      )}
      {active && (
        <div className="print-summary" aria-hidden="true">
          <h1>Awaywell · {active.title}</h1>
          <p>
            {dateRange(active.start, active.end)} · {active.travelers} adults · {active.origin} to{' '}
            {active.destination.name}
          </p>
          <h2>Budget</h2>
          <p>
            {money(tripTotals(active).planned, active.currency)} planned /{' '}
            {money(active.budget, active.currency)} budget
          </p>
          <h2>Itinerary</h2>
          {tripDays(active.start, active.end).map((d) => (
            <section key={d}>
              <h3>{prettyDate(d, { weekday: 'long', month: 'long', day: 'numeric' })}</h3>
              {active.activities
                .filter((a) => a.day === d)
                .map((a) => (
                  <p key={a.id}>
                    {a.time || 'Any time'} — {a.title}
                    {a.area ? ` · ${a.area}` : ''}
                    <br />
                    {a.notes}
                  </p>
                ))}
            </section>
          ))}
          <h2>Chosen quotes</h2>
          {active.offers
            .filter((o) => o.selected)
            .map((o) => (
              <p key={o.id}>
                {o.name} · {money(o.price * o.units + o.fees, active.currency)} ·{' '}
                {o.booked ? 'Booked' : 'Planned'}
                <br />
                {o.notes}
              </p>
            ))}
          <h2>Packing list (per person)</h2>
          <div className="print-packing">
            {active.packing.map((i) => (
              <p key={i.id}>
                {i.packed ? '☑' : '☐'} {i.label} × {i.quantity}
              </p>
            ))}
          </div>
          <h2>Trip notes</h2>
          <p>{active.notes || 'No notes yet.'}</p>
          <p>
            Generated {today()} · Quotes are saved snapshots. Verify bookings and availability
            directly.
          </p>
        </div>
      )}
    </>
  );
}
