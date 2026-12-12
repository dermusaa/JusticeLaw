import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

import Layout from "./components/Layout.jsx";
import Search from "./pages/Search.jsx";
import Home from "./pages/Home.jsx";
import PracticeAreas, { PracticeDetail } from "./pages/PracticeAreas.jsx";
import Lawyers, { LawyerProfile } from "./pages/Lawyers.jsx";
import CaseStudies, { CaseStudyDetail } from "./pages/CaseStudies.jsx";
import { BookPage } from "./pages/Book.jsx";
import { Contact, About, Legal, Blog, Article } from "./pages/Misc.jsx";
import { Login, Register, Forgot, VerifyEmail, ResetPassword } from "./pages/Auth.jsx";
import NotFound from "./pages/NotFound.jsx";
import { RequireRole, DashLayout } from "./components/Dash.jsx";
import { apiEnabled } from "./api/client.js";
import { LiveAdminStore } from "./data/liveStore.jsx";

gsap.registerPlugin(ScrollTrigger);

// Smooth scrolling for public pages only.
function SmoothScroll() {
  const { pathname } = useLocation();

  useEffect(() => {
    const label = pathname.split("/").filter(Boolean).pop()?.replaceAll("-", " ");
    document.title = (label ? label[0].toUpperCase() + label.slice(1) : "Professional Legal Services") + " | JusticeLaw";
  }, [pathname]);

  const isDashboard = /^\/(admin|client|lawyer)(\/|$)/.test(pathname);

  useEffect(() => {
    if (isDashboard) return;

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");

    let lenis = null;
    let update = null;

    const stop = () => {
      if (update) gsap.ticker.remove(update);

      if (lenis) {
        lenis.off("scroll", ScrollTrigger.update);
        lenis.destroy();
      }

      lenis = null;
      update = null;
    };

    const start = () => {
      stop();

      if (preference.matches) return;

      lenis = new Lenis({
        duration: 1.2,
        smoothWheel: true,
        autoRaf: false,
      });

      lenis.on("scroll", ScrollTrigger.update);

      update = (time) => {
        lenis?.raf(time * 1000);
      };

      gsap.ticker.add(update);
    };

    start();

    preference.addEventListener("change", start);

    return () => {
      preference.removeEventListener("change", start);
      stop();
    };
  }, [isDashboard]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => cancelAnimationFrame(frame);
  }, [pathname]);

  return null;
}

// Lazy-loaded dashboards.
const adm = (name) =>
  lazy(() =>
    import("./admin/Admin.jsx").then((m) => ({
      default: m[name],
    })),
  );

const por = (name) =>
  lazy(() =>
    apiEnabled ? import("./portal/LivePortal.jsx").then((m) => ({ default: m.LivePortalPage }))
      : import("./portal/Portal.jsx").then((m) => ({ default: m[name] })),
  );

const items = {
  admin: lazy(() =>
    import("./admin/Admin.jsx").then((m) => ({
      default: () => {
        const layout = <DashLayout sub="Admin Panel" items={m.adminItems} who="Admin" />;
        return apiEnabled ? <LiveAdminStore>{layout}</LiveAdminStore> : layout;
      },
    })),
  ),

  client: lazy(() =>
    portalLayout("Client Portal", "clientItems"),
  ),

  lawyer: lazy(() =>
    portalLayout("Lawyer Dashboard", "lawyerItems"),
  ),
};

async function portalLayout(sub, key) {
  const demo = await import("./portal/Portal.jsx");
  const Layout = apiEnabled ? (await import("./portal/LivePortal.jsx")).LivePortalLayout : DashLayout;
  return { default: () => <Layout sub={sub} items={demo[key]} /> };
}

const AdminDocuments = adm("AdminDocuments");
const AdminInbox = adm("AdminInbox");
const AdminLayout = items.admin;
const ClientLayout = items.client;
const LawyerLayout = items.lawyer;

const [
  Dashboard,
  AdminConsultations,
  AdminAppointments,
  AdminCases,
  AdminClients,
  AdminLawyers,
  AdminBlog,
  AdminPages,
  AdminSettings,
] = [
  "Dashboard",
  "AdminConsultations",
  "AdminAppointments",
  "AdminCases",
  "AdminClients",
  "AdminLawyers",
  "AdminBlog",
  "AdminPages",
  "AdminSettings",
].map(adm);

const [
  Overview,
  MyCases,
  Clients,
  Appointments,
  Documents,
  Messages,
  Notifications,
  Profile,
  CalendarPage,
] = [
  "Overview",
  "MyCases",
  "Clients",
  "Appointments",
  "Documents",
  "Messages",
  "Notifications",
  "Profile",
  "CalendarPage",
].map(por);

export default function App() {
  return (
    <>
      <SmoothScroll />

      <Suspense
        fallback={
          <div className="loading" role="status">
            Loading…
          </div>
        }
      >
        <Routes>
          {/* Public website */}
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="search" element={<Search />} />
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
            <Route path="reset-password" element={<ResetPassword />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Admin dashboard */}
          <Route path="admin" element={<RequireRole role="ADMIN" />}>
            <Route element={<AdminLayout />}>
              <Route index element={<Dashboard />} />

              <Route path="consultations" element={<AdminConsultations />} />
              {apiEnabled && <Route path="documents" element={<AdminDocuments />} />}
              {apiEnabled && <Route path="inbox" element={<AdminInbox />} />}
              {apiEnabled && <Route path="appointments" element={<AdminAppointments />} />}

              <Route path="cases" element={<AdminCases />} />
              <Route path="clients" element={<AdminClients />} />
              <Route path="lawyers" element={<AdminLawyers />} />
              <Route path="blog" element={<AdminBlog />} />
              <Route path="pages" element={<AdminPages />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>
          </Route>

          {/* Client portal */}
          <Route path="client" element={<RequireRole role="CLIENT" />}>
            <Route element={<ClientLayout />}>
              <Route index element={<Overview role="client" />} />

              <Route path="cases" element={<MyCases role="client" />} />

              <Route path="documents" element={<Documents role="client" />} />

              <Route
                path="consultations"
                element={<Appointments role="client" />}
              />

              <Route path="messages" element={<Messages role="client" />} />

              <Route
                path="notifications"
                element={<Notifications role="client" />}
              />

              <Route path="profile" element={<Profile />} />
            </Route>
          </Route>

          {/* Lawyer dashboard */}
          <Route path="lawyer" element={<RequireRole role="LAWYER" />}>
            <Route element={<LawyerLayout />}>
              <Route index element={<Overview role="lawyer" />} />

              <Route path="cases" element={<MyCases role="lawyer" />} />

              <Route path="clients" element={<Clients />} />

              <Route
                path="appointments"
                element={<Appointments role="lawyer" />}
              />

              <Route path="documents" element={<Documents role="lawyer" />} />

              <Route path="messages" element={<Messages role="lawyer" />} />

              <Route path="calendar" element={<CalendarPage />} />

              <Route
                path="notifications"
                element={<Notifications role="lawyer" />}
              />

              <Route path="profile" element={<Profile />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </>
  );
}
