import { useState } from "react";
import { Link } from "react-router-dom";
import Icon from "../components/Icons.jsx";
import { Crud, PageTitle, StatusBadge } from "../components/Dash.jsx";
import { useStore } from "../data/store.jsx";
import { chart } from "../data/seed.js";

export const adminItems = [["/admin", "Dashboard", "grid", true], ["/admin/consultations", "Consultations", "calendar"], ["/admin/cases", "Cases", "folder"], ["/admin/clients", "Clients", "users"], ["/admin/lawyers", "Lawyers", "scales"], ["/admin/blog", "Blog", "doc"], ["/admin/pages", "Pages", "book"], ["/admin/settings", "Settings", "settings"]];

const ago = (t) => { const h = Math.max(1, Math.round((Date.now() - t) / 3600e3)); return h < 24 ? `${h} hour${h > 1 ? "s" : ""} ago` : `${Math.round(h / 24)} days ago`; };
const STATUSES = ["In Progress", "Closed", "Pending"];

function LineChart() {
  const W = 520, H = 220, L = 34, B = 26, T = 10, max = 40;
  const x = (i) => L + (i * (W - L - 12)) / (chart.values.length - 1), y = (v) => T + (1 - v / max) * (H - T - B);
  const pts = chart.values.map((v, i) => [x(i), y(v)]);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Cases overview line chart, January to June, rising from 10 to 32">
      <defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d4ad65" stopOpacity=".28" /><stop offset="1" stopColor="#d4ad65" stopOpacity="0" /></linearGradient></defs>
      {[0, 10, 20, 30, 40].map((t) => <g key={t}><line x1={L} x2={W - 8} y1={y(t)} y2={y(t)} stroke="rgba(255,255,255,.06)" /><text x={L - 8} y={y(t) + 4} textAnchor="end" fill="#a9adb4" fontSize="11">{t}</text></g>)}
      <path d={`${line} L${x(5)},${y(0)} L${x(0)},${y(0)} Z`} fill="url(#area)" />
      <path d={line} fill="none" stroke="#d4ad65" strokeWidth="2.2" strokeLinejoin="round" />
      {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="3.6" fill="#d4ad65" stroke="#141d26" strokeWidth="1.5"><title>{`${chart.months[i]}: ${chart.values[i]}`}</title></circle>)}
      {chart.months.map((m, i) => <text key={m} x={x(i)} y={H - 6} textAnchor="middle" fill="#a9adb4" fontSize="11">{m}</text>)}
    </svg>
  );
}

export function Dashboard() {
  const { data } = useStore();
  // Demo baseline: the fictional firm already has historical records beyond the few seeded rows,
  // so the cards read like the design while still reacting to adds/deletes made in the demo.
  const cards = [["user", data.clients.length + 152, "Total Clients"], ["scales", data.cases.filter((c) => c.status === "In Progress").length + 41, "Active Cases"], ["calendar", data.consultations.length + 24, "Consultations"], ["doc", data.posts.filter((p) => p.published).length + 9, "Published Posts"]];
  const recent = [...data.consultations].sort((a, b) => b.createdAt - a.createdAt).slice(0, 3);
  return (
    <>
      <PageTitle title="Dashboard" sub="Overview of your legal practice" />
      <div className="stat-cards">{cards.map(([i, n, l]) => <div className="stat-card" key={l}><Icon name={i} size={30} /><div><strong>{n}</strong><span>{l}</span></div></div>)}</div>
      <div className="panels">
        <section className="panel"><h2>Cases Overview</h2><LineChart /></section>
        <section className="panel"><div className="panel-head"><h2>Recent Consultations</h2><Link to="/admin/consultations">View All</Link></div>
          <ul className="recent">{recent.map((c) => <li key={c.id}><span className="avatar lg"><Icon name="user" size={18} /></span><div><strong>{c.name}</strong><span>{c.area} · {ago(c.createdAt)}</span></div></li>)}{!recent.length && <li className="muted">No consultation requests yet.</li>}</ul>
        </section>
      </div>
    </>
  );
}

export function AdminConsultations() {
  return (<><PageTitle title="Consultations" sub="Requests submitted through the booking and contact forms" />
    <Crud collection="consultations" noun="consultation" canAdd={false} searchKeys={["name", "email", "area", "message"]} filter={{ key: "status", label: "All Status", options: ["New", "Contacted", "Scheduled", "Done"] }}
      columns={[{ key: "name", label: "Name" }, { key: "email", label: "Email" }, { key: "area", label: "Practice Area" }, { label: "Status", render: (r) => <StatusBadge status={r.status} /> }, { label: "Received", render: (r) => new Date(r.createdAt).toLocaleDateString() }]}
      fields={[{ key: "name", label: "Name", required: true }, { key: "email", label: "Email", required: true }, { key: "phone", label: "Phone" }, { key: "area", label: "Practice Area", type: "select", options: (d) => d.practiceAreas.map((p) => p.name) }, { key: "status", label: "Status", type: "select", options: ["New", "Contacted", "Scheduled", "Done"] }, { key: "message", label: "Message", type: "textarea" }]} /></>);
}

