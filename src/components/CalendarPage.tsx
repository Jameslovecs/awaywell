import { useRef, useState } from 'react';
import {
  CalendarDays,
  Upload,
  Plus,
  Trash2,
  LockKeyhole,
  CalendarCheck,
  LoaderCircle,
} from 'lucide-react';
import type { BusyEvent, Preferences } from '../lib/model';
import { uid } from '../lib/model';
import { addDays, dateRange, prettyDate, today } from '../lib/dates';
import { findWindows, parseCalendar } from '../lib/calendar';
import { Empty, Field, Modal, SectionHeading, Tag } from './UI';
export function CalendarPage({
  events,
  preferences,
  onChange,
  onPlan,
  notify,
}: {
  events: BusyEvent[];
  preferences: Preferences;
  onChange: (e: BusyEvent[]) => void;
  onPlan: (dates: { start: string; end: string }) => void;
  notify: (m: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [from, setFrom] = useState(addDays(today(), 7));
  const [to, setTo] = useState(addDays(today(), 67));
  const [nights, setNights] = useState(4);
  const [windows, setWindows] = useState<ReturnType<typeof findWindows> | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [manual, setManual] = useState(false);
  const [title, setTitle] = useState('Busy');
  const [start, setStart] = useState(today());
  const [end, setEnd] = useState(today());
  const [clear, setClear] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  async function importICS(file: File) {
    setLoading(true);
    setError('');
    try {
      if (file.size > 3000000) throw new Error('Choose an .ics file under 3 MB.');
      const { events: incoming, warnings } = parseCalendar(await file.text());
      onChange([...new Map([...events, ...incoming].map((e) => [e.id, e])).values()]);
      setWarnings(warnings);
      setWindows(null);
      notify(
        `${incoming.length} events imported for the next 18 months. Event files stay on this device.`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not import this calendar.');
    } finally {
      setLoading(false);
      if (input.current) input.current.value = '';
    }
  }
  return (
    <>
      <SectionHeading
        eyebrow="MAKE TIME FOR AWAY"
        title="Your next trip starts with a free day."
        description="Import your calendar, find a window, and turn it into a trip."
      />
      <div className="calendar-connect">
        <div className="calendar-connect-icon">
          <CalendarDays size={32} />
        </div>
        <div>
          <h3>A calendar connection, without an account connection.</h3>
          <p>
            Upload an .ics export from Google Calendar, Apple Calendar or Outlook. We read busy
            times locally, including recurring events. Nothing is uploaded.
          </p>
          <div className="inline wrap">
            <button
              className="button primary"
              onClick={() => input.current?.click()}
              disabled={loading}
            >
              {loading ? <LoaderCircle size={17} className="spin" /> : <Upload size={17} />}Import
              calendar
            </button>
            <button className="button secondary" onClick={() => setManual(true)}>
              <Plus size={17} />
              Block dates manually
            </button>
          </div>
          <input
            ref={input}
            hidden
            type="file"
            accept=".ics,text/calendar"
            onChange={(e) => {
              if (e.target.files?.[0]) importICS(e.target.files[0]);
            }}
          />
          <details>
            <summary>How to export your calendar</summary>
            <p>
              Google Calendar: Settings → Import & export → Export. Unzip the download and choose an
              .ics file.
              <br />
              Apple Calendar on Mac: select a calendar → File → Export → Export.
              <br />
              Outlook: export or download your calendar as an .ics file where supported.
            </p>
            <p>
              This is a snapshot, not ongoing sync. Clear and re-import after calendar changes.
              Recurring events are expanded for the next 18 months; timed conflicts use your browser
              timezone. Unknown embedded timezones are flagged.
            </p>
          </details>
        </div>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {warnings.map((w) => (
        <p className="notice amber" key={w}>
          {w}
        </p>
      ))}
      <div className="two-column calendar-layout">
        <section className="panel">
          <SectionHeading
            title="Find your window"
            description="Rank dates by calendar conflicts, then time off needed."
          />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (to < from) {
                setError('The end of the search range must follow the start.');
                return;
              }
              setError('');
              setWindows(findWindows(events, from, to, nights, preferences.homeDays));
            }}
          >
            <div className="form-grid">
              <Field label="Earliest departure">
                <input
                  type="date"
                  min={today()}
                  value={from}
                  required
                  onChange={(e) => {
                    setFrom(e.target.value);
                    setWindows(null);
                  }}
                />
              </Field>
              <Field label="Latest return">
                <input
                  type="date"
                  min={from}
                  max={addDays(from || today(), 365)}
                  value={to}
                  required
                  onChange={(e) => {
                    setTo(e.target.value);
                    setWindows(null);
                  }}
                />
              </Field>
            </div>
            <Field label="Nights away">
              <input
                type="number"
                min="1"
                max="60"
                required
                value={nights}
                onChange={(e) => {
                  setNights(Number(e.target.value));
                  setWindows(null);
                }}
              />
            </Field>
            <button className="button primary full">
              <CalendarCheck size={17} />
              Find available dates
            </button>
          </form>
          <p className="fineprint">
            Assumes full travel days and your days off from Preferences. Public holidays are not
            included. This does not compare fares.
          </p>
          {windows && (
            <div className="window-results">
              {windows.length ? (
                windows.map((w, i) => (
                  <div className="window-result" key={w.start}>
                    <div className="inline between wrap">
                      <strong>{dateRange(w.start, w.end)}</strong>
                      {i === 0 && <Tag tone="green">Best calendar fit</Tag>}
                    </div>
                    <p>
                      {w.daysOff} workday{w.daysOff !== 1 ? 's' : ''} off ·{' '}
                      {w.conflicts
                        ? w.conflicts + ' conflicting event(s)'
                        : 'No imported conflicts'}
                    </p>
                    <button className="button secondary small" onClick={() => onPlan(w)}>
                      Plan these dates
                    </button>
                  </div>
                ))
              ) : (
                <p className="notice">No windows fit. Widen the date range or try fewer nights.</p>
              )}
            </div>
          )}
        </section>
        <section className="panel">
          <SectionHeading title="Your busy dates" action={<Tag>{events.length} events</Tag>} />
          {events.length ? (
            <>
              <div className="busy-events">
                {[...events]
                  .sort((a, b) => a.start.localeCompare(b.start))
                  .slice(0, 60)
                  .map((e) => (
                    <div className="busy-event" key={e.id}>
                      <span className="date-tile">
                        {new Date(e.start).toLocaleDateString('en-US', { month: 'short' })}
                        <strong>{new Date(e.start).getDate()}</strong>
                      </span>
                      <div>
                        <strong>{e.title}</strong>
                        <small>
                          {new Date(e.start).toLocaleDateString('en-US', { weekday: 'short' })}
                          {e.allDay
                            ? ' · All day'
                            : ` · ${new Date(e.start).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`}
                        </small>
                      </div>
                      <button
                        className="icon-button"
                        aria-label={`Remove busy event ${e.title}`}
                        onClick={() => {
                          onChange(events.filter((x) => x.id !== e.id));
                          setWindows(null);
                        }}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
              </div>
              {events.length > 60 && (
                <p className="fineprint">
                  Showing 60 events. All {events.length} are included in availability checks.
                </p>
              )}
              <button className="text-link danger-text" onClick={() => setClear(true)}>
                Clear calendar data
              </button>
            </>
          ) : (
            <Empty title="Keep your plans in the picture">
              Import a calendar or block dates manually. Without busy dates, results use only your
              workweek.
            </Empty>
          )}
          <div className="privacy-note">
            <LockKeyhole size={15} /> Calendar details never appear in shared trip links.
          </div>
        </section>
      </div>
      {manual && (
        <Modal title="Block busy dates" onClose={() => setManual(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (end < start) return;
              onChange([
                ...events,
                {
                  id: uid(),
                  title: title.trim() || 'Busy',
                  start: new Date(start + 'T00:00:00').toISOString(),
                  end: new Date(addDays(end, 1) + 'T00:00:00').toISOString(),
                  allDay: true,
                },
              ]);
              setManual(false);
              setWindows(null);
              notify(`${prettyDate(start)} blocked`);
            }}
          >
            <Field label="Label">
              <input maxLength={150} value={title} onChange={(e) => setTitle(e.target.value)} />
            </Field>
            <div className="form-grid">
              <Field label="From">
                <input
                  type="date"
                  value={start}
                  required
                  onChange={(e) => setStart(e.target.value)}
                />
              </Field>
              <Field label="Through (inclusive)">
                <input
                  type="date"
                  min={start}
                  value={end}
                  required
                  onChange={(e) => setEnd(e.target.value)}
                />
              </Field>
            </div>
            <div className="modal-actions">
              <button className="button secondary" type="button" onClick={() => setManual(false)}>
                Cancel
              </button>
              <button className="button primary">Block dates</button>
            </div>
          </form>
        </Modal>
      )}
      {clear && (
        <Modal title="Clear imported calendar?" onClose={() => setClear(false)}>
          <p>
            This removes all imported and manually blocked dates from Awaywell. Your original
            calendar is unchanged.
          </p>
          <div className="modal-actions">
            <button className="button secondary" onClick={() => setClear(false)}>
              Cancel
            </button>
            <button
              className="button danger"
              onClick={() => {
                onChange([]);
                setClear(false);
                setWindows(null);
                setWarnings([]);
              }}
            >
              Clear busy dates
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
