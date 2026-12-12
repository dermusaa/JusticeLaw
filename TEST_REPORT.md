# نتائج الاختبارات المحلية في 12 ديسمبر 2026

- نجح 71 اختبارًا في 9 ملفات Vitest خلال 4.63 ثانية، بما فيها اختبارات إعدادات الاحتفاظ وتفرّد مفتاح التشفير وعزل تسجيل التدقيق عن اختبار تحديد محاولات الدخول.
- نجح بناء Vite لوضع الأصل الواحد والنسخة التجريبية ووضع الخادم الوهمي.
- نجح 31 من 31 فحصًا للنسخة التجريبية و7 من 7 فحوص لعقد الواجهة عبر WebKit. شملت الفحوص ملف تعريف ارتباط الجلسة وطلبات الحجز والخروج.
- نجحت الترحيلات الخمسة في قاعدة PostgreSQL محلية منفصلة. لم تظهر ترحيلات معلقة أو فروق في المخطط. استُعيدت نسخة بعد إيقاف القاعدة إلى مثيل محلي منفصل وتحقق الاختبار من أربعة حسابات وحالة الاستشارة.
- استُخدمت بيانات مصطنعة وخادما بريد وفحص ملفات محليان يحاكيان الخدمات. راجع [تفاصيل التحقق](docs/release-verification.md) للنطاق والقيود.

- اكتمل اختبار التكامل المحلي في WebKit دون أخطاء مسجّلة بعد انتظار اكتمال الطلبات قبل التنقل الكامل. شمل المصادقة الثنائية ورفض تكرار الرمز واسترداد الحساب وعزل العملاء وتنزيل ملف مطابق وإعادة محاولة إرسال البريد.
- لم يرصد axe مخالفات في 100 فحص لـ50 حالة عرض بعرضي 375 و1440 بكسل. نجحت 150 عملية تحقق من عدم تجاوز عرض الصفحة عند 375 و768 و1440 بكسل. شملت الحالات تبويب سجل التدقيق. تبقى سرعة التنقل المفاجئ والأجهزة الفعلية وقارئات الشاشة خارج نطاق هذه النتيجة.

## نتائج سابقة محفوظة للمقارنة

# JusticeLaw test report

## Local API and release-readiness recheck (2026-12-09)

- Started Vite and the real API against the configured PostgreSQL database. Chromium confirmed that the booking form uses database practice areas, the published article opens, and protected routes redirect anonymous visitors. These checks performed no writes to the configured database.
- Isolated PostgreSQL and Chromium passed **5/5 groups**. Coverage included all admin routes and Settings tabs, consultation status persistence, client consultation requests and appointments, document metadata, existing-thread replies, notifications, profile updates, and case scoping.
- Both Vite builds passed. The backend passed **47/47** tests and the demo browser suite passed **31/31**. The npm production dependency audit reported zero advisories for each package.
- SMTP URL, sender, and public account-link URL were unset. No email was sent. Docker execution, staging HTTPS, SMTP delivery, and backup restoration were outside this verification run.

## Full-stack verification (2026-12-09)

| Check | Actual result |
|---|---|
| Vite production builds | Demo and API builds passed |
| Prisma validation | Schema valid |
| Backend Vitest | 47/47 across 5 test files |
| Demo Playwright, production preview | 31/31, including navigation and responsive overflow checks |
| API client Playwright, contract stub | 7/7 |
| Playwright image checks | 46 checks across 14 routes at two widths, 0 problems |
| Express, isolated PostgreSQL and Playwright | 4/4 groups. Checked authorization, CSRF, Origin and enum validation; management writes and publication; consultation status persistence after reload; assigned lawyer updates and client case scoping |

The configured database returned one consultation from both the dashboard and the list after the additive site-content SQL ran. Consultation status writes and the other management test writes used an isolated PostgreSQL instance. SMTP delivery was outside the verification run.

## Historical verification (2026-12-08)

## Environment limits (read first)
No package registry access, so these were **not available and not run**: `npm install`, **Vite** (`npm run build`), the real **react-router-dom**, **GSAP, Lenis, React Bits, lucide-react**, **Prisma, Express** and therefore the **entire backend and its test suite**, Docker Compose, PostgreSQL.

## What was actually executed (2026-12-08, second session)
| Check | Tool | Result |
|---|---|---|
| Bundle the frontend (demo mode and API mode) | esbuild via `tools/verify/build.mjs`, stand-in router, React 19 | Built, no errors |
| 31 behavioural checks, demo mode (`tools/verify/e2e.mjs`) | Playwright + Chromium under `/JusticeLaw/` | **31/31 passed** after the API-client changes |
| **Image loading** (`tools/verify/images.mjs`): every `<img>` on 14 public routes at 1440x900 and 390x844 decodes, is not a low-resolution file and returns no HTTP error | Playwright | **46 images, 0 problems** |
| **API-mode checks** (`tools/verify/api-e2e.mjs`): demo box hidden, wrong password rejected, login sets an HttpOnly cookie and routes admin to /admin, invalid booking stores nothing, valid booking reaches the API with CSRF, logout calls the API and ends access | Playwright against **`stub-api.mjs`, a contract stub, NOT the real backend** | 7/7 passed. This tests only the frontend client logic. |
| Screenshots, 16 public routes + 9 dashboard views at 1920x1080, 1440x900, 768x1024, 390x844 | Playwright, resize-to-content capture | See `screenshots/` |
| Syntax check of all 39 backend `.js` files | `node --check` | No syntax errors. This is **not** a test of behaviour. |

### Missing full-page images: cause and fix
Playwright's `fullPage` mode dropped the masked, async-decoded consultation gavel (it renders in normal viewport captures, so users were never affected). Screenshots now resize the viewport to the page height instead, and `images.mjs` asserts image loading independently of screenshots. Verified by looking at the regenerated 1440 homepage.

## NOT done and NOT tested (blocked: no package registry access)
GSAP, Lenis, React Bits, lucide-react (not installed, not used; existing entrance animation code is `src/motion.js`, existing icons are `Icons.jsx`). Vite build, real react-router-dom, GitHub Actions run. Backend: Express/Prisma/argon2/vitest/supertest could not be installed, so **no backend test, migration, database integration test or Docker run happened**, and **no new backend endpoints were written** (they would have been completely untested). Postgres 16 binaries exist in the sandbox but there is no Node client or Prisma to use them.
Not wired to the real API: case management, clients, lawyers, blog, settings, documents, messages and all dashboards (they still use the in-browser demo store even in API mode).

## Visual comparison with the references (manual, by eye)
Reviewed: homepage (desktop + mobile), consultation section, admin dashboard against `reference.png`. Homepage hero, practice grid, lawyer cards, case cards and admin dashboard closely follow the reference. This is **not** a pixel diff and I do not claim a perfect match. Known differences: reference mock-ups are low-resolution; fonts are fallbacks here because Google Fonts is blocked in the sandbox (Playfair/Inter will look slightly different online).
Note: in Chromium **full-page** captures, the masked consultation gavel can be missing; it renders correctly in normal viewport captures, so treat the full-page images of that section with care.

## Not tested
Vite build and GitHub Actions workflow, real react-router-dom, backend unit/integration tests, Prisma migrations, Docker, Lighthouse, keyboard/screen-reader audit, Safari/Firefox, actual smooth-scroll feel and entrance animation timing (only checked that nothing breaks with reduced motion).
