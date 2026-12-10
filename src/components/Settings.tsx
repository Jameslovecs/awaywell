import { useEffect, useRef, useState } from 'react';
import { Download, Upload, ShieldCheck, Trash2, Plus, Database, LockKeyhole } from 'lucide-react';
import type { AppStore, Preferences } from '../lib/model';
import { STORAGE_KEY } from '../lib/model';
import { networks } from '../data/destinations';
import { downloadFile, parseBackup } from '../lib/sharing';
import { today } from '../lib/dates';
import { External, Field, Modal, SectionHeading } from './UI';
import { SearchPreferences } from './SearchPreferences';
export function Settings({
  store,
  onPreferences,
  onRestore,
  onReset,
  notify,
  storageError,
}: {
  store: AppStore;
  onPreferences: (p: Preferences) => void;
  onRestore: (s: AppStore) => void;
  onReset: () => void;
  notify: (s: string) => void;
  storageError: string;
}) {
  const [newItem, setNewItem] = useState('');
  const [pending, setPending] = useState<AppStore | null>(null);
  const [reset, setReset] = useState(false);
  const [error, setError] = useState('');
  const [offlineReady, setOfflineReady] = useState(false);
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    let active = true;
    navigator.serviceWorker.ready.then(() => {
      if (active) setOfflineReady(true);
    });
    return () => {
      active = false;
    };
  }, []);
  const input = useRef<HTMLInputElement>(null);
  const p = store.preferences;
  async function restore(file: File) {
    try {
      if (file.size > 10000000) throw new Error('Choose a backup under 10 MB.');
      setPending(parseBackup(await file.text()));
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not read backup.');
    } finally {
      if (input.current) input.current.value = '';
    }
  }
  return (
    <>
      <SectionHeading
        title="Preferences"
        description="Defaults for your next search. Changes save on this device."
      />
      <section className="panel saved-search-preferences">
        <h2>Flight and hotel preferences</h2>
        <SearchPreferences
          value={p.search}
          onChange={(search) => onPreferences({ ...p, search })}
        />
        <label className="inline">
          <input
            type="checkbox"
            checked={p.learnFromChoices}
            onChange={(e) => onPreferences({ ...p, learnFromChoices: e.target.checked })}
          />
          Improve ranking from my saved choices
        </label>
        <p className="small muted">
          After you save the same airline or hotel on two searches, it receives a small ranking
          boost. Your explicit requirements always come first. This history stays on this device.
        </p>
        {p.choices.length > 0 && (
          <details>
            <summary>Saved choice history ({p.choices.length})</summary>
            <ul>
              {p.choices
                .slice(-10)
                .reverse()
                .map((c) => (
                  <li key={c.id}>
                    {c.kind === 'flight' ? 'Airline' : 'Hotel'}: {c.label} ·{' '}
                    {new Date(c.selectedAt).toLocaleDateString()}
                  </li>
                ))}
            </ul>
            <button
              className="button secondary"
              onClick={() => {
                onPreferences({ ...p, choices: [] });
                notify('Preference history cleared. Your saved trips are unchanged.');
              }}
            >
              Clear preference history
            </button>
          </details>
        )}
      </section>
      <div className="two-column">
        <section className="panel install-card">
          <h3>Take Awaywell with you.</h3>
          <p className="muted small">
            Install from your browser’s app menu, or choose Share → Add to Home Screen on iPhone. No
            app store account needed.
          </p>
          <p className="notice" role="status">
            {offlineReady
              ? 'Offline copy ready. Your saved plans and packing lists are available without internet.'
              : 'Offline copy is not ready yet. It becomes available after a successful production load in a supported browser.'}
          </p>
          <p className="fineprint">
            Searches, forecasts and reference rates need internet. Browser cache can be cleared, so
            keep a backup of important trips.
          </p>
        </section>
        <section className="panel">
          <h3>The basics</h3>
          <Field label="First name (optional)">
            <input
              value={p.name}
              maxLength={50}
              placeholder="What should we call you?"
              onChange={(e) => onPreferences({ ...p, name: e.target.value })}
            />
          </Field>
          <div className="form-grid">
            <Field label="Home airport or city">
              <input
                value={p.origin}
                maxLength={100}
                onChange={(e) => onPreferences({ ...p, origin: e.target.value.toUpperCase() })}
              />
            </Field>
            <Field label="Planning currency">
              <select
                value={p.currency}
                onChange={(e) =>
                  onPreferences({ ...p, currency: e.target.value as Preferences['currency'] })
                }
              >
                {['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'MXN'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Preferred pace">
            <select
              value={p.pace}
              onChange={(e) => onPreferences({ ...p, pace: e.target.value as Preferences['pace'] })}
            >
              <option value="relaxed">Take it slow</option>
              <option value="balanced">A little of both</option>
              <option value="packed">See more</option>
            </select>
          </Field>
          <p className="field-label">Your usual days off</p>
          <div className="weekday-picker">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, i) => (
              <button
                key={day}
                className={`chip ${p.homeDays.includes(i) ? 'active' : ''}`}
                aria-pressed={p.homeDays.includes(i)}
                onClick={() =>
                  onPreferences({
                    ...p,
                    homeDays: p.homeDays.includes(i)
                      ? p.homeDays.filter((d) => d !== i)
                      : [...p.homeDays, i],
                  })
                }
              >
                {day}
              </button>
            ))}
          </div>
          <p className="fineprint">
            Used by the calendar finder to estimate workdays off. Existing trips keep their original
            settings.
          </p>
        </section>
        <section className="panel">
          <h3>Lounge memberships</h3>
          <p className="muted small">
            Save network names only. We never need card numbers, passwords or financial accounts.
          </p>
          <div className="membership-options">
            {networks.map((n) => (
              <label key={n.id}>
                <input
                  type="checkbox"
                  checked={p.networks.includes(n.id)}
                  onChange={(e) =>
                    onPreferences({
                      ...p,
                      networks: e.target.checked
                        ? [...p.networks, n.id]
                        : p.networks.filter((id) => id !== n.id),
                    })
                  }
                />
                <span>{n.name}</span>
              </label>
            ))}
          </div>
          <p className="fineprint">
            Membership does not guarantee entry. Verify current terms with the operator on each
            trip.
          </p>
        </section>
        <section className="panel">
          <h3>Your always-pack list</h3>
          <p className="muted small">
            These essentials appear in new trips. On existing trips, use Refresh suggestions in
            Packing.
          </p>
          <form
            className="search-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (newItem.trim() && !p.packingTemplate.includes(newItem.trim())) {
                onPreferences({ ...p, packingTemplate: [...p.packingTemplate, newItem.trim()] });
                setNewItem('');
              }
            }}
          >
            <input
              aria-label="Always-pack item"
              value={newItem}
              maxLength={150}
              onChange={(e) => setNewItem(e.target.value)}
              placeholder="e.g. Earplugs"
            />
            <button className="button secondary" aria-label="Add always-pack item">
              <Plus size={18} />
            </button>
          </form>
          {p.packingTemplate.map((item, i) => (
            <div className="template-item" key={i}>
              <span>{item}</span>
              <button
                className="icon-button"
                aria-label={`Remove template ${item}`}
                onClick={() =>
                  onPreferences({
                    ...p,
                    packingTemplate: p.packingTemplate.filter((_, j) => j !== i),
                  })
                }
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </section>
        <section className="panel">
          <div className="inline">
            <Database size={21} />
            <h3>Your data, in your hands.</h3>
          </div>
          <p className="muted small">
            {store.trips.length} trips · {store.busy.length} calendar events · saved in this
            browser. Clearing browser data removes them. There is no account or cloud sync.
          </p>
          <div className="data-buttons">
            <button
              className="button secondary"
              onClick={() => {
                downloadFile(`awaywell-backup-${today()}.json`, JSON.stringify(store, null, 2));
                notify('Backup exported. Store it somewhere private.');
              }}
            >
              <Download size={17} />
              Export full backup
            </button>
            <button className="button secondary" onClick={() => input.current?.click()}>
              <Upload size={17} />
              Restore backup
            </button>
          </div>
          <input
            ref={input}
            type="file"
            hidden
            accept=".json,application/json"
            onChange={(e) => {
              if (e.target.files?.[0]) restore(e.target.files[0]);
            }}
          />
          <p className="fineprint">
            Backups include your notes, calendar event names and quotes. Keep them private. A shared
            trip link includes only an itinerary snapshot.
          </p>
          {storageError && (
            <button
              className="button secondary"
              onClick={() => {
                try {
                  downloadFile('awaywell-recovery.json', localStorage.getItem(STORAGE_KEY) || '{}');
                } catch {
                  setError('Browser storage cannot be accessed.');
                }
              }}
            >
              Export damaged data for recovery
            </button>
          )}
          <button className="text-link danger-text" onClick={() => setReset(true)}>
            Delete all Awaywell data on this device
          </button>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
        </section>
      </div>
      <section className="privacy-card">
        <ShieldCheck size={26} />
        <div>
          <h3>Data and privacy</h3>
          <p>
            Your saved trips, preference history and imported calendar stay in your browser. When
            you search flights or hotels, the route, dates, group size, area and relevant filters
            are sent through Awaywell’s server to SerpApi. Calendar events, names, packing lists and
            saved choice history are not sent. City searches send the city query to Open-Meteo /
            GeoNames. Weather loads only when you request it and sends destination coordinates to
            Open-Meteo. Currency conversion sends only the currency pair to Frankfurter; amounts are
            calculated locally. External search links send the trip details needed for that search.
            Shared links contain itinerary data in the URL fragment, which is readable by anyone you
            send the link to. No analytics, ads, tracking pixels or payment collection.
          </p>
          <p>
            Travel search: <External href="https://serpapi.com/">SerpApi</External> · Airport data:{' '}
            <External href="https://ourairports.com/data/">OurAirports</External> · Weather:{' '}
            <External href="https://open-meteo.com/">Open-Meteo</External> · City data:{' '}
            <External href="https://www.geonames.org/">GeoNames</External> · Photos:{' '}
            <External href="https://github.com/Jameslovecs/awaywell/blob/main/docs/IMAGE-CREDITS.md">
              Unsplash credits
            </External>{' '}
            · <External href="https://github.com/Jameslovecs/awaywell">Source code</External>
          </p>
          <p className="fineprint">
            This free public edition uses Open-Meteo's non-commercial service. Forecasts and
            searches can be rate-limited; your saved trip works without them. Recommendations use
            explicit filters and ranking rules. Booking and payment happen on the provider’s site.
          </p>
        </div>
      </section>
      {pending && (
        <Modal title="Restore this backup?" onClose={() => setPending(null)}>
          <p>
            This backup contains <strong>{pending.trips.length} trips</strong> and{' '}
            <strong>{pending.busy.length} calendar events</strong>. Restoring replaces the data
            currently saved on this device.
          </p>
          <p>Export your current data first if you want to keep both versions.</p>
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setPending(null)}>
              Cancel
            </button>
            <button
              className="button primary"
              onClick={() => {
                onRestore(pending);
                setPending(null);
                notify('Backup restored');
              }}
            >
              Replace with backup
            </button>
          </div>
        </Modal>
      )}
      {reset && (
        <Modal title="Delete all local data?" onClose={() => setReset(false)}>
          <div className="notice amber">
            <LockKeyhole size={20} />
            <p>
              This deletes all trips, calendar imports and preferences from this browser. This
              cannot be undone without an exported backup.
            </p>
          </div>
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setReset(false)}>
              Keep my data
            </button>
            <button
              className="button danger"
              onClick={() => {
                onReset();
                setReset(false);
              }}
            >
              Delete all local data
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
