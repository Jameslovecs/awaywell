# Security

Never commit secrets or private trip data. `SERPAPI_API_KEY` belongs in ignored `.env.local` during development and secret runtime environment variables in production. Never prefix it with `VITE_`; browser-facing variables are public. Build scripts never embed runtime secrets. `.env.example` contains only an empty placeholder.

The Worker accepts bounded, schema-validated JSON for fixed provider engines. It does not offer an arbitrary URL proxy. It checks the provider account is on a free plan before searches, limits request size/concurrency per isolate, excludes credential-bearing URLs, and returns generic errors. Per-isolate limits are not a substitute for distributed abuse controls if the public service grows.

Do not attach full backups, real calendar exports, private itinerary links, or API keys to issues. Use synthetic data for reproductions. Report non-sensitive problems through GitHub Issues; use the repository's private vulnerability reporting feature, when available, for sensitive findings.

Run `npm audit`, `npm run build`, and `npm run check` after dependency changes. Preserve validation of imports, HTTP(S)-only manual links, and static-only service-worker caching. Never publish QA-mode builds or test fixture results as live availability.
