import { useEffect, useState } from "react";

// file input with drag & drop and preview
export function FilePick({ id, label, accept, file, onFile, kind = "image", help, tall }) {
  const [url, setUrl] = useState(null);
  const [over, setOver] = useState(false);

  useEffect(() => {
    if (!file) return setUrl(null);
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);

  const onDrop = (e) => {
    e.preventDefault();
    setOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) onFile(f);
  };

  return (
    <div
      className={`filepick ${over ? "is-over" : ""} ${tall ? "filepick-tall" : ""}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
    >
      <input id={id} type="file" accept={accept} className="sr-only" onChange={(e) => onFile(e.target.files?.[0] || null)} />
      {url && kind === "image" && <img src={url} alt="" className="filepick-preview" />}
      {url && kind === "video" && <video src={url} className="filepick-preview" muted controls />}
      <label htmlFor={id} className="filepick-label">
        <strong>{file ? file.name : label}</strong>
        <span>{file ? `${(file.size / 1024 / 1024).toFixed(1)} MB, click to change` : help || "Drop a file here or click to choose"}</span>
      </label>
    </div>
  );
}
