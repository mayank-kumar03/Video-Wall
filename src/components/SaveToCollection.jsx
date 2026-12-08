import { useState } from "react";
import { api } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { useAsync } from "../lib/useAsync.js";
import { useToast } from "../lib/toast.jsx";
import { ErrorBox, Loading, Modal } from "./ui.jsx";

export function SaveToCollection({ videoId, onClose }) {
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload, setData } = useAsync(() => api.collections.byUser(user._id), [user._id]);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(null);

  const has = (c) => (c.videos || []).some((v) => String(v) === String(videoId));

  const toggle = async (c) => {
    setBusy(c._id);
    try {
      if (has(c)) {
        await api.collections.removeVideo(videoId, c._id);
        setData((list) => list.map((x) => (x._id === c._id ? { ...x, videos: x.videos.filter((v) => String(v) !== String(videoId)) } : x)));
        toast(`Removed from ${c.name}`);
      } else {
        await api.collections.addVideo(videoId, c._id);
        setData((list) => list.map((x) => (x._id === c._id ? { ...x, videos: [...(x.videos || []), videoId] } : x)));
        toast(`Saved to ${c.name}`);
      }
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(null);
    }
  };

  const create = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy("new");
    try {
      const c = await api.collections.create(name.trim(), "");
      await api.collections.addVideo(videoId, c._id);
      toast(`Saved to ${c.name}`);
      setName("");
      reload();
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(null);
    }
  };

  return (
    <Modal title="Save to a collection" onClose={onClose}>
      {loading && <Loading />}
      {error && <ErrorBox error={error} onRetry={reload} />}
      {data && (
        <ul className="check-list">
          {data.length === 0 && <li className="muted">You have no collections yet. Make one below.</li>}
          {data.map((c) => (
            <li key={c._id}>
              <label className="check">
                <input type="checkbox" checked={has(c)} disabled={busy === c._id} onChange={() => toggle(c)} />
                <span>{c.name}</span>
              </label>
            </li>
          ))}
        </ul>
      )}
      <form className="inline-form" onSubmit={create}>
        <label htmlFor="new-collection" className="sr-only">New collection name</label>
        <input id="new-collection" placeholder="New collection name" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn btn-primary btn-sm" disabled={busy === "new" || !name.trim()}>
          Create and save
        </button>
      </form>
    </Modal>
  );
}
