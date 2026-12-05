import { useState } from "react";
import PageHeader from "../components/PageHeader.jsx";
import Field from "../components/Field.jsx";
import { api } from "../services/api.js";

export default function Contact({ consultation = false }) {
  const [form, setForm] = useState({ name: "", email: "", subject: consultation ? "Consultation request" : "", message: "", website: "" });
  const [state, setState] = useState({ status: "idle", error: null, fields: {} });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setState({ status: "sending", error: null, fields: {} });
    try { await api.contact(form); setState({ status: "done", error: null, fields: {} }); }
    catch (err) { setState({ status: "idle", error: err.message, fields: err.fields || {} }); }
  }

  return (
    <>
      <PageHeader title={consultation ? "Book a Consultation" : "Contact Us"}
        lead={consultation ? "Tell us about your matter and preferred times. Our team will reply to confirm. (Request-based; live slot booking is planned.)" : "Send us a message and we will reply promptly."} />
      <section className="section"><div className="container narrow">
        {state.status === "done" ? <p className="notice notice--ok">Thank you. Your message has been received.</p> : (
          <form className="form card" onSubmit={submit} noValidate>
            <Field label="Full name" value={form.name} onChange={set("name")} error={state.fields.name} autoComplete="name" required />
            <Field label="Email" type="email" value={form.email} onChange={set("email")} error={state.fields.email} autoComplete="email" required />
            <Field label="Subject" value={form.subject} onChange={set("subject")} error={state.fields.subject} required />
            <label className="field"><span>Message</span>
              <textarea rows="6" value={form.message} onChange={set("message")} aria-invalid={!!state.fields.message} required />
              {state.fields.message && <small className="field__error">{state.fields.message}</small>}</label>
            {/* Honeypot: hidden from people, bots fill it. */}
            <input className="hp" tabIndex="-1" autoComplete="off" aria-hidden="true" value={form.website} onChange={set("website")} />
            {state.error && <p className="notice notice--error">{state.error}</p>}
            <button className="btn btn--gold" disabled={state.status === "sending"}>{state.status === "sending" ? "Sending..." : "Send"}</button>
          </form>
        )}
      </div></section>
    </>
  );
}
