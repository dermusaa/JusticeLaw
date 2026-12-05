# JusticeLaw (Phases 1-2 in progress)

Premium black-and-gold legal services platform. Portfolio project with synthetic data only.

## Status
See **PROGRESS.md** (done / not done / next steps) and **TEST_REPORT.md** (what was really tested).

## Run in VS Code
Open the `JusticeLaw` folder, then use two terminals.

**Database** (needs Docker): `docker compose up -d db` (copy `.env.example` to `.env` first and set passwords).

**Backend**
```
cd backend
cp ../.env.example .env      # edit DATABASE_URL to match your database
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run seed
DEMO_PASSWORD='choose-a-long-password' npm run seed:demo   # fictional users + cases (optional)
npm run create-admin         # creates the administrator (asks for password)
npm run dev                  # http://localhost:4000/api/health
npm test
```

**Frontend**
```
cd frontend
npm install
npm run dev                  # http://localhost:5173
```

## Demo accounts and email
After `seed:demo`: client1@example.com, client2@example.com, lawyer1@example.com, lawyer2@example.com, all with your DEMO_PASSWORD. Demo accounts are verified. Emails (verify/reset links) are **printed in the backend console**, not sent. There is no hardcoded admin; use `npm run create-admin`.

## React Bits
React Bits is copied into your project, not installed from npm. From `frontend/`:
`npx jsrepo add https://reactbits.dev/default/TextAnimations/SplitText` (and BlurText, SpotlightCard, ShinyText), then place them in `src/components/effects/`. Check reactbits.dev for current instructions.

## Where to edit
- Colors/fonts/spacing: `frontend/src/styles/tokens.css`
- Page layout: `frontend/src/pages/*.jsx`; shared UI: `frontend/src/components/`
- Animations: `frontend/src/animations/gsapAnimations.js`; smooth scroll: `LenisProvider.jsx`
- API calls: `frontend/src/services/api.js`
- Backend routes -> controllers -> services: `backend/src/`
- Database: `backend/prisma/schema.prisma`

## تشغيل المشروع (بالأردني)
1. نزّل Node.js (نسخة 20) و Docker Desktop.
2. افتح مجلد المشروع بـ VS Code.
3. انسخ `.env.example` إلى `.env` وغيّر كلمات السر.
4. شغّل قاعدة البيانات: `docker compose up -d db`
5. في terminal للـ backend: `npm install` ثم `npx prisma generate` ثم `npx prisma migrate dev --name init` ثم `npm run seed` ثم `npm run create-admin` (بيسألك عن إيميل وكلمة سر للأدمن) ثم `npm run dev`
6. في terminal ثاني للـ frontend: `npm install` ثم `npm run dev`
7. افتح المتصفح على `http://localhost:5173`

لو طلعلك خطأ، انسخ الرسالة وابعتها لي وبنصلحها.
