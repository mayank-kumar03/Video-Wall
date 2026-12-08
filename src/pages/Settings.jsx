import { useState } from "react";
import { api } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { useToast } from "../lib/toast.jsx";
import { Avatar, Field, RequireAuth } from "../components/ui.jsx";
import { FilePick } from "../components/FilePick.jsx";
import { useTitle } from "../lib/useAsync.js";

function Section({ title, children, note }) {
  return (
    <section className="settings-section">
      <div>
        <h2 className="section-title">{title}</h2>
        {note && <p className="muted small">{note}</p>}
      </div>
      <div className="stack">{children}</div>
    </section>
  );
}

function SettingsInner() {
  useTitle("Settings");
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [fullName, setFullName] = useState(user.fullName);
  const [email, setEmail] = useState(user.email);
  const [avatar, setAvatar] = useState(null);
  const [cover, setCover] = useState(null);
  const [oldPassword, setOld] = useState("");
  const [newPassword, setNew] = useState("");
  const [confirmPw, setConfirm] = useState("");
  const [busy, setBusy] = useState(null);

  const run = async (key, fn, okMsg) => {
    setBusy(key);
    try {
      await fn();
      toast(okMsg);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="page narrow-wide">
      <h1 className="page-title">Settings</h1>

      <Section title="Profile" note="Your name and email appear on your channel.">
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            run("profile", async () => setUser(await api.auth.updateAccount(fullName.trim(), email.trim())), "Profile saved");
          }}
        >
          <Field label="Full name" id="s-name"><input id="s-name" required value={fullName} onChange={(e) => setFullName(e.target.value)} /></Field>
          <Field label="Email" id="s-email"><input id="s-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <p className="muted small">Username: @{user.username} (can't be changed)</p>
          <button className="btn btn-primary" disabled={busy === "profile"}>Save profile</button>
        </form>
      </Section>

      <Section title="Profile picture">
        <div className="row gap">
          <Avatar user={user} size={72} />
          <FilePick id="s-avatar" label="Choose a new picture" accept="image/*" file={avatar} onFile={setAvatar} />
        </div>
        <button
          className="btn btn-primary"
          disabled={!avatar || busy === "avatar"}
          onClick={() =>
            run("avatar", async () => {
              setUser(await api.auth.updateAvatar(avatar));
              setAvatar(null);
            }, "Profile picture updated")
          }
        >
          Update picture
        </button>
      </Section>

      <Section title="Cover image" note="Shown across the top of your channel. Wide images work best.">
        {user.coverImage && !cover && <img className="cover-preview" src={user.coverImage} alt="Current cover" />}
        <FilePick id="s-cover" label="Choose a cover image" accept="image/*" file={cover} onFile={setCover} />
        <button
          className="btn btn-primary"
          disabled={!cover || busy === "cover"}
          onClick={() =>
            run("cover", async () => {
              setUser(await api.auth.updateCover(cover));
              setCover(null);
            }, "Cover image updated")
          }
        >
          Update cover
        </button>
      </Section>

      <Section title="Password">
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            if (newPassword !== confirmPw) return toast("The new passwords don't match", "error");
            run("pw", async () => {
              await api.auth.changePassword(oldPassword, newPassword);
              setOld(""); setNew(""); setConfirm("");
            }, "Password changed");
          }}
        >
          <Field label="Current password" id="s-old"><input id="s-old" type="password" autoComplete="current-password" required value={oldPassword} onChange={(e) => setOld(e.target.value)} /></Field>
          <Field label="New password" id="s-new"><input id="s-new" type="password" autoComplete="new-password" minLength={6} required value={newPassword} onChange={(e) => setNew(e.target.value)} /></Field>
          <Field label="Repeat new password" id="s-confirm"><input id="s-confirm" type="password" autoComplete="new-password" required value={confirmPw} onChange={(e) => setConfirm(e.target.value)} /></Field>
          <button className="btn btn-primary" disabled={busy === "pw"}>Change password</button>
        </form>
      </Section>
    </div>
  );
}

export default function Settings() {
  return (
    <RequireAuth what="your settings">
      <SettingsInner />
    </RequireAuth>
  );
}
