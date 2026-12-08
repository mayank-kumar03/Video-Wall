import { useState } from "react";
import { api } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { useToast } from "../lib/toast.jsx";
import { useAsync } from "../lib/useAsync.js";
import { ago, compact } from "../lib/format.js";
import { Avatar, Empty, ErrorBox, LikeIcon, Loading } from "./ui.jsx";

const MAX = 280;

function Post({ p, mine, onChange, onRemove }) {
  const { user } = useAuth();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(p.content);

  const like = async () => {
    if (!user) return toast("Sign in to like posts", "error");
    try {
      const r = await api.likes.post(p._id);
      onChange({ ...p, isLiked: r.isLiked, likesCount: r.likesCount });
    } catch (e) {
      toast(e.message, "error");
    }
  };
  const save = async (e) => {
    e.preventDefault();
    try {
      const r = await api.posts.update(p._id, text.trim());
      onChange({ ...p, content: r.content });
      setEditing(false);
      toast("Post updated");
    } catch (err) {
      toast(err.message, "error");
    }
  };
  const remove = async () => {
    if (!confirm("Delete this post?")) return;
    try {
      await api.posts.remove(p._id);
      onRemove(p._id);
      toast("Post deleted");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  return (
    <li className="post">
      <Avatar user={p.owner} size={38} />
      <div className="post-body">
        <p className="comment-head">
          <span className="strong">{p.owner?.fullName}</span>
          <span className="muted">{ago(p.createdAt)}</span>
        </p>
        {editing ? (
          <form onSubmit={save} className="stack-sm">
            <label htmlFor={`post-${p._id}`} className="sr-only">Edit post</label>
            <textarea id={`post-${p._id}`} rows={3} maxLength={MAX} value={text} onChange={(e) => setText(e.target.value)} />
            <div className="row gap-sm">
              <button className="btn btn-primary btn-sm" disabled={!text.trim()}>Save post</button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setEditing(false); setText(p.content); }}>Cancel</button>
            </div>
          </form>
        ) : (
          <p className="post-text">{p.content}</p>
        )}
        <div className="row gap-sm comment-actions">
          <button className={`chip-btn ${p.isLiked ? "is-on" : ""}`} onClick={like} aria-pressed={!!p.isLiked}>
            <LikeIcon filled={p.isLiked} /> {compact(p.likesCount)}
          </button>
          {mine && !editing && <button className="text-btn" onClick={() => setEditing(true)}>Edit</button>}
          {mine && <button className="text-btn danger" onClick={remove}>Delete</button>}
        </div>
      </div>
    </li>
  );
}

export function Posts({ userId }) {
  const { user } = useAuth();
  const toast = useToast();
  const mine = user && String(user._id) === String(userId);
  const { data, loading, error, reload, setData } = useAsync(() => api.posts.byUser(userId), [userId]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const p = await api.posts.create(text.trim());
      setData((l) => [{ ...p, owner: user, likesCount: 0, isLiked: false }, ...(l || [])]);
      setText("");
      toast("Posted");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="posts">
      {mine && (
        <form className="composer" onSubmit={create}>
          <label htmlFor="composer" className="sr-only">Write a post</label>
          <textarea id="composer" rows={3} maxLength={MAX} placeholder="Share an update with your followers" value={text} onChange={(e) => setText(e.target.value)} />
          <div className="row between">
            <span className="muted small">{MAX - text.length} characters left</span>
            <button className="btn btn-primary btn-sm" disabled={busy || !text.trim()}>Post</button>
          </div>
        </form>
      )}
      {loading && <Loading />}
      {error && <ErrorBox error={error} onRetry={reload} />}
      {data && data.length === 0 && <Empty title="No posts yet">{mine ? "Write your first update above." : "Nothing posted here so far."}</Empty>}
      {data && (
        <ul className="post-list">
          {data.map((p) => (
            <Post
              key={p._id}
              p={p}
              mine={mine}
              onChange={(np) => setData((l) => l.map((x) => (x._id === np._id ? np : x)))}
              onRemove={(id) => setData((l) => l.filter((x) => x._id !== id))}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
