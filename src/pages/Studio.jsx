import { useState } from "react";
import { api } from "../lib/api.js";
import { useAsync, useTitle } from "../lib/useAsync.js";
import { useToast } from "../lib/toast.jsx";
import { Link } from "../lib/router.jsx";
import { compact, duration, longDate } from "../lib/format.js";
import { Empty, ErrorBox, Field, Loading, Modal, RequireAuth } from "../components/ui.jsx";
import { FilePick } from "../components/FilePick.jsx";

function EditVideo({ video, onClose, onSaved }) {
  const toast = useToast();
  const [title, setTitle] = useState(video.title);
  const [description, setDescription] = useState(video.description);
  const [thumb, setThumb] = useState(null);
  const [progress, setProgress] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    const f = new FormData();
    f.append("title", title.trim());
    f.append("description", description.trim());
    if (thumb) f.append("thumbnail", thumb);
    setProgress(0);
    try {
      const v = await api.videos.update(video._id, f, setProgress);
      onSaved(v);
      toast("Video updated");
      onClose();
    } catch (err) {
      toast(err.message, "error");
      setProgress(null);
    }
  };

  return (
    <Modal title="Edit video" onClose={onClose} wide>
      <form className="edit-grid" onSubmit={submit}>
        <div className="stack">
          <Field label="Title" id="ev-title"><input id="ev-title" required value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
          <Field label="Description" id="ev-desc"><textarea id="ev-desc" rows={6} required value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
        </div>
        <div className="stack">
          <span className="field-label">Thumbnail</span>
          {!thumb && <img src={video.thumbnail} alt="Current thumbnail" className="current-thumb" />}
          <FilePick id="ev-thumb" label="Replace thumbnail" accept="image/*" file={thumb} onFile={setThumb} />
          {progress !== null && <progress max="100" value={progress} aria-label="Saving" />}
          <button className="btn btn-primary" disabled={progress !== null}>Save changes</button>
        </div>
      </form>
    </Modal>
  );
}

function StudioInner() {
  useTitle("Studio");
  const toast = useToast();
  const stats = useAsync(() => api.studio.stats(), []);
  const vids = useAsync(() => api.studio.videos(), []);
  const [editing, setEditing] = useState(null);

  const toggle = async (v) => {
    try {
      const r = await api.videos.togglePublish(v._id);
      vids.setData((l) => l.map((x) => (x._id === v._id ? { ...x, isPublished: r.isPublished } : x)));
      stats.reload();
      toast(r.isPublished ? "Video is now public" : "Video is now hidden");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const del = async (v) => {
    if (!confirm(`Delete “${v.title}”? Its comments and likes go too. This can't be undone.`)) return;
    try {
      await api.videos.remove(v._id);
      vids.setData((l) => l.filter((x) => x._id !== v._id));
      stats.reload();
      toast("Video deleted");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const s = stats.data;
  const figures = s
    ? [
        ["Views", s.totalViews],
        ["Followers", s.totalSubscribers],
        ["Likes", s.totalLikes],
        ["Videos", s.totalVideos, `${s.publishedVideos} public`],
        ["Posts", s.totalTweets],
      ]
    : [];

  return (
    <div className="page">
      <div className="row between wrap gap">
        <h1 className="page-title">Studio</h1>
        <Link to="/upload" className="btn btn-primary">Upload a video</Link>
      </div>

      {stats.error && <ErrorBox error={stats.error} onRetry={stats.reload} />}
      {s && (
        <dl className="figures">
          {figures.map(([label, n, sub]) => (
            <div key={label} className="figure">
              <dt>{label}</dt>
              <dd>{compact(n)}</dd>
              {sub && <dd className="figure-sub">{sub}</dd>}
            </div>
          ))}
        </dl>
      )}

      <h2 className="section-title">Your videos</h2>
      {vids.loading && <Loading />}
      {vids.error && <ErrorBox error={vids.error} onRetry={vids.reload} />}
      {vids.data && vids.data.length === 0 && (
        <Empty title="You haven't uploaded anything" action={<Link to="/upload" className="btn btn-primary">Upload your first video</Link>} />
      )}
      {vids.data && vids.data.length > 0 && (
        <div className="table-wrap">
          <table className="studio-table">
            <thead>
              <tr>
                <th scope="col">Video</th>
                <th scope="col">Visibility</th>
                <th scope="col" className="num">Views</th>
                <th scope="col" className="num">Likes</th>
                <th scope="col" className="num">Comments</th>
                <th scope="col">Uploaded</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {vids.data.map((v) => (
                <tr key={v._id}>
                  <td>
                    <Link to={`/watch/${v._id}`} className="studio-video">
                      <img src={v.thumbnail} alt="" />
                      <span>
                        <strong>{v.title}</strong>
                        <span className="muted small">{duration(v.duration)}</span>
                      </span>
                    </Link>
                  </td>
                  <td>
                    <label className="switch">
                      <input type="checkbox" checked={v.isPublished} onChange={() => toggle(v)} aria-label={`Public: ${v.title}`} />
                      <span aria-hidden="true" />
                      <span className="small">{v.isPublished ? "Public" : "Hidden"}</span>
                    </label>
                  </td>
                  <td className="num">{compact(v.views)}</td>
                  <td className="num">{compact(v.likesCount)}</td>
                  <td className="num">{compact(v.commentsCount)}</td>
                  <td className="small">{longDate(v.createdAt)}</td>
                  <td>
                    <div className="row gap-sm end">
                      <button className="text-btn" onClick={() => setEditing(v)}>Edit</button>
                      <button className="text-btn danger" onClick={() => del(v)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {editing && (
        <EditVideo
          video={editing}
          onClose={() => setEditing(null)}
          onSaved={(nv) => vids.setData((l) => l.map((x) => (x._id === nv._id ? { ...x, ...nv } : x)))}
        />
      )}
    </div>
  );
}

export default function Studio() {
  return (
    <RequireAuth what="your Studio">
      <StudioInner />
    </RequireAuth>
  );
}
