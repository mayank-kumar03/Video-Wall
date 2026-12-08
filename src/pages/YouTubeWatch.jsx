import { useState } from "react";
import { api } from "../lib/api.js";
import { useAsync, useTitle } from "../lib/useAsync.js";
import { useToast } from "../lib/toast.jsx";
import { compact, longDate, plural } from "../lib/format.js";
import { ErrorBox, SkeletonRows, Spinner } from "../components/ui.jsx";
import { VideoRow } from "../components/VideoCard.jsx";
import { ExternalIcon, HeartIcon, ShareIcon } from "../components/Icons.jsx";

export default function YouTubeWatch({ id }) {
  const toast = useToast();
  const { data: v, loading, error, reload } = useAsync(() => api.youtube.get(id), [id]);
  const more = useAsync(() => api.youtube.random(10), [id]);
  const [open, setOpen] = useState(false);
  useTitle(v?.title || "Watch");

  if (loading) return <div className="page"><Spinner /></div>;
  if (error) return <div className="page narrow"><ErrorBox error={error} onRetry={reload} /></div>;

  const share = async () => {
    try {
      await navigator.clipboard.writeText(`https://www.youtube.com/watch?v=${v.id}`);
      toast("YouTube link copied");
    } catch {
      toast("Couldn't copy the link", "error");
    }
  };

  const others = (more.data || []).filter((x) => x.id !== v.id).slice(0, 8);

  return (
    <div className="page watch">
      <div className="watch-main">
        <div className="player">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${v.id}?rel=0&modestbranding=1`}
            title={v.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>

        <h1 className="watch-title">{v.title}</h1>

        <div className="watch-bar">
          <div className="channel-chip">
            <div>
              <a className="strong" href={`https://www.youtube.com/channel/${v.channelId}`} target="_blank" rel="noreferrer">
                {v.channelTitle}
              </a>
              <span className="muted small">On YouTube</span>
            </div>
          </div>
          <div className="watch-actions">
            <span className="stat-pill"><HeartIcon size={18} /> {compact(v.likes)}</span>
            <button className="btn btn-secondary btn-sm" onClick={share}><ShareIcon size={18} /> Share</button>
            <a className="btn btn-secondary btn-sm" href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noreferrer">
              <ExternalIcon size={18} /> Open on YouTube
            </a>
          </div>
        </div>

        <div className={`description ${open ? "is-open" : ""}`}>
          <p className="description-stats">
            {plural(v.views, "view")}, published {longDate(v.publishedAt)}
          </p>
          <p className="description-text">{v.description || "No description."}</p>
          {v.description?.length > 240 && (
            <button className="text-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
              {open ? "Show less" : "Show more"}
            </button>
          )}
        </div>
        <p className="muted small note">Likes, comments and saving to collections work on videos uploaded to videowall.</p>
      </div>

      <aside className="watch-side" aria-labelledby="yt-more">
        <h2 id="yt-more" className="section-title">More to discover</h2>
        {more.loading && <SkeletonRows count={6} />}
        <div className="stack">{others.map((x) => <VideoRow key={x.id} video={x} />)}</div>
      </aside>
    </div>
  );
}
