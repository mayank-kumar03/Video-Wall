// Every backend endpoint lives here. Pages only call `api.*`.
const BASE = (import.meta.env.VITE_API_URL || "https://videos-wall.onrender.com/api/v1").replace(/\/+$/, "");

const ACCESS = "vw_access";
const REFRESH = "vw_refresh";

export const tokens = {
  get access() {
    try { return localStorage.getItem(ACCESS); } catch { return null; }
  },
  get refresh() {
    try { return localStorage.getItem(REFRESH); } catch { return null; }
  },
  set({ accessToken, refreshToken }) {
    try {
      if (accessToken) localStorage.setItem(ACCESS, accessToken);
      if (refreshToken) localStorage.setItem(REFRESH, refreshToken);
    } catch { /* storage unavailable */ }
  },
  clear() {
    try {
      localStorage.removeItem(ACCESS);
      localStorage.removeItem(REFRESH);
    } catch { /* storage unavailable */ }
  },
};

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

const buildUrl = (path, query) => {
  const url = new URL(BASE + path);
  if (query) {
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, v);
    });
  }
  return url.toString();
};

const authHeaders = () => (tokens.access ? { Authorization: `Bearer ${tokens.access}` } : {});

let refreshing = null;
// one refresh at a time, shared by every request that got a 401
const refreshSession = () => {
  if (!refreshing) {
    refreshing = fetch(buildUrl("/users/refresh-token"), {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: tokens.refresh || undefined }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("refresh failed");
        const json = await res.json();
        tokens.set(json.data || {});
        return true;
      })
      .catch(() => {
        tokens.clear();
        return false;
      })
      .finally(() => {
        setTimeout(() => (refreshing = null), 0);
      });
  }
  return refreshing;
};

const NO_REFRESH = ["/users/login", "/users/register", "/users/refresh-token"];

async function request(path, { method = "GET", body, form, query, retry = true } = {}) {
  const headers = { ...authHeaders() };
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: payload,
      credentials: "include",
    });
  } catch {
    throw new ApiError("Can't reach the server. Check that the backend is running.", 0);
  }

  let json = null;
  try { json = await res.json(); } catch { /* not json */ }

  if (res.status === 401 && retry && !NO_REFRESH.includes(path)) {
    const ok = await refreshSession();
    if (ok) return request(path, { method, body, form, query, retry: false });
  }

  if (!res.ok) {
    throw new ApiError(json?.message || `Request failed (${res.status})`, res.status);
  }
  return json;
}

// XHR version for big uploads, so we can show progress
function upload(path, form, { method = "POST", onProgress, retry = true } = {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, buildUrl(path));
    xhr.withCredentials = true;
    if (tokens.access) xhr.setRequestHeader("Authorization", `Bearer ${tokens.access}`);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onerror = () => reject(new ApiError("Upload failed. Check your connection and try again.", 0));
    xhr.onload = async () => {
      let json = null;
      try { json = JSON.parse(xhr.responseText); } catch { /* not json */ }
      if (xhr.status === 401 && retry) {
        const ok = await refreshSession();
        if (ok) return upload(path, form, { method, onProgress, retry: false }).then(resolve, reject);
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(json);
      else reject(new ApiError(json?.message || `Upload failed (${xhr.status})`, xhr.status));
    };
    xhr.send(form);
  });
}

const d = (p) => p.then((r) => r?.data);

