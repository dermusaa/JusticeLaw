import { createContext, useContext, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { api } from "../api/client.js";
import { useAuth } from "../data/auth.jsx";
import { caseStatuses, consultationStatuses, fullName } from "../data/liveStore.jsx";
import { PageTitle, DashLayout, StatusBadge } from "../components/Dash.jsx";
import Icon from "../components/Icons.jsx";
import { Calendar } from "./Portal.jsx";

const PortalData = createContext(null);
const date = (value) => new Date(value).toLocaleDateString();
const appointments = { PENDING: "Pending", CONFIRMED: "Confirmed", CANCELLED: "Cancelled", COMPLETED: "Completed" };
const empty = { cases: [], appointments: [], documents: [], conversations: [], notifications: [], consultations: [] };

export function LivePortalLayout({ items, sub }) {
  const [data, setData] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { pathname } = useLocation();
  useEffect(() => {
    let active = true;
    api.portal().then((result) => {
      if (active) { setData(result); setError(""); }
    }).catch((failure) => {
      if (active) setError(failure.message);
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [pathname]);
  const refresh = async () => setData(await api.portal());
  return <PortalData.Provider value={{ data, loading, error, refresh }}>
    <DashLayout items={items} sub={sub} />
  </PortalData.Provider>;
}

function Table({ columns, rows, emptyText }) {
  if (!rows.length) return <p className="muted">{emptyText}</p>;
  return <div className="table-wrap"><table className="table">
    <thead><tr>{columns.map(([label]) => <th key={label} scope="col">{label}</th>)}</tr></thead>
    <tbody>{rows.map((row) => <tr key={row.id}>{columns.map(([label, render]) =>
      <td key={label} data-label={label}>{render(row)}</td>)}</tr>)}</tbody>
  </table></div>;
}

const caseColumns = [
  ["Case", (r) => r.title], ["Practice Area", (r) => r.practiceArea.name],
  ["Status", (r) => <StatusBadge status={caseStatuses[r.status]} />], ["Updated", (r) => date(r.updatedAt)],
];

function CasePanel({ record, staff, refresh }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const change = async (work) => {
    setBusy(true);
    setError("");
    try { await work(); await refresh(); }
    catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  };
  return <article className="panel case-panel">
    <div className="panel-head"><h2>{record.title}</h2><StatusBadge status={caseStatuses[record.status]} /></div>
    <p className="muted small">{record.practiceArea.name} · {staff ? fullName(record.client) : fullName(record.lawyer?.user) || "Unassigned"} · Updated {date(record.updatedAt)}</p>
    <p>{record.summary}</p>
    <ul className="notes">{record.updates.map((update) => <li key={update.id}>{update.message} <span className="muted small">{date(update.createdAt)}</span></li>)}</ul>
    {staff && <form className="inline-form" onSubmit={(e) => {
      e.preventDefault();
      void change(async () => { await api.caseUpdate(record.id, message); setMessage(""); });
    }}>
      <label className="sr" htmlFor={`status-${record.id}`}>Status</label>
      <select id={`status-${record.id}`} value={record.status} disabled={busy}
        onChange={(e) => void change(() => api.caseStatus(record.id, e.target.value))}>
        {Object.entries(caseStatuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <label className="sr" htmlFor={`update-${record.id}`}>Case update visible to the client</label>
      <input id={`update-${record.id}`} value={message} maxLength={2000} placeholder="Add case update…" onChange={(e) => setMessage(e.target.value)} />
      <button className="btn btn-gold btn-sm" disabled={busy || !message.trim()}>Post update</button>
    </form>}
    {error && <p className="err" role="alert">{error}</p>}
  </article>;
}

function Messages({ rows, user, refresh }) {
  const [selected, setSelected] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const conversation = rows.find((r) => r.id === selected) || rows[0];
  if (!conversation) return <p className="muted">No conversations yet.</p>;
  return <>
    <div className="field"><label htmlFor="thread">Conversation</label>
      <select id="thread" value={conversation.id} onChange={(e) => setSelected(e.target.value)}>
        {rows.map((r) => <option key={r.id} value={r.id}>
          {fullName(user.role === "CLIENT" ? r.lawyer.user : r.client)}{r.case ? ` — ${r.case.title}` : ""}
        </option>)}
      </select>
    </div>
    <div className="thread panel" aria-live="polite">
      {[...conversation.messages].reverse().map((r) => <div key={r.id} className={`bubble ${r.senderId === user.id ? "me" : ""}`}>
        <p>{r.body}</p><span>{new Date(r.createdAt).toLocaleString()}</span></div>)}
    </div>
    <form className="inline-form" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true); setError("");
      try { await api.sendMessage(conversation.id, text); setText(""); await refresh(); }
      catch (failure) { setError(failure.message); }
      finally { setBusy(false); }
    }}>
      <label className="sr" htmlFor="msg">Message</label>
      <input id="msg" placeholder="Write a message…" value={text} maxLength={4000} onChange={(e) => setText(e.target.value)} />
      <button className="btn btn-gold btn-sm" disabled={busy || !text.trim()}>Send</button>
    </form>
    {error && <p className="err" role="alert">{error}</p>}
  </>;
}

function Profile({ user, setUser }) {
  const [values, setValues] = useState({ firstName: user.firstName || "", lastName: user.lastName || "", phone: user.phone || "" });
  const [status, setStatus] = useState({});
  return <form className="panel narrow-form" onSubmit={async (e) => {
    e.preventDefault();
    setStatus({ busy: true });
    try { setUser((await api.profile(values)).user); setStatus({ saved: true }); }
    catch (error) { setStatus({ error: Object.values(error.fields || {}).join(" ") || error.message }); }
  }}>
    {[["firstName", "First name"], ["lastName", "Last name"], ["phone", "Phone"]].map(([key, label]) =>
      <div className="field" key={key}><label htmlFor={key}>{label}</label>
        <input id={key} value={values[key]} required={key !== "phone"} onChange={(e) => setValues({ ...values, [key]: e.target.value })} />
      </div>)}
    <div className="field"><label htmlFor="profile-email">Email</label><input id="profile-email" value={user.email} disabled /></div>
    <button className="btn btn-gold btn-sm" disabled={status.busy}>Save profile</button>
    {status.saved && <span className="ok" role="status"> Saved</span>}
    {status.error && <p className="err" role="alert">{status.error}</p>}
  </form>;
}

export function LivePortalPage() {
  const { pathname } = useLocation();
  const { user, setUser } = useAuth();
  const { data, loading, error, refresh } = useContext(PortalData);
  const section = pathname.split("/")[2];
  const staff = user.role === "LAWYER";
  const clients = [...new Map(data.cases.map((row) => [row.client.id, row.client])).values()];
  const titles = {
    cases: staff ? "Assigned Cases" : "My Cases", clients: "Clients", consultations: "Consultations",
    appointments: "Appointments", documents: "Documents", messages: "Messages", calendar: "Calendar",
    notifications: "Notifications", profile: "Profile",
  };
  let content;
  switch (section) {
    case "cases":
      content = data.cases.length ? data.cases.map((row) => <CasePanel key={row.id} record={row} staff={staff} refresh={refresh} />)
        : <p className="muted">No cases assigned.</p>;
      break;
    case "clients":
      content = <Table rows={clients} emptyText="No assigned clients." columns={[
        ["Name", fullName], ["Email", (r) => r.email], ["Phone", (r) => r.phone],
      ]} />;
      break;
    case "consultations":
      content = <>
        <section className="panel"><h2>Requests</h2><Table rows={data.consultations || []} emptyText="No consultation requests." columns={[
          ["Practice Area", (r) => r.practiceArea], ["Status", (r) => <StatusBadge status={consultationStatuses[r.status]} />],
          ["Received", (r) => date(r.createdAt)],
        ]} /></section>
        <section className="panel"><h2>Scheduled appointments</h2><Table rows={data.appointments} emptyText="No appointments scheduled." columns={[
          ["Practice Area", (r) => r.practiceArea?.name || "—"], ["Status", (r) => appointments[r.status]],
          ["Date", (r) => new Date(r.startsAt).toLocaleString()],
        ]} /></section>
      </>;
      break;
    case "appointments":
      content = <Table rows={data.appointments} emptyText="No appointments scheduled." columns={[
        ["Name", (r) => fullName(r.client)], ["Practice Area", (r) => r.practiceArea?.name || "—"],
        ["Status", (r) => appointments[r.status]], ["Date", (r) => new Date(r.startsAt).toLocaleString()],
      ]} />;
      break;
    case "calendar":
      content = <Calendar events={[
        ...data.appointments.map((row) => ({ date: row.startsAt, label: fullName(row.client) })),
        ...data.cases.map((row) => ({ date: row.updatedAt, label: `Case: ${row.title}` })),
      ]} />;
      break;
    case "documents":
      content = <Table rows={data.documents} emptyText="No documents." columns={[
        ["Name", (r) => r.originalName], ["Size", (r) => `${r.sizeBytes.toLocaleString()} bytes`], ["Added", (r) => date(r.createdAt)],
      ]} />;
      break;
    case "messages": content = <Messages rows={data.conversations} user={user} refresh={refresh} />; break;
    case "notifications":
      content = <ul className="notes panel">{data.notifications.map((r) =>
        <li key={r.id}><Icon name="bell" size={16} /><strong>{r.title}</strong> {r.body} <span className="muted small">{date(r.createdAt)}</span></li>)}
        {!data.notifications.length && <li className="muted">You're all caught up.</li>}</ul>;
      break;
    case "profile": content = <Profile user={user} setUser={setUser} />; break;
    default:
      content = <>
        <div className="stat-cards">{[
          ["folder", data.cases.length, staff ? "Assigned Cases" : "My Cases"],
          ["users", staff ? clients.length : new Set(data.cases.map((r) => r.lawyer?.id).filter(Boolean)).size, staff ? "Clients" : "Assigned Lawyers"],
          ["doc", data.documents.length, "Documents"], ["calendar", data.appointments.length, "Appointments"],
        ].map(([icon, count, label]) => <div className="stat-card" key={label}><Icon name={icon} size={28} /><div><strong>{count}</strong><span>{label}</span></div></div>)}</div>
        <section className="panel"><h2>Recent cases</h2><Table rows={data.cases} columns={caseColumns} emptyText="No cases yet." /></section>
      </>;
  }
  return <>
    {(section !== "calendar" || loading || error) && <PageTitle title={titles[section] || `Welcome, ${fullName(user)}`} />}
    {section === "profile" ? content : loading ? <p className="muted" role="status">Loading portal…</p>
      : error ? <p className="err" role="alert">{error}</p> : content}
  </>;
}
