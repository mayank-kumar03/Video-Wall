import { useState } from "react";
import { api } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { useToast } from "../lib/toast.jsx";
import { Link, navigate, useSearchParams } from "../lib/router.jsx";
import { ErrorBox, Field } from "../components/ui.jsx";
import { FilePick } from "../components/FilePick.jsx";
import { useTitle } from "../lib/useAsync.js";

function AuthFrame({ title, sub, children, wide }) {
  useTitle(title);
  return (
    <div className="auth">
      <div className={`auth-card ${wide ? "auth-card-wide" : ""}`}>
        <h1 className="page-title">{title}</h1>
        <p className="muted">{sub}</p>
        {children}
      </div>
    </div>
  );
}

const safeNext = (n) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/");

export function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const next = safeNext(useSearchParams().get("next"));
  const [identifier, setId] = useState("");
  const [password, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const u = await login(identifier, password);
      toast(`Welcome back, ${u.fullName.split(" ")[0]}`);
      navigate(next, { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthFrame title="Sign in" sub="Pick up where you left off.">
      <form className="stack" onSubmit={submit}>
        <Field label="Email or username" id="l-id">
          <input id="l-id" autoComplete="username" required value={identifier} onChange={(e) => setId(e.target.value)} />
        </Field>
        <Field label="Password" id="l-pw">
          <input id="l-pw" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPw(e.target.value)} />
        </Field>
        {error && <ErrorBox error={error} />}
        <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? "Signing in" : "Sign in"}</button>
        <p className="muted small">New here? <Link to="/register">Create an account</Link></p>
      </form>
    </AuthFrame>
  );
}

export function Register() {
  const { login } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ fullName: "", username: "", email: "", password: "" });
  const [avatar, setAvatar] = useState(null);
  const [cover, setCover] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!avatar) return setError(new Error("Add a profile picture to continue."));
    setBusy(true);
    setError(null);
    const f = new FormData();
    Object.entries(form).forEach(([k, v]) => f.append(k, v.trim()));
    f.append("avatar", avatar);
    if (cover) f.append("coverImage", cover);
    try {
      await api.auth.register(f);
      await login(form.email, form.password);
      toast("Account created");
      navigate("/", { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthFrame wide title="Create your account" sub="Your channel is ready the moment you sign up.">
      <form className="stack" onSubmit={submit}>
        <div className="two-col">
          <Field label="Full name" id="r-name"><input id="r-name" autoComplete="name" required value={form.fullName} onChange={set("fullName")} /></Field>
          <Field label="Username" id="r-user" hint="Lowercase, used in your channel link">
            <input id="r-user" autoComplete="username" required pattern="[A-Za-z0-9_.\-]+" value={form.username} onChange={set("username")} />
          </Field>
        </div>
        <Field label="Email" id="r-email"><input id="r-email" type="email" autoComplete="email" required value={form.email} onChange={set("email")} /></Field>
        <Field label="Password" id="r-pw"><input id="r-pw" type="password" autoComplete="new-password" minLength={6} required value={form.password} onChange={set("password")} /></Field>
        <div className="two-col">
          <div className="stack-sm">
            <span className="field-label">Profile picture</span>
            <FilePick id="r-avatar" label="Choose a picture" help="Required" accept="image/*" file={avatar} onFile={setAvatar} />
          </div>
          <div className="stack-sm">
            <span className="field-label">Cover image</span>
            <FilePick id="r-cover" label="Choose a cover" help="Optional" accept="image/*" file={cover} onFile={setCover} />
          </div>
        </div>
        {error && <ErrorBox error={error} />}
        <button className="btn btn-primary btn-lg" disabled={busy}>{busy ? "Creating account" : "Create account"}</button>
        <p className="muted small">Already have an account? <Link to="/login">Sign in</Link></p>
      </form>
    </AuthFrame>
  );
}
