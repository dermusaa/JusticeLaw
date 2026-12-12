import { useState, useEffect } from "react";
import OfficeMessages from "../components/OfficeMessages.jsx";
import { useRecords } from "../data/useRecords.js";
import SecurityLog, { Pager } from "./SecurityLog.jsx";
import PrivateFiles from "../components/PrivateFiles.jsx";
import { api, apiEnabled } from "../api/client.js";
import { appointmentStatuses, caseStatuses, consultationStatuses } from "../data/liveStore.jsx";
import { Link } from "react-router-dom";
import Icon from "../components/Icons.jsx";
import { Crud, PageTitle, StatusBadge } from "../components/Dash.jsx";
import { useStore } from "../data/store.jsx";
import { chart } from "../data/seed.js";

export const adminItems = [
  ["/admin", "Dashboard", "grid", true],
  ["/admin/consultations", "Consultations", "calendar"],
  ...(apiEnabled ? [["/admin/appointments", "Appointments", "clock"], ["/admin/documents", "Documents", "doc"], ["/admin/inbox", "Inbox", "message"]] : []),
  ["/admin/cases", "Cases", "folder"],
  ["/admin/clients", "Clients", "users"],
  ["/admin/lawyers", "Lawyers", "scales"],
  ["/admin/blog", "Blog", "doc"],
  ["/admin/pages", "Pages", "book"],
  ["/admin/settings", "Settings", "settings"],
];

export function AdminDocuments() {
  const store = useStore();
  return <><PageTitle title="Documents" /><PrivateFiles admin cases={store.data.cases} /></>;
}

function SendNotice({ users }) {
  const [status, setStatus] = useState("");
  return <details className="panel">
    <summary>Send a portal notification</summary>
    <form className="field" onSubmit={async e => {
      e.preventDefault();
      const form = e.currentTarget;
      setStatus("Sending...");
      try {
        await api.adminWrite("notifications", "POST", null, Object.fromEntries(new FormData(form)));
        form.reset();
        setStatus("Notification sent.");
      } catch (failure) { setStatus(failure.message); }
    }}>
      <label htmlFor="recipient">Recipient</label>
      <select id="recipient" name="userId" required defaultValue="">
        <option value="" disabled>Select a portal account</option>
        {users.filter(r => r.isActive && r.role !== "ADMIN").map(r =>
          <option key={r.id} value={r.id}>{r.name} ({r.email})</option>)}
      </select>
      <label htmlFor="notice-title">Subject</label><input id="notice-title" name="title" required maxLength={200} />
      <label htmlFor="notice-body">Message</label><textarea id="notice-body" name="body" required maxLength={2000} />
      <button disabled={status === "Sending..."} className="btn btn-sm btn-gold">Send notification</button>
      <span role="status">{status}</span>
    </form>
  </details>;
}

export function AdminInbox() {
  const store = useStore();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("");
  const inbox = useRecords("inbox", page, query, filter, {}, store.revision);
  const rows = inbox.rows;
  return <>
    <PageTitle title="Inbox" sub="Recent website enquiries" />
    <OfficeMessages />
    <SendNotice users={store.data.users} />
    <div className="field"><input type="search" aria-label="Search enquiries" placeholder="Search enquiries" value={query} onChange={e => { setPage(1); setQuery(e.target.value); }} /></div>
    <div className="field"><select aria-label="Filter enquiries" value={filter} onChange={e => { setPage(1); setFilter(e.target.value); }}>
      <option value="">All statuses</option><option value="NEW">New</option><option value="IN_PROGRESS">In progress</option><option value="RESOLVED">Resolved</option>
    </select></div>
    <Pager page={page} setPage={setPage} total={inbox.total} />
    {inbox.busy ? <p role="status">Loading enquiries...</p> :
      inbox.error ? <p role="alert">{inbox.error}</p> : !rows.length && <p>No matching enquiries.</p>}
    {error && <p role="alert">{error}</p>}
    {rows.map(row => <article className="panel top-gap" style={{ overflowWrap: "anywhere" }} key={row.id}>
      <h2>{row.subject}</h2>
      <p>{row.name} &middot; {row.email} &middot; {new Date(row.createdAt).toLocaleString()}</p>
      <p style={{ whiteSpace: "pre-wrap" }}>{row.message}</p>
      <div className="field"><select aria-label={"Status for " + row.subject} disabled={busy} value={row.status}
        onChange={async e => {
          setBusy(true); setError("");
          try { await store.update("inbox", row.id, { status: e.target.value }); }
          catch (failure) { setError(failure.message); }
          finally { setBusy(false); }
        }}>
        <option value="NEW">New</option><option value="IN_PROGRESS">In progress</option><option value="RESOLVED">Resolved</option>
      </select></div>
    </article>)}
  </>;
}

