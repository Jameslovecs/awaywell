# Awaywell

A straightforward flight and hotel search, with your travel preferences saved for next time.

- **Public app:** https://awaywell-travel.jamesbonds520.chatgpt.site
- **Public source:** https://github.com/Jameslovecs/awaywell
- **GitHub Pages mirror:** https://jameslovecs.github.io/awaywell/
- Visitors do not need an account. Trips and preferences are saved on their device.

## Search and recommendations

Enter your airports, dates, adults, rooms, and preferred hotel area. Choose **Depart after 8 AM**, **Arrive by 9 PM**, or open all preferences for separate outbound/return limits, cabin, stops, airlines, hotel budget, class, rating, amenities, and cancellation terms.

The app ranks matching flights and hotels, explains the relevant matches, and separates options that need a compromise. Choose an outbound flight and then a return; view hotel room rates and their cancellation terms; save the shortlist as a trip. Booking is completed with the airline or travel provider.

**Live inventory requires the site owner to connect a SerpApi free-plan key.** Until connected, the deployed app explicitly says live search is unavailable and provides date-prefilled provider links. It never substitutes test fares or made-up availability. The integration and recommendation flow are tested with synthetic fixtures; real provider searches remain unverified until that key is connected. See [setup](docs/SETUP.md#connect-live-search).

| Feature                | Behavior                                                                                                                                                                                        |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Airport search         | 3,195 scheduled-service airports from OurAirports, searchable by city, name, or IATA code                                                                                                       |
| Flight preferences     | Exact local time limits, separate return limits, stops, cabin, preferred airlines, price/duration ranking                                                                                       |
| Hotel preferences      | Area query, per-room nightly budget, hotel class, guest rating, amenities, preferred brand, confirmed free-cancellation rates                                                                   |
| Remembered preferences | Optional defaults for future searches; editable in Preferences                                                                                                                                  |
| Learning from choices  | Off by default; opt in to a small ranking boost after repeated airline/hotel choices; hard limits always remain in force                                                                        |
| Short description      | Fill and review the form from English text with airports/cities, ISO dates, travelers, area, and basic preferences; no generative service                                                       |
| Shortlist              | Outbound + return, hotel/room rate, provider booking links, saved search details and reference quotes                                                                                           |
| Existing trip tools    | Local calendar import and free-window search, editable itinerary, packing lists, rental comparisons, budget/expenses, official lounge directories, backups, sharing, printing, offline planning |

## Start locally

Use Node.js 22.12+ (24 LTS recommended) and npm.

```bash
git clone https://github.com/Jameslovecs/awaywell.git
cd awaywell
npm ci
npm run dev
```

Open http://127.0.0.1:5189/. To enable live searches, put your own free-plan key in ignored `.env.local` as described in [SETUP.md](docs/SETUP.md). Never use a `VITE_` variable for a secret.

```bash
npm run build  # static client, offline shell, and server Worker
npm run check  # TypeScript and automated tests, including built offline shell
npm audit
```

For an explicitly labeled local UI test using synthetic provider responses:

```bash
npm run dev -- --mode qa-fixtures
```

This mode displays a red QA notice. Normal development, production builds, and the deployed Worker never use the fixtures.

## Use it

1. Search flights and/or hotels with your dates and preferences. For an overnight flight, adjust **Hotel dates** to match arrival.
2. Review matching results, select outbound and return flights, and inspect hotel rates. Final availability and prices are confirmed with the provider.
3. **Save shortlist as a trip** retains search quotes as unselected references. Confirm their total price basis before selecting them in the budget; saving a quote is not a booking.
4. Use **My trips** for itinerary, packing, transport, expenses, airport details, and a shareable itinerary. **Calendar** imports `.ics` files locally.
5. Enable **Use these preferences on future searches** and optionally **Improve ranking from my saved choices on this device**. Both remain under your control.
6. Export a full backup from **Preferences** to move your workspace to another browser or device.

## Current limits

- The owner-supplied live-search key is required and has a shared free allowance. The server refuses paid provider plans and never enables billing or upgrades. When unavailable or exhausted, provider links remain usable.
- Live flight searches support 1–9 adults, round trips, and travel within 350 days. Child/infant fares and one-way/multi-city searches are not implemented. Manual trip planning supports larger groups.
- Flight search prices are labeled **round-trip quote** with the searched adult count. Passenger price basis has not been independently verified; prices are not silently multiplied or added to the budget.
- Hotel results quote **one room**, with `ceil(adults / rooms)` occupants. Multiple-room availability and totals are not confirmed. Hotel area searches are approximate; review the map. Free cancellation is accepted only when an actual rate supplies terms and adequate occupancy; the first three returned properties are checked automatically when requested.
- Availability, baggage, taxes, room categories, cancellation deadlines, and final totals must be confirmed with the booking provider. This app does not take payment, reserve inventory, track fares, or manage bookings/refunds.
- There is no calendar OAuth sync, hotel/airline loyalty login, credit-card account integration, or verified lounge admission. Calendar imports are snapshots; official lounge directories remain authoritative.
- Data and learned choices are local to a browser/origin, without cloud sync. Primary and mirror sites have separate storage. Sharing is a privacy-filtered itinerary snapshot, not live collaboration.
- Eight cities have authored neighborhood/activity guides. Other destinations use generic planning tools. Unknown destination timezones must be checked before timed calendar exports.
- Weather has a limited forecast horizon. Exchange rates are reference rates, not guaranteed payment rates. Offline use needs an initial online production load; live search needs internet.

## Costs and ownership

No paid service or billing integration is enabled. SerpApi's free plan advertises 250 successful searches/month and 50/hour at implementation time. One trip search may use multiple searches: flights, hotels, return options, booking options, and up to three cancellation-rate checks. The allowance is shared across public visitors. See [official pricing](https://serpapi.com/pricing) and [setup/costs](docs/SETUP.md#costs-and-service-terms).

Optional Open-Meteo weather/city lookup uses its **non-commercial** hosted service. This public release is free and not monetized. Before commercial operation, replace the service or approve an appropriate plan. No paid upgrade is automatic.

Read [architecture](docs/ARCHITECTURE.md), [privacy](docs/PRIVACY.md), [verification](docs/TESTING.md), [security](SECURITY.md), and [sources](docs/SOURCES.md).

## License

Application code: [MIT](LICENSE). Bundled photographs retain their [Unsplash license and credits](docs/IMAGE-CREDITS.md). Airport data is public domain. Other packages and data retain their licenses. Awaywell is not affiliated with American Express, airlines, travel providers, banks, tourism boards, or lounge operators.