export const api = {
  health: () => d(request("/healthcheck")),

  auth: {
    register: (form) => d(request("/users/register", { method: "POST", form })),
    login: async ({ identifier, password }) => {
      const id = identifier.trim();
      const body = id.includes("@") ? { email: id, password } : { username: id, password };
      const data = await d(request("/users/login", { method: "POST", body }));
      tokens.set(data);
      return data.user;
    },
    logout: async () => {
      try { await request("/users/logout", { method: "POST" }); } finally { tokens.clear(); }
    },
    // backend answers { user_id: <user>, flag: true }
    me: () => request("/users/current-user").then((r) => r?.user_id || r?.data || null),
    changePassword: (oldPassword, newPassword) =>
      d(request("/users/change-password", { method: "POST", body: { oldPassword, newPassword } })),
    updateAccount: (fullName, email) =>
      d(request("/users/update_account", { method: "PATCH", body: { fullName, email } })),
    updateAvatar: (file) => {
      const f = new FormData();
      f.append("avatar", file);
      return d(request("/users/avatar", { method: "PATCH", form: f }));
    },
    updateCover: (file) => {
      const f = new FormData();
      f.append("coverImage", file);
      return d(request("/users/cover-image", { method: "PATCH", form: f }));
    },
    channel: (username) => d(request(`/users/c/${encodeURIComponent(username)}`)),
    history: () => d(request("/users/history")),
    clearHistory: () => d(request("/users/history", { method: "DELETE" })),
    removeFromHistory: (videoId) => d(request(`/users/history/${videoId}`, { method: "DELETE" })),
  },

  videos: {
    list: (params) => d(request("/videos", { query: params })),
    publish: (form, onProgress) => d(upload("/videos", form, { onProgress })),
    get: (id) => d(request(`/videos/${id}`)),
    update: (id, form, onProgress) => d(upload(`/videos/${id}`, form, { method: "PATCH", onProgress })),
    remove: (id) => d(request(`/videos/${id}`, { method: "DELETE" })),
    togglePublish: (id) => d(request(`/videos/toggle/publish/${id}`, { method: "PATCH" })),
  },

  comments: {
    list: (videoId, page = 1, limit = 10) => d(request(`/comments/${videoId}`, { query: { page, limit } })),
    add: (videoId, content) => d(request(`/comments/${videoId}`, { method: "POST", body: { content } })),
    update: (id, content) => d(request(`/comments/c/${id}`, { method: "PATCH", body: { content } })),
    remove: (id) => d(request(`/comments/c/${id}`, { method: "DELETE" })),
  },

  likes: {
    video: (id) => d(request(`/likes/toggle/v/${id}`, { method: "POST" })),
    comment: (id) => d(request(`/likes/toggle/c/${id}`, { method: "POST" })),
    post: (id) => d(request(`/likes/toggle/t/${id}`, { method: "POST" })),
    likedVideos: () => d(request("/likes/videos")),
  },

  // "tweets" on the backend
  posts: {
    create: (content) => d(request("/tweets", { method: "POST", body: { content } })),
    byUser: (userId) => d(request(`/tweets/user/${userId}`)),
    update: (id, content) => d(request(`/tweets/${id}`, { method: "PATCH", body: { content } })),
    remove: (id) => d(request(`/tweets/${id}`, { method: "DELETE" })),
  },

  // "subscriptions" on the backend
  follows: {
    toggle: (channelId) => d(request(`/subscriptions/c/${channelId}`, { method: "POST" })),
    followers: (channelId) => d(request(`/subscriptions/c/${channelId}`)),
    following: (userId) => d(request(`/subscriptions/u/${userId}`)),
  },

  // "playlists" on the backend
  collections: {
    create: (name, description) => d(request("/playlist", { method: "POST", body: { name, description } })),
    byUser: (userId) => d(request(`/playlist/user/${userId}`)),
    get: (id) => d(request(`/playlist/${id}`)),
    update: (id, name, description) =>
      d(request(`/playlist/${id}`, { method: "PATCH", body: { name, description } })),
    remove: (id) => d(request(`/playlist/${id}`, { method: "DELETE" })),
    addVideo: (videoId, id) => d(request(`/playlist/add/${videoId}/${id}`, { method: "PATCH" })),
    removeVideo: (videoId, id) => d(request(`/playlist/remove/${videoId}/${id}`, { method: "PATCH" })),
  },

  // YouTube videos come through our backend, so the API key never reaches the browser
  youtube: {
    categories: () => d(request("/youtube/categories")),
    random: (count = 12, category) => d(request("/youtube/random", { query: { count, category } })),
    search: (q, pageToken) => d(request("/youtube/search", { query: { q, pageToken } })),
    get: (id) => d(request(`/youtube/videos/${id}`)),
  },

  studio: {
    stats: () => d(request("/dashboard/stats")),
    videos: () => d(request("/dashboard/videos")),
  },
};
