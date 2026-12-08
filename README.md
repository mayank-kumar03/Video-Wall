# videowall — frontend

React + Vite frontend for the Video Wall backend. Calm neutral design: light grey pages, white surfaces, one muted indigo for actions. Community uploads and YouTube videos live side by side.

Only two runtime dependencies (`react`, `react-dom`). Routing, data loading and the API client are small files in `src/lib`. Every page except Home is code-split and loads on demand.

## Pages

| Path | What it is |
|---|---|
| `/` | Home: continue watching, latest uploads, random YouTube picks with Shuffle |
| `/videos` | All community uploads, sortable |
| `/discover` | Random popular YouTube videos, filter by category |
| `/search?q=` | Results on videowall or on YouTube (tabs) |
| `/watch/:id` | Community video: like, save, share, follow, comments |
| `/yt/:id` | YouTube video in the official embedded player |
| `/channel/:username` | Videos, posts, collections, followers, following |
| `/library` | Watched, liked, collections, following |
| `/collection/:id` | One collection |
| `/studio` | Stats, show/hide, edit and delete your videos |
| `/upload`, `/settings`, `/login`, `/register` | |

## YouTube videos

The YouTube API key lives on the **backend** (`YOUTUBE_API_KEY`), never in this frontend, because anything in a frontend bundle can be read by visitors. The frontend calls `/api/v1/youtube/*` on your backend, which caches results to save quota. If the key isn't set, YouTube sections show a short notice and the rest of the site works normally.

## Run locally

```bash
npm install
cp .env.example .env      # points to http://localhost:8000/api/v1
npm run dev               # http://localhost:5173
```

Start the backend first (`npm run dev` in the backend folder). The backend already allows `http://localhost:5173` in CORS.

The footer shows **Server online** when the frontend can reach the backend and MongoDB is connected.

## Deploy on Netlify

1. Push this folder to its own GitHub repo.
2. Netlify → Add new site → Import from GitHub → pick the repo.
   Build command `npm run build`, publish directory `dist` (already set in `netlify.toml`).
3. Site settings → Environment variables → add
   `VITE_API_URL = https://<your-backend>.onrender.com/api/v1`
4. Deploy. Every push redeploys.
5. **Allow the site in the backend:** if the Netlify URL is not `https://mk-video-wall.netlify.app`, add it to `CORS_ORIGIN` on Render (comma separated), then redeploy the backend.

## How it talks to the backend

- All calls live in `src/lib/api.js`.
- After login, the access and refresh tokens are kept in `localStorage` and sent as `Authorization: Bearer …`. Cookies are sent too (`credentials: "include"`). The bearer header keeps login working in browsers that block cross-site cookies (Safari, Chrome incognito).
- When a call returns 401, the client calls `/users/refresh-token` once and retries.
- Video uploads use `XMLHttpRequest` so the upload page can show progress.

## Where each endpoint is used

| Endpoint | Screen |
|---|---|
| `GET /healthcheck` | Footer server status |
| `POST /users/register` | Join page (avatar + optional cover) |
| `POST /users/login`, `POST /users/logout`, `POST /users/refresh-token` | Sign in, account menu, automatic |
| `GET /users/current-user` | On every page load |
| `PATCH /users/update_account`, `/avatar`, `/cover-image`, `POST /users/change-password` | Settings |
| `GET /users/c/:username` | Channel page |
| `GET/DELETE /users/history`, `DELETE /users/history/:videoId` | Library → Watched |
| `GET /videos` (search, sort, paging, userId) | The wall, search, channel videos, "More on the wall" |
| `POST /videos` | Upload |
| `GET /videos/:id` | Watch page |
| `PATCH /videos/:id`, `DELETE /videos/:id`, `PATCH /videos/toggle/publish/:id` | Studio |
| `GET/POST /comments/:videoId`, `PATCH/DELETE /comments/c/:id` | Watch page comments |
| `POST /likes/toggle/v|c|t/:id` | Like buttons on videos, comments, posts |
| `GET /likes/videos` | Library → Liked |
| `POST/GET/PATCH/DELETE /tweets…` | Channel → Posts |
| `POST /subscriptions/c/:id` | Follow buttons |
| `GET /subscriptions/c/:id`, `GET /subscriptions/u/:id` | Channel → Followers / Following, Library → Following |
| `POST/GET/PATCH/DELETE /playlist…`, add/remove video | Save button, Library → Collections, collection page |
| `GET /dashboard/stats`, `GET /dashboard/videos` | Studio |
| `GET /youtube/random`, `/youtube/categories` | Home "Discover on YouTube", Discover page, watch page sidebars |
| `GET /youtube/search` | Search → On YouTube |
| `GET /youtube/videos/:id` | YouTube watch page |

## Words used in the interface

| Backend | Interface |
|---|---|
| subscribe | Follow |
| tweet | Post |
| playlist | Collection |
| dashboard | Studio |
| watch history | Watched |
| published | Public / Hidden |

## Structure

```
src/
  main.jsx, App.jsx        routes
  styles.css               all styling and design tokens
  lib/                     api client, auth, router, toasts, formatting
  components/              header + mobile tab bar, footer, video cards, icons, comments, posts, modals, file picker
  pages/                   Home, Browse, Discover, Search, Watch, YouTubeWatch, Channel, Library, Collection, Studio, Upload, Settings, Auth
```
