# Test Report

## Executed and passed
- Backend `vitest`: 23/23 (run without a database; services mocked where noted).
  - API basics: health, security headers, JSON 404, CORS rejects foreign origin.
  - Contact: valid store, field validation errors, honeypot dropped, script tags accepted as plain text.
  - Authorization: anonymous 401; client/lawyer 403 on admin; admin 200; foreign case 404; clients cannot write case updates; case access matrix (owner / assigned lawyer / admin / others).
  - CSRF/Origin: missing or wrong CSRF token 403, valid token 200, cross-site Origin 403.
  - Auth: login cookie is HttpOnly + SameSite=Lax and response has no password hash; registration rejects weak passwords and ignores a supplied role; login rate limit returns 429.
- Frontend `vite build` succeeds.
- `npm audit`: 0 vulnerabilities in backend at last check; frontend 0 after upgrades (re-run, results change).
- Real Argon2id hashing confirmed working.
- Bug found by tests and fixed: honeypot submissions were rejected by the schema instead of silently dropped.

## NOT executed (be aware)
- Prisma validate/generate/migrate (engine download blocked): **the schema and every DB query are untested against a real database.** Expect possible first-run fixes.
- Seeds, `create-admin`, Docker build/Compose, health checks.
- Real-session flows (register -> verify -> login -> reset) end to end.
- Browser rendering, responsive layouts, accessibility, Lighthouse, GSAP/Lenis behavior, console errors.
- SQL injection / XSS regression against a live stack (Prisma parameterizes queries; React escapes output, but this is untested here).
- No frontend unit tests exist yet.
