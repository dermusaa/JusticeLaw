import { useEffect, useState } from "react";
import { api } from "../api/client.js";

function OfficeThread({ id, admin, onSent }) {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState([]);
  const [older, setOlder] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    let active = true;
    setBusy(true); setError("");
    const timer = setTimeout(() => api.officeHistory(id, null, q).then(page => {
      if (active) { setRows(page); setOlder(page.length === 50); }
    }).catch(e => { if (active) setError(e.message); })
      .finally(() => { if (active) setBusy(false); }), q ? 200 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [id, q]);

  async function run(task) {
    setBusy(true);
    setError("");
    try { await task(); } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <>
    <p className="muted small">This conversation is shared with office administrators.</p>
    <div className="field"><input type="search" aria-label="Search office messages" placeholder="Search office messages" value={q} maxLength={200} onChange={e => setQ(e.target.value)} /></div>
    <button className="link" disabled={busy} onClick={() => run(async () => {
      const page = await api.officeHistory(id, null, q);
      setRows(page);
      setOlder(page.length === 50);
    })}>Refresh office messages</button>
    {busy && <p role="status">Working...</p>}
    {error && <p role="alert" className="err">{error}</p>}
    <form className="inline-form" onSubmit={event => {
      event.preventDefault();
      const form = event.currentTarget;
      run(async () => {
        const message = await api.officeSend(id, new FormData(form).get("message"));
        setRows(previous => [message, ...previous]);
        setQ("");
        onSent(message);
        form.reset();
      });
    }}>
      <input name="message" aria-label="Office message" placeholder="Office message" disabled={busy} required maxLength={4000} />
      <button disabled={busy} className="btn btn-gold btn-sm">Send office message</button>
    </form>
    <div className="thread" aria-live="polite">
      {rows.map(row => {
        const fromOffice = row.senderId !== id;
        return <div key={row.id} className={"bubble" + (admin === fromOffice ? " me" : "")}>
          <span>{fromOffice ? "Office" : admin ? "Portal user" : "You"} &middot; {new Date(row.createdAt).toLocaleString()}</span>
          <p style={{ overflowWrap: "anywhere" }}>{row.body}</p>
        </div>;
      })}
    </div>
    {older && <button className="link" disabled={busy} onClick={() => run(async () => {
      const page = await api.officeHistory(id, rows.at(-1).id, q);
      setRows(previous => [...previous, ...page]);
      setOlder(page.length === 50);
    })}>Earlier messages</button>}
  </>;
}

export default function OfficeMessages({ participant }) {
  const [contacts, setContacts] = useState([]);
  const [id, setId] = useState(participant || "");
  const [error, setError] = useState("");
  useEffect(() => {
    if (participant) return;
    let active = true;
    api.officeContacts().then(list => { if (active) setContacts(list); })
      .catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [participant]);
  const waiting = contacts.filter(c => c.officeThread[0]?.senderId === c.id).length;
  return <details className="panel top-gap">
    <summary>Office messages{waiting ? " (" + waiting + " awaiting reply)" : ""}</summary>
    {error && <p role="alert">{error}</p>}
    {!participant && <div className="field">
      <label htmlFor="office-contact">Portal account</label>
      <select id="office-contact" value={id} onChange={e => setId(e.target.value)}>
        <option value="">Select a conversation</option>
        {contacts.map(c => <option key={c.id} value={c.id}>
          {c.officeThread[0]?.senderId === c.id ? "Awaiting reply - " : ""}
          {c.firstName} {c.lastName} ({c.email})
        </option>)}
      </select>
    </div>}
    {id && <OfficeThread key={id} id={id} admin={!participant} onSent={message => setContacts(list => list.map(c =>
      c.id === id ? { ...c, officeThread: [message] } : c))} />}
  </details>;
}
