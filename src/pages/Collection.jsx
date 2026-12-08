import { useState } from "react";
import { api } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { useAsync, useTitle } from "../lib/useAsync.js";
import { useToast } from "../lib/toast.jsx";
import { Link, navigate } from "../lib/router.jsx";
import { ago, compact, plural } from "../lib/format.js";
import { Avatar, Empty, ErrorBox, Field, Loading, Modal } from "../components/ui.jsx";
import { VideoRow } from "../components/VideoCard.jsx";

function EditCollection({ c, onClose, onSaved }) {
  const toast = useToast();
  const [name, setName] = useState(c.name);
  const [description, setDescription] = useState(c.description || "");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api.collections.update(c._id, name.trim(), description.trim());
      onSaved(r);
      toast("Collection updated");
      onClose();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title="Edit collection" onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <Field label="Name" id="ec-name"><input id="ec-name" value={name} onChange={(e) => setName(e.target.value)} required /></Field>
        <Field label="Description" id="ec-desc"><textarea id="ec-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
        <button className="btn btn-primary" disabled={busy || !name.trim()}>Save changes</button>
      </form>
    </Modal>
  );
}

export default function Collection({ id }) {
  const { user } = useAuth();
  const toast = useToast();
  const { data: c, loading, error, reload, setData } = useAsync(() => api.collections.get(id), [id]);
  const [editing, setEditing] = useState(false);
  useTitle(c?.name || "Collection");

  if (loading) return <div className="page"><Loading /></div>;
  if (error) return <div className="page narrow"><ErrorBox error={error} onRetry={reload} /></div>;

  const isOwner = user && String(user._id) === String(c.owner?._id);

  const removeVideo = async (videoId) => {
    try {
      await api.collections.removeVideo(videoId, c._id);
      setData((x) => ({ ...x, videos: x.videos.filter((v) => v._id !== videoId), totalVideos: x.totalVideos - 1 }));
      toast("Removed from collection");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const del = async () => {
    if (!confirm(`Delete “${c.name}”? The videos themselves are not deleted.`)) return;
    try {
      await api.collections.remove(c._id);
      toast("Collection deleted");
      navigate("/library?tab=collections");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  return (
    <div className="page collection-page">
      <section className="collection-hero">
        <div className="collection-hero-art">
          {c.videos[0] ? <img src={c.videos[0].thumbnail} alt="" /> : <span className="collection-blank" />}
        </div>
        <div className="stack-sm">
          <h1 className="page-title">{c.name}</h1>
          {c.description && <p className="lead">{c.description}</p>}
          <p className="row gap-sm muted">
            <Link to={`/channel/${c.owner?.username}`} className="row gap-sm"><Avatar user={c.owner} size={24} /> {c.owner?.fullName}</Link>
          </p>
          <p className="muted small">
            {plural(c.totalVideos, "video")}, {compact(c.totalViews)} total views, updated {ago(c.updatedAt)}
          </p>
          {isOwner && (
            <div className="row gap-sm">
              <button className="btn btn-secondary btn-sm" onClick={() => setEditing(true)}>Edit details</button>
              <button className="btn btn-danger btn-sm" onClick={del}>Delete collection</button>
            </div>
          )}
        </div>
      </section>

      {c.videos.length === 0 ? (
        <Empty title="This collection is empty">Use Save under any video to add it here.</Empty>
      ) : (
        <ol className="stack numbered">
          {c.videos.map((v) => (
            <li key={v._id}>
              <VideoRow video={v}>
                {isOwner && <button className="text-btn" onClick={() => removeVideo(v._id)}>Remove</button>}
              </VideoRow>
            </li>
          ))}
        </ol>
      )}

      {editing && <EditCollection c={c} onClose={() => setEditing(false)} onSaved={(r) => setData((x) => ({ ...x, name: r.name, description: r.description }))} />}
    </div>
  );
}
