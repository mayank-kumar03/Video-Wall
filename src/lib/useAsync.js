import { useCallback, useEffect, useRef, useState } from "react";

// Runs an async loader, tracks loading / error / data, and ignores
// responses that arrive after the inputs changed (no stale flashes).
export function useAsync(loader, deps = []) {
  const [state, setState] = useState({ loading: true, error: null, data: null });
  const runId = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(loader, deps);

  const reload = useCallback(() => {
    const id = ++runId.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    Promise.resolve()
      .then(run)
      .then((data) => id === runId.current && setState({ loading: false, error: null, data }))
      .catch((error) => id === runId.current && setState({ loading: false, error, data: null }));
  }, [run]);

  useEffect(() => {
    reload();
    return () => {
      runId.current++; // drop in-flight result on unmount / deps change
    };
  }, [reload]);

  const setData = useCallback(
    (updater) => setState((s) => ({ ...s, data: typeof updater === "function" ? updater(s.data) : updater })),
    []
  );

  return { ...state, reload, setData };
}

// sets the browser tab title for a page
export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | videowall` : "videowall";
  }, [title]);
}