const ago = (t) => {
  const h = Math.max(1, Math.round((Date.now() - t) / 3600e3));
  return h < 24
    ? `${h} hour${h > 1 ? "s" : ""} ago`
    : `${Math.round(h / 24)} days ago`;
};
const optionsFor = (values) => Object.entries(values).map(([value, label]) => ({ value, label }));
const STATUSES = apiEnabled ? optionsFor(caseStatuses) : ["In Progress", "Closed", "Pending"];
const CONSULTATION_STATUSES = apiEnabled ? optionsFor(consultationStatuses) : ["New", "Contacted", "Scheduled", "Done"];
const accountFields = [
  { key: "firstName", label: "First name", required: true },
  { key: "lastName", label: "Last name", required: true },
  { key: "email", label: "Email", required: true, type: "email", lockOnEdit: true },
  { key: "phone", label: "Phone" },
  { key: "password", label: "Initial password (at least 12 characters)", type: "password", required: true, createOnly: true },
];
const areaOptions = (d) => d.practiceAreas.map((p) => ({ value: p.id, label: p.name }));

function LineChart({ series = chart }) {
  const W = 520,
    H = 220,
    L = 34,
    B = 26,
    T = 10,
    max = Math.max(4, Math.ceil(Math.max(...series.values) / 4) * 4);
  const x = (i) => L + (i * (W - L - 12)) / (series.values.length - 1),
    y = (v) => T + (1 - v / max) * (H - T - B);
  const pts = series.values.map((v, i) => [x(i), y(v)]);
  const line = pts.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="chart"
      role="img"
      aria-label={`Cases by month. ${series.months.map((month, i) => `${month} ${series.values[i]}`).join(", ")}`}
    >
      <defs>
        <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d4ad65" stopOpacity=".28" />
          <stop offset="1" stopColor="#d4ad65" stopOpacity="0" />
        </linearGradient>
      </defs>
      {Array.from({ length: 5 }, (_, i) => i * max / 4).map((t) => (
        <g key={t}>
          <line
            x1={L}
            x2={W - 8}
            y1={y(t)}
            y2={y(t)}
            stroke="rgba(255,255,255,.06)"
          />
          <text
            x={L - 8}
            y={y(t) + 4}
            textAnchor="end"
            fill="#a9adb4"
            fontSize="11"
          >
            {t}
          </text>
        </g>
      ))}
      <path
        d={`${line} L${x(5)},${y(0)} L${x(0)},${y(0)} Z`}
        fill="url(#area)"
      />
      <path
        d={line}
        fill="none"
        stroke="#d4ad65"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {pts.map((p, i) => (
        <circle
          key={i}
          cx={p[0]}
          cy={p[1]}
          r="3.6"
          fill="#d4ad65"
          stroke="#141d26"
          strokeWidth="1.5"
        >
          <title>{`${series.months[i]}: ${series.values[i]}`}</title>
        </circle>
      ))}
      {series.months.map((m, i) => (
        <text
          key={m}
          x={x(i)}
          y={H - 6}
          textAnchor="middle"
          fill="#a9adb4"
          fontSize="11"
        >
          {m}
        </text>
      ))}
    </svg>
  );
}