export function AdminCases() {
  return (
    <Crud collection="cases" noun="case" header="Cases Management" addLabel="Add Case" searchKeys={["title", "client", "area"]} filter={{ key: "status", label: "All Status", options: STATUSES }}
      columns={[{ key: "title", label: "Case Title" }, { key: "client", label: "Client" }, { key: "area", label: "Practice Area" }, { label: "Status", render: (r) => <StatusBadge status={r.status} /> }, { label: "Date", render: (r) => new Date(r.date + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) }]}
      fields={[{ key: "title", label: "Case Title", required: true }, { key: "clientId", label: "Client", type: "select", required: true, options: (d) => d.clients.map((c) => ({ value: c.id, label: c.name })) }, { key: "area", label: "Practice Area", type: "select", required: true, options: (d) => d.practiceAreas.map((p) => p.name) }, { key: "status", label: "Status", type: "select", required: true, default: "Pending", options: STATUSES }, { key: "date", label: "Date", type: "date", required: true, default: new Date().toISOString().slice(0, 10) }, { key: "lawyerId", label: "Assigned Lawyer", type: "select", options: (d) => d.lawyers.map((l) => ({ value: l.id, label: l.name })) }, { key: "notes", label: "Case Notes", type: "textarea" }]}
      beforeSave={(v, d) => ({ ...v, client: d.clients.find((c) => c.id === v.clientId)?.name || "" })} />
  );
}

export const AdminClients = () => (<><PageTitle title="Clients" sub="Fictional client records" /><Crud collection="clients" noun="client" addLabel="Add Client" searchKeys={["name", "email", "company"]} columns={[{ key: "name", label: "Name" }, { key: "email", label: "Email" }, { key: "phone", label: "Phone" }, { key: "company", label: "Company" }]} fields={[{ key: "name", label: "Name", required: true }, { key: "email", label: "Email", required: true, type: "email" }, { key: "phone", label: "Phone" }, { key: "company", label: "Company" }]} /></>);
export const AdminLawyers = () => (<><PageTitle title="Lawyers" sub="Fictional attorney profiles shown on the website" /><Crud collection="lawyers" noun="lawyer" addLabel="Add Lawyer" searchKeys={["name", "role", "spec"]} columns={[{ key: "name", label: "Name" }, { key: "role", label: "Role" }, { key: "spec", label: "Specialization" }, { key: "email", label: "Email" }]} fields={[{ key: "name", label: "Name", required: true }, { key: "role", label: "Role", required: true }, { key: "spec", label: "Specialization" }, { key: "email", label: "Email", type: "email" }, { key: "phone", label: "Phone" }, { key: "years", label: "Years of experience", type: "number" }, { key: "portrait", label: "Portrait style", type: "select", options: ["a", "b", "c"], default: "a" }, { key: "bio", label: "Biography", type: "textarea" }]} /></>);
export const AdminBlog = () => (<><PageTitle title="Blog" sub="Articles shown on the public blog" /><Crud collection="posts" noun="post" addLabel="Add Post" searchKeys={["title", "category"]} filter={{ key: "category", label: "All Categories", options: ["Business", "Guidance", "Real Estate", "Family", "Criminal"] }} columns={[{ key: "title", label: "Title" }, { key: "category", label: "Category" }, { label: "Published", render: (r) => <StatusBadge status={r.published ? "Done" : "Pending"} /> }, { key: "date", label: "Date" }]} fields={[{ key: "title", label: "Title", required: true }, { key: "category", label: "Category", required: true }, { key: "date", label: "Date", default: new Date().toDateString().slice(4) }, { key: "excerpt", label: "Excerpt" }, { key: "body", label: "Body", type: "textarea", required: true }, { key: "published", label: "Published", type: "select", options: [{ value: "true", label: "Yes" }, { value: "false", label: "No (draft)" }], default: "true" }]} beforeSave={(v) => ({ ...v, published: String(v.published) === "true" })} /></>);
export const AdminPages = () => (<><PageTitle title="Pages" sub="Edit the text of website pages (About, Privacy, Terms, Disclaimer)" /><Crud collection="pages" noun="page" canAdd={false} searchKeys={["title"]} columns={[{ key: "title", label: "Title" }, { label: "Preview", render: (r) => r.body.slice(0, 70) + "…" }]} fields={[{ key: "title", label: "Title", required: true }, { key: "body", label: "Content", type: "textarea", required: true }]} /></>);

