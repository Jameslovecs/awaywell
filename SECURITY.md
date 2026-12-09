# Security

Never commit secrets or private trip data. There are no production API keys or credentials in this repository. Browser-facing environment variables are public.

When reporting a problem, do not attach full backups, calendar exports, share links with real plans, or private booking details. Use synthetic sample data. Report non-sensitive reproducible issues through GitHub Issues. If private vulnerability reporting is available in the repository's Security tab, use it for security-sensitive findings.

Run `npm audit` and `npm run check` after dependency changes. Imported data must remain schema-validated; outbound user-supplied URLs must remain HTTP(S)-only. Keep service-worker caching limited to static app assets.
