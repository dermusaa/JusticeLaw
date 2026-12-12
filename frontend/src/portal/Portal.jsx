import { useMemo, useState } from "react";
import Icon from "../components/Icons.jsx";
import { PageTitle, Crud } from "../components/Dash.jsx";
import { StatusBadge } from "../components/Layout.jsx";
import { useAuth } from "../data/auth.jsx";
import { useStore } from "../data/store.jsx";

export const clientItems = [["/client", "Overview", "grid", true], ["/client/cases", "My Cases", "folder"], ["/client/documents", "Documents", "doc"], ["/client/consultations", "Consultations", "calendar"], ["/client/messages", "Messages", "message"], ["/client/notifications", "Notifications", "bell"], ["/client/profile", "Profile", "user"]];
export const lawyerItems = [["/lawyer", "Overview", "grid", true], ["/lawyer/cases", "Assigned Cases", "folder"], ["/lawyer/clients", "Clients", "users"], ["/lawyer/appointments", "Appointments", "calendar"], ["/lawyer/documents", "Documents", "doc"], ["/lawyer/messages", "Messages", "message"], ["/lawyer/calendar", "Calendar", "clock"], ["/lawyer/notifications", "Notifications", "bell"], ["/lawyer/profile", "Profile", "user"]];

// Demo-only scoping. In full-stack mode this authorization is enforced by the backend (see SECURITY_REPORT.md).
function useScope(role) {
  const { user } = useAuth(); const { data } = useStore();
  const cases = data.cases.filter((c) => (role === "client" ? c.clientId === user.clientId : c.lawyerId === user.lawyerId));
  const clientIds = [...new Set(cases.map((c) => c.clientId))];
  const clients = data.clients.filter((c) => clientIds.includes(c.id));
  const docs = data.documents.filter((d) => (role === "client" ? d.clientId === user.clientId : cases.some((c) => c.id === d.caseId)));
  const appts = data.consultations.filter((q) => role === "lawyer" || q.email.toLowerCase() === user.email.toLowerCase());
  return { user, data, cases, clients, docs, appts };
}
const Stat = ({ i, n, l }) => <div className="stat-card"><Icon name={i} size={28} /><div><strong>{n}</strong><span>{l}</span></div></div>;
const fdate = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export function Overview({ role }) {
  const s = useScope(role);
  return (<><PageTitle title={`Welcome, ${s.user.name}`} sub={role === "client" ? "Your cases, documents and messages" : "Your assigned work"} />
    <div className="stat-cards"><Stat i="folder" n={s.cases.length} l={role === "client" ? "My Cases" : "Assigned Cases"} /><Stat i="users" n={role === "client" ? 1 : s.clients.length} l={role === "client" ? "Assigned Lawyer" : "Clients"} /><Stat i="doc" n={s.docs.length} l="Documents" /><Stat i="calendar" n={s.appts.length} l="Consultations" /></div>
    <section className="panel"><h2>Recent cases</h2><CaseTable cases={s.cases} /></section></>);
}
function CaseTable({ cases }) {
  return <div className="table-wrap"><table className="table"><thead><tr><th>Case</th><th>Practice Area</th><th>Status</th><th>Updated</th></tr></thead><tbody>{cases.map((c) => <tr key={c.id}><td data-label="Case">{c.title}</td><td data-label="Practice Area">{c.area}</td><td data-label="Status"><StatusBadge status={c.status} /></td><td data-label="Updated">{fdate(c.date)}</td></tr>)}{!cases.length && <tr><td colSpan="4" className="empty">No cases yet.</td></tr>}</tbody></table></div>;
}
export function MyCases({ role }) {
  const s = useScope(role); const { update, data } = useStore(); const [note, setNote] = useState({});
  return (<><PageTitle title={role === "client" ? "My Cases" : "Assigned Cases"} sub="Status and case history" />
    {s.cases.map((c) => (
      <article className="panel case-panel" key={c.id}><div className="panel-head"><h2>{c.title}</h2><StatusBadge status={c.status} /></div>
        <p className="muted small">{c.area} · {role === "lawyer" ? `Client: ${c.client} · ` : `Lawyer: ${data.lawyers.find((l) => l.id === c.lawyerId)?.name || "Unassigned"} · `}Updated {fdate(c.date)}</p>
        <p>{c.notes}</p>
        {role === "lawyer" && <div className="inline-form"><label className="sr" htmlFor={`st-${c.id}`}>Status</label><select id={`st-${c.id}`} value={c.status} onChange={(e) => update("cases", c.id, { status: e.target.value, date: new Date().toISOString().slice(0, 10) })}>{["In Progress", "Pending", "Closed"].map((o) => <option key={o}>{o}</option>)}</select>
          <label className="sr" htmlFor={`n-${c.id}`}>Case note</label><input id={`n-${c.id}`} placeholder="Add case update…" value={note[c.id] || ""} onChange={(e) => setNote({ ...note, [c.id]: e.target.value })} /><button className="btn btn-gold btn-sm" onClick={() => { if (note[c.id]?.trim()) { update("cases", c.id, { notes: note[c.id].trim(), date: new Date().toISOString().slice(0, 10) }); setNote({ ...note, [c.id]: "" }); } }}>Post update</button></div>}
      </article>))}
    {!s.cases.length && <p className="muted">No cases assigned.</p>}</>);
}
export function Clients() {
  const s = useScope("lawyer");
  return (<><PageTitle title="Clients" sub="Clients on your assigned cases" /><div className="table-wrap"><table className="table"><thead><tr><th>Name</th><th>Email</th><th>Phone</th></tr></thead><tbody>{s.clients.map((c) => <tr key={c.id}><td data-label="Name">{c.name}</td><td data-label="Email">{c.email}</td><td data-label="Phone">{c.phone}</td></tr>)}</tbody></table></div></>);
}
export function Appointments({ role }) {
  const s = useScope(role);
  return (<><PageTitle title="Consultations" sub={role === "client" ? "Your consultation history" : "Incoming consultation requests"} /><div className="table-wrap"><table className="table"><thead><tr><th>Name</th><th>Practice Area</th><th>Status</th><th>Received</th></tr></thead><tbody>{s.appts.map((q) => <tr key={q.id}><td data-label="Name">{q.name}</td><td data-label="Practice Area">{q.area}</td><td data-label="Status"><StatusBadge status={q.status} /></td><td data-label="Received">{new Date(q.createdAt).toLocaleDateString()}</td></tr>)}{!s.appts.length && <tr><td colSpan="4" className="empty">No consultations found for your account.</td></tr>}</tbody></table></div></>);
}
export function Documents({ role }) {
  const s = useScope(role); const { add } = useStore(); const [name, setName] = useState(""); const [err, setErr] = useState("");
  const submit = (e) => { e.preventDefault(); if (!/\.(pdf|docx?|png|jpe?g)$/i.test(name.trim())) return setErr("Allowed types: pdf, doc, docx, png, jpg."); const c = s.cases[0]; if (!c) return setErr("No case to attach to."); add("documents", { name: name.trim(), caseId: c.id, clientId: c.clientId, size: "demo", date: new Date().toISOString().slice(0, 10) }); setName(""); setErr(""); };
  return (<><PageTitle title="Documents" sub="Demo: only a file name is recorded; nothing is uploaded" />
    <form className="inline-form panel" onSubmit={submit}><label className="sr" htmlFor="doc-name">Document name</label><input id="doc-name" placeholder="e.g. lease-agreement.pdf" value={name} onChange={(e) => setName(e.target.value)} /><button className="btn btn-gold btn-sm">Add document</button>{err && <p className="err" role="alert">{err}</p>}</form>
    <div className="table-wrap"><table className="table"><thead><tr><th>Name</th><th>Size</th><th>Added</th></tr></thead><tbody>{s.docs.map((d) => <tr key={d.id}><td data-label="Name">{d.name}</td><td data-label="Size">{d.size}</td><td data-label="Added">{fdate(d.date)}</td></tr>)}{!s.docs.length && <tr><td colSpan="3" className="empty">No documents.</td></tr>}</tbody></table></div></>);
}
export function Messages({ role }) {
  const s = useScope(role); const { add } = useStore(); const [text, setText] = useState("");
  const [cid, setCid] = useState(role === "client" ? s.user.clientId : s.clients[0]?.id);
  const thread = s.data.messages.filter((m) => m.clientId === cid);
  const send = (e) => { e.preventDefault(); if (!text.trim() || !cid) return; add("messages", { clientId: cid, from: role, text: text.trim(), at: new Date().toISOString().slice(0, 16).replace("T", " ") }); setText(""); };
  return (<><PageTitle title="Messages" sub={role === "client" ? "Secure messages with your assigned lawyer" : "Client communication"} />
    {role === "lawyer" && <div className="field"><label htmlFor="m-client">Client</label><select id="m-client" value={cid || ""} onChange={(e) => setCid(e.target.value)}>{s.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>}
    <div className="thread panel" aria-live="polite">{thread.map((m) => <div key={m.id} className={`bubble ${m.from === role ? "me" : ""}`}><p>{m.text}</p><span>{m.from === "lawyer" ? "Lawyer" : "Client"} · {m.at}</span></div>)}{!thread.length && <p className="muted">No messages yet.</p>}</div>
    <form className="inline-form" onSubmit={send}><label className="sr" htmlFor="msg">Message</label><input id="msg" placeholder="Write a message…" value={text} onChange={(e) => setText(e.target.value)} /><button className="btn btn-gold btn-sm">Send</button></form></>);
}
export function Notifications({ role }) {
  const s = useScope(role);
  const items = [...s.cases.map((c) => ({ id: c.id, t: `Case “${c.title}” is ${c.status}.`, d: c.date })), ...s.data.messages.filter((m) => m.from !== role && (role === "lawyer" || m.clientId === s.user.clientId)).map((m) => ({ id: m.id, t: `New message: ${m.text.slice(0, 60)}`, d: m.at.slice(0, 10) }))];
  return (<><PageTitle title="Notifications" sub="Derived from your cases and messages" /><ul className="notes panel">{items.map((n) => <li key={n.id}><Icon name="bell" size={16} />{n.t}<span className="muted tiny">{n.d}</span></li>)}{!items.length && <li className="muted">You're all caught up.</li>}</ul></>);
}
export function Profile() {
  const { user } = useAuth(); const { data, update } = useStore(); const rec = data.clients.find((c) => c.id === user.clientId) || data.lawyers.find((l) => l.id === user.lawyerId) || { name: user.name, email: user.email };
  const [v, setV] = useState({ name: rec.name || "", phone: rec.phone || "" }); const [ok, setOk] = useState(false);
  const save = (e) => { e.preventDefault(); if (user.clientId) update("clients", user.clientId, v); else if (user.lawyerId) update("lawyers", user.lawyerId, v); setOk(true); setTimeout(() => setOk(false), 2000); };
  return (<><PageTitle title="Profile" sub="Manage your details" /><form className="panel narrow-form" onSubmit={save}><div className="field"><label htmlFor="p-name">Full name</label><input id="p-name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></div><div className="field"><label htmlFor="p-email">Email</label><input id="p-email" value={user.email} disabled /></div><div className="field"><label htmlFor="p-phone">Phone</label><input id="p-phone" value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })} /></div><button className="btn btn-gold btn-sm">Save profile</button>{ok && <span role="status" className="ok"> Saved</span>}</form></>);
}
export function CalendarPage() {
  const s = useScope("lawyer");
  const events = [
    ...s.cases.map((c) => ({ date: c.date + "T00:00:00", label: `Case: ${c.title}` })),
    ...s.appts.map((q) => ({ date: q.createdAt, label: `Consult: ${q.name}` })),
  ];
  return <Calendar events={events} />;
}
export function Calendar({ events }) {
  const now = new Date(); const y = now.getFullYear(), m = now.getMonth();
  const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate();
  const ev = useMemo(() => {
    const byDay = {};
    for (const event of events) {
      const day = new Date(event.date);
      if (day.getMonth() === m && day.getFullYear() === y) (byDay[day.getDate()] ||= []).push(event.label);
    }
    return byDay;
  }, [events, m, y]);
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  return (<><PageTitle title="Calendar" sub={now.toLocaleDateString("en-US", { month: "long", year: "numeric" })} /><div className="cal" role="table" aria-label="Calendar"><div role="row">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <div key={d} className="cal-h" role="columnheader">{d}</div>)}</div>{Array.from({ length: Math.ceil(cells.length / 7) }, (_, week) => <div role="row" key={week}>{cells.slice(week * 7, week * 7 + 7).map((d, i) => <div key={i} role="cell" className={`cal-c ${d === now.getDate() ? "today" : ""}`}>{d && <><span>{d}</span>{(ev[d] || []).slice(0, 2).map((t, k) => <em key={k}>{t}</em>)}</>}</div>)}</div>)}</div></>);
}
export { Crud };
