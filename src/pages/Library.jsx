import { useState } from "react";
import { api } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { useAsync, useTitle } from "../lib/useAsync.js";
import { useToast } from "../lib/toast.jsx";
import { Link, navigate, useSearchParams } from "../lib/router.jsx";
import { ago, plural } from "../lib/format.js";
import { Avatar, Empty, ErrorBox, Loading, Modal, Field, RequireAuth, Tabs } from "../components/ui.jsx";
import { VideoRow } from "../components/VideoCard.jsx";

export function NewCollectionModal({ onClose, onCreated }) {
  const toast = useToast();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const c = await api.collections.create(name.trim(), description.trim());
      toast(`Created ${c.name}`);
      onCreated?.(c);
      onClose();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title="New collection" onClose={onClose}>
      <form onSubmit={submit} className="stack">
        <Field label="Name" id="c-name">
          <input id="c-name" required value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Description" hint="Optional" id="c-desc">
          <textarea id="c-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <button className="btn btn-primary" disabled={busy || !name.trim()}>Create collection</button>
      </form>
    </Modal>
  );
}

export function CollectionGrid({ userId, canCreate }) {
  const { data, loading, error, reload } = useAsync(() => api.collections.byUser(userId), [userId]);
  const [creating, setCreating] = useState(false);
  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  return (
    <>
      {canCreate && (
        <div className="row end">
          <button className="btn btn-secondary btn-sm" onClick={() => setCreating(true)}>New collection</button>
        </div>
      )}
      {data.length === 0 ? (
        <Empty title="No collections yet">{canCreate ? "Group videos you like into collections." : null}</Empty>
      ) : (
        <div className="collections">
          {data.map((c) => (
            <Link key={c._id} to={`/collection/${c._id}`} className="collection">
              <span className="collection-stack" aria-hidden="true">
                {c.thumbnail ? <img src={c.thumbnail} alt="" loading="lazy" /> : <span className="collection-blank" />}
              </span>
              <span className="collection-name">{c.name}</span>
              <span className="muted small">{plural(c.totalVideos, "video")}, updated {ago(c.updatedAt)}</span>
            </Link>
          ))}
        </div>
      )}
      {creating && <NewCollectionModal onClose={() => setCreating(false)} onCreated={() => reload()} />}
    </>
  );
}

function History() {
  const toast = useToast();
  const { data, loading, error, reload, setData } = useAsync(() => api.auth.history(), []);
  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;

  const clear = async () => {
    if (!confirm("Clear your whole watch history?")) return;
    try {
      await api.auth.clearHistory();
      setData([]);
      toast("Watch history cleared");
    } catch (e) {
      toast(e.message, "error");
    }
  };
  const remove = async (id) => {
    try {
      await api.auth.removeFromHistory(id);
      setData((l) => l.filter((v) => v._id !== id));
    } catch (e) {
      toast(e.message, "error");
    }
  };

  if (!data.length) return <Empty title="Nothing watched yet" action={<Link className="btn btn-primary" to="/">Find something to watch</Link>}>Videos you open on videowall are listed here.</Empty>;
  return (
    <>
      <div className="row end">
        <button className="btn btn-secondary btn-sm" onClick={clear}>Clear watch history</button>
      </div>
      <div className="stack">
        {data.map((v) => (
          <VideoRow key={v._id} video={v}>
            <button className="text-btn" onClick={() => remove(v._id)}>Remove</button>
          </VideoRow>
        ))}
      </div>
    </>
  );
}

function Liked() {
  const { data, loading, error, reload } = useAsync(() => api.likes.likedVideos(), []);
  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data.length) return <Empty title="No liked videos yet">Tap the heart under a video to keep it here.</Empty>;
  return (
    <div className="stack">
      {data.map((v) => <VideoRow key={v._id} video={v} />)}
    </div>
  );
}

function Following({ userId }) {
  const { data, loading, error, reload } = useAsync(() => api.follows.following(userId), [userId]);
  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data.length) return <Empty title="You don't follow anyone yet" action={<Link className="btn btn-primary" to="/videos">Find channels to follow</Link>} />;
  return (
    <ul className="people">
      {data.map(({ channel: c }) => (
        <li key={c._id} className="person">
          <Link to={`/channel/${c.username}`}><Avatar user={c} size={48} /></Link>
          <div className="person-text">
            <Link to={`/channel/${c.username}`} className="strong">{c.fullName}</Link>
            <span className="muted small">{plural(c.subscribersCount, "follower")}</span>
            {c.latestVideo && <Link className="small" to={`/watch/${c.latestVideo._id}`}>Latest: {c.latestVideo.title}</Link>}
          </div>
        </li>
      ))}
    </ul>
  );
}

const TABS = [
  { id: "history", label: "Watched" },
  { id: "liked", label: "Liked" },
  { id: "collections", label: "Collections" },
  { id: "following", label: "Following" },
];

function LibraryInner() {
  useTitle("Library");
  const { user } = useAuth();
  const params = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get("tab")) ? params.get("tab") : "history";
  return (
    <div className="page">
      <h1 className="page-title">Library</h1>
      <Tabs label="Library sections" tabs={TABS} active={tab} onChange={(id) => navigate(`/library?tab=${id}`, { replace: true })} />
      <div className="tab-panel">
        {tab === "history" && <History />}
        {tab === "liked" && <Liked />}
        {tab === "collections" && <CollectionGrid userId={user._id} canCreate />}
        {tab === "following" && <Following userId={user._id} />}
      </div>
    </div>
  );
}

export default function Library() {
  return (
    <RequireAuth what="your library">
      <LibraryInner />
    </RequireAuth>
  );
}
