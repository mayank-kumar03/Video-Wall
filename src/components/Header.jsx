import { useEffect, useRef, useState } from "react";
import { Link, navigate, useLocation } from "../lib/router.jsx";
import { useAuth } from "../lib/auth.jsx";
import { Avatar } from "./ui.jsx";
import {
  CompassIcon, HomeIcon, LibraryIcon, LogoutIcon, SearchIcon, SettingsIcon, StudioIcon, UploadIcon, UserIcon,
} from "./Icons.jsx";

export function Wordmark() {
  return (
    <Link to="/" className="wordmark" aria-label="videowall, home">
      <span className="wordmark-mark" aria-hidden="true">
        <i /><i /><i /><i />
      </span>
      <span className="wordmark-text">videowall</span>
    </Link>
  );
}

const NAV = [
  { to: "/", label: "Home", icon: HomeIcon, match: (p) => p === "/" },
  { to: "/discover", label: "Discover", icon: CompassIcon, match: (p) => p.startsWith("/discover") || p.startsWith("/yt/") },
  { to: "/library", label: "Library", icon: LibraryIcon, match: (p) => p.startsWith("/library") || p.startsWith("/collection"), auth: true },
  { to: "/studio", label: "Studio", icon: StudioIcon, match: (p) => p.startsWith("/studio"), auth: true },
];

function UserMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const esc = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        ref.current?.querySelector(".menu-trigger")?.focus();
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    ref.current?.querySelector('[role="menuitem"]')?.focus();
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const go = (to) => {
    setOpen(false);
    navigate(to);
  };

  const onMenuKey = (e) => {
    const items = [...ref.current.querySelectorAll('[role="menuitem"]')];
    const i = items.indexOf(document.activeElement);
    if (e.key === "ArrowDown") { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    if (e.key === "ArrowUp") { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  };

  return (
    <div className="menu" ref={ref}>
      <button className="menu-trigger" aria-expanded={open} aria-haspopup="menu" onClick={() => setOpen((o) => !o)}>
        <Avatar user={user} size={34} />
        <span className="sr-only">Open account menu</span>
      </button>
      {open && (
        <div className="menu-panel" role="menu" onKeyDown={onMenuKey}>
          <div className="menu-user">
            <Avatar user={user} size={40} />
            <div>
              <strong>{user.fullName}</strong>
              <span>@{user.username}</span>
            </div>
          </div>
          <button role="menuitem" onClick={() => go(`/channel/${user.username}`)}><UserIcon /> Your channel</button>
          <button role="menuitem" onClick={() => go("/studio")}><StudioIcon /> Studio</button>
          <button role="menuitem" onClick={() => go("/library")}><LibraryIcon /> Library</button>
          <button role="menuitem" onClick={() => go("/settings")}><SettingsIcon /> Settings</button>
          <button
            role="menuitem"
            className="menu-danger"
            onClick={async () => {
              setOpen(false);
              await onLogout();
              navigate("/");
            }}
          >
            <LogoutIcon /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

function SearchBox() {
  const { pathname, search } = useLocation();
  const current = pathname === "/search" ? new URLSearchParams(search).get("q") || "" : "";
  const [q, setQ] = useState(current);

  useEffect(() => setQ(current), [current]);

  const submit = (e) => {
    e.preventDefault();
    const text = q.trim();
    if (text) navigate(`/search?q=${encodeURIComponent(text)}`);
  };

  return (
    <form className="search" role="search" onSubmit={submit}>
      <label htmlFor="site-search" className="sr-only">Search videos on videowall and YouTube</label>
      <SearchIcon />
      <input id="site-search" type="search" placeholder="Search videos" value={q} onChange={(e) => setQ(e.target.value)} enterKeyHint="search" />
      <button type="submit" className="btn btn-secondary btn-sm search-btn">Search</button>
    </form>
  );
}

export function Header() {
  const { user, ready, logout } = useAuth();
  const { pathname } = useLocation();
  const items = NAV.filter((n) => !n.auth || user);

  return (
    <>
      <header className="header">
        <div className="header-inner">
          <Wordmark />
          <nav className="nav" aria-label="Main">
            {items.map(({ to, label, icon: Icon, match }) => (
              <Link key={to} to={to} className={`nav-link ${match(pathname) ? "is-active" : ""}`} aria-current={match(pathname) ? "page" : undefined}>
                <Icon size={18} /> {label}
              </Link>
            ))}
          </nav>
          <SearchBox />
          <div className="header-end">
            {ready && user && (
              <>
                <Link to="/upload" className="btn btn-primary btn-sm upload-btn">
                  <UploadIcon size={18} /> <span>Upload</span>
                </Link>
                <UserMenu user={user} onLogout={logout} />
              </>
            )}
            {ready && !user && (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">Sign in</Link>
                <Link to="/register" className="btn btn-primary btn-sm">Create account</Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* phones: the main sections live in a bottom bar, within thumb reach */}
      <nav className="tabbar" aria-label="Main">
        {items.map(({ to, label, icon: Icon, match }) => (
          <Link key={to} to={to} className={`tabbar-link ${match(pathname) ? "is-active" : ""}`} aria-current={match(pathname) ? "page" : undefined}>
            <Icon size={22} />
            <span>{label}</span>
          </Link>
        ))}
        {user && (
          <Link to="/upload" className={`tabbar-link ${pathname === "/upload" ? "is-active" : ""}`}>
            <UploadIcon size={22} />
            <span>Upload</span>
          </Link>
        )}
      </nav>
    </>
  );
}
