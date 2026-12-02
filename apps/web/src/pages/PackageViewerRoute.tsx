import { useEffect, useState } from "react";
import { CatalogError } from "../api/catalog.ts";
import { ViewerPage, type ViewerRouteProps } from "./ViewerPage.tsx";
import { NotFoundPage } from "./NotFoundPage.tsx";
import { loadPackageViewer } from "../runtime/packageViewer.tsx";

type PackageAdapter = Awaited<ReturnType<typeof loadPackageViewer>>;

export function PackageViewerRoute({ slug, ...props }: ViewerRouteProps & { slug: string }) {
  const [adapter, setAdapter] = useState<PackageAdapter>();
  const [error, setError] = useState<"not-found" | "unavailable">();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void loadPackageViewer(slug, controller.signal).then((loaded) => {
      if (!controller.signal.aborted) setAdapter(loaded);
    }).catch((cause: unknown) => {
      if (!controller.signal.aborted) {
        setError(cause instanceof CatalogError && cause.kind === "not_found" ? "not-found" : "unavailable");
      }
    });
    return () => controller.abort();
  }, [slug, attempt]);

  if (adapter) return <ViewerPage key={adapter.room.packageRevision} adapter={adapter} {...props} />;
  if (error === "not-found") return <NotFoundPage pathname={`/visit/${slug}`} onNavigate={props.onNavigate} />;
  return (
    <main className="container" style={{ paddingBlock: "48px" }}>
      {error ? (
        <>
          <p role="alert">Không tải được Room Package đã kích hoạt.</p>
          <button type="button" className="btn btn-primary" onClick={() => { setError(undefined); setAttempt((n) => n + 1); }}>
            Thử lại
          </button>
        </>
      ) : <p role="status">Đang xác minh Room Package…</p>}
    </main>
  );
}
