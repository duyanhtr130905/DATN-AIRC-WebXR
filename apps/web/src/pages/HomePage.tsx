import { useState, type MouseEvent } from "react";
import { ArrowRight, CheckCircle2, Clock, Compass, Eye, Layers, ShieldCheck } from "lucide-react";
import { RoomScheduleBadge } from "../components/StatusBadge.tsx";
import { useSpacesSummary } from "../features/p507/useP507DigitalTwin.ts";

interface HomePageProps {
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
}

const SPATIAL_HOTSPOTS = [
  {
    id: "zone-entry",
    label: "Khu trình chiếu & cửa vào",
    detail: "Màn hình TV lớn, tủ thấp và lối vào phía Tây.",
    targetObj: "P507-TV-LARGE",
  },
  {
    id: "zone-desks",
    label: "Cụm bàn nghiên cứu",
    detail: "Ba cụm bàn làm việc trung tâm (A, B, C) với ghế mô phỏng.",
    targetObj: "P507-DESK-A01",
  },
  {
    id: "zone-exhibit",
    label: "Góc trưng bày sản phẩm",
    detail: "Các giá/tủ trưng bày sản phẩm nghiên cứu phía Nam.",
    targetObj: "P507-DISPLAY-01",
  },
  {
    id: "zone-utility",
    label: "Tường nhận diện & tiện ích",
    detail: "Tường logo AIRC, kệ tiện ích, tủ hồ sơ và bảng thảo luận.",
    targetObj: "P507-LOGO-SILHOUETTE",
  },
] as const;

