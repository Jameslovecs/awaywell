# Content and data sources

Destination suggestions are original editorial summaries researched from the official tourism sources linked in `src/data/destinations.ts`. They are starter ideas, not confirmed availability or accessibility guarantees. Reviewed December 8, 2026.

| Destination | Official source                                                          |
| ----------- | ------------------------------------------------------------------------ |
| Lisbon      | https://www.visitlisboa.com/en/p/historic-neighbourhoods                 |
| Tokyo       | https://www.gotokyo.org/en/destinations/eastern-tokyo/asakusa/index.html |
| Paris       | https://parisjetaime.com/eng/article/exploring-the-marais-a1070          |
| Mexico City | https://mexicocity.cdmx.gob.mx/category/barrios-imperdibles/             |
| Barcelona   | https://www.barcelonaturisme.cat/wv3/en/page/19/eixample.html            |
| New York    | https://www.nyctourism.com/new-york/                                     |
| Vancouver   | https://www.destinationvancouver.com/neighbourhoods                      |
| London      | https://www.visitlondon.com/things-to-do/london-areas                    |

## Lounge directories

No eligibility rules, guest-fee amounts, visit allowances or opening times are hardcoded. Operators remain authoritative.

- Priority Pass: https://www.prioritypass.com/; directory documentation: https://memberhelp.prioritypass.com/en-GB/support/our-lounges/where-can-i-find-lounge-locations
- Amex Centurion: https://www.americanexpress.com/en-us/travel/lounges/centurion-network/
- Capital One: https://www.capitalone.com/travel/airport-lounges/
- Chase Sapphire: https://www.chase.com/sapphire-cards/lounges

## APIs and licenses

- Open-Meteo weather: https://open-meteo.com/en/docs — attribution required; free hosted endpoint is non-commercial.
- Open-Meteo geocoding: https://open-meteo.com/en/docs/geocoding-api — city data from GeoNames.
- GeoNames: https://www.geonames.org/ — CC BY attribution.
- Frankfurter: https://frankfurter.dev/ — central-bank reference rates, source dates displayed.
- Photographs: see [IMAGE-CREDITS.md](IMAGE-CREDITS.md).

## Live search and airport data

- OurAirports: https://ourairports.com/data/ — public-domain data; bundled catalog includes 3,195 medium/large scheduled-service airports with IATA codes and municipalities. Source CSV: https://davidmegginson.github.io/ourairports-data/airports.csv. Retrieved December 9, 2026 (Pacific time).
- SerpApi Google Flights: https://serpapi.com/google-flights-api and https://serpapi.com/google-flights-results — route/date/time filters, itinerary and return tokens.
- Flight booking options: https://serpapi.com/google-flights-booking-options — provider booking links; unsupported POST-form and separate-ticket handoffs are not presented as direct bookings.
- SerpApi Google Hotels: https://serpapi.com/google-hotels-api — hotel search and property tokens.
- Hotel rate terms: https://serpapi.com/google-hotels-property-details — rate-level cancellation, occupancy, prices, and taxes.
- Amenities: https://serpapi.com/google-hotels-amenities.
- Account/free-plan checks: https://serpapi.com/account-api; pricing: https://serpapi.com/pricing.

Provider documentation was reviewed December 9, 2026 (Pacific time). Live integration requires an owner-supplied free-plan credential. Prices are search snapshots, not confirmed reservations or guarantees. The application does not automate travel-account logins or purchasing.
