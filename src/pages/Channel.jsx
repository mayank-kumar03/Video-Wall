import { useState } from "react";
import { api } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { useAsync, useTitle } from "../lib/useAsync.js";
import { Link } from "../lib/router.jsx";
import { longDate, plural } from "../lib/format.js";
import { Avatar, Empty, ErrorBox, Loading, SkeletonGrid, Tabs } from "../components/ui.jsx";
import { VideoGrid } from "../components/VideoCard.jsx";
import { Posts } from "../components/Posts.jsx";
import { FollowButton } from "./Watch.jsx";
import { CollectionGrid } from "./Library.jsx";

function ChannelVideos({ userId }) {
  const { data, loading, error, reload } = useAsync(
    () => api.videos.list({ userId, limit: 50, sortBy: "createdAt", sortType: "desc" }),
    [userId]
  );
  if (loading) return <SkeletonGrid count={4} />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data.docs.length) return <Empty title="No videos yet">Videos this channel uploads will appear here.</Empty>;
  return <VideoGrid videos={data.docs} showChannel={false} />;
}

function PeopleList({ load, deps, pick, emptyTitle }) {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(load, deps);
  if (!user) {
    return <Empty title="Sign in to see this list" action={<Link className="btn btn-primary" to="/login">Sign in</Link>} />;
  }
  if (loading) return <Loading />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data.length) return <Empty title={emptyTitle} />;
  return (
    <ul className="people">
      {data.map((row) => {
        const p = pick(row);
        return (
          <li key={p._id} className="person">
            <Link to={`/channel/${p.username}`}><Avatar user={p} size={48} /></Link>
            <div className="person-text">
              <Link to={`/channel/${p.username}`} className="strong">{p.fullName}</Link>
              <span className="muted small">@{p.username}, {plural(p.subscribersCount || 0, "follower")}</span>
              {p.latestVideo && (
                <Link to={`/watch/${p.latestVideo._id}`} className="small">Latest: {p.latestVideo.title}</Link>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function Channel({ username }) {
  const { user } = useAuth();
  const { data: ch, loading, error, reload, setData } = useAsync(() => api.auth.channel(username), [username]);
  const [tab, setTab] = useState("videos");
  useTitle(ch?.fullName || "Channel");

  if (loading) return <div className="page"><Loading /></div>;
  if (error) return <div className="page narrow"><ErrorBox error={error} onRetry={reload} /></div>;

  const isMe = user && String(user._id) === String(ch._id);

  return (
    <div className="channel">
      <div className="channel-cover" style={ch.coverImage ? { backgroundImage: `url(${ch.coverImage})` } : undefined} />
      <div className="page channel-page">
        <div className="channel-head">
          <Avatar user={ch} size={112} />
          <div className="channel-id">
            <h1>{ch.fullName}</h1>
            <p className="muted">@{ch.username}, on videowall since {longDate(ch.createdAt)}</p>
            <p className="channel-counts">
              <span>{plural(ch.subscribersCount, "follower")}</span>
              <span>{ch.channelsSubscribedToCount} following</span>
              <span>{plural(ch.videosCount || 0, "video")}</span>
            </p>
          </div>
          <div className="channel-cta">
            {isMe ? (
              <Link to="/settings" className="btn btn-secondary">Edit profile</Link>
            ) : (
              <FollowButton
                channelId={ch._id}
                isFollowing={ch.isSubscribed}
                onChange={(r) => setData((c) => ({ ...c, isSubscribed: r.isSubscribed, subscribersCount: r.subscribersCount }))}
              />
            )}
          </div>
        </div>

        <Tabs
          label="Channel sections"
          active={tab}
          onChange={setTab}
          tabs={[
            { id: "videos", label: "Videos" },
            { id: "posts", label: "Posts" },
            { id: "collections", label: "Collections" },
            { id: "followers", label: "Followers" },
            { id: "following", label: "Following" },
          ]}
        />

        <div className="tab-panel">
          {tab === "videos" && <ChannelVideos userId={ch._id} />}
          {tab === "posts" && <Posts userId={ch._id} />}
          {tab === "collections" && <CollectionGrid userId={ch._id} canCreate={isMe} />}
          {tab === "followers" && (
            <PeopleList
              load={() => api.follows.followers(ch._id)}
              deps={[ch._id, user?._id]}
              pick={(r) => r.subscriber}
              emptyTitle="No followers yet"
            />
          )}
          {tab === "following" && (
            <PeopleList
              load={() => api.follows.following(ch._id)}
              deps={[ch._id, user?._id]}
              pick={(r) => r.channel}
              emptyTitle="Not following anyone yet"
            />
          )}
        </div>
      </div>
    </div>
  );
}
