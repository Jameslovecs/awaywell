# Setup and deployment

## Local development

Prerequisites: Node 22.12+ (24 LTS recommended), npm, Git. Run `npm ci`, then `npm run dev`. The default port is 5189; use `npm run dev -- --port 5191` if occupied. No credentials are required.

`npm run check` runs strict type checks and the domain/component integration suite. `npm run build` produces `dist/`, including the offline service worker. Preview with `npm run preview -- --port 5190`. Service workers are registered in production builds only.

## GitHub Pages

The included `.github/workflows/deploy.yml` tests and builds the app on pushes to `main`, then deploys `dist/` using GitHub Pages. In repository **Settings → Pages**, the build source is **GitHub Actions**. The public repository uses GitHub-hosted runners. There are no user API keys or deployment secrets in the workflow; GitHub supplies its short-lived token with explicit minimal permissions.

The Vite base path is relative (`./`), so the same build works at a root domain or `/awaywell/`. In-app navigation uses URL fragments; deep links do not need server rewrites.

## Sites

The primary public deployment is registered in `.openai/hosting.json`. Its configuration is static output from `dist/`. The Site project identifier is a public deployment identifier, not a secret. Publishing uses the Sites source-workflow and version/deploy tools under the owner's account. Short-lived credentials must be held in memory and supplied over stdin, never committed or put into command arguments.

GitHub pushes deploy the **Pages mirror** automatically. Updating the **Sites primary URL** is a separate explicit deployment using the Sites tools; the GitHub workflow does not possess Sites credentials.

## Other static hosts

Run `npm ci && npm run build`, then serve `dist/` over HTTPS. No Node server, database, function, storage account, or payment system is required in production. Keep the host's private/admin credentials out of the repository.

Set correct content types for `.js`, `.css`, `.json`, `.webmanifest`, `.png` and `.svg`. Do not put private data in `public/` or any `VITE_*` environment variable; Vite variables are browser-visible. Service workers need HTTPS (localhost is the development exception).

## Costs and external-service terms

No paid service was enabled for this release. No API key is needed.

- **Open-Meteo** serves optional weather and worldwide city search. The free hosted endpoint is for non-commercial use. Attribution appears in the interface. This release is a free, non-monetized public demo. For commercial operation, replace the provider, self-host appropriately, or obtain a commercial plan only with owner approval. Review https://open-meteo.com/en/terms and https://open-meteo.com/en/pricing.
- **Frankfurter** provides optional central-bank reference exchange rates. Only currency-pair codes are transmitted. Rates are cached for one hour in session storage. Review https://frankfurter.dev/.
- **Provider searches** are ordinary external links. There are no affiliate IDs, scraping jobs, automated account logins, bookings, or commissions.
- Photos are bundled locally. No third-party font or analytics requests are made.
- GitHub Pages and Actions are used in a public repository. Monitor hosting policies and limits if traffic or build volume grows. No paid upgrades are configured here.

## Backups, recovery and updates

Visitors should use **Preferences → Export full backup** regularly. Files include personal trip and calendar details. **Restore backup** validates format and replaces the current device's workspace only after an explicit confirmation dialog.

Malformed stored data is not overwritten automatically. The Preferences page can export its raw contents for recovery. If storage quota is exhausted, the app warns that changes are only in memory. Do not close the tab before exporting a backup.

Updates to another tab block further automatic writes until the visitor reloads, reducing accidental last-write data loss. Backups are the reliable way to transfer work between the primary URL, the mirror, browsers, or devices.

The service worker caches only static application assets. It does not cache third-party API responses, calendar uploads, or private trip data. API session caches store only forecasts and exchange rates. The worker version derives from a content hash and removes older Awaywell static caches on activation.

## Changing content

- Destination metadata, neighborhoods, activities and official sources: `src/data/destinations.ts`.
- Planning rules: `src/lib/planner.ts`.
- Data validation/migrations: `src/lib/model.ts`. Introduce an explicit version migration before changing persisted shapes incompatibly.
- External URLs: `src/lib/links.ts` and lounge networks in `destinations.ts`.
- Icons: `python3 scripts/make-icons.py` regenerates the original geometric PNG icons using only the Python standard library.
