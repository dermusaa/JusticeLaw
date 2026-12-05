// Labeled form input with inline error.
export default function Field({ label, error, ...props }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input {...props} aria-invalid={!!error} />
      {error && <small className="field__error">{error}</small>}
    </label>
  );
}
