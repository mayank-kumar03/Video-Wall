# 🎬 Video Wall: Frontend

> React + Vite frontend for **Video Wall**, a full-stack YouTube-style video platform. Community uploads and real YouTube videos share one clean interface, with follows, likes, comments, posts, collections and a creator studio.

[![Live App](https://img.shields.io/badge/Live%20App-mk--video--wall.netlify.app-00C7B7?logo=netlify&logoColor=white)](https://mk-video-wall.netlify.app)
[![Backend Repo](https://img.shields.io/badge/Backend%20Repo-My--Youtube-181717?logo=github)](https://github.com/mayank-kumar03/My-Youtube)
[![Live API](https://img.shields.io/badge/API-videos--wall.onrender.com-46E3B7?logo=render&logoColor=white)](https://videos-wall.onrender.com/api/v1/healthcheck)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Dependencies](https://img.shields.io/badge/runtime%20deps-2-brightgreen)

| | Link |
|---|---|
| 🌐 Live app | https://mk-video-wall.netlify.app |
| ⚙️ Live API | https://videos-wall.onrender.com/api/v1 |
| 💻 Frontend repo (this one) | https://github.com/mayank-kumar03/Video-Wall |
| 🛠️ Backend repo | https://github.com/mayank-kumar03/My-Youtube |

<!-- Tip: add screenshots here, e.g. ![Home](docs/home.png) ![Watch](docs/watch.png) ![Studio](docs/studio.png) -->

---

## 📌 Table of contents

- [How the two repos connect](#-how-the-two-repos-connect)
- [Features](#-features)
- [Tech stack & design decisions](#-tech-stack--design-decisions)
- [Pages](#-pages)
- [How the frontend talks to the API](#-how-the-frontend-talks-to-the-api)
- [Endpoint → screen map](#-endpoint--screen-map)
- [Run locally](#-run-locally)
- [Deployment (Netlify)](#-deployment-netlify)
- [Troubleshooting](#-troubleshooting)
- [Project structure](#-project-structure)

---

## 🔗 How the two repos connect

Video Wall is split into **two repositories** that are deployed independently:

| Repo | Role | Hosted on |
|---|---|---|
| [`Video-Wall`](https://github.com/mayank-kumar03/Video-Wall) (this repo) | React SPA, all UI and client-side routing | **Netlify** |
| [`My-Youtube`](https://github.com/mayank-kumar03/My-Youtube) | Express REST API, MongoDB, Cloudinary uploads, JWT auth, YouTube proxy | **Render** |

```mermaid
flowchart LR
    U[👤 Browser] -->|HTML/JS/CSS| N[Netlify<br/>this repo]
    U -->|fetch VITE_API_URL/*<br/>Bearer token + cookies| R[Render<br/>My-Youtube API]
    R --> M[(MongoDB Atlas)]
    R --> C[(Cloudinary<br/>videos & images)]
    R --> Y[(YouTube Data API)]
    U -.->|official embed player| Y
```

What ties them together:

| Setting | Where | Value |
|---|---|---|
| `VITE_API_URL` | Netlify → Environment variables | `https://videos-wall.onrender.com/api/v1` (**must** end in `/api/v1`) |
| CORS allow-list | Backend `app.js` / `CORS_ORIGIN` on Render | must include this site's URL, e.g. `https://mk-video-wall.netlify.app` |
| `YOUTUBE_API_KEY` | **Backend only** (Render) | Never put it in this repo: anything in a frontend bundle is public |

---

## ✨ Features

- **Home:** continue watching, latest uploads and a shuffleable "Discover on YouTube" row.
- **The wall:** every community upload with sorting and paging.
- **Discover:** random popular YouTube videos filtered by category.
- **Search:** tabs for results on Video Wall and on YouTube.
- **Watch page:** like, save to a collection, share, follow the channel, threaded comments and a "More on the wall" sidebar.
- **YouTube watch page:** the official embedded player with views, likes and duration.
- **Channels:** videos, posts, collections, followers and following.
- **Library:** watched history (remove one or clear all), liked videos, collections, followed channels.
- **Studio:** channel stats, show or hide, edit and delete your videos.
- **Upload:** video and thumbnail with a live **progress bar**.
- **Auth:** register (avatar and optional cover), login, silent token refresh, settings for profile, avatar, cover and password.
- **Server status** in the footer, which shows when the backend or database is unreachable.
- **Graceful degradation:** if YouTube is unavailable (no key or quota used up), only those sections show a notice and the rest of the app still works.
- **Responsive:** desktop header plus a mobile bottom tab bar.

---

## 🧰 Tech stack & design decisions

| Area | Choice | Why |
|---|---|---|
| UI | **React 18** | Component model and hooks |
| Build | **Vite 5** | Fast dev server, small production bundles |
| Routing | Custom ~50-line router on the History API (`src/lib/router.jsx`) | No extra dependency; supports `:params` |
| Data fetching | Small `useAsync` hook | Loading, error and data state without a library |
| API client | One file, `src/lib/api.js` | Every endpoint in one place; pages only call `api.*` |
| State | React context for auth and toasts | Enough for this app's size |
| Code splitting | `React.lazy` for every page except Home | Fast first load |
| Styling | Plain CSS with design tokens (`styles.css`) | Calm neutral theme, one accent colour |
| Hosting | Netlify with SPA fallback (`_redirects`, `netlify.toml`) | Deep links like `/watch/:id` work on refresh |

👉 Only **two runtime dependencies**: `react` and `react-dom`.

---

## 🗺️ Pages

| Path | What it is |
|---|---|
| `/` | Home: continue watching, latest uploads, random YouTube picks |
| `/videos` | All community uploads, sortable |
| `/discover` | Random popular YouTube videos by category |
| `/search?q=` | Results on Video Wall or on YouTube |
| `/watch/:id` | Community video: like, save, share, follow, comments |
| `/yt/:id` | YouTube video in the official embed |
| `/channel/:username` | Videos, posts, collections, followers, following |
| `/library` | Watched, liked, collections, following |
| `/collection/:id` | One collection |
| `/studio` | Stats and video management |
| `/upload` · `/settings` · `/login` · `/register` | |

**Words used in the UI vs. the API:** subscribe → *Follow*, tweet → *Post*, playlist → *Collection*, dashboard → *Studio*, watch history → *Watched*, published → *Public / Hidden*.

---

## 🔌 How the frontend talks to the API

```mermaid
sequenceDiagram
    participant P as Page
    participant C as api.js
    participant A as Backend (Render)
    P->>C: api.videos.list()
    C->>A: GET /videos  (Authorization: Bearer access)
    alt access token expired
        A-->>C: 401
        C->>A: POST /users/refresh-token {refreshToken}
        A-->>C: new tokens (saved to localStorage)
        C->>A: retry GET /videos
    end
    A-->>C: { statusCode, data, message, success }
    C-->>P: data (or throws ApiError with message)
```

- **Base URL:** `import.meta.env.VITE_API_URL`, falling back to the live Render API.
- **Tokens:** after login the access and refresh tokens are kept in `localStorage` and sent as `Authorization: Bearer …`. Cookies are sent too (`credentials: "include"`). The Bearer header keeps login working in browsers that block cross-site cookies (Safari, incognito).
- **Auto refresh:** on a 401 the client refreshes **once**, shared by all in-flight requests, then retries.
- **Uploads** use `XMLHttpRequest` so the Upload page can show real progress.
- **Errors:** the backend's `{ success: false, message }` becomes a JS `ApiError` that pages show in a toast.

---

## 🧭 Endpoint → screen map

| Endpoint | Screen |
|---|---|
| `GET /healthcheck` | Footer server status |
| `POST /users/register` · `/login` · `/logout` · `/refresh-token` | Join, Sign in, account menu, automatic |
| `GET /users/current-user` | Every page load |
| `PATCH /users/update-account` · `/avatar` · `/cover-image`, `POST /users/change-password` | Settings |
| `GET /users/c/:username` | Channel page |
| `GET/DELETE /users/history`, `DELETE /users/history/:videoId` | Library → Watched |
| `GET /videos` | Wall, search, channel videos, sidebars |
| `POST /videos` | Upload |
| `GET /videos/:id` | Watch page |
| `PATCH/DELETE /videos/:id`, `PATCH /videos/toggle/publish/:id` | Studio |
| `/comments/*` | Watch page comments |
| `POST /likes/toggle/v·c·t/:id`, `GET /likes/videos` | Like buttons, Library → Liked |
| `/tweets/*` | Channel → Posts |
| `/subscriptions/*` | Follow buttons, Followers / Following |
| `/playlist/*` | Save button, Collections |
| `GET /dashboard/stats` · `/dashboard/videos` | Studio |
| `GET /youtube/random` · `/categories` · `/search` · `/videos/:id` | Home, Discover, Search → YouTube, YouTube watch page |

Full request and response details are in the [backend README](https://github.com/mayank-kumar03/My-Youtube#-api-reference).

---

## 🚀 Run locally

**1. Start the backend first** ([setup guide](https://github.com/mayank-kumar03/My-Youtube#-run-locally)). It runs on `http://localhost:8000`.

**2. Start this app:**

```bash
git clone https://github.com/mayank-kumar03/Video-Wall.git
cd Video-Wall
npm install
echo "VITE_API_URL=http://localhost:8000/api/v1" > .env
npm run dev          # → http://localhost:5173
```

`http://localhost:5173` is already on the backend's CORS allow-list. If the footer says **Server online**, the two are connected.

| Script | Does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the built `dist/` locally |

---

## ☁️ Deployment (Netlify)

1. Netlify → **Add new site → Import from Git** → pick this repo. Build `npm run build`, publish `dist` (already set in `netlify.toml`).
2. **Site configuration → Environment variables** → add
   `VITE_API_URL = https://videos-wall.onrender.com/api/v1`
3. **Deploys → Trigger deploy → Deploy without cache.** Vite bakes env vars in at **build time**, so every change to them needs a fresh build.
4. If your site URL isn't `https://mk-video-wall.netlify.app`, add it to `CORS_ORIGIN` on the backend (Render) and redeploy the backend.

Every `git push` to the main branch redeploys automatically.

> ⚠️ Open the site at the **main** URL. Links like `https://<hash>--mk-video-wall.netlify.app` are frozen snapshots of old deploys and aren't on the API's CORS list.

---

## 🩺 Troubleshooting

| Console shows | Meaning | Fix |
|---|---|---|
| `blocked by CORS policy` / 403 | The page's origin isn't allowed by the API | Use the main Netlify URL, or add the origin to `CORS_ORIGIN` on Render |
| 404 on `…onrender.com/users/...` | `VITE_API_URL` is missing `/api/v1` | Fix the variable and **Deploy without cache** |
| 503 on `/youtube/*` | Backend has no `YOUTUBE_API_KEY`, or the quota is used up | Set the key on Render; the rest of the app keeps working |
| Very slow first load of data | Render free tier waking up | Wait 30–60 s and reload |

---

## 📁 Project structure

```
src/
├── main.jsx, App.jsx       # entry + route table (lazy-loaded pages)
├── styles.css              # all styling and design tokens
├── lib/
│   ├── api.js              # every backend call, token refresh, upload progress
│   ├── auth.jsx            # auth context (current user, login/logout)
│   ├── router.jsx          # tiny History-API router
│   ├── useAsync.js         # loading / error / data hook
│   ├── toast.jsx           # notifications
│   └── format.js           # views, durations, dates
├── components/             # Header + mobile tab bar, Footer, VideoCard, Comments,
│                           # Posts, SaveToCollection, FilePick, Icons, ui
└── pages/                  # Home, Browse, Discover, Search, Watch, YouTubeWatch,
                            # Channel, Library, Collection, Studio, Upload, Settings, Auth
public/_redirects           # SPA fallback for deep links
netlify.toml                # build settings
```

---

## 👤 Author

**Mayank Kumar** · [GitHub @mayank-kumar03](https://github.com/mayank-kumar03)

Backend: [My-Youtube](https://github.com/mayank-kumar03/My-Youtube) · Frontend: [Video-Wall](https://github.com/mayank-kumar03/Video-Wall). If you like the project, a ⭐ on both repos is appreciated!
