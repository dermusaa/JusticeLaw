# تقرير الأمان المحلي في 12 ديسمبر 2026

يُستخدم هذا الإصدار للتقييم ببيانات مصطنعة. تتطلب جلسات المسؤول عامل تحقق صالحًا، وتبقى الملفات في الحجر حتى ورود نتيجة فحص سليمة. يحمي التشفير بذور المصادقة ومحتوى مهام البريد. لا يشمل هذا التشفير محتوى ملفات PDF المخزنة في قاعدة البيانات.

أصبح إعداد مدة الاحتفاظ الفارغ يعطّل الحذف المنطقي. الصفر الصريح يسمح به للملفات المؤهلة. ترفض إعدادات الإنتاج إعادة استخدام سر الجلسة كمفتاح للتشفير. راجع [متطلبات الإعداد](docs/production-release.md) قبل استخدام حسابات الإدارة أو البريد.

يلزم التحقق من محرك ClamAV الفعلي، وإيصال البريد الخارجي، وإدارة المفاتيح والنسخ الاحتياطية، ومراجعة التبعيات والصلاحيات وسياسات المكتب. قد تضيع أحداث التدقيق المعلّقة في الذاكرة عند إعادة التشغيل. حدود المحاولات محلية لكل عملية. راجع [سجل التحقق](docs/release-verification.md).

## التقرير السابق للنسخة التجريبية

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

## This session
No backend code was changed or run. Added only front-end motion code (no `innerHTML`, no new network calls) and a prepared, inactive GitHub Pages workflow with least-privilege permissions. `npm audit` was not run (no registry). No credentials were found or added; `.env` files remain git-ignored.

## Second session
- New `frontend/src/api/client.js`: `credentials: "include"`, CSRF token sent from sessionStorage (it is a per-session token the server also checks; the session itself stays in an HttpOnly cookie the script cannot read). No secrets, keys or tokens are in the code; `frontend/.env.example` holds only a public API URL placeholder.
- In API mode the demo login panel and demo password are hidden. The demo build still ships its public demo password by design.
- The API client was tested only against a stub. Origin and CSRF enforcement of the real backend remain untested, as does CORS (`CLIENT_ORIGIN` must exactly equal the frontend origin).
