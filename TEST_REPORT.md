# Test Report

## Environment limits (important)
The build sandbox had **no package registry access**: `npm install`, Vite, the real `react-router-dom`, Prisma and the backend dependencies were unavailable. Verification therefore used:
- **esbuild** (preinstalled) via `tools/verify/build.mjs` instead of Vite, with React 19 (the project declares React 18).
- A **small stand-in router** (`tools/verify/router-shim.jsx`) instead of `react-router-dom` v6, with hash URLs. Behaviour differences from the real router are possible.
- Chromium via Playwright.
So `npm run build` (Vite) has **not** been executed, and the real router has not been exercised.

## Executed and passed
`node tools/verify/e2e.mjs <url>`: **31/31 checks passed**: home content, all 18 public routes, deep link + refresh, custom 404, 6 practice links, 3 Read Case buttons, form validation (5 errors, bad email, honeypot, loading, success, storage), route guards for all roles, wrong-password rejection, password toggle, consultation visible to admin, case add/validate/search/edit/filter/delete, persistence across reload, audit log, settings editing the homepage, client data scoping, document type validation, messaging, logout, lawyer status update and calendar, mobile menu and sidebar, **no horizontal overflow at 375/390/768/1024/1440/1920 on 8 routes**, no uncaught JS errors.
- The same build served under `/JusticeLaw/` loaded `/`, a deep case-study link and `/admin` with no 4xx responses.
- Screenshots of all required screens: `screenshots/`.
- Console: 0 application errors. Google Fonts requests fail in the sandbox (blocked network), so screenshots use fallback fonts (Georgia / system sans), not Playfair Display / Inter.

## Not executed
Vite production build, `npm install`, backend tests, database, Docker, Lighthouse, screen-reader/keyboard audit, real iOS/Android devices, cross-browser (only Chromium). Visual comparison was done by eye against the reference; images are illustrations, not photography, so those areas differ most from the reference.
