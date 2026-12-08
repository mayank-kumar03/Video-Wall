import { api } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { useAsync, useTitle } from "../lib/useAsync.js";
import { Link } from "../lib/router.jsx";
import { Empty, ErrorBox, Section, SkeletonGrid } from "../components/ui.jsx";
import { VideoGrid } from "../components/VideoCard.jsx";
import { ChevronRight, ShuffleIcon, UploadIcon } from "../components/Icons.jsx";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

function SeeAll({ to, children = "See all" }) {
  return (
    <Link to={to} className="see-all">
      {children} <ChevronRight size={16} />
    </Link>
  );
}

function ContinueWatching() {
  const { data, loading } = useAsync(() => api.auth.history(), []);
  if (loading || !data?.length) return null; // section only appears when there is something to resume
  return (
    <Section title="Continue watching" action={<SeeAll to="/library?tab=history" />}>
      <VideoGrid videos={data.slice(0, 4)} />
    </Section>
  );
}

function Latest() {
  const { data, loading, error, reload } = useAsync(
    () => api.videos.list({ limit: 8, sortBy: "createdAt", sortType: "desc" }),
    []
  );
  return (
    <Section title="Latest on videowall" action={<SeeAll to="/videos" />}>
      {loading && <SkeletonGrid count={4} />}
      {error && <ErrorBox error={error} onRetry={reload} />}
      {data && data.docs.length === 0 && (
        <Empty
          title="No uploads yet"
          icon={<UploadIcon size={28} />}
          action={<Link className="btn btn-primary" to="/upload">Upload a video</Link>}
        >
          Videos people upload here will show up first.
        </Empty>
      )}
      {data && data.docs.length > 0 && <VideoGrid videos={data.docs} />}
    </Section>
  );
}

function FromYouTube() {
  const { data, loading, error, reload } = useAsync(() => api.youtube.random(8), []);
  return (
    <Section
      title="Discover on YouTube"
      action={
        <div className="row gap-sm">
          <button className="btn btn-ghost btn-sm" onClick={reload} disabled={loading}>
            <ShuffleIcon size={18} /> Shuffle
          </button>
          <SeeAll to="/discover">More</SeeAll>
        </div>
      }
    >
      {loading && <SkeletonGrid count={8} />}
      {error && (
        <div className="notice notice-info">
          <p>{error.status === 503 ? error.message : `YouTube videos couldn't load. ${error.message}`}</p>
          {error.status !== 503 && <button className="btn btn-secondary btn-sm" onClick={reload}>Try again</button>}
        </div>
      )}
      {data && <VideoGrid videos={data} />}
    </Section>
  );
}

export default function Home() {
  useTitle("Home");
  const { user, ready } = useAuth();

  return (
    <div className="page">
      <div className="intro">
        {user ? (
          <>
            <h1 className="intro-title">{greeting()}, {user.fullName.split(" ")[0]}</h1>
            <p className="muted">Pick up where you left off, or find something new.</p>
          </>
        ) : (
          <>
            <h1 className="intro-title">Watch, upload and collect videos</h1>
            <p className="muted">Browse uploads from the community and popular videos from YouTube in one place.</p>
            {ready && (
              <div className="row gap-sm intro-actions">
                <Link to="/register" className="btn btn-primary">Create a free account</Link>
                <Link to="/login" className="btn btn-ghost">Sign in</Link>
              </div>
            )}
          </>
        )}
      </div>

      {user && <ContinueWatching />}
      <Latest />
      <FromYouTube />
    </div>
  );
}