export function HomePage({ onNavigate }: HomePageProps) {
  const summary = useSpacesSummary();
  const [activeZoneId, setActiveZoneId] = useState<string>(SPATIAL_HOTSPOTS[0].id);

  const scheduleVal = summary.p507Schedule?.value as
    | { status?: "free" | "occupied" | "closed"; activity?: string }
    | undefined;

  const activeZone = SPATIAL_HOTSPOTS.find((z) => z.id === activeZoneId) ?? SPATIAL_HOTSPOTS[0];

  return (
    <main>
      <section className="home-hero">
        <div className="container home-hero-grid">
          <div className="home-hero-copy">
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <span className="badge badge-info">Nền tảng tham quan AIRC · P507</span>
            </div>

            <h1>Khám phá không gian nghiên cứu AIRC trên nền tảng Web3D &amp; WebXR</h1>

            <p className="prose-measure" style={{ fontSize: "1.03rem" }}>
              Tham quan trực quan phòng nghiên cứu P507 ngay trên trình duyệt, đối chiếu thông tin
              Digital Twin từ hệ thống quản trị và trải nghiệm tương tác không gian WebXR trong
              phạm vi thử nghiệm học thuật.
            </p>

            <div className="home-cta-row">
              <a
                href="/visit/p507"
                className="btn btn-primary btn-lg"
                onClick={(e) => onNavigate(e, "/visit/p507")}
              >
                <Compass size={18} aria-hidden="true" />
                <span>Bắt đầu tham quan P507</span>
                <ArrowRight size={17} aria-hidden="true" />
              </a>
              <a
                href="/spaces"
                className="btn btn-secondary"
                onClick={(e) => onNavigate(e, "/spaces")}
              >
                <span>Danh sách không gian</span>
              </a>
              {import.meta.env.MODE !== "guest-preview" && <a
                href="/admin"
                className="btn btn-ghost"
                onClick={(e) => onNavigate(e, "/admin")}
              >
                <ShieldCheck size={17} aria-hidden="true" />
                <span>Trang Quản trị</span>
              </a>}
            </div>

            {summary.status === "error" && (
              <div className="notice-bar info" role="status">
                <span>
                  Đang dùng chế độ xem 3D R5 cục bộ — máy chủ Catalog chưa kết nối ({summary.errorMessage}).
                </span>
              </div>
            )}
            {summary.status === "unseeded" && (
              <div className="notice-bar" role="status">
                <span>{summary.errorMessage}</span>
              </div>
            )}
            {summary.status === "invalid_mapping" && (
              <div className="notice-bar danger" role="alert">
                <span>{summary.errorMessage}</span>
              </div>
            )}

            <div className="home-meta-strip">
              <div className="home-meta-item">
                <strong className="tabular">
                  {summary.status === "ready" && summary.p507ObjectCount !== null
                    ? `${summary.p507ObjectCount} đối tượng Catalog đã kiểm chứng`
                    : summary.status === "unseeded"
                      ? "Catalog P507 chưa seed"
                      : summary.status === "invalid_mapping"
                        ? "Mapping Catalog R5 không hợp lệ"
                        : summary.status === "loading"
                          ? "Đang kiểm tra Catalog…"
                          : "Catalog API ngoại tuyến"}
                </strong>
                <span>Baseline R5 Compact · 150 đối tượng bố trí · 7,26 × 10,76 × 3,50 m</span>
              </div>
              <div className="home-meta-item">
                <strong style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <span>Lịch phòng P507</span>
                  <RoomScheduleBadge status={scheduleVal?.status} />
                </strong>
                <span>
                  {scheduleVal?.activity ??
                    (summary.status === "ready"
                      ? "Chưa có lịch phòng công khai từ backend"
                      : "Chưa kết nối dữ liệu lịch phòng")}
                </span>
              </div>
            </div>
          </div>

          <div className="schematic-frame">
            <div className="schematic-header">
              <strong style={{ color: "var(--ink-primary)" }}>
                Sơ đồ định hướng phòng P507
              </strong>
              <span className="badge badge-neutral">4 phân khu tương tác</span>
            </div>

            <div className="schematic-zones" role="group" aria-label="Chọn khu vực khám phá nhanh">
              {SPATIAL_HOTSPOTS.map((zone) => (
                <button
                  key={zone.id}
                  type="button"
                  className="zone-chip"
                  aria-pressed={activeZoneId === zone.id}
                  onClick={() => setActiveZoneId(zone.id)}
                >
                  {zone.label}
                </button>
              ))}
            </div>

            <svg
              viewBox="0 0 460 320"
              width="100%"
              role="img"
              aria-label="Minh họa phối cảnh không gian phòng P507 với bốn phân khu tương tác"
              style={{
                background: "#131a1d",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border-hairline)",
                display: "block",
              }}
            >
              <polygon points="230,36 418,136 230,278 42,178" fill="#1d272b" stroke="#3c4d54" strokeWidth="1.5" />
              <line x1="136" y1="86" x2="324" y2="186" stroke="#28353b" strokeWidth="1" />
              <line x1="89" y1="132" x2="277" y2="232" stroke="#28353b" strokeWidth="1" />
              <line x1="136" y1="228" x2="324" y2="86" stroke="#28353b" strokeWidth="1" />
              <line x1="183" y1="253" x2="371" y2="111" stroke="#28353b" strokeWidth="1" />

              <polygon points="42,178 230,36 230,10 42,152" fill="#263339" stroke="#475b63" strokeWidth="1" />
              <polygon points="230,36 418,136 418,110 230,10" fill="#202c31" stroke="#475b63" strokeWidth="1" />

              <g fill="#38bdf8" fillOpacity="0.28" stroke="#7dd3fc" strokeWidth="1">
                <polygon points="258,42 290,59 290,42 258,25" />
                <polygon points="300,64 332,81 332,64 300,47" />
                <polygon points="342,86 374,103 374,86 342,69" />
              </g>

              <g style={{ cursor: "pointer" }} onClick={() => setActiveZoneId("zone-utility")}>
                <polygon
                  points="136,112 222,48 258,67 172,131"
                  fill={activeZoneId === "zone-utility" ? "#0e5a4f" : "#334155"}
                  fillOpacity={activeZoneId === "zone-utility" ? "0.9" : "0.65"}
                  stroke={activeZoneId === "zone-utility" ? "#5eead4" : "#64748b"}
                  strokeWidth="1.5"
                />
                <circle cx="192" cy="84" r="7" fill={activeZoneId === "zone-utility" ? "#f97316" : "#94a3b8"} />
              </g>

              <g style={{ cursor: "pointer" }} onClick={() => setActiveZoneId("zone-desks")}>
                <polygon
                  points="180,148 240,103 310,140 250,185"
                  fill={activeZoneId === "zone-desks" ? "#0e5a4f" : "#475569"}
                  fillOpacity={activeZoneId === "zone-desks" ? "0.85" : "0.75"}
                  stroke={activeZoneId === "zone-desks" ? "#5eead4" : "#94a3b8"}
                  strokeWidth="1.5"
                />
                <polygon
                  points="135,182 195,137 265,174 205,219"
                  fill={activeZoneId === "zone-desks" ? "#0e5a4f" : "#475569"}
                  fillOpacity={activeZoneId === "zone-desks" ? "0.85" : "0.75"}
                  stroke={activeZoneId === "zone-desks" ? "#5eead4" : "#94a3b8"}
                  strokeWidth="1.5"
                />
                <circle cx="222" cy="158" r="7" fill={activeZoneId === "zone-desks" ? "#f97316" : "#94a3b8"} />
              </g>

              <g style={{ cursor: "pointer" }} onClick={() => setActiveZoneId("zone-entry")}>
                <polygon
                  points="62,175 110,139 140,155 92,191"
                  fill={activeZoneId === "zone-entry" ? "#0e5a4f" : "#1e293b"}
                  stroke={activeZoneId === "zone-entry" ? "#5eead4" : "#64748b"}
                  strokeWidth="1.8"
                />
                <circle cx="101" cy="164" r="7" fill={activeZoneId === "zone-entry" ? "#f97316" : "#94a3b8"} />
              </g>

              <g style={{ cursor: "pointer" }} onClick={() => setActiveZoneId("zone-exhibit")}>
                <polygon
                  points="154,225 228,264 268,234 194,195"
                  fill={activeZoneId === "zone-exhibit" ? "#0e5a4f" : "#334155"}
                  fillOpacity={activeZoneId === "zone-exhibit" ? "0.9" : "0.7"}
                  stroke={activeZoneId === "zone-exhibit" ? "#5eead4" : "#64748b"}
                  strokeWidth="1.5"
                />
                <circle cx="211" cy="229" r="7" fill={activeZoneId === "zone-exhibit" ? "#f97316" : "#94a3b8"} />
              </g>
            </svg>

            <div
              style={{
                padding: "12px 14px",
                background: "var(--bg-surface)",
                border: "1px solid var(--border-hairline)",
                borderRadius: "var(--radius-sm)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "12px",
                flexWrap: "wrap",
              }}
            >
              <div style={{ minWidth: 0, flex: "1 1 220px" }}>
                <strong style={{ color: "var(--ink-primary)", fontSize: "0.9rem" }}>{activeZone.label}</strong>
                <p style={{ fontSize: "0.84rem", marginTop: "2px" }}>{activeZone.detail}</p>
              </div>
              <a
                href={`/visit/p507?obj=${encodeURIComponent(activeZone.targetObj)}`}
                className="btn btn-primary btn-sm"
                onClick={(e) => onNavigate(e, `/visit/p507?obj=${encodeURIComponent(activeZone.targetObj)}`)}
              >
                <span>Mở góc nhìn này</span>
                <ArrowRight size={14} aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="home-section">
        <div className="container">
          <div className="section-heading-row">
            <div>
              <h2>Chế độ trải nghiệm không gian</h2>
              <p className="prose-measure" style={{ marginTop: "6px" }}>
                Tích hợp trực tiếp trình dựng Web3D R5 Compact cùng vòng đời WebXR thật; tự động
                fallback sang danh sách đối tượng khi thiếu WebGL hoặc runtime XR.
              </p>
            </div>
          </div>

          <div className="capabilities-grid">
            <article className="capability-cell">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                <h3>Web3D trên trình duyệt</h3>
                <span className="badge badge-ok">
                  <CheckCircle2 size={13} aria-hidden="true" />
                  {import.meta.env.MODE === "guest-preview" ? "Khả dụng" : "Khả dụng (DEV)"}
                </span>
              </div>
              <p style={{ fontSize: "0.9rem" }}>
                Di chuyển với va chạm thực tế (WASD / phím mũi tên), chọn đối tượng bằng raycast
                hoặc danh sách, và tương tác 34 ghế mô phỏng trong R5 Compact.
              </p>
            </article>

            <article className="capability-cell">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                <h3>Thực tế ảo (WebXR VR)</h3>
                <span className="badge badge-info">
                  <Clock size={13} aria-hidden="true" />
                  Chờ kính VR (#5)
                </span>
              </div>
              <p style={{ fontSize: "0.9rem" }}>
                Hỗ trợ kiểm tra khả năng <code>immersive-vr</code>, kích hoạt bằng thao tác người
                dùng, chọn bằng tia và thoát an toàn về Web3D.
              </p>
            </article>

            <article className="capability-cell">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                <h3>Thực tế tăng cường (WebXR AR)</h3>
                <span className="badge badge-info">
                  <Clock size={13} aria-hidden="true" />
                  Chờ thiết bị AR (#4)
                </span>
              </div>
              <p style={{ fontSize: "0.9rem" }}>
                Đặt mô hình thu nhỏ tỷ lệ 0,08 lên mặt phẳng ngang qua hit-test khi thiết bị hỗ trợ;
                hiển thị rõ trạng thái bị từ chối hoặc không hỗ trợ.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="home-section">
        <div className="container">
          <div className="section-heading-row">
            <div>
              <h2>Kiến trúc Digital Twin &amp; Quy chuẩn dữ liệu</h2>
              <p className="prose-measure" style={{ marginTop: "6px" }}>
                Kết nối trực tiếp Catalog/State REST, WebSocket protocol v2 và cổng Quản trị bảo vệ
                phiên trên loopback cục bộ.
              </p>
            </div>
          </div>

          <div className="twin-pillars">
            <div className="twin-pillar">
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--accent-primary)" }}>
                <Layers size={18} aria-hidden="true" />
                <h3>Ba nhóm trạng thái Digital Twin</h3>
              </div>
              <p style={{ fontSize: "0.9rem" }}>
                Hiển thị lịch phòng, tình trạng thiết bị và thông tin trưng bày kèm nguồn dữ liệu,
                phiên bản và độ trễ đồng hồ trung thực.
              </p>
            </div>

            <div className="twin-pillar">
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--accent-primary)" }}>
                <Compass size={18} aria-hidden="true" />
                <h3>Hợp đồng gói phòng R5 (150 ID)</h3>
              </div>
              <p style={{ fontSize: "0.9rem" }}>
                Đối chiếu toàn bộ 150 đối tượng bố trí qua UUID chuẩn từ Room Package và kiểm chứng
                khớp phòng, loại, revision và nguồn synthetic trước khi đồng bộ.
              </p>
            </div>

            <div className="twin-pillar">
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--accent-primary)" }}>
                <Eye size={18} aria-hidden="true" />
                <h3>Lưu vết phiên &amp; Quyền dữ liệu</h3>
              </div>
              <p style={{ fontSize: "0.9rem" }}>
                Tuân thủ chính sách opt-in synthetic cục bộ (M4); không thu thập dữ liệu khách thật
                hoặc gửi phản hồi khi backend chưa phê duyệt.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
