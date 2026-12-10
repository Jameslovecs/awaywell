# Architecture

Awaywell uses React 19, TypeScript, Vite, and a small Cloudflare Worker. The client handles preferences, ranking, local trips, calendars, and planning. The Worker keeps the live-search credential private and normalizes SerpApi responses. No generative model, cloud visitor database, or account system is involved.

## Search flow

1. `TravelSearch.tsx` collects route/dates/party/area and validated preferences. Airport autocomplete uses a bundled public-domain dataset. Optional short-description parsing produces reviewable form fields.
2. `search-client.ts` POSTs only the search query to `/api/travel/search`. The Pages mirror targets the primary Site API.
3. `server/api.ts` validates request size, origin, schema, date horizon, and per-isolate rate/concurrency limits. It checks that the configured provider account is free and has quota. It requests flights and/or hotels independently, so one can succeed when the other fails.
4. `server/provider.ts` constructs fixed-engine requests and normalizes only supported fields. A five-minute bounded isolate cache reduces duplicate searches. Credentials and raw provider response URLs are not returned.
5. The browser ranks exact matches ahead of compromises. Time limits use local airport wall times; arrival dates remain visible. A round-trip departure token retrieves return options; a booking token retrieves supported GET booking links.
6. Hotel property details provide actual rate-level cancellation terms and occupancy. With free cancellation selected, the first three returned properties are checked automatically. Unverified properties remain unverified, never assumed eligible.
7. Saving creates a local trip with the query and unselected reference quotes. It does not book travel or create budget commitments.

## Preferences and learning

Saved search defaults and an optional choice history live in `awaywell.v1` localStorage. New fields use backward-compatible Zod defaults so old workspaces still load. Learning is off by default, deduplicates repeated saves, and retains at most 100 choices. At least two distinct airline or hotel choices are required for a small ranking boost. Explicit preferred names have a stronger boost. Hard time, stop, cabin, price, rating, amenity, and cancellation limits are never weakened by learned preferences.

## Price semantics

Flight values are kept exactly as supplied and labeled round-trip quotes for the searched party. Until verified with live data, the app does not assert a per-person or party-total basis. Hotel values apply to one room with `ceil(adults / rooms)` occupants; multiple-room availability is not claimed. A verified cancellable offer replaces both the displayed price and provider URL, preventing a refundable label from being attached to a cheaper, unverified rate.

Budget arithmetic remains `base price × units + extras`. Imported search references use one unit and stay unselected. Only a traveler-confirmed selected quote contributes to planned spend. Booked quotes and paid expenses contribute to committed spend. Currency is locked after monetary entries exist.

## Data ownership

The versioned localStorage object contains trips, busy events, preferences, and optional choice history. Search parameters leave the browser only when a visitor requests a search. Private notes, calendar contents, names, and learned history are not sent to the search API. The provider sees the route, dates, group filters, currency, and search preferences; hotel images may load from Google's image hosts.

Share links contain a compressed, validated itinerary snapshot in the fragment. They exclude search preferences/history, notes, quotes, expenses, budgets, packing, calendars, and airport details. Anyone holding the link can read its itinerary. Sharing is not live synchronization or encryption.

## Calendar and offline planning

`ical.js` expands recurring events, EXDATE, moved/cancelled instances, and embedded timezone definitions. Imports are local snapshots with bounded expansion. Availability ranks overlap and workdays. Timed exports use the destination timezone when known; ambiguous/unknown zones require review.

The content-versioned service worker caches only generated static assets. API requests and third-party responses are excluded. The Worker bundle embeds the static asset map and serves the same client that is published on Pages.

## Security and operational boundaries

- Fixed provider engines/hosts; no arbitrary URL proxy. HTTPS-only normalized booking links exclude credential-bearing and provider API URLs.
- JSON inputs capped at 24 KB; provider search responses capped at 2 MB; server credential only in runtime environment variables.
- Six API calls/minute per source IP per isolate, four concurrent provider requests, 20 cached responses, and five-minute cache expiry. These are best-effort isolate limits, not a distributed abuse-prevention system. The provider's free-plan quota is the hard no-payment boundary.
- Provider/account errors are converted to generic messages without raw secret URLs. No application request-body or key logging.
- React escaping, schema-validated imports, bounded share payloads, HTTP(S)-only manual links, CSP and security headers.
- No card numbers, passwords, payment forms, account connectors, paid-plan activation, or autonomous booking.

## Remaining product work

Real provider verification requires the owner's free API key. Passenger fare basis, direct booking URL behavior, and live hotel terms must be verified against actual results before removing corresponding caveats. Cross-device accounts, OAuth/calendar sync, loyalty integration, multi-room inventory confirmation, child fares, booking lifecycle/support, and distributed monitoring are separate capabilities and are not implemented.
