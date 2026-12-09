# Privacy and data handling

Awaywell's application code has no analytics, advertising, tracking pixels, cloud visitor database or payment collection. The hosting platform may process normal request metadata under its own policies.

| Data | Where it goes |
| --- | --- |
| Trips, offers, notes, packing and expenses | Browser localStorage only |
| Imported ICS and busy-event titles | Parsed in the browser; resulting busy events stay locally |
| Name, travel defaults and lounge-network names | Browser localStorage only |
| Optional city search | Query to Open-Meteo geocoding, backed by GeoNames |
| Optional weather | Destination coordinates to Open-Meteo; forecast cached in session storage |
| Optional currency conversion | Currency pair to Frankfurter; amount calculation stays local |
| External provider search | Necessary destination/date/passenger search parameters in the outbound URL |
| Shared itinerary | Explicit public snapshot in a compressed URL fragment |
| Exported backup | Downloaded file containing the complete local workspace |

No API calls occur automatically on initial page load. Photographs and fonts are local assets/system fonts. Loading a shared itinerary does not contact external data services.

Sharing excludes private notes, booking quotes, costs, packing and calendars. It still reveals the itinerary, dates, origin, destination, group size and interests. Only share with intended recipients. A link cannot be revoked; it is a self-contained snapshot.

Data is per origin and per browser. Clearing storage, using private mode or switching devices can remove or hide it. Export backups regularly. **Delete all local data** removes the workspace after confirmation; downloaded backups and previously sent links are independent copies.

This app does not encrypt localStorage. Do not enter passport numbers, full credit-card numbers, passwords or other secrets into notes. Nothing in Awaywell requires them.
