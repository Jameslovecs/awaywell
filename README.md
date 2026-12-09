# Awaywell

**Your time away, well planned.** An English-language, local-first travel workspace that takes you from a free date window to a packed suitcase.

- **Public app:** https://awaywell-travel.jamesbonds520.chatgpt.site
- **GitHub Pages mirror:** https://jameslovecs.github.io/awaywell/
- No account, API key, payment, or private backend required.

## What works

| Area | Working functionality |
| --- | --- |
| Trips | Guided creation, eight researched destination starters, worldwide city search, custom destinations, edit, duplicate, delete, saved trip search |
| Calendar | Local `.ics` import, recurring-event expansion, EXDATE and recurrence overrides, manual busy dates, workweek preferences, ranked available windows, itinerary export |
| Flights | Date-prefilled Google Flights / KAYAK / Skyscanner links, ±3-day comparisons, calendar conflict checks, manually saved quotes with total fees, chosen/booked state |
| Stays | Neighborhood guidance, area search, Booking.com / Google Hotels / direct-search links, room-night calculations, saved quote comparison |
| Transport | Transit/car/mixed choice, airport transfer and transit discovery, rental quote comparison including user-entered extras |
| Itinerary | Pace/interest-based starter plans, editable daily timeline, reordering, completion tracking, map links, workshops and hosted social activity discovery |
| Packing | Per-person quantities by trip length, activity-specific items, reusable personal essentials, optional forecast-aware additions, checkboxes, custom items, text export |
| Budget | Chosen bookings + expenses, planned versus booked/paid totals, per-person totals, category breakdown, over-budget indication, reference currency converter |
| Airport | Departure details, membership-aware official lounge directory links, time-to-gate calculator, explicit access-verification checklist |
| Portability | Local auto-save, validated JSON backup/restore, privacy-filtered share links, print/PDF summary, calendar export, installable offline app shell |

The app is usable without integrations: live lookups are optional enhancements. **It does not invent prices, bookings, memberships, AI responses, or live availability.**

## Start locally

Use Node.js 22.12+ (Node 24 LTS recommended) and npm. No `.env` file is needed.

```bash
git clone https://github.com/Jameslovecs/awaywell.git
cd awaywell
npm ci
npm run dev
```

Open the localhost URL Vite prints (default port 5189).

```bash
npm run check  # strict TypeScript + domain/component integration tests
npm run build  # production build + versioned offline shell
npm run preview -- --port 5190
npm audit
```

See [setup and deployment](docs/SETUP.md), [architecture](docs/ARCHITECTURE.md), [privacy](docs/PRIVACY.md), [verification](docs/TESTING.md), and [sources](docs/SOURCES.md).

## Use it immediately

1. Choose **Plan my first trip**, or **Explore an example**. The example contains suggestions, not real bookings or fake quotes.
2. Enter your dates, budget, origin, travelers and interests. You can first use **My calendar** to find free windows.
3. Open searches in **Flights** and **Stays**. Record real options with **Add quote**, then **Choose this**. Mark an option booked only after booking directly with the provider.
4. Edit **Itinerary**, track **Budget**, and check off **Packing**. Save recurring essentials in **Preferences**.
5. **Share itinerary** creates a snapshot link. **Preferences → Export full backup** preserves your entire workspace.

## Honest limits

- **No live fare or hotel inventory feed, price tracking, automatic purchasing, or booking management.** Quotes are entered by the traveler and are snapshots. Provider pages may change their URL behavior; confirm all search fields and final terms.
- **No OAuth calendar sync, hotel/airline loyalty login, credit-card account integration, or lounge-entry verification.** Calendar imports are snapshots. Card numbers and account passwords are never needed.
- **No cloud account or cross-device sync.** Each browser/origin has its own local data. Use backups or shared snapshots to move information. The primary app and GitHub Pages mirror have separate browser storage.
- **No generative-AI service.** Planning uses transparent rules and researched starter content. Learning/social features help find external activities; there is no internal social network, attendance verification, or live event inventory.
- Eight cities include authored guides. Other cities support the same planning tools with generic starter ideas. Photos for custom destinations are explicitly inspiration, not verified photos of that place.
- Weather is available only within the forecast horizon. Currency conversions are reference rates, not guaranteed card/payment rates. Prices must be entered in the trip's planning currency.
- Calendar imports expand the next 18 months and are capped at 3 MB / 10,000 events / 50,000 recurrence iterations. Unknown calendar timezones are flagged. Availability treats travel days as full days and does not know public holidays.
- Trips support up to 61 calendar days, 20 adults, and 10 rooms. Child/infant fares must be checked with the provider.
- Offline use requires a successful first online production load and browser cache/storage permission. Third-party searches, forecasts and exchange rates need internet.

## Free edition and costs

The deployed edition has no paid dependencies or enabled billing integrations. Static hosting, locally stored data, and optional keyless public APIs keep this release free to try. The weather/city API is Open-Meteo's **non-commercial** service: this public release is a free, non-monetized demonstration. **Before monetizing, replace that API or obtain the provider's appropriate commercial plan with the owner's approval.** See [SETUP.md](docs/SETUP.md#costs-and-external-service-terms).

## License

Application code: [MIT](LICENSE). Bundled photographs retain the [Unsplash license and photographer credits](docs/IMAGE-CREDITS.md). Third-party packages and data retain their own licenses. Awaywell is not affiliated with travel providers, banks, card issuers, tourism boards or lounge operators.
