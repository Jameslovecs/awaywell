# Verification

## Automated checks

Run `npm run check` for strict TypeScript and the full automated suite. The suite contains **64 passing tests**:

- Date arithmetic across daylight-saving and year boundaries.
- Validated trip creation, date limits and non-finite amount rejection.
- Itinerary suggestions and weather/personal packing merges that preserve checked items.
- Room-night arithmetic, fee totals, quote selection exclusivity, booked versus planned spend, and over-budget calculations.
- ICS all-day exclusive end dates, weekly recurrence, EXDATE, moved and cancelled instances, midnight boundaries, and invalid imports.
- Available-window ranking and impossible ranges.
- Calendar export escaping, exclusive trip end, and destination-timezone UTC conversion including DST gaps.
- Private-field stripping, compressed share round-trip, oversized/invalid share rejection, backup validation and HTTP(S)-only outbound URLs.
- Prefilled flight/hotel provider links.
- Full rendered-component flows: trip wizard → persistence; quote → selection → booked state → expense → budget; packing changes → remount; editable itinerary; shared-link privacy; calendar window → new-trip form; corrupted-storage preservation; currency locking after monetary entries.

Component integration tests run with Testing Library and jsdom, using isolated in-memory storage. They are not a substitute for a real browser; separate browser checks were performed below.

`npm run build` compiles the production assets, content-versioned service worker, and server Worker. `npm audit` reported zero known vulnerabilities for production and development dependencies at release preparation.

## Search and recommendation tests

The expanded suite covers exact departure/arrival boundaries (including overnight dates and return direction), cabin/stops, hotel price/class/rating/amenities, unknown versus confirmed cancellation terms, provider parameter construction, one-room price semantics, malformed/foreign-route records, safe booking URLs, explicit and learned ranking, old-workspace migration, and removal of search preferences from shared itineraries.

Injected provider tests verify missing credentials, rejection of paid plans, exhausted free quota, rate limiting, origin/request-size validation, independent flight/hotel failures, return tokens, and attachment of actual refundable-rate prices and occupancy.

Rendered flows cover search → matching outbound → return → hotel shortlist → local trip storage, saved defaults/history, honest unavailable-provider behavior, invalid input before network access, and switching search modes without hidden fields blocking submission. Synthetic responses are confined to test files and explicitly labeled local QA mode. These are not proof of live provider availability.

## Search redesign browser checks

On December 9, 2026 (Pacific time), checked the redesigned page in Chromium:

- Airport autocomplete and route/date/group/area controls.
- 8 AM/9 PM quick filters, applied to both directions.
- Outbound → return → hotel cancellation rates → flight booking handoff → saved shortlist, using a prominent **LOCAL QA** notice and synthetic provider data.
- Confirmed that the refundable hotel rate displayed its own higher price and cancellation terms, while the cheaper unverified rate remained marked as not confirming every preference.
- Normal unconfigured mode displayed an honest live-search-unavailable message and date/group-prefilled provider links.
- Mobile 390 × 844 search and results layouts: document width equaled viewport width; no horizontal page overflow.

**Live data verification is pending the owner's SerpApi free-plan key.** No actual fare, room availability, or passenger quote basis has been verified in this release. This limitation is also stated in the app and README.

## Earlier planning browser checks

Verified in the in-app Chromium browser during release preparation:

- Desktop home and trip overview visual rendering.
- Add a synthetic flight quote: 540 × 2 + 60 = 1,140; choose it; Budget shows exactly 1,140 planned and 1,860 remaining from a 3,000 budget.
- Check a packing item; reload; the checked state and trip remain.
- Mobile 390 × 844: overview, horizontally scrolling trip navigation, packing and the creation wizard; document width equals viewport width.
- Worldwide destination lookup returns Reykjavik and its airport from the real geocoding service.
- Keyboard focus, accessible control labels and native modal dialogs inspected in the browser accessibility tree.

- Production offline regression: stopped the local production server (connection refused), reloaded the app, then checked and filtered a packing item successfully. Fixed static-cache matching for hosts that vary script responses by Origin. Four automated worker tests cover this regression, offline navigation, third-party request exclusion, and scoped cache cleanup.
- Public HTTPS launch: both primary Site and GitHub Pages returned HTTP 200 without authentication. On the public Site, an itinerary share link opened as a preview and saved an independent local copy; the real currency converter returned a dated EUR/USD result.

## Production artifact checks

The built Worker returned the HTML page, favicon, and service-worker headers with the expected content types and CSP. Its status endpoint returned only `configured`, `provider`, and `freeOnly`; `/server/index.js` returned 404 rather than exposing the server bundle. Production client and Worker files were checked for fixture-provider names, fixture tokens, and the local QA banner: none were present. Credential-pattern scanning found no tokens or private keys in source; the dependency audit reported zero known vulnerabilities.

## External data smoke checks

- Open-Meteo forecast endpoint returned 16 forecast days for Lisbon with the expected destination timezone.
- Frankfurter returned a dated EUR/USD reference rate.
- External provider URL construction is unit-tested. Providers retain control over redirects, consent screens, live inventory, currencies and final search fields. No purchases or bookings were performed.

## Remaining verification limits

No live purchasing, real user calendar, private loyalty account or financial account was used. No Safari/Firefox/native mobile-device lab test, penetration test or hosting-load test was performed. The app does not claim verified lounge admission or autonomous booking. Live-search responses require a configured provider, and live validation remains pending as described above. See README for product limits.
