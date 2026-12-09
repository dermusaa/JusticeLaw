# Deployment Guide

## Same-origin Render release

Use the [production runbook](docs/production-release.md) for the React and Express service, PostgreSQL adoption, email, recovery, and domain cutover. The GitHub Pages instructions below are for the browser-only demo.

## Mode A: GitHub Pages demo (ready)
1. Copy this project's contents into your repo `dermusaa/JusticeLaw` (replace the old frontend; keep `backend/`).
2. On a machine with internet: `cd frontend && npm install && npm run build`. Fix anything the real toolchain reports (the project was verified with a substitute bundler, see TEST_REPORT.md). Commit any lockfile changes. `.github/workflows/deploy-pages.yml` is included but inactive until you push it; it uses `npm ci` and copies `index.html` to `404.html`.
3. Push to `main`. In the repo: Settings > Pages > Source: **GitHub Actions**.
4. The site appears at https://dermusaa.github.io/JusticeLaw/. Routing uses `#/` URLs, so refresh and direct links work with no server rewrites. The Vite base path is `/JusticeLaw/` (override with `VITE_BASE`).

Do not enter real information in the demo. It has no server.

## Mode B: PostgreSQL-backed application

Use the local API instructions in [README.md](README.md) for development. The full-stack build serves the admin dashboard and role-scoped portals from the API. The GitHub Pages build uses the browser demo.

The Docker image generates the Prisma client while building and starts the API directly. Provision the schema separately before starting the API. The repository lacks a versioned migration history, so an existing database needs a reviewed schema change plan. The additive `backend/prisma/site-content.sql` covers the site-content table on an otherwise current schema.

Before a production release, verify these items in staging:

- Serve the frontend and API over HTTPS, preferably on the same origin or on same-site hostnames so session cookies work. Configure `CLIENT_ORIGIN` to the exact HTTPS frontend origin, set a private random `SESSION_SECRET` of at least 32 characters, and set `TRUST_PROXY_HOPS` to match the proxy chain.
- Configure `SMTP_URL`, `MAIL_FROM`, and `CLIENT_WEB_URL`. Exercise verification and password recovery with a non-client test mailbox.
- Verify database backups and restoration, database TLS, operational monitoring, privacy text, retention, and access to matter data. For multiple API instances, use a shared rate-limiting store.
- Scope the release around available portal features. Document metadata, scheduled appointments and replies in existing conversations are connected. File transfer, portal scheduling and creating conversation threads still require implementation.
