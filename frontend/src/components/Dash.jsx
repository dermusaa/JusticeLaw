import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Navigate, Outlet, useNavigate } from "react-router-dom";
import Icon, { Logo } from "./Icons.jsx";
import { useAuth } from "../data/auth.jsx";
import { useStore } from "../data/store.jsx";
import { StatusBadge } from "./Layout.jsx";
import { useRecords } from "../data/useRecords.js";
import { apiEnabled } from "../api/client.js";
export function RequireRole({ role }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="loading" role="status">Loading session…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to="/login" replace />;
  return <Outlet />;
}

export function DashLayout({ sub, items, who }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const out = async () => {
    try {
      await logout();
      nav("/login");
    } catch (error) {
      setLogoutError(error.message);
    }
  };
  return (
    <div className="dash">
      <aside
        className={`side ${open ? "open" : ""}`}
        aria-label="Dashboard navigation"
      >
        <div className="side-top">
          <Logo size={26} sub={sub} />
        </div>
        <nav onClick={() => setOpen(false)}>
          {items.map(([to, label, icon, end]) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `side-link ${isActive ? "active" : ""}`
              }
            >
              <Icon name={icon} size={17} />
              {label}
            </NavLink>
          ))}
        </nav>
        <button className="side-link logout" onClick={out}>
          <Icon name="logout" size={17} />
          Logout
        </button>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <main className="dash-main">
        <div className="dash-bar">
          <button
            className="menu-btn"
            aria-label="Open navigation"
            onClick={() => setOpen(true)}
          >
            <Icon name="menu" size={22} />
          </button>
          <span className="demo-note">
            {apiEnabled
              ? "API mode · Dashboard connected"
              : "Demo mode · fictional data stored in this browser"}
          </span>
          <div className="profile-wrap">
            <button
              className="profile"
              aria-haspopup="menu"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              <span className="avatar">
                <Icon name="user" size={16} />
              </span>
              {who || user?.name || user?.firstName}
              <Icon name="chevron" size={14} />
            </button>
            {menu && (
              <div className="menu" role="menu">
                <Link role="menuitem" to="/" onClick={() => setMenu(false)}>
                  View website
                </Link>
                <button role="menuitem" onClick={out}>
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="dash-body">
          {logoutError && <p className="err" role="alert">{logoutError}</p>}
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export const PageTitle = ({ title, sub }) => (
  <div className="page-title">
    <h1>{title}</h1>
    {sub && <p>{sub}</p>}
  </div>
);

export function Modal({ title, children, onClose }) {
  const ref = useRef();
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);
  useEffect(() => {
    const previous = document.activeElement;
    const k = (e) => e.key === "Escape" && close.current();
    document.addEventListener("keydown", k);
    const field = ref.current?.querySelector("form input:not([readonly]), form select, form textarea:not([readonly])");
    (field || ref.current?.querySelector("button"))?.focus();
    return () => {
      document.removeEventListener("keydown", k);
      if (previous?.isConnected) previous.focus();
    };
  }, []);
  return (
    <div
      className="modal-wrap"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        ref={ref}
      >
        <div className="modal-head">
          <h3>{title}</h3>
          <button className="icon-btn" aria-label="Close" onClick={onClose}>
            <Icon name="close" size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function Confirm({ text, onYes, onNo, error, busy }) {
  return (
    <Modal title="Please confirm" onClose={onNo}>
      <p>{text}</p>
      {error && <p className="err" role="alert">{error}</p>}
      <div className="modal-actions">
        <button className="btn btn-outline btn-sm" onClick={onNo}>
          Cancel
        </button>
        <button className="btn btn-danger btn-sm" onClick={onYes} disabled={busy}>
          Delete
        </button>
      </div>
    </Modal>
  );
}

const PAGE = 6;
/** Generic CRUD table: search, filter, pagination, add/edit modal, delete confirmation. */
export function Crud({
  collection,
  columns,
  fields,
  searchKeys,
  filter,
  addLabel = "Add",
  noun = "item",
  beforeSave,
  header,
  canAdd = true,
  canDelete = true,
  rowFilter,
  extra,
}) {
  const store = useStore();
  const rows0 = store.data[collection];
  const [q, setQ] = useState("");
  const [f, setF] = useState("");
  const [page, setPage] = useState(1);
  const [edit, setEdit] = useState(null);
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [errs, setErrs] = useState({});
  const [sort, setSort] = useState({});
  const remote = useRecords(collection, page, q, f, sort, store.revision);
  const rows = useMemo(
    () =>
      rows0.filter(
        (r) =>
          (!rowFilter || rowFilter(r)) &&
          (!f || r[filter.key] === f) &&
          (!q ||
            searchKeys.some((k) =>
              String(r[k] ?? "")
                .toLowerCase()
                .includes(q.toLowerCase()),
            )),
      ).sort((a, b) => sort.key ? sort.direction * String(a[sort.key] ?? "").localeCompare(
        String(b[sort.key] ?? ""), undefined, { numeric: true, sensitivity: "base" }) : 0),
    [sort, rows0, q, f, filter, searchKeys, rowFilter],
  );
  const pages = Math.max(1, Math.ceil((remote.enabled ? remote.total : rows.length) / PAGE));
  const cur = Math.min(page, pages);
  useEffect(() => {
    if (remote.enabled && !remote.busy && page > pages) setPage(pages);
  }, [remote.enabled, remote.busy, page, pages]);
  const view = remote.enabled ? remote.rows : rows.slice((cur - 1) * PAGE, cur * PAGE);
  const opt = (fl) =>
    typeof fl.options === "function" ? fl.options(store.data) : fl.options;

  const editFields = fields.filter((field) => !field.createOnly || !edit?.id);
  const save = async (e) => {
    e.preventDefault();
    const vals = Object.fromEntries(
      editFields.map((fl) => [fl.key, edit.values[fl.key] ?? ""]),
    );
    const er = {};
    for (const fl of editFields)
      if (fl.required && !String(vals[fl.key]).trim()) er[fl.key] = "Required";
    setErrs(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const out = beforeSave ? beforeSave(vals, store.data, edit.id) : vals;
      edit.id
        ? await store.update(collection, edit.id, out)
        : await store.add(collection, out);
      setEdit(null);
    } catch (error) {
      const fieldErrors = error.fields || {};
      const unmatched = Object.entries(fieldErrors).filter(([key]) => !editFields.some((field) => field.key === key));
      setErrs({ ...fieldErrors, form: unmatched.map(([, message]) => message).join(" ") || error.message });
    } finally {
      setBusy(false);
    }
  };
  const loading = remote.enabled ? remote.busy : store.pending?.has(collection);
  const loadError = remote.enabled ? remote.error : store.errors?.[collection];
  const open = (r) => {
    setErrs({});
    setEdit({
      id: r?.id,
      values: r
        ? { ...r }
        : Object.fromEntries(fields.map((fl) => [fl.key, fl.default ?? ""])),
    });
  };

  return (
    <div>
      {header ? (
        <div className="cm-head">
          <h1>
            <Icon name="search" size={22} />
            {header}
          </h1>
          {canAdd && (
            <button className="btn btn-gold btn-sm" onClick={() => open()}>
              <Icon name="plus" size={15} />
              {addLabel}
            </button>
          )}
        </div>
      ) : null}
      <div className="toolbar">
        <div className="search">
          <label className="sr" htmlFor={`s-${collection}`}>
            Search
          </label>
          <input
            id={`s-${collection}`}
            placeholder={`Search ${noun}s…`}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
        {filter && (
          <div className="select-wrap">
            <label className="sr" htmlFor={`f-${collection}`}>
              {filter.label}
            </label>
            <select
              id={`f-${collection}`}
              value={f}
              onChange={(e) => {
                setF(e.target.value);
                setPage(1);
              }}
            >
              <option value="">{filter.label}</option>
              {filter.options.map((o) => (
                <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>
              ))}
            </select>
          </div>
        )}
        {!header && canAdd && (
          <button className="btn btn-gold btn-sm" onClick={() => open()}>
            <Icon name="plus" size={15} />
            {addLabel}
          </button>
        )}
        {extra}
      </div>
      <div className="table-wrap">
        {loading && <p className="muted" role="status">Loading {noun}s…</p>}
        {loadError && <p className="err" role="alert">{loadError} <button className="link" onClick={remote.enabled ? remote.refresh : () => store.reload(collection)}>Retry</button></p>}
        <table className="table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.label} scope="col" aria-sort={c.key && sort.key === c.key ? (sort.direction === 1 ? "ascending" : "descending") : undefined}>
                  {c.key ? <button type="button" className="link" onClick={() => {
                    setSort({ key: c.key, direction: sort.key === c.key ? -sort.direction : 1 });
                    setPage(1);
                  }}>{c.label} {sort.key === c.key ? (sort.direction === 1 ? "+" : "-") : ""}</button> : c.label}
                </th>
              ))}
              <th scope="col" className="sr-th">
                <span className="sr">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {view.map((r) => (
              <tr key={r.id}>
                {columns.map((c) => (
                  <td key={c.label} data-label={c.label}>
                    {c.render ? c.render(r, store) : r[c.key]}
                  </td>
                ))}
                <td className="actions" data-label="Actions">
                  <button
                    className="icon-btn gold"
                    aria-label={`Edit ${r.title || r.name || r.id}`}
                    onClick={() => open(r)}
                  >
                    <Icon name="pencil" size={16} />
                  </button>
                  {canDelete && <button
                    className="icon-btn red"
                    aria-label={`Delete ${r.title || r.name || r.id}`}
                    onClick={() => { setErrs({}); setDel(r); }}
                  >
                    <Icon name="trash" size={16} />
                  </button>}
                </td>
              </tr>
            ))}
            {!view.length && !loading && !loadError && (
              <tr>
                <td colSpan={columns.length + 1} className="empty">
                  No {noun}s match your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="pager">
          <button
            className="btn btn-outline btn-sm"
            disabled={cur === 1}
            onClick={() => setPage(cur - 1)}
          >
            Previous
          </button>
          <span className="muted small">
            Page {cur} of {pages}
          </span>
          <button
            className="btn btn-outline btn-sm"
            disabled={cur === pages}
            onClick={() => setPage(cur + 1)}
          >
            Next
          </button>
        </div>
      )}
      {edit && (
        <Modal
          title={`${edit.id ? "Edit" : "Add"} ${noun}`}
          onClose={() => { if (!busy) setEdit(null); }}
        >
          <form onSubmit={save} noValidate>
            {editFields.map((fl) => (
              <div className="field" key={fl.key}>
                <label htmlFor={`m-${fl.key}`}>
                  {fl.label}
                  {fl.required && " *"}
                </label>
                {fl.type === "select" ? (
                  <select disabled={fl.lockOnEdit && !!edit.id}
                    id={`m-${fl.key}`}
                    value={edit.values[fl.key] ?? ""}
                    onChange={(e) =>
                      setEdit({
                        ...edit,
                        values: { ...edit.values, [fl.key]: e.target.value },
                      })
                    }
                  >
                    <option value="">Select…</option>
                    {opt(fl).map((o) =>
                      typeof o === "string" ? (
                        <option key={o}>{o}</option>
                      ) : (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ),
                    )}
                  </select>
                ) : fl.type === "textarea" ? (
                  <textarea
                    id={`m-${fl.key}`}
                    readOnly={fl.readOnly}
                    rows="4"
                    value={edit.values[fl.key] ?? ""}
                    onChange={(e) =>
                      setEdit({
                        ...edit,
                        values: { ...edit.values, [fl.key]: e.target.value },
                      })
                    }
                  />
                ) : (
                  <input
                    id={`m-${fl.key}`}
                    readOnly={fl.readOnly || (fl.lockOnEdit && !!edit.id)}
                    type={fl.type || "text"}
                    step={fl.step}
                    value={edit.values[fl.key] ?? ""}
                    onChange={(e) =>
                      setEdit({
                        ...edit,
                        values: { ...edit.values, [fl.key]: e.target.value },
                      })
                    }
                  />
                )}
                {errs[fl.key] && (
                  <p className="err" role="alert">
                    {errs[fl.key]}
                  </p>
                )}
              </div>
            ))}
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={busy}
                onClick={() => setEdit(null)}
              >
                Cancel
              </button>
              <button className="btn btn-gold btn-sm" disabled={busy}>
                {busy ? "Saving…" : "Save"}
              </button>
            </div>
            {errs.form && <p className="err" role="alert">{errs.form}</p>}
          </form>
        </Modal>
      )}
      {del && (
        <Confirm
          text={`Delete “${del.title || del.name || del.id}”? This cannot be undone.`}
          onNo={() => { if (!busy) setDel(null); }}
          busy={busy}
          error={errs.form}
          onYes={async () => {
            setBusy(true);
            try {
              await store.remove(collection, del.id);
              setDel(null);
            } catch (error) {
              setErrs({ form: error.message });
            } finally {
              setBusy(false);
            }
          }}
        />
      )}
    </div>
  );
}
export { StatusBadge };
