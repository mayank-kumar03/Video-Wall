import { Component, useEffect, useRef } from "react";
import { Link } from "../lib/router.jsx";
import { useAuth } from "../lib/auth.jsx";
import { CloseIcon, HeartIcon } from "./Icons.jsx";

export function Avatar({ user, size = 36 }) {
  const initial = (user?.fullName || user?.username || "?").trim().charAt(0).toUpperCase();
  return user?.avatar ? (
    <img className="avatar" src={user.avatar} alt="" width={size} height={size} style={{ width: size, height: size }} />
  ) : (
    <span className="avatar avatar-fallback" style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden="true">
      {initial}
    </span>
  );
}

export function Spinner({ label = "Loading" }) {
  return (
    <div className="spinner-wrap" role="status">
      <span className="spinner" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
// old name kept so every page can use it
export const Loading = Spinner;

// grey placeholders in the shape of the content that is coming
export function SkeletonGrid({ count = 8, cols }) {
  return (
    <div className="card-grid" style={cols ? { "--cols": cols } : undefined} aria-busy="true" aria-label="Loading videos">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton-card" aria-hidden="true">
          <div className="sk sk-thumb" />
          <div className="sk sk-line" />
          <div className="sk sk-line short" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonRows({ count = 5 }) {
  return (
    <div className="stack" aria-busy="true" aria-label="Loading">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="skeleton-row" aria-hidden="true">
          <div className="sk sk-thumb" />
          <div className="stack-sm grow">
            <div className="sk sk-line" />
            <div className="sk sk-line short" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ErrorBox({ error, onRetry }) {
  return (
    <div className="notice notice-error" role="alert">
      <p>{error?.message || "Something went wrong."}</p>
      {onRetry && (
        <button className="btn btn-secondary btn-sm" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Empty({ title, children, action, icon }) {
  return (
    <div className="empty">
      {icon && <span className="empty-icon">{icon}</span>}
      <p className="empty-title">{title}</p>
      {children && <p className="empty-text">{children}</p>}
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}

export function Section({ title, action, children, id }) {
  const headingId = id || `s-${title.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <section className="section" aria-labelledby={headingId}>
      <div className="section-head">
        <h2 id={headingId} className="section-title">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Modal({ title, onClose, children, wide }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const opener = document.activeElement;
    const onKey = (e) => {
      if (e.key === "Escape") closeRef.current();
      // keep Tab inside the dialog
      if (e.key === "Tab" && ref.current) {
        const items = ref.current.querySelectorAll("button, [href], input, textarea, select, [tabindex]:not([tabindex='-1'])");
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    (ref.current?.querySelector("input, textarea") || ref.current?.querySelector("button"))?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      opener?.focus?.();
    };
  }, []);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${wide ? "modal-wide" : ""}`} role="dialog" aria-modal="true" aria-labelledby="modal-title" ref={ref}>
        <div className="modal-head">
          <h2 id="modal-title">{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <CloseIcon />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function SignInWall({ what = "this page" }) {
  const next = encodeURIComponent(location.pathname + location.search);
  return (
    <div className="page narrow">
      <Empty
        title={`Sign in to see ${what}`}
        action={
          <>
            <Link className="btn btn-primary" to={`/login?next=${next}`}>Sign in</Link>
            <Link className="btn btn-secondary" to="/register">Create account</Link>
          </>
        }
      >
        It takes less than a minute to create an account.
      </Empty>
    </div>
  );
}

export function RequireAuth({ children, what }) {
  const { user, ready } = useAuth();
  if (!ready) return <div className="page"><Spinner /></div>;
  if (!user) return <SignInWall what={what} />;
  return children;
}

export function Tabs({ tabs, active, onChange, label }) {
  const onKey = (e) => {
    const i = tabs.findIndex((t) => t.id === active);
    if (e.key === "ArrowRight") onChange(tabs[(i + 1) % tabs.length].id);
    if (e.key === "ArrowLeft") onChange(tabs[(i - 1 + tabs.length) % tabs.length].id);
  };
  return (
    <div className="tabs" role="tablist" aria-label={label} onKeyDown={onKey}>
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={active === t.id}
          tabIndex={active === t.id ? 0 : -1}
          className={`tab ${active === t.id ? "is-active" : ""}`}
          onClick={() => onChange(t.id)}
        >
          {t.label}
          {t.count !== undefined && <span className="tab-count">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function Chips({ items, active, onChange, label }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {items.map((c) => (
        <button key={c.id} className={`chip ${active === c.id ? "is-active" : ""}`} aria-pressed={active === c.id} onClick={() => onChange(c.id)}>
          {c.label}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, hint, children, id }) {
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>{label}</label>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  );
}

export const LikeIcon = ({ filled }) => <HeartIcon filled={filled} size={18} />;

// catches render errors so one broken widget doesn't blank the whole site
export class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error("Page crashed:", error, info);
  }
  render() {
    if (this.state.error) {
      return (
        <div className="page narrow">
          <Empty
            title="This page hit a problem"
            action={<button className="btn btn-primary" onClick={() => location.reload()}>Reload the page</button>}
          >
            Reloading usually fixes it. If it keeps happening, go back to the home page.
          </Empty>
        </div>
      );
    }
    return this.props.children;
  }
}
