import { useRef, useState } from "react";
import Icon from "./Icons.jsx";
import { useStore } from "../data/store.jsx";
import { api, apiEnabled } from "../api/client.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function Field({ id, label, children, error }) {
  return <div className="field">
    <label htmlFor={`cf-${id}`}>{label}<span aria-hidden="true"> *</span></label>
    {children}
    {error && <p className="err" id={`cf-${id}-e`} role="alert">{error}</p>}
  </div>;
}
export function validate(v, contact = false) {
  const e = {};
  if (v.name.trim().length < 2) e.name = "Please enter your full name.";
  if (!EMAIL.test(v.email.trim())) e.email = "Please enter a valid email address.";
  if (!contact && !/^[+\d][\d\s().-]{6,19}$/.test(v.phone.trim())) e.phone = "Please enter a valid phone number.";
  if (contact && (v.area.trim().length < 3 || v.area.length > 150)) e.area = "Enter a subject of 3 to 150 characters.";
  if (!contact && !v.area) e.area = "Please select a practice area.";
  if (v.message.trim().length < 10) e.message = "Please describe your matter (at least 10 characters).";
  return e;
}

export default function ConsultForm({ title, enquiry }) {
  const contact = enquiry && apiEnabled;
  const { data, add } = useStore();
  const [v, setV] = useState({ name: "", email: "", phone: "", area: "", message: "", website: "" });
  const [errors, setErrors] = useState({});
  const [state, setState] = useState("idle"); // idle | loading | success | error
  const last = useRef(0);
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });

  const submit = (e) => {
    e.preventDefault();
    const errs = validate(v, contact);
    setErrors(errs);
    if (Object.keys(errs).length) { document.getElementById(`cf-${Object.keys(errs)[0]}`)?.focus(); return; }
    if (v.website) { setState("success"); return; } // honeypot filled: silently drop
    if (!apiEnabled && Date.now() - last.current < 10000) { setState("error"); return; }
    last.current = Date.now();
    setState("loading");
    if (apiEnabled) { // full-stack mode: stored in PostgreSQL by the backend
      (contact ? api.contact({ ...v, subject: v.area }) : api.consultation(v)).then(() => { setState("success"); setV({ name: "", email: "", phone: "", area: "", message: "", website: "" }); })
        .catch((err) => {
          const { practiceArea, ...fields } = err.fields;
          setErrors({ ...fields, area: practiceArea || fields.subject });
          setState("error");
        });
      return;
    }
    setTimeout(() => {
      try { add("consultations", { name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim(), area: v.area, message: v.message.trim(), status: "New", createdAt: Date.now() }); setState("success"); setV({ name: "", email: "", phone: "", area: "", message: "", website: "" }); }
      catch { setState("error"); }
    }, 700);
  };

  const a11y = (id) => ({ id: `cf-${id}`, "aria-invalid": !!errors[id], "aria-describedby": errors[id] ? `cf-${id}-e` : undefined });

  if (state === "success") return (
    <div className="form-card success" role="status"><Icon name="check" size={36} /><h3>Request received</h3><p className="muted">{apiEnabled ? "Thank you. Our team will contact you shortly." : "Demo mode: your request was saved in this browser only and appears in the admin dashboard. Nothing was sent."}</p><button className="btn btn-outline" onClick={() => setState("idle")}>Send another</button></div>
  );
  return (
    <form className="form-card" onSubmit={submit} noValidate aria-label={title || "Consultation request"}>
      <Field id="name" label="Full Name" error={errors.name}><input {...a11y("name")} value={v.name} onChange={set("name")} autoComplete="name" /></Field>
      <Field id="email" label="Email Address" error={errors.email}><input {...a11y("email")} type="email" value={v.email} onChange={set("email")} autoComplete="email" /></Field>
      {contact ? <Field id="area" label="Subject" error={errors.area}>
        <input {...a11y("area")} maxLength={150} value={v.area} onChange={set("area")} />
      </Field> : <>
      <Field id="phone" label="Phone Number" error={errors.phone}><input {...a11y("phone")} type="tel" value={v.phone} onChange={set("phone")} autoComplete="tel" /></Field>
      <Field id="area" label="Practice Area" error={errors.area}>
        <select {...a11y("area")} value={v.area} onChange={set("area")}><option value="">Select an area</option>{data.practiceAreas.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}</select>
      </Field>
      </>}
      <Field id="message" label="Your Message" error={errors.message}><textarea {...a11y("message")} rows="3" value={v.message} onChange={set("message")} /></Field>
      <div className="hp" aria-hidden="true"><label>Website<input tabIndex="-1" autoComplete="off" value={v.website} onChange={set("website")} /></label></div>
      {state === "error" && <p className="err" role="alert">{apiEnabled ? "We could not send your request. Please check the form and try again." : "Please wait a few seconds before sending another request."}</p>}
      <button className="btn btn-gold btn-block" disabled={state === "loading"}><Icon name="calendar" size={16} />{state === "loading" ? "Sending…" : contact ? "Send message" : "Book Consultation"}</button>
      <p className="muted tiny">{apiEnabled ? "Please do not include confidential details in this first message." : "Demo only. Do not enter real or confidential information."}</p>
    </form>
  );
}