function SiteSettings() {
  const { data, update } = useStore(); const s = data.settings[0]; const [v, setV] = useState(s); const [ok, setOk] = useState(false);
  const f = (k, label, ta) => <div className="field"><label htmlFor={`st-${k}`}>{label}</label>{ta ? <textarea id={`st-${k}`} rows="3" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} /> : <input id={`st-${k}`} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />}</div>;
  return <form className="panel narrow-form" onSubmit={(e) => { e.preventDefault(); update("settings", s.id, v); setOk(true); setTimeout(() => setOk(false), 2000); }}>
    <h2>Website & homepage content</h2>{f("name", "Site name")}{f("heroTitle", "Homepage headline (separate the 3 lines with |)")}{f("heroText", "Homepage supporting text", true)}
    <h2>Contact information</h2>{f("email", "Email")}{f("phone", "Phone")}{f("address", "Address")}
    <button className="btn btn-gold btn-sm">Save settings</button>{ok && <span role="status" className="ok"> Saved</span>}</form>;
}
export function AdminSettings() {
  const [tab, setTab] = useState("site"); const store = useStore();
  const tabs = [["site", "Website"], ["areas", "Practice Areas"], ["studies", "Case Studies"], ["users", "Users & Roles"], ["audit", "Audit Log"]];
  return (<><PageTitle title="Settings" sub="Website content, roles and audit trail" />
    <div className="tabs" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>)}</div>
    {tab === "site" && <SiteSettings />}
    {tab === "areas" && <Crud key="a" collection="practiceAreas" noun="practice area" addLabel="Add Area" searchKeys={["name"]} columns={[{ key: "name", label: "Name" }, { key: "short", label: "Description" }]} fields={[{ key: "name", label: "Name", required: true }, { key: "icon", label: "Icon", type: "select", options: ["gavel", "family", "briefcase", "building", "scales", "user"], default: "scales" }, { key: "short", label: "Short description", required: true }, { key: "long", label: "Full description", type: "textarea" }]} beforeSave={(v) => ({ ...v, points: v.points || [] })} />}
    {tab === "studies" && <Crud key="s" collection="caseStudies" noun="case study" addLabel="Add Case Study" searchKeys={["title", "category"]} columns={[{ key: "title", label: "Title" }, { key: "category", label: "Category" }, { key: "outcome", label: "Outcome" }]} fields={[{ key: "title", label: "Title", required: true }, { key: "category", label: "Category", required: true }, { key: "art", label: "Image style", type: "select", options: ["gavel", "house", "handshake"], default: "gavel" }, { key: "summary", label: "Summary", required: true }, { key: "body", label: "Story (blank line between paragraphs)", type: "textarea" }, { key: "outcome", label: "Outcome (fictional)" }]} beforeSave={(v) => ({ ...v, body: Array.isArray(v.body) ? v.body.join("\n\n") : v.body })} />}
    {tab === "users" && <Crud key="u" collection="users" noun="user" addLabel="Add User" searchKeys={["name", "email", "role"]} filter={{ key: "role", label: "All Roles", options: ["ADMIN", "LAWYER", "CLIENT"] }} columns={[{ key: "name", label: "Name" }, { key: "email", label: "Email" }, { key: "role", label: "Role" }]} fields={[{ key: "name", label: "Name", required: true }, { key: "email", label: "Email", required: true, type: "email" }, { key: "role", label: "Role", type: "select", required: true, options: ["ADMIN", "LAWYER", "CLIENT"] }]} />}
    {tab === "audit" && <div className="table-wrap"><table className="table"><thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Collection</th></tr></thead><tbody>{store.data.audit.slice(0, 30).map((a) => <tr key={a.id}><td data-label="Time">{new Date(a.at).toLocaleString()}</td><td data-label="Actor">{a.actor}</td><td data-label="Action">{a.action}</td><td data-label="Collection">{a.collection}</td></tr>)}{!store.data.audit.length && <tr><td colSpan="4" className="empty">No actions recorded yet. Create, edit or delete a record to see entries.</td></tr>}</tbody></table></div>}
    <p className="muted small top-gap"><button className="link" onClick={() => { if (confirm("Reset all demo data in this browser?")) store.reset(); }}>Reset demo data</button> restores the original fictional records.</p>
  </>);
}
