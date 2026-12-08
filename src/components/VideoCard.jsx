import { Link } from "../lib/router.jsx";
import { ago, compact, duration } from "../lib/format.js";
import { Avatar } from "./ui.jsx";

// One card for both kinds of video:
//   our uploads   -> { _id, title, thumbnail, duration, views, createdAt, owner }
//   YouTube items -> { id, source: "youtube", title, thumbnail, duration, views, publishedAt, channelTitle }
export const toCard = (v) =>
  v.source === "youtube"
    ? {
        key: `yt-${v.id}`,
        href: `/yt/${v.id}`,
        title: v.title,
        thumbnail: v.thumbnail,
        duration: v.duration,
        views: v.views,
        date: v.publishedAt,
        channel: v.channelTitle,
        channelHref: null,
        owner: null,
        youtube: true,
        hidden: false,
      }
    : {
        key: v._id,
        href: `/watch/${v._id}`,
        title: v.title,
        thumbnail: v.thumbnail,
        duration: v.duration,
        views: v.views,
        date: v.createdAt,
        channel: v.owner?.fullName,
        channelHref: v.owner ? `/channel/${v.owner.username}` : null,
        owner: v.owner,
        youtube: false,
        hidden: v.isPublished === false,
      };

function Thumb({ c, className }) {
  return (
    <Link to={c.href} className={className} tabIndex={-1} aria-hidden="true">
      <img src={c.thumbnail} alt="" loading="lazy" />
      {c.duration > 0 && <span className="badge-time">{duration(c.duration)}</span>}
      {c.youtube && <span className="badge-source">YouTube</span>}
      {c.hidden && <span className="badge-hidden">Hidden</span>}
    </Link>
  );
}

export function VideoCard({ video, showChannel = true }) {
  if (!video) return null;
  const c = toCard(video);
  return (
    <article className="card">
      <Thumb c={c} className="card-thumb" />
      <div className="card-body">
        {showChannel && c.owner && (
          <Link to={c.channelHref} className="card-avatar" tabIndex={-1} aria-hidden="true">
            <Avatar user={c.owner} size={32} />
          </Link>
        )}
        <div className="card-text">
          <h3 className="card-title">
            <Link to={c.href}>{c.title}</Link>
          </h3>
          {showChannel && c.channel && (
            <p className="card-channel">
              {c.channelHref ? <Link to={c.channelHref}>{c.channel}</Link> : c.channel}
            </p>
          )}
          <p className="card-meta">
            {compact(c.views)} views, {ago(c.date)}
          </p>
        </div>
      </div>
    </article>
  );
}

export function VideoGrid({ videos, showChannel = true, cols }) {
  return (
    <div className="card-grid" style={cols ? { "--cols": cols } : undefined}>
      {videos.map((v) => (
        <VideoCard key={v._id || `yt-${v.id}`} video={v} showChannel={showChannel} />
      ))}
    </div>
  );
}

// horizontal list item: sidebars, history, collections
export function VideoRow({ video, children }) {
  if (!video) return null;
  const c = toCard(video);
  return (
    <article className="vrow">
      <Thumb c={c} className="vrow-thumb" />
      <div className="vrow-text">
        <h3 className="vrow-title">
          <Link to={c.href}>{c.title}</Link>
        </h3>
        {c.channel && <p className="vrow-channel">{c.channelHref ? <Link to={c.channelHref}>{c.channel}</Link> : c.channel}</p>}
        <p className="vrow-meta">
          {compact(c.views)} views, {ago(c.date)}
        </p>
      </div>
      {children && <div className="vrow-actions">{children}</div>}
    </article>
  );
}

// kept for older imports
export const VideoTile = VideoCard;
