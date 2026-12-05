// Route table. Public pages are lazy-loaded; dashboards are role-protected (server enforces too).
import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import LenisProvider from "./animations/LenisProvider.jsx";
import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import DashboardLayout from "./dashboards/shared/DashboardLayout.jsx";
import { useAuth, homeFor } from "./context/AuthContext.jsx";

const page = (p) => lazy(() => import(`./pages/${p}.jsx`));
const Home = page("Home"), About = page("About"), Services = page("Services"), PracticeAreaDetail = page("PracticeAreaDetail"),
  Lawyers = page("Lawyers"), LawyerProfile = page("LawyerProfile"), CaseStudies = page("CaseStudies"), Blog = page("Blog"),
  ArticleDetail = page("ArticleDetail"), Contact = page("Contact"), LegalPage = page("LegalPage"), Login = page("Login"),
  Register = page("Register"), ForgotPassword = page("ForgotPassword"), ResetPassword = page("ResetPassword"),
  VerifyEmail = page("VerifyEmail"), NotFound = page("NotFound");

const Overview = lazy(() => import("./dashboards/shared/Overview.jsx"));
const CasesList = lazy(() => import("./dashboards/shared/CasesList.jsx"));
const CaseDetail = lazy(() => import("./dashboards/shared/CaseDetail.jsx"));
const ProfileSettings = lazy(() => import("./dashboards/shared/ProfileSettings.jsx"));
const AdminOverview = lazy(() => import("./dashboards/admin/AdminOverview.jsx"));
const AdminUsers = lazy(() => import("./dashboards/admin/AdminUsers.jsx"));
const AdminContacts = lazy(() => import("./dashboards/admin/AdminContacts.jsx"));
const AdminAudit = lazy(() => import("./dashboards/admin/AdminAudit.jsx"));

function PortalRedirect() { const { user } = useAuth(); return <Navigate to={homeFor(user.role)} replace />; }

export default function App() {
  return (
    <LenisProvider>
      <Suspense fallback={null}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="about" element={<About />} />
            <Route path="services" element={<Services />} />
            <Route path="services/:slug" element={<PracticeAreaDetail />} />
            <Route path="lawyers" element={<Lawyers />} />
            <Route path="lawyers/:slug" element={<LawyerProfile />} />
            <Route path="cases" element={<CaseStudies />} />
            <Route path="blog" element={<Blog />} />
            <Route path="blog/:slug" element={<ArticleDetail />} />
            <Route path="contact" element={<Contact />} />
            <Route path="book" element={<Contact consultation />} />
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="forgot-password" element={<ForgotPassword />} />
            <Route path="reset-password" element={<ResetPassword />} />
            <Route path="verify-email" element={<VerifyEmail />} />
            <Route path="privacy" element={<LegalPage kind="privacy" />} />
            <Route path="terms" element={<LegalPage kind="terms" />} />

            <Route path="portal" element={<ProtectedRoute />}>
              <Route index element={<PortalRedirect />} />
              <Route path="client" element={<ProtectedRoute roles={["CLIENT"]} />}>
                <Route element={<DashboardLayout title="Client Portal" links={[["/portal/client", "Overview", true], ["/portal/client/cases", "My Cases"], ["/portal/client/settings", "Settings"]]} />}>
                  <Route index element={<Overview casesPath="/portal/client/cases" />} />
                  <Route path="cases" element={<CasesList base="/portal/client/cases" />} />
                  <Route path="cases/:id" element={<CaseDetail backTo="/portal/client/cases" />} />
                  <Route path="settings" element={<ProfileSettings />} />
                </Route>
              </Route>
              <Route path="lawyer" element={<ProtectedRoute roles={["LAWYER"]} />}>
                <Route element={<DashboardLayout title="Lawyer Dashboard" links={[["/portal/lawyer", "Overview", true], ["/portal/lawyer/cases", "Assigned Cases"], ["/portal/lawyer/settings", "Settings"]]} />}>
                  <Route index element={<Overview casesPath="/portal/lawyer/cases" />} />
                  <Route path="cases" element={<CasesList base="/portal/lawyer/cases" showClient />} />
                  <Route path="cases/:id" element={<CaseDetail backTo="/portal/lawyer/cases" />} />
                  <Route path="settings" element={<ProfileSettings />} />
                </Route>
              </Route>
              <Route path="admin" element={<ProtectedRoute roles={["ADMIN"]} />}>
                <Route element={<DashboardLayout title="Admin Dashboard" links={[["/portal/admin", "Overview", true], ["/portal/admin/users", "Users"], ["/portal/admin/cases", "Cases"], ["/portal/admin/contacts", "Contact Requests"], ["/portal/admin/audit", "Audit Log"], ["/portal/admin/settings", "Settings"]]} />}>
                  <Route index element={<AdminOverview />} />
                  <Route path="users" element={<AdminUsers />} />
                  <Route path="cases" element={<CasesList base="/portal/admin/cases" showClient />} />
                  <Route path="cases/:id" element={<CaseDetail backTo="/portal/admin/cases" />} />
                  <Route path="contacts" element={<AdminContacts />} />
                  <Route path="audit" element={<AdminAudit />} />
                  <Route path="settings" element={<ProfileSettings />} />
                </Route>
              </Route>
            </Route>
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </LenisProvider>
  );
}
