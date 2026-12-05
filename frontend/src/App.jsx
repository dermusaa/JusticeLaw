import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
import PracticeAreas, { PracticeDetail } from "./pages/PracticeAreas.jsx";
import Lawyers, { LawyerProfile } from "./pages/Lawyers.jsx";
import CaseStudies, { CaseStudyDetail } from "./pages/CaseStudies.jsx";
import { BookPage } from "./pages/Book.jsx";
import { Contact, About, Legal, Blog, Article } from "./pages/Misc.jsx";
import { Login, Register, Forgot, VerifyEmail } from "./pages/Auth.jsx";
import NotFound from "./pages/NotFound.jsx";
import { RequireRole, DashLayout } from "./components/Dash.jsx";

// Dashboards are code-split: public visitors never download them.
const adm = (name) => lazy(() => import("./admin/Admin.jsx").then((m) => ({ default: m[name] })));
const por = (name) => lazy(() => import("./portal/Portal.jsx").then((m) => ({ default: m[name] })));
const items = { admin: lazy(() => import("./admin/Admin.jsx").then((m) => ({ default: () => <DashLayout sub="Admin Panel" items={m.adminItems} who="Admin" /> }))), client: lazy(() => import("./portal/Portal.jsx").then((m) => ({ default: () => <DashLayout sub="Client Portal" items={m.clientItems} /> }))), lawyer: lazy(() => import("./portal/Portal.jsx").then((m) => ({ default: () => <DashLayout sub="Lawyer Dashboard" items={m.lawyerItems} /> }))) };
const AdminLayout = items.admin, ClientLayout = items.client, LawyerLayout = items.lawyer;
const [Dashboard, AdminConsultations, AdminCases, AdminClients, AdminLawyers, AdminBlog, AdminPages, AdminSettings] = ["Dashboard", "AdminConsultations", "AdminCases", "AdminClients", "AdminLawyers", "AdminBlog", "AdminPages", "AdminSettings"].map(adm);
const [Overview, MyCases, Clients, Appointments, Documents, Messages, Notifications, Profile, CalendarPage] = ["Overview", "MyCases", "Clients", "Appointments", "Documents", "Messages", "Notifications", "Profile", "CalendarPage"].map(por);

export default function App() {
  return (
    <Suspense fallback={<div className="loading" role="status">Loading…</div>}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="practice-areas" element={<PracticeAreas />} />
          <Route path="practice-areas/:id" element={<PracticeDetail />} />
          <Route path="lawyers" element={<Lawyers />} />
          <Route path="lawyers/:id" element={<LawyerProfile />} />
          <Route path="cases" element={<CaseStudies />} />
          <Route path="cases/:id" element={<CaseStudyDetail />} />
          <Route path="blog" element={<Blog />} />
          <Route path="blog/:id" element={<Article />} />
          <Route path="contact" element={<Contact />} />
          <Route path="book" element={<BookPage />} />
          <Route path="privacy" element={<Legal id="privacy" />} />
          <Route path="terms" element={<Legal id="terms" />} />
          <Route path="disclaimer" element={<Legal id="disclaimer" />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="forgot-password" element={<Forgot />} />
          <Route path="verify-email" element={<VerifyEmail />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="admin" element={<RequireRole role="ADMIN" />}>
          <Route element={<AdminLayout />}>
            <Route index element={<Dashboard />} /><Route path="consultations" element={<AdminConsultations />} /><Route path="cases" element={<AdminCases />} />
            <Route path="clients" element={<AdminClients />} /><Route path="lawyers" element={<AdminLawyers />} /><Route path="blog" element={<AdminBlog />} />
            <Route path="pages" element={<AdminPages />} /><Route path="settings" element={<AdminSettings />} />
          </Route>
        </Route>
        <Route path="client" element={<RequireRole role="CLIENT" />}>
          <Route element={<ClientLayout />}>
            <Route index element={<Overview role="client" />} /><Route path="cases" element={<MyCases role="client" />} /><Route path="documents" element={<Documents role="client" />} />
            <Route path="consultations" element={<Appointments role="client" />} /><Route path="messages" element={<Messages role="client" />} />
            <Route path="notifications" element={<Notifications role="client" />} /><Route path="profile" element={<Profile />} />
          </Route>
        </Route>
        <Route path="lawyer" element={<RequireRole role="LAWYER" />}>
          <Route element={<LawyerLayout />}>
            <Route index element={<Overview role="lawyer" />} /><Route path="cases" element={<MyCases role="lawyer" />} /><Route path="clients" element={<Clients />} />
            <Route path="appointments" element={<Appointments role="lawyer" />} /><Route path="documents" element={<Documents role="lawyer" />} /><Route path="messages" element={<Messages role="lawyer" />} />
            <Route path="calendar" element={<CalendarPage />} /><Route path="notifications" element={<Notifications role="lawyer" />} /><Route path="profile" element={<Profile />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}
