import { api } from "../lib/api.js";
import { navigate, useSearchParams } from "../lib/router.jsx";
import { useAsync, useTitle } from "../lib/useAsync.js";
import { Chips, Empty, SkeletonGrid } from "../components/ui.jsx";
import { VideoGrid } from "../components/VideoCard.jsx";
import { CompassIcon, ShuffleIcon } from "../components/Icons.jsx";

const ALL = { id: "all", label: "All" };

export default function Discover() {
  useTitle("Discover");
  const params = useSearchParams();
  const category = params.get("category") || "all";

  const cats = useAsync(() => api.youtube.categories(), []);
  const { data, loading, error, reload } = useAsync(
    () => api.youtube.random(24, category === "all" ? undefined : category),
    [category]
  );

  const chips = [ALL, ...(cats.data || []).map((c) => ({ id: c.id, label: c.name }))];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Discover</h1>
          <p className="muted">A random mix of popular videos from YouTube. Shuffle for a new set.</p>
        </div>
        <button className="btn btn-primary" onClick={reload} disabled={loading}>
          <ShuffleIcon size={18} /> Shuffle
        </button>
      </div>

      {!cats.error && (
        <Chips
          label="Filter by category"
          items={chips}
          active={category}
          onChange={(id) => navigate(id === "all" ? "/discover" : `/discover?category=${id}`, { replace: true })}
        />
      )}

      <div className="spaced">
        {loading && <SkeletonGrid count={12} />}
        {error && (
          <Empty title="YouTube videos aren't available right now" icon={<CompassIcon size={28} />}
            action={error.status !== 503 && <button className="btn btn-secondary" onClick={reload}>Try again</button>}>
            {error.message}
          </Empty>
        )}
        {data && data.length === 0 && (
          <Empty title="Nothing in this category right now">Try another category, or pick All.</Empty>
        )}
        {data && data.length > 0 && <VideoGrid videos={data} />}
      </div>
    </div>
  );
}
