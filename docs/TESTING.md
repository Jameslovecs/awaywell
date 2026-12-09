# Verification

## Automated checks

Run `npm run check` for strict TypeScript and the full automated suite. The suite contains **36 passing tests**:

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

`npm run build` compiles the production assets and content-versioned service worker. `npm audit` reported zero known vulnerabilities for production and development dependencies at release preparation.

## Real browser checks

Verified in the in-app Chromium browser during release preparation:

- Desktop home and trip overview visual rendering.
- Add a synthetic flight quote: 540 × 2 + 60 = 1,140; choose it; Budget shows exactly 1,140 planned and 1,860 remaining from a 3,000 budget.
- Check a packing item; reload; the checked state and trip remain.
- Mobile 390 × 844: overview, horizontally scrolling trip navigation, packing and the creation wizard; document width equals viewport width.
- Worldwide destination lookup returns Reykjavik and its airport from the real geocoding service.
- Keyboard focus, accessible control labels and native modal dialogs inspected in the browser accessibility tree.

- Production offline regression: stopped the local production server (connection refused), reloaded the app, then checked and filtered a packing item successfully. Fixed static-cache matching for hosts that vary script responses by Origin. Four automated worker tests cover this regression, offline navigation, third-party request exclusion, and scoped cache cleanup.
- Public HTTPS launch: both primary Site and GitHub Pages returned HTTP 200 without authentication. On the public Site, an itinerary share link opened as a preview and saved an independent local copy; the real currency converter returned a dated EUR/USD result.

## External data smoke checks

- Open-Meteo forecast endpoint returned 16 forecast days for Lisbon with the expected destination timezone.
- Frankfurter returned a dated EUR/USD reference rate.
- External provider URL construction is unit-tested. Providers retain control over redirects, consent screens, live inventory, currencies and final search fields. No purchases or bookings were performed.

## Remaining verification limits

No live purchasing, real user calendar, private loyalty account or financial account was used. No Safari/Firefox/native mobile-device lab test, penetration test or hosting-load test was performed. The app does not claim verified lounge admission, live travel inventory, or autonomous booking. See README for product limits.
