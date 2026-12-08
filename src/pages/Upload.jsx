import { useState } from "react";
import { api } from "../lib/api.js";
import { useToast } from "../lib/toast.jsx";
import { navigate } from "../lib/router.jsx";
import { useTitle } from "../lib/useAsync.js";
import { ErrorBox, Field, RequireAuth } from "../components/ui.jsx";
import { FilePick } from "../components/FilePick.jsx";

const MAX_MB = 100;

function UploadInner() {
  useTitle("Upload");
  const toast = useToast();
  const [video, setVideo] = useState(null);
  const [thumb, setThumb] = useState(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState(null);

  const tooBig = video && video.size > MAX_MB * 1024 * 1024;
  const ready = video && thumb && title.trim() && description.trim() && !tooBig;

  const submit = async (e) => {
    e.preventDefault();
    if (!ready) return;
    setError(null);
    setProgress(0);
    const f = new FormData();
    f.append("title", title.trim());
    f.append("description", description.trim());
    f.append("videoFile", video);
    f.append("thumbnail", thumb);
    try {
      const v = await api.videos.publish(f, setProgress);
      toast("Video published");
      navigate(`/watch/${v._id}`);
    } catch (err) {
      setError(err);
      setProgress(null);
    }
  };

  const sending = progress !== null;
  const stage = !sending ? null : progress < 100 ? `Sending ${progress}%` : "Processing on the server, this can take a minute";

  return (
    <div className="page narrow-wide">
      <h1 className="page-title">Upload a video</h1>
      <form className="upload" onSubmit={submit}>
        <div className="upload-media">
          <FilePick
            id="video-file"
            kind="video"
            tall
            label="Choose a video"
            help={`MP4, MOV or WebM, up to ${MAX_MB} MB`}
            accept="video/*"
            file={video}
            onFile={setVideo}
          />
          {tooBig && <p className="field-error">This file is over {MAX_MB} MB. Pick a smaller one.</p>}
          <FilePick id="thumb-file" label="Choose a thumbnail" help="JPG or PNG, 16:9 looks best" accept="image/*" file={thumb} onFile={setThumb} />
        </div>
        <div className="stack">
          <Field label="Title" id="up-title">
            <input id="up-title" maxLength={100} required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What is this video called?" />
          </Field>
          <Field label="Description" id="up-desc">
            <textarea id="up-desc" rows={7} required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Tell viewers what they'll see" />
          </Field>
          {error && <ErrorBox error={error} />}
          {sending && (
            <div className="progress" aria-live="polite">
              <progress max="100" value={progress} aria-label="Upload progress" />
              <span className="small muted">{stage}</span>
            </div>
          )}
          <button className="btn btn-primary btn-lg" disabled={!ready || sending}>
            {sending ? "Publishing" : "Publish video"}
          </button>
          {!ready && !sending && <p className="small muted">Add a video, a thumbnail, a title and a description to publish.</p>}
        </div>
      </form>
    </div>
  );
}

export default function Upload() {
  return (
    <RequireAuth what="the upload page">
      <UploadInner />
    </RequireAuth>
  );
}
