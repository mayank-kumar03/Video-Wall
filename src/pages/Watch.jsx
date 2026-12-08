import { useState } from "react";
import { api } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { useToast } from "../lib/toast.jsx";
import { useAsync, useTitle } from "../lib/useAsync.js";
import { Link } from "../lib/router.jsx";
import { compact, longDate, plural } from "../lib/format.js";
import { Avatar, ErrorBox, LikeIcon, Loading, SkeletonRows } from "../components/ui.jsx";
import { BookmarkIcon, ShareIcon } from "../components/Icons.jsx";
import { VideoRow } from "../components/VideoCard.jsx";
import { Comments } from "../components/Comments.jsx";
import { SaveToCollection } from "../components/SaveToCollection.jsx";

export function FollowButton({ channelId, isFollowing, onChange, size = "" }) {
  const { user } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  if (user && String(user._id) === String(channelId)) return null;

  const toggle = async () => {
    if (!user) return toast("Sign in to follow channels", "error");
    setBusy(true);
    try {
      const r = await api.follows.toggle(channelId);
      onChange?.(r);
      toast(r.isSubscribed ? "Following" : "Unfollowed");
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <button className={`btn ${isFollowing ? "btn-secondary" : "btn-primary"} ${size}`} onClick={toggle} disabled={busy} aria-pressed={!!isFollowing}>
      {isFollowing ? "Following" : "Follow"}
    </button>
  );
}

export default function Watch({ id }) {
  const { user } = useAuth();
  const toast = useToast();
  const { data: video, loading, error, reload, setData } = useAsync(() => api.videos.get(id), [id]);
  const next = useAsync(() => api.videos.list({ limit: 7, sortBy: "createdAt", sortType: "desc" }), [id]);
  const yt = useAsync(() => api.youtube.random(6).catch(() => []), [id]);
  const [saving, setSaving] = useState(false);
  const [moreText, setMoreText] = useState(false);
  useTitle(video?.title || "Watch");

  if (loading) return <div className="page"><Loading /></div>;
  if (error) return <div className="page narrow"><ErrorBox error={error} onRetry={reload} /></div>;

  const owner = video.owner || {};
  const isOwner = user && String(user._id) === String(owner._id);

  const like = async () => {
    if (!user) return toast("Sign in to like videos", "error");
    try {
      const r = await api.likes.video(video._id);
      setData((v) => ({ ...v, isLiked: r.isLiked, likesCount: r.likesCount }));
    } catch (e) {
      toast(e.message, "error");
    }
  };

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast("Link copied");
    } catch {
      toast("Couldn't copy. Copy the address bar instead.", "error");
    }
  };

  const upNext = (next.data?.docs || []).filter((v) => v._id !== video._id).slice(0, 8);

  return (
    <div className="page watch">
      <div className="watch-main">
        <div className="player">
          <video key={video._id} src={video.videoFile} poster={video.thumbnail} controls playsInline preload="metadata" />
        </div>

        <h1 className="watch-title">{video.title}</h1>
        {!video.isPublished && <p className="pill">Only you can see this video. Show it from Studio.</p>}

        <div className="watch-bar">
          <div className="channel-chip">
            <Link to={`/channel/${owner.username}`}><Avatar user={owner} size={44} /></Link>
            <div>
              <Link to={`/channel/${owner.username}`} className="strong">{owner.fullName}</Link>
              <span className="muted small">{plural(owner.subscribersCount || 0, "follower")}</span>
            </div>
            {isOwner ? (
              <Link to="/studio" className="btn btn-secondary btn-sm">Manage in Studio</Link>
            ) : (
              <FollowButton
                size="btn-sm"
                channelId={owner._id}
                isFollowing={owner.isSubscribed}
                onChange={(r) => setData((v) => ({ ...v, owner: { ...v.owner, isSubscribed: r.isSubscribed, subscribersCount: r.subscribersCount } }))}
              />
            )}
          </div>
          <div className="watch-actions">
            <button className={`btn btn-secondary btn-sm ${video.isLiked ? "is-on" : ""}`} onClick={like} aria-pressed={!!video.isLiked}>
              <LikeIcon filled={video.isLiked} /> {compact(video.likesCount)}
              <span className="sr-only">{video.isLiked ? "Unlike" : "Like"}</span>
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => (user ? setSaving(true) : toast("Sign in to save videos", "error"))}>
              <BookmarkIcon size={18} /> Save
            </button>
            <button className="btn btn-secondary btn-sm" onClick={share}><ShareIcon size={18} /> Share</button>
          </div>
        </div>

        <div className={`description ${moreText ? "is-open" : ""}`}>
          <p className="description-stats">{plural(video.views, "view")}, uploaded {longDate(video.createdAt)}</p>
          <p className="description-text">{video.description}</p>
          {video.description?.length > 220 && (
            <button className="text-btn" onClick={() => setMoreText((m) => !m)} aria-expanded={moreText}>
              {moreText ? "Show less" : "Show more"}
            </button>
          )}
        </div>

        <Comments videoId={video._id} videoOwnerId={owner._id} />
      </div>

      <aside className="watch-side" aria-labelledby="next-title">
        <h2 id="next-title" className="section-title">More on videowall</h2>
        {next.loading && <SkeletonRows count={4} />}
        <div className="stack">
          {upNext.map((v) => <VideoRow key={v._id} video={v} />)}
        </div>
        {yt.data?.length > 0 && (
          <>
            <h2 className="section-title">From YouTube</h2>
            <div className="stack">
              {yt.data.map((v) => <VideoRow key={v.id} video={v} />)}
            </div>
          </>
        )}
      </aside>

      {saving && <SaveToCollection videoId={video._id} onClose={() => setSaving(false)} />}
    </div>
  );
}
