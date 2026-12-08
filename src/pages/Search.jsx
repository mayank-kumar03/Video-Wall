import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import { navigate, useSearchParams } from "../lib/router.jsx";
import { useAsync, useTitle } from "../lib/useAsync.js";
import { Empty, ErrorBox, SkeletonGrid, Spinner, Tabs } from "../components/ui.jsx";
import { VideoGrid } from "../components/VideoCard.jsx";
import { SearchIcon } from "../components/Icons.jsx";

function LocalResults({ q }) {
  const { data, loading, error, reload } = useAsync(() => api.videos.list({ query: q, limit: 24 }), [q]);
  if (loading) return <SkeletonGrid count={8} />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!data.docs.length) {
    return (
      <Empty title={`No uploads match “${q}”`} icon={<SearchIcon size={28} />}
        action={<button className="btn btn-secondary" onClick={() => navigate(`/search?q=${encodeURIComponent(q)}&in=youtube`, { replace: true })}>Search YouTube instead</button>}>
        Check the spelling or try fewer words.
      </Empty>
    );
  }
  return <VideoGrid videos={data.docs} />;
}

function YouTubeResults({ q }) {
  const [items, setItems] = useState([]);
  const [next, setNext] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async (token) => {
    setLoading(true);
    setError(null);
    try {
      const r = await api.youtube.search(q, token);
      setItems((prev) => (token ? [...prev, ...r.items] : r.items));
      setNext(r.nextPageToken);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setItems([]);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  if (error && !items.length) return <ErrorBox error={error} onRetry={error.status === 503 ? undefined : () => load()} />;
  if (loading && !items.length) return <SkeletonGrid count={8} />;
  if (!items.length) return <Empty title={`YouTube has nothing for “${q}”`}>Try different words.</Empty>;
  return (
    <>
      <VideoGrid videos={items} />
      {loading && <Spinner />}
      {!loading && next && (
        <div className="center">
          <button className="btn btn-secondary" onClick={() => load(next)}>Show more results</button>
        </div>
      )}
    </>
  );
}

export default function Search() {
  const params = useSearchParams();
  const q = (params.get("q") || "").trim();
  const where = params.get("in") === "youtube" ? "youtube" : "local";
  useTitle(q ? `Search: ${q}` : "Search");

  if (!q) {
    return (
      <div className="page narrow">
        <Empty title="Search for videos" icon={<SearchIcon size={28} />}>Type in the search box at the top to find videos on videowall and YouTube.</Empty>
      </div>
    );
  }

  return (
    <div className="page">
      <h1 className="page-title">Results for “{q}”</h1>
      <Tabs
        label="Where to search"
        active={where}
        onChange={(id) => navigate(`/search?q=${encodeURIComponent(q)}${id === "youtube" ? "&in=youtube" : ""}`, { replace: true })}
        tabs={[
          { id: "local", label: "On videowall" },
          { id: "youtube", label: "On YouTube" },
        ]}
      />
      <div className="tab-panel">{where === "local" ? <LocalResults q={q} /> : <YouTubeResults q={q} />}</div>
    </div>
  );
}
