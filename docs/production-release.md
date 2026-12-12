# JusticeLaw free deployment

One Render web service serves the existing React site at `/` and Express at `/api`. Relative API requests let Safari and other browsers send the host-only HttpOnly, Secure, SameSite=Lax session cookie as a first-party cookie. Render terminates HTTPS. PostgreSQL stores application data and sessions. The original GitHub Pages demo remains independent.

## Keep the release at $0

- Use a Render Hobby workspace without a payment method and confirm the Blueprint lists one **Free** web service and zero databases. Leave automatic deploys disabled. With no payment method Render suspends service or stops builds when applicable allowances are exhausted. Free instances can sleep after inactivity and lose any ephemeral local files on restart. [Render Free limits](https://render.com/docs/free)
- Keep the existing Neon database after confirming the project is on Free, has available allowance, and will stay within its quota. Keep the database connection encrypted and inspect usage in the provider dashboard. Do not provision an additional paid database or enable paid recovery resources. [Neon pricing](https://neon.com/pricing)
- Use the Mailjet HTTPS API because Render Free blocks standard outbound SMTP ports. Use Mailjet Free without billing details. Verify an existing sender address before provisioning the service. Check actual inbox delivery if the sender uses a public email domain. [Mailjet Free limits](https://www.mailjet.com/pricing/) · [Mailjet sender verification](https://documentation.mailjet.com/hc/en-us/articles/360042759253-How-to-add-a-sender-address) · [Render SMTP limits](https://render.com/articles/can-i-send-email-over-smtp-from-render)

## Preserve the existing database

1. Confirm the Neon history window and validate recovery on an isolated branch if covered by the free allowance. If that is unavailable, make an encrypted logical export with a compatible `pg_dump` client and validate it in an isolated local PostgreSQL instance. Restrict access and verify schema, aggregate counts and migration state without logging confidential records. Keep the original database through cutover. [Neon branching and recovery](https://neon.com/docs/introduction/branching)
2. Run the following commands from `backend/` using the existing database's trusted direct TLS connection. Keep credentials in the environment or existing ignored local configuration. An earlier comparison found the first two schemas present without migration history. Three subsequent migrations cover document content, office messages and local hardening. Recheck this before marking each migration applied. If there is drift, review the differences instead of applying either baseline migration against the existing tables. The two resolve commands record history while preserving application tables and rows. On an empty, separate development database use `npm run prisma:deploy` directly.
3. Render Free has no pre-deploy migration command or service shell. Run and verify versioned migrations from a trusted operator machine before deploying a revision that needs them. Where an administrator account needs initial provisioning, use `npm run create-admin` from that same trusted machine. Use existing authorized admin accounts where applicable.

For a database without migration history, compare the existing tables against the two-migration schema from commit `11c1af9`. The following commands use Git Bash from the backend directory. Stop on a nonzero comparison. If the commit is missing, retrieve its verified schema before continuing.

```sh
baseline=$(mktemp) || exit 1
git show 11c1af9:backend/prisma/schema.prisma > "$baseline" &&
  npx --no-install prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel "$baseline" --exit-code &&
  npx --no-install prisma migrate resolve --applied 202612090001_baseline &&
  npx --no-install prisma migrate resolve --applied 202612090002_site_content
```

Skip both resolve commands on a database with the two migrations already recorded. After checking history and confirming the backup, schedule the index builds for a low-traffic maintenance window. The migration `202612120001_document_content` adds a nullable binary column and four indexes. The migration `202612120002_office_messages` adds a separate table for office conversations and two indexes. Existing metadata remains intact. Historical files need a separate authorized import if the original bytes exist elsewhere.

```sh
npm run prisma:deploy &&
  npx --no-install prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --exit-code
```

## Before accepting real records

- Review [release verification](release-verification.md) and resolve the open risks. Confirm PostgreSQL storage, backups, access controls, file scanning and retention for uploaded PDFs.
- Enter approved contact details, pages, public case studies and legal policies in the dashboard. Review every published profile and replace illustrative portraits where required. Keep the evaluation warning until approval.
- Set `VITE_BASE=/` and `VITE_SAME_ORIGIN=true` for the Express build. Check a direct link and refresh under each public section. The server supplies metadata and the sitemap. The Pages workflow keeps hash navigation and browser-only demo data.


## Create the Free web service

1. In the Render Dashboard choose **New → Blueprint**, authorize `dermusaa/JusticeLaw`, and select branch `production/justice-law` and root `render.yaml`. [Render Blueprints](https://render.com/docs/infrastructure-as-code)
2. Enter `DATA_KEY`, `DATABASE_URL`, `MAILJET_API_KEY`, `MAILJET_API_SECRET` and `MAIL_FROM` directly in Render's environment settings. `MAIL_FROM` is the plain verified sender address. `SESSION_SECRET` is generated by Render. Optionally set `INTAKE_NOTIFY_EMAIL` to a staff mailbox for alerts containing a dashboard link without submission contents. Leave `CLIENT_ORIGIN` and `CLIENT_WEB_URL` unset to use the service's assigned HTTPS origin. The code retains SMTP support for environments that permit it.
3. Deploy only after billing and existing database checks pass. Render probes `/api/health` without touching Neon. Verify `/api/ready` against the live service to check database availability. Use synthetic accounts and a controlled mailbox to test verification, reset, cookie persistence, permissions, consultation requests and appointment management. Repeat the login and reload check on iPhone Safari.
4. Keep confidential client data out of this environment until the firm has reviewed its privacy and retention policy, hosting and email providers, operational ownership, backups and recovery. Render describes Free instances as preview and hobby infrastructure.

## Connect a future custom domain

1. Add the purchased hostname under the web service's **Custom Domains** settings. Keep both the website and API on that hostname.
2. Add Render's DNS records at the registrar, remove conflicting web records, then wait for verification and TLS. [Render custom domains](https://render.com/docs/custom-domains)
3. Set `CLIENT_ORIGIN` to the exact canonical HTTPS origin. If configured, update `CLIENT_WEB_URL` to the same origin. Deploy, verify `/api/ready` and test a newly issued verification or reset link. Users sign in again because their existing cookies belong to the old hostname.

## Local hardening prerequisites

Migration `202612120003_local_hardening` adds administrator factors, session version checks, queued mail and document controls. Existing administrator sessions require a new login. Existing PDFs start in quarantine.

- Set a persistent independent `DATA_KEY` of 32 random bytes encoded as 64 hexadecimal characters before enrollment or queued mail. Keep a protected recovery copy separate from database backups. Losing or replacing this key makes existing factor seeds and pending messages unreadable.
- After checking administrator identity, use a private interactive terminal in the backend directory with `node scripts/admin-factor.js enroll`. Transfer the authenticator seed and one-time recovery codes securely. Use `rotate` for verified replacement. Both operations revoke sessions and unused reset tokens.
- Set `CLAMD_PORT` only for a trusted loopback ClamAV service. Without a clean reply, downloads remain unavailable. Check pending jobs, scanner status and audit failures under Settings → Audit Log.
- Leave `DOCUMENT_RETENTION_DAYS` unset until policy approval. Zero explicitly permits immediate soft deletion of eligible new files. Holds and missing retention dates block deletion. Soft deletion preserves stored bytes.