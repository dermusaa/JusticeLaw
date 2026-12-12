import { createContext, useContext, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import OfficeMessages from "../components/OfficeMessages.jsx";
import PrivateFiles from "../components/PrivateFiles.jsx";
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

function Messages({ rows, user, refresh, cases }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return <>
    {cases.filter(c => c.lawyer && !rows.some(r => r.case?.id === c.id)).map(c =>
      <button className="btn btn-sm btn-gold" key={c.id} disabled={busy} onClick={async () => {
        setBusy(true); setError("");
        try { await api.startThread(c.id); await refresh(); }
        catch (e) { setError(e.message); }
        finally { setBusy(false); }
      }}>Start conversation for {c.title}</button>)}
    {error && <p role="alert">{error}</p>}
    <Thread rows={rows} user={user} refresh={refresh} />
    <OfficeMessages participant={user.id} />
  </>;
}

function History({ id, user, revision }) {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState([]);
  const [older, setOlder] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [before, setBefore] = useState("");
  useEffect(() => {
    let current = true;
    setBusy(true); setError("");
    const timer = setTimeout(() => api.history(id, { q, ...(before ? { before } : {}) }).then(page => {
      if (!current) return;
      setRows(old => before ? [...old, ...page] : page);
      setOlder(page.length === 50);
    }).catch(e => { if (current) setError(e.message); }).finally(() => { if (current) setBusy(false); }), q ? 200 : 0);
    return () => { current = false; clearTimeout(timer); };
  }, [id, q, before, revision]);
  return <>
    <div className="field"><input type="search" aria-label="Search conversation" placeholder="Search conversation" maxLength={200} value={q}
      onChange={e => { setBefore(""); setQ(e.target.value); }} /></div>
    {error && <p role="alert">{error}</p>}
    {older && <button className="link" disabled={busy} onClick={() => setBefore(rows.at(-1).id)}>Earlier messages</button>}
    <div className="thread panel" aria-live="polite">
      {[...rows].reverse().map(r => <div key={r.id} className={"bubble" + (r.senderId === user.id ? " me" : "")}>
        <p style={{ overflowWrap: "anywhere" }}>{r.body}</p><span>{new Date(r.createdAt).toLocaleString()}</span></div>)}
    </div>
  </>;
}

function Thread({ rows, user, refresh }) {
  const [revision, setRevision] = useState(0);
  const [selected, setSelected] = useState("");
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const conversation = rows.find((r) => r.id === selected) || rows[0];
  if (!conversation) return <p className="muted">No conversations yet.</p>;
  return <>
    <div className="field"><label htmlFor="thread">Conversation</label>
      <select id="thread" value={conversation.id} disabled={busy} onChange={(e) => { setSelected(e.target.value); setText(""); }}>
        {rows.map((r) => <option key={r.id} value={r.id}>
          {fullName(user.role === "CLIENT" ? r.lawyer.user : r.client)}{r.case ? ` — ${r.case.title}` : ""}
        </option>)}
      </select>
    </div>
    <History key={conversation.id + revision} id={conversation.id} user={user} revision={revision} />
    <form className="inline-form" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true); setError("");
      try { await api.sendMessage(conversation.id, text); setText(""); setRevision(n => n + 1); await refresh(); }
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

function MarkRead({ id, refresh }) {
  const [error, setError] = useState("");
  return <>
    <button className="link" onClick={async () => {
      try { await api.readNotification(id); await refresh(); }
      catch (failure) { setError(failure.message); }
    }}>Mark read</button>
    {error && <span role="alert">{error}</span>}
  </>;
}

function ChangePassword({ setUser }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return <form className="panel top-gap" onSubmit={async event => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true); setError("");
    try {
      await api.changePassword(values);
      setUser(null);
    } catch (e) { setError(e.message); setBusy(false); }
  }}>
    <h2>Change password</h2>
    <p>Changing your password signs you out of all sessions.</p>
    <div className="field"><label htmlFor="current">Current password</label>
      <input id="current" type="password" name="currentPassword" autoComplete="current-password" required maxLength={128} /></div>
    <div className="field"><label htmlFor="new">New password (12 or more characters)</label>
      <input id="new" type="password" name="newPassword" autoComplete="new-password" required minLength={12} maxLength={128} /></div>
    {error && <p role="alert">{error}</p>}
    <button className="btn btn-sm btn-gold" disabled={busy}>Change password</button>
  </form>;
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
      content = <PrivateFiles cases={data.cases} />;
      break;
    case "messages": content = <Messages cases={data.cases} rows={data.conversations} user={user} refresh={refresh} />; break;
    case "notifications":
      content = <ul className="notes panel">{data.notifications.map((r) =>
        <li key={r.id}><Icon name="bell" size={16} /><strong>{r.title}</strong> {r.body} <span className="muted small">{date(r.createdAt)}</span>{!r.readAt && <MarkRead id={r.id} refresh={refresh} />}</li>)}
        {!data.notifications.length && <li className="muted">You're all caught up.</li>}</ul>;
      break;
    case "profile": content = <><Profile user={user} setUser={setUser} /><ChangePassword setUser={setUser} /></>; break;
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
