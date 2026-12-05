// Sidebar shell shared by all three dashboards. `links` differ per role.
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import "../../styles/dashboard.css";

export default function DashboardLayout({ title, links }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div className="dash container">
      <aside className="dash__side card">
        <p className="eyebrow">{title}</p>
        <p className="dash__name">{user.firstName} {user.lastName}</p>
        <nav>{links.map(([to, label, end]) => <NavLink key={to} to={to} end={end}>{label}</NavLink>)}</nav>
        <button className="btn btn--ghost" onClick={async () => { await logout(); navigate("/login"); }}><LogOut size={16} />&nbsp;Sign Out</button>
      </aside>
      <section className="dash__main"><Outlet /></section>
    </div>
  );
}
