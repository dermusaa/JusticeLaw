# Changelog

## 1.0.0 (demo release)
- Rebuilt the frontend from the supplied design reference: home, practice areas (+details), lawyers (+profiles), case studies (+details), blog (+articles), contact, consultation booking, legal pages, custom 404.
- Added a GitHub Pages demo mode: HashRouter, `/JusticeLaw/` base path, Actions workflow, localStorage demo store with audit log.
- Added Admin dashboard (stats, chart, CRUD for cases, consultations, clients, lawyers, blog, pages, practice areas, case studies, users, site settings), Client portal and Lawyer dashboard (demo).
- Replaced the GSAP/Lenis/lucide-react dependencies with a small local icon set and no animation libraries.
- Moved the previous API-wired frontend to `docs/legacy-frontend-fullstack/` for reference. The backend is unchanged.
- Added `tools/verify/` (esbuild build, screenshot and 31-check browser test scripts).

## 2026-12-08 (session 2)
- Added opt-in API client (`frontend/src/api/client.js`); login, logout and consultation booking use it when `VITE_API_URL` is set. Demo mode unchanged.
- Added `tools/verify/images.mjs`, `stub-api.mjs`, `api-e2e.mjs`; screenshot script now captures full pages by resizing the viewport (fixes missing gavel in full-page images).
- Docs rewritten to separate tested, untested and not-done items. GSAP/Lenis/React Bits/lucide-react and backend work were blocked by no registry access.
