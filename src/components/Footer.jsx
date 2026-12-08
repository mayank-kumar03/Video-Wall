import { useEffect, useState } from "react";
import { api } from "../lib/api.js";

export function Footer() {
  const [status, setStatus] = useState("checking");

  useEffect(() => {
    api
      .health()
      .then((d) => setStatus(d?.database === "connected" ? "online" : "degraded"))
      .catch(() => setStatus("offline"));
  }, []);

  const text = {
    checking: "Checking connection",
    online: "Connected",
    degraded: "Server is up, database isn't connected",
    offline: "Can't reach the server",
  }[status];

  return (
    <footer className="footer">
      <span>videowall. YouTube videos are shown with the YouTube player and belong to their creators.</span>
      <span className={`status status-${status}`}>
        <i aria-hidden="true" />
        {text}
      </span>
    </footer>
  );
}
