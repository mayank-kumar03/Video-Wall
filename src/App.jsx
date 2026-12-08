import { lazy, Suspense } from "react";
import { matchPath, useLocation, Link } from "./lib/router.jsx";
import { useTitle } from "./lib/useAsync.js";
import { Header } from "./components/Header.jsx";
import { Footer } from "./components/Footer.jsx";
import { Empty, ErrorBoundary, Spinner } from "./components/ui.jsx";
import Home from "./pages/Home.jsx";

// every page except Home loads on demand, so the first visit stays light
const Browse = lazy(() => import("./pages/Browse.jsx"));
const Discover = lazy(() => import("./pages/Discover.jsx"));
const Search = lazy(() => import("./pages/Search.jsx"));
const Watch = lazy(() => import("./pages/Watch.jsx"));
const YouTubeWatch = lazy(() => import("./pages/YouTubeWatch.jsx"));
const Channel = lazy(() => import("./pages/Channel.jsx"));
const Library = lazy(() => import("./pages/Library.jsx"));
const Collection = lazy(() => import("./pages/Collection.jsx"));
const Studio = lazy(() => import("./pages/Studio.jsx"));
const Upload = lazy(() => import("./pages/Upload.jsx"));
const Settings = lazy(() => import("./pages/Settings.jsx"));
const Login = lazy(() => import("./pages/Auth.jsx").then((m) => ({ default: m.Login })));
const Register = lazy(() => import("./pages/Auth.jsx").then((m) => ({ default: m.Register })));

const routes = [
  ["/", () => <Home />],
  ["/videos", () => <Browse />],
  ["/discover", () => <Discover />],
  ["/search", () => <Search />],
  ["/watch/:id", (p) => <Watch key={p.id} id={p.id} />],
  ["/yt/:id", (p) => <YouTubeWatch key={p.id} id={p.id} />],
  ["/channel/:username", (p) => <Channel key={p.username} username={p.username} />],
  ["/collection/:id", (p) => <Collection key={p.id} id={p.id} />],
  ["/library", () => <Library />],
  ["/studio", () => <Studio />],
  ["/upload", () => <Upload />],
  ["/settings", () => <Settings />],
  ["/login", () => <Login />],
  ["/register", () => <Register />],
];

function NotFound() {
  useTitle("Page not found");
  return (
    <div className="page narrow">
      <Empty title="We couldn't find that page" action={<Link className="btn btn-primary" to="/">Go to the home page</Link>}>
        The link may be out of date, or the video was removed.
      </Empty>
    </div>
  );
}

export default function App() {
  const { pathname } = useLocation();
  let page = <NotFound />;
  for (const [pattern, render] of routes) {
    const params = matchPath(pattern, pathname);
    if (params) {
      page = render(params);
      break;
    }
  }
  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <Header />
      <main id="main" tabIndex={-1}>
        <ErrorBoundary key={pathname}>
          <Suspense fallback={<div className="page"><Spinner /></div>}>{page}</Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
    </>
  );
}
