# Security Report

**The demo is not secure and must not hold real data.** It has no server.

## Demo mode (frontend)
- Demo accounts and the shared password are in the public bundle. Login and role guards are UI behaviour only; anyone can edit localStorage/sessionStorage.
- Client data isolation in the demo is filtering in the browser, not authorization.
- No real secrets exist in the repository. `.env.example` has placeholders only.
- React escapes rendered text (no `dangerouslySetInnerHTML` used). Forms validate client-side; the contact form has a honeypot and a 10-second throttle (client-side only, bypassable).
- Registration stores no password.

## Backend (carried over, not re-tested)
Per the original project notes: Argon2id hashing, DB-hashed sessions in HttpOnly SameSite cookies, session-bound CSRF tokens, Origin check, rate limits, Helmet, Zod validation, object-level case authorization, audit logging. **None of this was executed in this session**, and gaps remain: no document upload/private storage, no messaging, no migrations, console-only mailer, no CSP for the frontend host.

## Remaining limitations
Full-stack mode needs an independent security review, dependency audit (`npm audit`), HTTPS, a CSP, upload scanning, backup/retention policy and legal review of privacy terms before real client data is handled.
