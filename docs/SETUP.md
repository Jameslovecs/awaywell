# Setup and deployment

## Local development

Requires Node 22.12+ (24 LTS recommended), npm, and Git. Run `npm ci`, then `npm run dev` and open http://127.0.0.1:5189/. Local planning and provider links need no credentials. The Vite middleware runs the same travel API code used in production.

`npm run build` emits static client assets and the service worker in `dist/`, then a default-exported Cloudflare Worker at `dist/server/index.js`. Run `npm run check` after building to verify TypeScript, domain rules, rendered flows, API behavior, and the generated offline shell. `npm run preview` serves static files only; use development mode for local API testing.

## Connect live search

1. Create or use a **free** account at https://serpapi.com/. Review the current free allowance at https://serpapi.com/pricing. Do not enable a paid plan for this edition.
2. Copy `.env.example` to `.env.local` and replace the placeholder value of `SERPAPI_API_KEY` with your own key. `.env.local` is ignored by Git. Never paste keys into source, screenshots, issues, logs, or chat.
3. Restart `npm run dev`. `/api/travel/status` reports only whether a key is present, never the key itself. Key presence does not prove provider authentication; run a search to verify the connection.
4. Test a future round trip with two adults, a hotel area, and explicit time limits. Check returned dates/times, round-trip price basis, room occupancy, and booking handoff against the provider. Keep the app's quote-basis caveat until passenger pricing is independently confirmed.
5. For the primary Site, set `SERPAPI_API_KEY` as a **secret production environment variable** through the native Sites environment-variable tool, then publish the built Worker. Keep the value in session memory and supported secret input paths; never put it in a shell argument, archive, GitHub variable with a browser prefix, or public file.

The API checks the provider's free account endpoint before every uncached search. It refuses nonzero monthly pricing, a plan not identified as free, and exhausted quota. These checks never upgrade the account. Search responses are cached per Worker isolate for five minutes; provider URLs/keys are not forwarded to the browser. Allowed browser origins are explicit in `server/api.ts`.

No paid search should be enabled without a separate owner decision and a deliberate code/configuration review.

## Local browser QA

`npm run dev -- --mode qa-fixtures` injects synthetic responses into the local API and displays a prominent red **LOCAL QA** banner. Use SFO → HND to exercise the supplied route fixtures. The response data is synthetic and is not useful for travel decisions. The fixture server is not imported by the production Worker; production builds use the normal mode.

## Sites primary deployment

The existing project ID lives in `.openai/hosting.json`. This is a public identifier, not a secret. The manifest omits `static` because the Worker serves both assets and `/api/travel/*`.

Publishing uses the Sites source-workflow helper, then native save-version and deploy tools under the owner's account. Open the existing source before editing; package the verified source commit and build archive; preserve the public audience. Short-lived source credentials stay in memory and are supplied over hidden stdin only. Runtime secrets stay in Sites environment variables, outside the archive.

The Worker embeds only the generated static asset map. It serves appropriate content types, cache policies, a CSP, and security headers. No database or paid server account is required. Client data stays local except for explicit search parameters sent to the travel API.

## GitHub Pages mirror

The included GitHub Actions workflow runs `npm ci`, audit, production build, and tests, removes the server bundle/deployment metadata from the Pages artifact, and publishes static assets. Repository **Settings → Pages** uses **GitHub Actions**. GitHub supplies its short-lived deployment token; no provider secret is stored in the workflow.

Pages cannot host server code. The mirror's travel requests use the primary Site API through an explicitly allowed CORS origin. GitHub pushes update the mirror; updating the primary Site is a separate native deployment. Both sites have independent localStorage.

The Vite base path is relative (`./`); navigation uses URL fragments. To self-host elsewhere, deploy `dist/server/index.js` to a compatible Worker runtime and configure its secret, or deploy static `dist/` and provide a matching API origin. Update the origin allowlist and `src/lib/search-client.ts` for another host.

## Costs and service terms

- **SerpApi:** free plan only. At implementation: 250 successful searches/month, 50/hour. Flight + hotel searches, return lookup, booking lookup, and cancellation-rate details consume separate searches. No billing or upgrades are configured. A public demo shares the finite allowance; it is not unlimited infrastructure. Review https://serpapi.com/pricing and provider terms before commercial operation.
- **Open-Meteo:** optional weather and city lookup use a non-commercial free endpoint, with attribution. Replace the endpoint, self-host appropriately, or approve a commercial plan before monetizing. See https://open-meteo.com/en/terms and https://open-meteo.com/en/pricing.
- **Frankfurter:** optional central-bank reference rates; only currency codes are transmitted. See https://frankfurter.dev/.
- **OurAirports:** the bundled airport catalog is public domain; see https://ourairports.com/data/.
- **Hosting:** existing public Sites and public-repository Pages/Actions. No paid upgrade was requested or activated. Review hosting limits as traffic grows.
- No affiliate IDs, automated travel-account logins, purchase jobs, or commissions are configured.

## Backups and updates

**Preferences → Export full backup** downloads the local workspace, including personal trip/calendar details and preferences. Restore validates the file and requires confirmation before replacing local data. A malformed local workspace is preserved for recovery. Storage failures show a warning; export before closing the tab.

Concurrent-tab changes pause writes until reload. Backups are the reliable transfer mechanism between origins and devices. The offline service worker caches static app assets only, not API results, uploaded calendars, or private trip data. Older app caches are removed after activation.

## Main edit points

- Search UI: `src/components/TravelSearch.tsx`, `SearchPreferences.tsx`, `BookingDetails.tsx`.
- Validation/ranking: `src/lib/search-model.ts`, `recommendations.ts`.
- Live data: `server/api.ts`, `server/provider.ts`; never put credentials in client code.
- Destinations and official sources: `src/data/destinations.ts`.
- Storage/backups: `src/lib/model.ts`, `sharing.ts`; preserve backward-compatible migrations.
- Static/Worker packaging: `scripts/build-sw.mjs`, `scripts/build-server.mjs`.
