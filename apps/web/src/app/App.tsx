import { lazy, Suspense } from "react";
import { AppShell } from "../components/AppShell.tsx";
import { ErrorBoundary } from "../components/ErrorBoundary.tsx";
import { ToastProvider } from "../components/ToastRegion.tsx";
import { p507RoomIdentity, visitSlug } from "../features/rooms/registry.ts";
import { useRouter } from "../hooks/useRouter.ts";
import { isLoopback } from "../runtime/p507/local.ts";

const guest = import.meta.env.MODE === "guest-preview";
const OfflineDemo = guest ? null : lazy(() => import("./OfflineDemo.tsx"));
const LiveApp = guest ? null : lazy(() => import("./LiveApp.tsx"));
const P507App = import.meta.env.DEV ? lazy(() => import("../diagnostics/p507/P507App.tsx")) : null;
const Visitor = import.meta.env.DEV ? lazy(() => import("../diagnostics/p507/Visitor.tsx")) : null;
const AdminApp = import.meta.env.DEV ? lazy(() => import("../diagnostics/p507/AdminApp.tsx")) : null;

const HomePage = lazy(() => import("../pages/HomePage.tsx").then((m) => ({ default: m.HomePage })));
const SpacesPage = lazy(() => import("../pages/SpacesPage.tsx").then((m) => ({ default: m.SpacesPage })));
const localProduct = import.meta.env.DEV || import.meta.env.MODE === "p507-local";
const P507Viewer = localProduct || guest ? lazy(() => import("../runtime/p507/P507ViewerRoute.tsx")) : null;
const PackageViewer = localProduct
  ? lazy(() => import("../pages/PackageViewerRoute.tsx").then((m) => ({ default: m.PackageViewerRoute })))
  : null;
const AdminPage = localProduct
  ? lazy(() => import("../pages/AdminPage.tsx").then((m) => ({ default: m.AdminPage })))
  : null;
const NotFoundPage = lazy(() => import("../pages/NotFoundPage.tsx").then((m) => ({ default: m.NotFoundPage })));

export default function App() {
  const { pathname, search, handleLinkClick } = useRouter();
  const params = new URLSearchParams(search);
  const mode = params.get("mode");
  const loopback = isLoopback(location.hostname);

  const visitor = import.meta.env.DEV && loopback && mode === "p507-visit";
  const admin = import.meta.env.DEV && mode === "admin";
  const p507 = import.meta.env.DEV && mode === "p507";
  const offline = !guest && mode === "offline";
  const live = !guest && (mode === "live" || (!localProduct && !mode && pathname === "/"));

  if (visitor || admin || p507 || offline || live) {
    return (
      <div className="legacy-shell">
        <ErrorBoundary>
          <Suspense fallback={<p role="status">Đang tải ứng dụng…</p>}>
            {visitor && Visitor ? (
              <Visitor />
            ) : admin && AdminApp ? (
              <AdminApp />
            ) : p507 && P507App ? (
              <P507App />
            ) : offline && OfflineDemo ? (
              <OfflineDemo />
            ) : LiveApp ? (
              <LiveApp />
            ) : null}
          </Suspense>
        </ErrorBoundary>
      </div>
    );
  }

  const normalized = pathname !== "/" ? pathname.replace(/\/+$/, "") : "/";
  const isHome = normalized === "/";
  const isSpaces = normalized === "/spaces";
  const roomSlug = visitSlug(normalized);
  const viewerSlug = (localProduct && loopback) || (guest && roomSlug === p507RoomIdentity.slug) ? roomSlug : null;
  const isAdmin = localProduct && loopback && normalized === "/admin" && AdminPage;

  return (
    <ErrorBoundary>
      <ToastProvider>
        <AppShell pathname={normalized} onNavigate={handleLinkClick} hideFooter={Boolean(viewerSlug)}>
          <Suspense
            fallback={
              <div className="container" style={{ paddingBlock: "48px" }} role="status">
                Đang tải trang…
              </div>
            }
          >
            {viewerSlug === p507RoomIdentity.slug && P507Viewer ? (
              <P507Viewer search={search} onNavigate={handleLinkClick} />
            ) : viewerSlug && PackageViewer ? (
              <PackageViewer key={viewerSlug} slug={viewerSlug} search={search} onNavigate={handleLinkClick} />
            ) : isAdmin && AdminPage ? (
              <AdminPage search={search} onNavigate={handleLinkClick} />
            ) : isSpaces ? (
              <SpacesPage onNavigate={handleLinkClick} />
            ) : isHome ? (
              <HomePage onNavigate={handleLinkClick} />
            ) : (
              <NotFoundPage pathname={normalized} onNavigate={handleLinkClick} />
            )}
          </Suspense>
        </AppShell>
      </ToastProvider>
    </ErrorBoundary>
  );
}
