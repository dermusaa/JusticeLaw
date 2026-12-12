# JusticeLaw release verification

## Decision

Use the build for controlled evaluation with synthetic records. Keep confidential data out pending the reviews below. No remote database migration, deployment, external mail or production restore was performed.

## Local evidence

- Backend tests passed on 12 December 2026. All 71 tests across nine Vitest files passed, including configuration, scanner replies, factor vectors, encrypted jobs and audit retries. The new private record checks cover login, CSRF, PDF limits, case filters, internal notes and lawyer assignment.
- Vite produced both the root production build and the GitHub Pages build. All seven contract-stub checks passed on WebKit. All 31 demo checks passed using WebKit with the GitHub Pages workflow environment. This includes the horizontal overflow check across six widths. The demo build needs the workflow environment when a developer has a local API URL configured.
- An isolated PostgreSQL cluster accepted all five migrations and a second deployment found nothing pending. The Prisma schema comparison reported no differences. A cold copy restored to a separate cluster contained the expected synthetic accounts and resolved consultation.
- WebKit used local HTTPS and a local SMTP fixture. Tests also exercised a failed SMTP attempt, retry and payload cleanup, administrator TOTP, replay rejection and recovery. A loopback scanner fixture simulated a clean verdict. Tests covered registration, verification, session reload, consultation history, password recovery, password change, session revocation, admin consultation changes, contact inbox, case changes, notifications, client-lawyer conversations, a separate office question and reply, and a byte-for-byte PDF round trip after reload. A second client saw empty private collections and received 404 responses for another client's file and conversation.
- WebKit completed the integration suite with an empty issues list. Axe found no violations across 50 page or tab states at 375 and 1440 pixels (100 checks). All 150 horizontal overflow checks passed at 375, 768 and 1440 pixels. The audit tab was opened through Settings. The harness waits for network idle before full navigation. Rapid navigation remains unverified. Manual assistive technology checks and actual iPhone testing remain open.
- The browser harness in tools/verify used local fixtures in the ignored verification directory. For the integration suite build frontend with VITE_SAME_ORIGIN=true and VITE_BASE=/ and run `node tools/verify/live.mjs webkit` from the repository root with the test dependencies, WebKit, OpenSSL and local PostgreSQL binaries available. The checked-in Vitest suite runs independently with `npm test` from `backend`. Browser results do not establish coverage of every role, link or mutation.

## Security review

The review uses the [OWASP Top 10 for 2025](https://owasp.org/Top10/2025/) as a checklist. It is a source review and local functional assessment. Independent testing is still required.

| Area | Controls and remaining work |
| --- | --- |
| Access control | Sessions determine the role and ownership scopes. Client case ownership is immutable through admin edits. Verify every assignment and legacy document before migration. Admins can read all uploaded PDFs. |
| Configuration | Production uses an exact HTTPS origin, Helmet, same-origin requests, CSRF checks, no-store API responses and host-only cookies. Confirm proxy hop count, HSTS, cookies, CSP and caching on the deployed host. |
| Supply chain | Both npm advisory endpoint requests failed in this workspace. Repeat `npm audit --omit=dev` in both packages with registry access. Review build dependencies and lockfile changes before release. |
| Cryptography | Passwords use Argon2id. Session and recovery tokens are hashed in PostgreSQL. Confirm database TLS, backup encryption, key rotation and production secret storage. |
| Injection | Active application routes use Prisma queries and React text rendering. The server escapes metadata. No raw SQL query calls or raw HTML sinks were found in the active source search. Review future CMS rich text separately. |
| Design | Rate limits and account throttling are process-local. Introduce shared enforcement before horizontal scaling. Review retention, role provisioning, access removal and recovery procedures. |
| Authentication | Email verification, idle expiry, CSRF, logout and password reset are implemented. Verify external mail delivery and administrator recovery. Administrator sessions require a current factor version. Verify identity before enrollment or rotation. |
| Integrity | New PDFs are limited to 2 MiB and stored as private PostgreSQL bytes. Filename, header and end-marker checks are limited. Downloads require a clean verdict. Validate real ClamAV operation and manual file review before real intake, following the [OWASP upload guidance](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html). Monitor database growth and backups. |
| Logging | Production request logs omit URLs and bodies. File access and selected mutations are audited. Retries outside transactions use a bounded memory queue and can be lost on restart. Establish protected log retention, monitoring and alerts for failures. |
| Exceptional conditions | API errors suppress internal details. Mail errors are logged without provider payloads. Encrypted mail jobs retry up to six attempts. Monitor failures and expiry. Exercise provider outages and recovery on a staging environment. |

## Scope still open

- Review and approve actual firm content, contact details, portraits, legal text, public case summaries and publication rights. Default text is for evaluation.
- Office messages are shared with all active administrators. The portal identifies this audience separately from lawyer conversations. Confirm the office access and retention policy before launch. Office messages are retrieved in pages of 50.
- Some lists still use fixed server limits, while message history supports cursor pagination. Validate expected volumes and add historical retrieval before relying on the interface for complete archives.
- Historical document rows without bytes cannot be downloaded. Version links, holds, restore and soft deletion are implemented. The firm must approve retention and permanent disposal rules.
- Run the [release procedure](production-release.md) against an authorized staging copy before any live migration. Verify external email, cross-browser behavior, recovery and production hosting controls.
