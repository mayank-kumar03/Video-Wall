import { useEffect, useState } from "react";
import { api } from "../lib/api.js";
import { navigate, useSearchParams, Link } from "../lib/router.jsx";
import { useTitle } from "../lib/useAsync.js";
import { Chips, Empty, ErrorBox, SkeletonGrid, Spinner } from "../components/ui.jsx";
import { VideoGrid } from "../components/VideoCard.jsx";

const SORTS = [
  { id: "new", label: "Newest", sortBy: "createdAt", sortType: "desc" },
  { id: "views", label: "Most viewed", sortBy: "views", sortType: "desc" },
  { id: "short", label: "Shortest", sortBy: "duration", sortType: "asc" },
  { id: "old", label: "Oldest", sortBy: "createdAt", sortType: "asc" },
];

// every upload on videowall, sortable, with "load more"
export default function Browse() {
  useTitle("All uploads");
  const params = useSearchParams();
  const sort = SORTS.find((s) => s.id === params.get("sort")) || SORTS[0];

  const [videos, setVideos] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async (page) => {
    setLoading(true);
    setError(null);
    try {
      const r = await api.videos.list({ page, limit: 16, sortBy: sort.sortBy, sortType: sort.sortType });
      setVideos((prev) => (page === 1 ? r.docs : [...prev, ...r.docs]));
      setMeta(r);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setVideos([]);
    load(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sort.id]);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">All uploads</h1>
          {meta && <p className="muted">{meta.totalDocs} {meta.totalDocs === 1 ? "video" : "videos"} from the community</p>}
        </div>
        <Chips label="Sort videos" items={SORTS} active={sort.id} onChange={(id) => navigate(id === "new" ? "/videos" : `/videos?sort=${id}`, { replace: true })} />
      </div>

      {error && <ErrorBox error={error} onRetry={() => load(1)} />}
      {loading && videos.length === 0 && <SkeletonGrid count={8} />}
      {!loading && !error && videos.length === 0 && (
        <Empty title="No uploads yet" action={<Link className="btn btn-primary" to="/upload">Upload the first video</Link>} />
      )}
      {videos.length > 0 && <VideoGrid videos={videos} />}

      {loading && videos.length > 0 && <Spinner />}
      {!loading && meta?.hasNextPage && (
        <div className="center">
          <button className="btn btn-secondary" onClick={() => load(meta.nextPage)}>Show more videos</button>
        </div>
      )}
    </div>
  );
}
