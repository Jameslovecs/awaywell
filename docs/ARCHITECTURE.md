# Architecture

Awaywell is a static React 19 + TypeScript application built with Vite. This architecture intentionally keeps private travel and calendar data on the visitor's device and does not require a backend, paid inference, or account setup.

## Modules

- `src/App.tsx`: navigation, persistence, trip lifecycle, sharing and printable summary.
- `src/components/`: complete user flows for creation, comparison, calendar, itinerary, packing, budget, airport and settings.
- `src/lib/model.ts`: versioned Zod schemas, storage reader and external URL sanitization.
- `src/lib/planner.ts`: itinerary suggestions, reusable packing logic and budget arithmetic.
- `src/lib/calendar.ts`: ICS import/export, recurrence handling and availability ranking.
- `src/lib/sharing.ts`: private-field stripping, compressed URL snapshots, validated backups and downloads.
- `src/lib/weather.ts`: explicit optional Open-Meteo requests, timeouts and session caching.
- `src/components/CurrencyHelper.tsx`: optional reference-rate conversion with date/source and no transmission of the user's amount.
- `scripts/build-sw.mjs`: content-versioned offline shell emitted after each build.

## Data ownership

One `awaywell.v1` localStorage object contains trips, busy events and preferences. No visitor data is sent to the static host by application code. A public share link contains a compressed, validated trip snapshot in the URL fragment. Fragment data is not included in HTTP requests to the host; anyone holding the full URL can still read it. Share links are not a secret-encryption mechanism.

The explicit public snapshot excludes notes, quotes, expenses, budgets, packing, pre-trip tasks, departure-terminal details, calendars and preferences. It preserves itinerary titles, places, dates and times. Imported shared copies receive a new local ID and packing list. This is snapshot sharing, not collaboration or synchronization.

## Budget invariants

A quote total is `base price × units + total extras`. Flight units are adult round trips; stay units are room-nights; rental units are days. Only one quote per category can be selected. Selected quotes plus expenses form the planned total; only booked selections and paid expenses form committed spend. Saving an unselected quote adds no spend. Planning currency cannot be changed once monetary entries exist.

## Calendar behavior

`ical.js` expands recurring events, EXDATE and overrides. Embedded VTIMEZONE definitions are registered. Transparent and cancelled events are excluded. Travel windows are inclusive calendar dates; busy events have exclusive end instants. Availability ranks by overlap count and then number of normal workdays needed, with configurable days off.

Imports are snapshots, not syncing subscriptions. A changed source calendar should be cleared and re-imported. Events without embedded timezone definitions produce a warning and fall back to local interpretation. Import bounds are enforced to protect the browser from excessive expansion. Timed exports are anchored to UTC using the destination timezone when known; invalid zones and nonexistent DST wall times stay floating with a verification note.

## Security boundaries

- React escapes user text; no `dangerouslySetInnerHTML`, arbitrary script evaluation or third-party HTML injection.
- Saved outbound booking URLs accept only HTTP(S).
- Zod validates imported backups and share payloads and drops unknown keys.
- Share and import input sizes are capped. Validated activity times cannot inject ICS fields.
- No service credentials exist in this app. `.env*` and build/cache output are ignored.
- External links use `noopener noreferrer`. No card numbers, passwords, payment forms or account connectors.
- The data is local, not encrypted at rest. Shared devices/browser extensions can access it. Full backups must be stored privately.

## Extension points not implemented

A production commercial travel marketplace would require separate work for licensed live inventory, provider contracts, OAuth consent and token storage, server-side secrets, cross-device identity/sync, booking lifecycle, refunds/support and operational monitoring. These are not implied by the existing comparison links or local planning tools.
