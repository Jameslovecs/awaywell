# Privacy and data handling

Awaywell has no application analytics, advertising pixels, cloud visitor database, or payment collection. Hosting and search providers may process normal request metadata under their own policies.

| Data                                          | Destination                                                                                            |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Trips, notes, packing, expenses, saved quotes | Browser localStorage                                                                                   |
| Imported ICS and busy-event titles            | Parsed locally; busy events stay on this device                                                        |
| Saved preferences and optional choice history | Browser localStorage; learned history is not transmitted                                               |
| Live flight/hotel search                      | Route, dates, adults/rooms, area, currency, and search filters sent to the Awaywell Worker and SerpApi |
| Provider credential                           | Server runtime secret only; never returned to browsers or stored in Git                                |
| Hotel images                                  | Google's image hosts when returned and displayed; loaded without a referrer                            |
| Optional city/weather lookup                  | City query or coordinates sent to Open-Meteo/GeoNames                                                  |
| Optional reference rates                      | Currency pair sent to Frankfurter; amount calculation stays local                                      |
| External provider links                       | Necessary search/booking parameters in the outbound URL                                                |
| Shared itinerary                              | Privacy-filtered snapshot in a compressed URL fragment                                                 |
| Full backup                                   | Downloaded file containing the local workspace, including preferences/history                          |

Opening the search page checks whether the app's provider connection is configured; this endpoint returns only a boolean and provider name. A live inventory request requires pressing Search or explicitly opening return/booking/rate details. The app does not upload private notes, imported calendar contents, visitor names, or choice history to the search provider. Fonts and editorial photos are local assets. Weather and currency requests are opt-in.

Learning from saved choices is off by default. When enabled, repeated choices add a small ranking preference; the history stays on this device and can be cleared from Preferences. Disabling learning stops its use without silently deleting saved history.

Share links exclude private notes, search preferences, booking quotes, costs, packing, and calendars. They reveal itinerary details, dates, origin, destination, party size, and interests. A self-contained link cannot be revoked. Share only with intended recipients.

Data is per browser and origin. Clearing storage, private mode, switching devices, or moving between primary/mirror sites can hide or remove it. Export backups regularly and store them privately. Delete-all removes local workspace data after confirmation; downloaded backups and already-shared links remain separate copies.

LocalStorage is not encrypted. Do not enter passport numbers, card numbers, passwords, provider API keys, or other secrets into trip notes. Nothing in the visitor experience needs them.
