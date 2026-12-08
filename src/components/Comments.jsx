import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { useToast } from "../lib/toast.jsx";
import { ago, compact } from "../lib/format.js";
import { Link } from "../lib/router.jsx";
import { Avatar, ErrorBox, LikeIcon, Loading } from "./ui.jsx";

function Comment({ c, canDelete, isMine, onChange, onRemove }) {
  const toast = useToast();
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(c.content);

  const like = async () => {
    if (!user) return toast("Sign in to like comments", "error");
    try {
      const r = await api.likes.comment(c._id);
      onChange({ ...c, isLiked: r.isLiked, likesCount: r.likesCount });
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const save = async (e) => {
    e.preventDefault();
    try {
      const r = await api.comments.update(c._id, text);
      onChange({ ...c, content: r.content });
      setEditing(false);
      toast("Comment updated");
    } catch (err) {
      toast(err.message, "error");
    }
  };

  const remove = async () => {
    if (!confirm("Delete this comment?")) return;
    try {
      await api.comments.remove(c._id);
      onRemove(c._id);
      toast("Comment deleted");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  return (
    <li className="comment">
      <Link to={`/channel/${c.owner?.username}`}><Avatar user={c.owner} size={34} /></Link>
      <div className="comment-body">
        <p className="comment-head">
          <Link to={`/channel/${c.owner?.username}`} className="strong">{c.owner?.fullName}</Link>
          <span className="muted">{ago(c.createdAt)}</span>
        </p>
        {editing ? (
          <form onSubmit={save} className="stack-sm">
            <label htmlFor={`edit-${c._id}`} className="sr-only">Edit comment</label>
            <textarea id={`edit-${c._id}`} rows={2} value={text} onChange={(e) => setText(e.target.value)} />
            <div className="row gap-sm">
              <button className="btn btn-primary btn-sm" disabled={!text.trim()}>Save comment</button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setEditing(false); setText(c.content); }}>Cancel</button>
            </div>
          </form>
        ) : (
          <p className="comment-text">{c.content}</p>
        )}
        <div className="row gap-sm comment-actions">
          <button className={`chip-btn ${c.isLiked ? "is-on" : ""}`} onClick={like} aria-pressed={!!c.isLiked}>
            <LikeIcon filled={c.isLiked} /> {compact(c.likesCount)}
          </button>
          {isMine && !editing && <button className="text-btn" onClick={() => setEditing(true)}>Edit</button>}
          {canDelete && <button className="text-btn danger" onClick={remove}>Delete</button>}
        </div>
      </div>
    </li>
  );
}

export function Comments({ videoId, videoOwnerId }) {
  const { user } = useAuth();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [list, setList] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [text, setText] = useState("");
  const [posting, setPosting] = useState(false);

  const load = async (p) => {
    setLoading(true);
    setError(null);
    try {
      const r = await api.comments.list(videoId, p, 10);
      setList((prev) => (p === 1 ? r.docs : [...prev, ...r.docs]));
      setMeta(r);
      setPage(p);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setList([]);
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId]);

  const post = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setPosting(true);
    try {
      const c = await api.comments.add(videoId, text.trim());
      setList((l) => [c, ...l]);
      setMeta((m) => (m ? { ...m, totalDocs: m.totalDocs + 1 } : m));
      setText("");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setPosting(false);
    }
  };

  const me = user?._id;
  return (
    <section className="comments" aria-labelledby="comments-title">
      <h2 id="comments-title" className="section-title">
        {meta ? `${meta.totalDocs} ${meta.totalDocs === 1 ? "comment" : "comments"}` : "Comments"}
      </h2>

      {user ? (
        <form className="comment-form" onSubmit={post}>
          <Avatar user={user} size={34} />
          <label htmlFor="new-comment" className="sr-only">Add a comment</label>
          <textarea id="new-comment" rows={2} placeholder="Say something about this video" value={text} onChange={(e) => setText(e.target.value)} />
          <button className="btn btn-primary btn-sm" disabled={posting || !text.trim()}>Comment</button>
        </form>
      ) : (
        <p className="muted"><Link to="/login">Sign in</Link> to join the conversation.</p>
      )}

      {error && <ErrorBox error={error} onRetry={() => load(1)} />}
      <ul className="comment-list">
        {list.map((c) => {
          const mine = me && String(c.owner?._id) === String(me);
          const ownsVideo = me && String(videoOwnerId) === String(me);
          return (
            <Comment
              key={c._id}
              c={c}
              isMine={mine}
              canDelete={mine || ownsVideo}
              onChange={(nc) => setList((l) => l.map((x) => (x._id === nc._id ? nc : x)))}
              onRemove={(id) => {
                setList((l) => l.filter((x) => x._id !== id));
                setMeta((m) => (m ? { ...m, totalDocs: m.totalDocs - 1 } : m));
              }}
            />
          );
        })}
      </ul>
      {loading && <Loading />}
      {!loading && meta?.hasNextPage && (
        <button className="btn btn-secondary" onClick={() => load(page + 1)}>Show more comments</button>
      )}
      {!loading && meta && list.length === 0 && <p className="muted">No comments yet. Start it off.</p>}
    </section>
  );
}
