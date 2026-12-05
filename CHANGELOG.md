# Changelog

## 1.0.0 (demo release)
- Rebuilt the frontend from the supplied design reference: home, practice areas (+details), lawyers (+profiles), case studies (+details), blog (+articles), contact, consultation booking, legal pages, custom 404.
- Added a GitHub Pages demo mode: HashRouter, `/JusticeLaw/` base path, Actions workflow, localStorage demo store with audit log.
- Added Admin dashboard (stats, chart, CRUD for cases, consultations, clients, lawyers, blog, pages, practice areas, case studies, users, site settings), Client portal and Lawyer dashboard (demo).
- Replaced the GSAP/Lenis/lucide-react dependencies with a small local icon set and no animation libraries.
- Moved the previous API-wired frontend to `docs/legacy-frontend-fullstack/` for reference. The backend is unchanged.
- Added `tools/verify/` (esbuild build, screenshot and 31-check browser test scripts).
