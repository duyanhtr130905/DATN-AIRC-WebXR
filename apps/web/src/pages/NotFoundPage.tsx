import type { MouseEvent } from "react";
import { AlertTriangle, ArrowLeft } from "lucide-react";

interface NotFoundPageProps {
  pathname: string;
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
}

export function NotFoundPage({ pathname, onNavigate }: NotFoundPageProps) {
  const isUnverifiedSpace = pathname.startsWith("/visit/airc-r");

  return (
    <main className="container" style={{ paddingBlock: "64px" }}>
      <div className="panel" style={{ maxWidth: "600px", marginInline: "auto", padding: "32px", display: "flex", flexDirection: "column", gap: "16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "var(--status-warn-fg)" }}>
          <AlertTriangle size={22} aria-hidden="true" />
          <h1>{isUnverifiedSpace ? "Không gian chưa khảo sát" : "Không tìm thấy đường dẫn"}</h1>
        </div>
        <p>
          {isUnverifiedSpace
            ? `Đường dẫn "${pathname}" thuộc không gian AIRC đang chờ khảo sát thực tế và phê duyệt quyền dữ liệu, nên chưa mở trình xem 3D.`
            : `Đường dẫn "${pathname}" không tồn tại trong ứng dụng AIRC Digital Twin.`}
        </p>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <a href="/spaces" className="btn btn-primary" onClick={(e) => onNavigate(e, "/spaces")}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Về danh sách không gian</span>
          </a>
          <a href="/" className="btn btn-secondary" onClick={(e) => onNavigate(e, "/")}>
            <span>Trang chủ</span>
          </a>
        </div>
      </div>
    </main>
  );
}