export function Dashboard() {
  const { data } = useStore();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(apiEnabled);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!apiEnabled) return;
    let cancelled = false;
    async function load() {
      try {
        const summary = await api.adminStats();
        if (!cancelled) {
          setStats(summary);
        }
      } catch (err) {
        if (!cancelled) setError(err.message || "Failed to load dashboard.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  // Demo baseline: the fictional firm already has historical records beyond the few seeded rows,
  // so the cards read like the design while still reacting to adds/deletes made in the demo.
  const cards = apiEnabled ? [
    ["user", stats?.clients ?? "—", "Total Clients"],
    ["scales", stats?.activeCases ?? "—", "Active Cases"],
    ["calendar", stats?.consultations ?? "—", "Consultations"],
    ["doc", stats?.publishedPosts ?? "—", "Published Posts"],
  ] : [
    ["user", data.clients.length + 152, "Total Clients"],
    [
      "scales",
      data.cases.filter((c) => c.status === "In Progress").length + 41,
      "Active Cases",
    ],
    ["calendar", data.consultations.length + 24, "Consultations"],
    [
      "doc",
      data.posts.filter((p) => p.published).length + 9,
      "Published Posts",
    ],
  ];
  const recent = [...(apiEnabled ? (stats?.recentConsultations ?? []) : data.consultations)]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 3);
  return (
    <>
      <PageTitle title="Dashboard" sub="Overview of your legal practice" />
      {loading && <p className="muted" role="status">Loading dashboard...</p>}
      {error && <p role="alert">{error}</p>}
      <div className="stat-cards">
        {cards.map(([i, n, l]) => (
          <div className="stat-card" key={l}>
            <Icon name={i} size={30} />
            <div>
              <strong>{n}</strong>
              <span>{l}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="panels">
        <section className="panel">
          <h2>Cases Overview</h2>
          {(!apiEnabled || stats?.caseHistory) && <LineChart series={stats?.caseHistory} />}
        </section>
        <section className="panel">
          <div className="panel-head">
            <h2>Recent Consultations</h2>
            <Link to="/admin/consultations">View All</Link>
          </div>
          <ul className="recent">
            {recent.map((c) => (
              <li key={c.id}>
                <span className="avatar lg">
                  <Icon name="user" size={18} />
                </span>
                <div>
                  <strong>{c.name}</strong>
                  <span>
                    {c.practiceArea || c.area} · {ago(new Date(c.createdAt).getTime())}
                  </span>
                </div>
              </li>
            ))}
            {!loading && !error && !recent.length && (
              <li className="muted">No consultation requests yet.</li>
            )}
          </ul>
        </section>
      </div>
    </>
  );
}

export function AdminConsultations() {
  return (
    <>
      <PageTitle
        title="Consultations"
        sub="Requests submitted through the consultation form"
      />
      <Crud
        collection="consultations"
        noun="consultation"
        canAdd={false}
        canDelete={!apiEnabled}
        searchKeys={["name", "email", "area", "message"]}
        filter={{
          key: "status",
          label: "All Status",
          options: CONSULTATION_STATUSES,
        }}
        columns={[
          { key: "name", label: "Name" },
          { key: "email", label: "Email" },
          { key: "area", label: "Practice Area" },
          { label: "Status", render: (r) => <StatusBadge status={consultationStatuses[r.status] || r.status} /> },
          {
            label: "Received",
            render: (r) => new Date(r.createdAt).toLocaleDateString(),
          },
        ]}
        fields={apiEnabled ? [
          { key: "name", label: "Name", readOnly: true },
          { key: "email", label: "Email", readOnly: true },
          { key: "phone", label: "Phone", readOnly: true },
          { key: "area", label: "Practice area", readOnly: true },
          { key: "message", label: "Message", type: "textarea", readOnly: true },
          { key: "status", label: "Status", type: "select", required: true, options: CONSULTATION_STATUSES },
        ] : [
          { key: "name", label: "Name", required: true },
          { key: "email", label: "Email", required: true },
          { key: "phone", label: "Phone" },
          {
            key: "area",
            label: "Practice Area",
            type: "select",
            options: (d) => d.practiceAreas.map((p) => p.name),
          },
          {
            key: "status",
            label: "Status",
            type: "select",
            options: CONSULTATION_STATUSES,
          },
          { key: "message", label: "Message", type: "textarea" },
        ]}
        beforeSave={apiEnabled ? ({ status }) => ({ status }) : undefined}
      />
    </>
  );
}

export function AdminAppointments() {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const statuses = optionsFor(appointmentStatuses);
  return <>
    <PageTitle title="Appointments" sub={`Times are shown in ${timeZone}.`} />
    <Crud
      collection="appointments"
      noun="appointment"
      addLabel="Schedule appointment"
      canDelete={false}
      searchKeys={["name", "lawyerName", "area"]}
      filter={{ key: "status", label: "All Status", options: statuses }}
      columns={[
        { key: "name", label: "Client" },
        { key: "lawyerName", label: "Lawyer" },
        { key: "area", label: "Practice area" },
        { label: "Starts", render: (row) => new Date(row.startsAt).toLocaleString() },
        { label: "Status", render: (row) => <StatusBadge status={appointmentStatuses[row.status]} /> },
      ]}
      fields={[
        { key: "clientId", label: "Client", type: "select", required: true,
          options: (data) => data.clients.map((row) => ({ value: row.id, label: row.name })) },
        { key: "lawyerId", label: "Lawyer", type: "select", required: true,
          options: (data) => data.lawyers.map((row) => ({ value: row.id, label: row.name })) },
        { key: "practiceAreaId", label: "Practice area", type: "select", options: areaOptions },
        { key: "startsAt", label: "Starts", type: "datetime-local", step: "any", required: true },
        { key: "endsAt", label: "Ends", type: "datetime-local", step: "any", required: true },
        { key: "status", label: "Status", type: "select", default: "CONFIRMED", required: true, options: statuses },
      ]}
      beforeSave={(value) => ({
        ...value, practiceAreaId: value.practiceAreaId || null,
        startsAt: new Date(value.startsAt).toISOString(), endsAt: new Date(value.endsAt).toISOString(),
      })}
    />
  </>;
}

export function AdminCases() {
  return (
    <Crud
      collection="cases"
      noun="case"
      header="Cases Management"
      addLabel="Add Case"
      canDelete={!apiEnabled}
      searchKeys={["title", "client", "area"]}
      filter={{ key: "status", label: "All Status", options: STATUSES }}
      columns={[
        { key: "title", label: "Case Title" },
        { key: "client", label: "Client" },
        { key: "area", label: "Practice Area" },
        { label: "Status", render: (r) => <StatusBadge status={caseStatuses[r.status] || r.status} /> },
        {
          label: "Date",
          render: (r) =>
            new Date(r.date + "T00:00:00").toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            }),
        },
      ]}
      fields={[
        { key: "title", label: "Case Title", required: true },
        {
          key: "clientId",
          lockOnEdit: apiEnabled,
          label: "Client",
          type: "select",
          required: true,
          options: (d) =>
            d.clients.map((c) => ({ value: c.id, label: c.isActive === false ? `${c.name} (inactive)` : c.name })),
        },
        {
          key: apiEnabled ? "practiceAreaId" : "area",
          label: "Practice Area",
          type: "select",
          required: true,
          options: apiEnabled ? areaOptions : (d) => d.practiceAreas.map((p) => p.name),
        },
        {
          key: "status",
          label: "Status",
          type: "select",
          required: true,
          default: apiEnabled ? "INTAKE" : "Pending",
          options: STATUSES,
        },
        {
          key: "date",
          label: "Date",
          type: "date",
          required: true,
          default: new Date().toISOString().slice(0, 10),
        },
        {
          key: "lawyerId",
          label: "Assigned Lawyer",
          type: "select",
          options: (d) =>
            d.lawyers.map((l) => ({ value: l.id, label: l.name })),
        },
        { key: "notes", label: apiEnabled ? "Case summary (visible to client)" : "Case Notes", type: "textarea" },
      ]}
      beforeSave={apiEnabled ? ({ notes, date, lawyerId, ...v }) => ({
        ...v, summary: notes, createdAt: date, lawyerId: lawyerId || null,
      }) : (v, d) => ({
        ...v,
        client: d.clients.find((c) => c.id === v.clientId)?.name || "",
      })}
    />
  );
}

export const AdminClients = () => (
  <>
    <PageTitle title="Clients" sub={apiEnabled ? "Client accounts" : "Fictional client records"} />
    <Crud
      collection="clients"
      noun="client"
      addLabel="Add Client"
      canDelete={!apiEnabled}
      searchKeys={["name", "email", "company"]}
      columns={[
        { key: "name", label: "Name" },
        { key: "email", label: "Email" },
        { key: "phone", label: "Phone" },
        apiEnabled ? { label: "Status", render: (r) => r.isActive ? "Active" : "Inactive" } : { key: "company", label: "Company" },
      ]}
      fields={apiEnabled ? accountFields : [
        { key: "name", label: "Name", required: true },
        { key: "email", label: "Email", required: true, type: "email" },
        { key: "phone", label: "Phone" },
        { key: "company", label: "Company" },
      ]}
    />
  </>
);
export const AdminLawyers = () => (
  <>
    <PageTitle
      title="Lawyers"
      sub={apiEnabled ? "Lawyer accounts and public profiles" : "Fictional attorney profiles shown on the website"}
    />
    <Crud
      collection="lawyers"
      noun="lawyer"
      addLabel="Add Lawyer"
      canDelete={!apiEnabled}
      searchKeys={["name", "role", "spec"]}
      columns={[
        { key: "name", label: "Name" },
        { key: "role", label: "Role" },
        { key: "spec", label: "Specialization" },
        { key: "email", label: "Email" },
      ]}
      fields={apiEnabled ? [
        ...accountFields,
        { key: "role", label: "Title", required: true },
        { key: "practiceAreaId", label: "Primary practice area", type: "select", options: areaOptions },
        { key: "years", label: "Years of experience", type: "number" },
        { key: "bio", label: "Biography", type: "textarea" },
        { key: "isPublic", label: "Public profile", type: "select", default: "true",
          options: [{ value: "true", label: "Yes" }, { value: "false", label: "No" }] },
      ] : [
        { key: "name", label: "Name", required: true },
        { key: "role", label: "Role", required: true },
        { key: "spec", label: "Specialization" },
        { key: "email", label: "Email", type: "email" },
        { key: "phone", label: "Phone" },
        { key: "years", label: "Years of experience", type: "number" },
        {
          key: "portrait",
          label: "Portrait style",
          type: "select",
          options: ["a", "b", "c"],
          default: "a",
        },
        { key: "bio", label: "Biography", type: "textarea" },
      ]}
      beforeSave={apiEnabled ? ({ role, practiceAreaId, years, isPublic, ...v }, data, id) => {
        const profile = data.lawyers.find((row) => row.id === id);
        const otherAreas = profile?.practiceAreas.slice(1).map((p) => p.id) || [];
        return { ...v, title: role, practiceAreaIds: [...new Set([practiceAreaId, ...otherAreas].filter(Boolean))],
          yearsExperience: Number(years), isPublic: String(isPublic) === "true" };
      } : undefined}
    />
  </>
);
export const AdminBlog = () => (
  <>
    <PageTitle title="Blog" sub="Articles shown on the public blog" />
    <Crud
      collection="posts"
      noun="post"
      addLabel="Add Post"
      searchKeys={["title", "category"]}
      filter={{
        key: "category",
        label: "All Categories",
        options: ["Business", "Guidance", "Real Estate", "Family", "Criminal"],
      }}
      columns={[
        { key: "title", label: "Title" },
        { key: "category", label: "Category" },
        {
          label: "Published",
          render: (r) => (
            <StatusBadge status={r.published ? "Done" : "Pending"} />
          ),
        },
        { key: "date", label: "Date" },
      ]}
      fields={[
        { key: "title", label: "Title", required: true },
        { key: "category", label: "Category", required: true },
        {
          key: "date",
          label: "Date",
          type: apiEnabled ? "date" : "text",
          default: apiEnabled ? new Date().toISOString().slice(0, 10) : new Date().toDateString().slice(4),
        },
        { key: "excerpt", label: "Excerpt" },
        { key: "body", label: "Body", type: "textarea", required: true },
        {
          key: "published",
          label: "Published",
          type: "select",
          options: [
            { value: "true", label: "Yes" },
            { value: "false", label: "No (draft)" },
          ],
          default: "true",
        },
      ]}
      beforeSave={apiEnabled ? ({ date, published, ...v }) => ({
        ...v, publishedAt: date || null, isPublished: String(published) === "true",
      }) : (v) => ({ ...v, published: String(v.published) === "true" })}
    />
  </>
);
export const AdminPages = () => (
  <>
    <PageTitle
      title="Pages"
      sub="Edit the text of website pages (About, Privacy, Terms, Disclaimer)"
    />
    <Crud
      collection="pages"
      noun="page"
      canAdd={false}
      canDelete={!apiEnabled}
      searchKeys={["title"]}
      columns={[
        { key: "title", label: "Title" },
        { label: "Preview", render: (r) => r.body.slice(0, 70) + "…" },
      ]}
      fields={[
        { key: "title", label: "Title", required: true },
        { key: "body", label: "Content", type: "textarea", required: true },
      ]}
    />
  </>
);

function SiteSettings() {
  const store = useStore();
  const s = store.data.settings[0];
  if (store.errors?.settings) return <p className="err" role="alert">{store.errors.settings} <button className="link" onClick={() => store.reload("settings")}>Retry</button></p>;
  if (!s) return <p className="muted" role="status">Loading settings…</p>;
  return <SiteSettingsForm initial={s} update={store.update} />;
}

function SiteSettingsForm({ initial: s, update }) {
  const [v, setV] = useState(s);
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const f = (k, label, ta) => (
    <div className="field">
      <label htmlFor={`st-${k}`}>{label}</label>
      {ta ? (
        <textarea
          id={`st-${k}`}
          rows="3"
          value={v[k]}
          onChange={(e) => setV({ ...v, [k]: e.target.value })}
        />
      ) : (
        <input
          id={`st-${k}`}
          value={v[k]}
          onChange={(e) => setV({ ...v, [k]: e.target.value })}
        />
      )}
    </div>
  );
  return (
    <form
      className="panel narrow-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError("");
        setOk(false);
        try {
          await update("settings", s.id, v);
          setOk(true);
        } catch (error) {
          setError(Object.values(error.fields || {}).join(" ") || error.message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <h2>Website & homepage content</h2>
      {f("name", "Site name")}
      {f("heroTitle", "Homepage headline (separate the 3 lines with |)")}
      {f("heroText", "Homepage supporting text", true)}
      <h2>Contact information</h2>
      {f("email", "Email")}
      {f("phone", "Phone")}
      {f("address", "Address")}
      <button className="btn btn-gold btn-sm" disabled={busy}>Save settings</button>
      {error && <p role="alert" className="err">{error}</p>}
      {ok && (
        <span role="status" className="ok">
          {" "}
          Saved
        </span>
      )}
    </form>
  );
}
export function AdminSettings() {
  const [tab, setTab] = useState("site");
  const store = useStore();
  const tabs = [
    ["site", "Website"],
    ["areas", "Practice Areas"],
    ["studies", "Case Studies"],
    ["users", "Users & Roles"],
    ["audit", "Audit Log"],
  ];
  return (
    <>
      <PageTitle
        title="Settings"
        sub="Website content, roles and audit trail"
      />
      <div className="tabs" role="tablist">
        {tabs.map(([k, l]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            className={tab === k ? "on" : ""}
            onClick={() => setTab(k)}
          >
            {l}
          </button>
        ))}
      </div>
      {tab === "site" && <SiteSettings />}
      {tab === "areas" && (
        <Crud
          key="a"
          collection="practiceAreas"
          noun="practice area"
          addLabel="Add Area"
          canDelete={!apiEnabled}
          searchKeys={["name"]}
          columns={[
            { key: "name", label: "Name" },
            { key: "short", label: "Description" },
          ]}
          fields={[
            { key: "name", label: "Name", required: true },
            {
              key: "icon",
              label: "Icon",
              type: "select",
              options: [
                "gavel",
                "family",
                "briefcase",
                "building",
                "scales",
                "user",
              ],
              default: "scales",
            },
            { key: "short", label: "Short description", required: true },
            { key: "long", label: "Full description", type: "textarea" },
          ]}
          beforeSave={apiEnabled ? ({ short, long, ...v }) => ({ ...v, summary: short, description: long })
            : (v) => ({ ...v, points: v.points || [] })}
        />
      )}
      {tab === "studies" && (
        <Crud
          key="s"
          collection="caseStudies"
          noun="case study"
          addLabel="Add Case Study"
          searchKeys={["title", "category"]}
          columns={[
            { key: "title", label: "Title" },
            { key: "category", label: "Category" },
            { key: "outcome", label: "Outcome" },
          ]}
          fields={[
            { key: "title", label: "Title", required: true },
            { key: "category", label: "Category", required: true },
            {
              key: "art",
              label: "Image style",
              type: "select",
              options: ["gavel", "house", "handshake"],
              default: "gavel",
            },
            { key: "summary", label: "Summary", required: true },
            {
              key: "body",
              label: "Story (blank line between paragraphs)",
              type: "textarea",
            },
            { key: "outcome", label: "Outcome (fictional)" },
          ]}
          beforeSave={(v) => ({
            ...v,
            body: Array.isArray(v.body) ? v.body.join("\n\n") : v.body,
          })}
        />
      )}
      {tab === "users" && (
        <Crud
          key="u"
          collection="users"
          noun="user"
          addLabel="Add User"
          canAdd={!apiEnabled}
          canDelete={!apiEnabled}
          searchKeys={["name", "email", "role"]}
          filter={{
            key: "role",
            label: "All Roles",
            options: ["ADMIN", "LAWYER", "CLIENT"],
          }}
          columns={[
            { key: "name", label: "Name" },
            { key: "email", label: "Email" },
            { key: "role", label: "Role" },
            ...(apiEnabled ? [{ label: "Status", render: (r) => r.isActive ? "Active" : "Inactive" }] : []),
          ]}
          fields={apiEnabled ? [{ key: "isActive", label: "Account status", type: "select", required: true,
            options: [{ value: "true", label: "Active" }, { value: "false", label: "Inactive" }] }] : [
            { key: "name", label: "Name", required: true },
            { key: "email", label: "Email", required: true, type: "email" },
            {
              key: "role",
              label: "Role",
              type: "select",
              required: true,
              options: ["ADMIN", "LAWYER", "CLIENT"],
            },
          ]}
          beforeSave={apiEnabled ? (v) => ({ isActive: String(v.isActive) === "true" }) : undefined}
        />
      )}
      {tab === "audit" && apiEnabled && <SecurityLog />}
      {tab === "audit" && !apiEnabled && (
        <div className="table-wrap">
          {store.pending?.has("audit") && <p role="status">Loading audit log…</p>}
          {store.errors?.audit && <p role="alert" className="err">{store.errors.audit} <button className="link" onClick={() => store.reload("audit")}>Retry</button></p>}
          <table className="table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Collection</th>
              </tr>
            </thead>
            <tbody>
              {store.data.audit.slice(0, 30).map((a) => (
                <tr key={a.id}>
                  <td data-label="Time">{new Date(a.at).toLocaleString()}</td>
                  <td data-label="Actor">{a.actor}</td>
                  <td data-label="Action">{a.action}</td>
                  <td data-label="Collection">{a.collection}</td>
                </tr>
              ))}
              {!store.data.audit.length && !store.pending?.has("audit") && !store.errors?.audit && (
                <tr>
                  <td colSpan="4" className="empty">
                    No actions recorded yet. Create, edit or delete a record to
                    see entries.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
      {!apiEnabled && <p className="muted small top-gap">
        <button
          className="link"
          onClick={() => {
            if (confirm("Reset all demo data in this browser?")) store.reset();
          }}
        >
          Reset demo data
        </button>{" "}
        restores the original fictional records.
      </p>}
    </>
  );
}
