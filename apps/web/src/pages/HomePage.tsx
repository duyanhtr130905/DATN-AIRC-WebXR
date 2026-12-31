import { P507_PLACED_IDS, describeLogicalId } from "../features/p507/catalogMetadata.ts";
import { normalizeObjectSearch } from "../features/rooms/objectSearch.ts";
import { agentsEnabled } from "../features/agents/flag.ts";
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

const destinations = P507_PLACED_IDS.map(id => {
  const label = describeLogicalId(id);
  return { id, label, text: normalizeObjectSearch(label + " " + id), href: "/visit/p507?obj=" + encodeURIComponent(id) };
});

function ObjectFinder({ onNavigate }: HomePageProps) {
  const [value, setValue] = useState("");
  const [limit, setLimit] = useState(5);
  const term = normalizeObjectSearch(value.trim());
  const results = term ? destinations.filter(item => item.text.includes(term)) : [];
  return <div className="home-finder" role="search" aria-label="Tìm trong mô hình P507">
    <label htmlFor="p507-destination">Đi thẳng tới đối tượng</label>
    <input id="p507-destination" type="search" className="input" autoComplete="off"
      placeholder="Thử “điều hòa” hoặc “AC-02”" value={value}
      onChange={event => {setLimit(5); setValue(event.target.value)}}
      onKeyDown={event => { if (event.key === "Escape") setValue(""); }} />
    {!term && <div className="finder-shortcuts" role="group" aria-label="Tìm nhanh">
      {["Điều hòa", "Máy chiếu", "Bàn"].map(label =>
        <button key={label} type="button" onClick={()=>{
          setValue(label);setLimit(5);document.getElementById("p507-destination")?.focus();
        }}>{label}</button>)}
    </div>}
    {term && <>
      <div className="finder-count" role="status">
        {results.length ? (results.length > limit ? "Hiện " + limit + " trong " : "") + results.length + " kết quả" : "Không tìm thấy. Thử tên ngắn hơn hoặc mã trên thẻ."}
        <button type="button" onClick={() => {setValue("");document.getElementById("p507-destination")?.focus()}}>Xóa</button>
      </div>
      {results.slice(0, limit).map(item => <a key={item.id} href={item.href}
        onClick={event => onNavigate(event, item.href)}>
        <span>{item.label}<small>{item.id}</small></span><ArrowRight size={16} aria-hidden="true"/>
      </a>)}
      {results.length>5 && <button type="button" className="btn btn-secondary finder-more"
        onClick={()=>{
          if(limit>=results.length){setLimit(5);document.getElementById("p507-destination")?.focus();return}
          setLimit(limit+5);
          requestAnimationFrame(()=>document.querySelectorAll<HTMLAnchorElement>(".home-finder a")[limit]?.focus());
        }}>{limit>=results.length?"Thu gọn kết quả":"Xem thêm "+Math.min(5,results.length-limit)+" kết quả"}</button>}
    </>}
  </div>;
}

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
              <span className="badge badge-info">AIRC · Tham quan 3D</span>
            </div>

            <h1>Khám phá phòng nghiên cứu P507</h1>

            <p className="prose-measure" style={{ fontSize: "1.03rem" }}>
              Chọn một khu vực trên sơ đồ hoặc vào phòng để xem thiết bị và sản phẩm nghiên cứu.
              {agentsEnabled && " Bạn có thể hỏi hướng dẫn viên bằng chữ hoặc giọng nói."}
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
                  Có thể xem mô hình 3D. Chưa kết nối dữ liệu phòng.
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

            {agentsEnabled && <ObjectFinder onNavigate={onNavigate} />}
            <div className="home-meta-strip">
              <div className="home-meta-item">
                <strong className="tabular">
                  {summary.status === "ready" && summary.p507ObjectCount !== null
                    ? `${summary.p507ObjectCount} đối tượng Catalog đã kiểm chứng`
                    : summary.status === "unseeded"
                      ? "Chưa có dữ liệu P507"
                      : summary.status === "invalid_mapping"
                        ? "Dữ liệu chưa khớp mô hình"
                        : summary.status === "loading"
                          ? "Đang kiểm tra dữ liệu…"
                          : "Dữ liệu phòng ngoại tuyến"}
                </strong>
                <span>150 đối tượng · Mô hình R5 Compact</span>
              </div>
              <div className="home-meta-item">
                <strong style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <span>Lịch phòng P507</span>
                  <RoomScheduleBadge status={scheduleVal?.status} />
                </strong>
                <span>
                  {scheduleVal?.activity ??
                    (summary.status === "ready"
                      ? "Chưa có lịch phòng công khai"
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
              <h2>Cách tham quan</h2>
              <p className="prose-measure" style={{ marginTop: "6px" }}>
                Dùng trình duyệt để bắt đầu. Nếu máy không dựng được cảnh, bạn vẫn có thể tra cứu danh sách đối tượng.
              </p>
            </div>
          </div>

          <div className="capabilities-grid">
            <article className="capability-cell">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                <h3>Web3D trên trình duyệt</h3>
                <span className="badge badge-ok">
                  <CheckCircle2 size={13} aria-hidden="true" />
                  Khả dụng
                </span>
              </div>
              <p style={{ fontSize: "0.9rem" }}>
                Dùng phím mũi tên, WASD hoặc nút trên màn hình. Chọn vật trong cảnh hay trong danh sách để xem thông tin.
              </p>
            </article>

            <article className="capability-cell">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                <h3>Thực tế ảo (WebXR VR)</h3>
                <span className="badge badge-info">
                  <Clock size={13} aria-hidden="true" />
                  Cần kính VR
                </span>
              </div>
              <p style={{ fontSize: "0.9rem" }}>
                Khi kính và trình duyệt hỗ trợ, chọn Vào VR. Dùng tia trỏ để chọn vật và thoát để trở về màn hình 3D.
              </p>
            </article>

            <article className="capability-cell">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                <h3>Thực tế tăng cường (WebXR AR)</h3>
                <span className="badge badge-info">
                  <Clock size={13} aria-hidden="true" />
                  Cần thiết bị AR
                </span>
              </div>
              <p style={{ fontSize: "0.9rem" }}>
                Trên thiết bị tương thích, chọn một mặt phẳng ngang để đặt mô hình phòng thu nhỏ.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="home-section">
        <div className="container">
          <div className="section-heading-row">
            <div>
              <h2>Thông tin và quyền riêng tư</h2>
              <p className="prose-measure" style={{ marginTop: "6px" }}>
                Đây là bản mô phỏng phục vụ nghiên cứu. Trạng thái hiển thị không phải số liệu cảm biến thực địa.
              </p>
            </div>
          </div>

          <div className="twin-pillars">
            <div className="twin-pillar">
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--accent-primary)" }}>
                <Layers size={18} aria-hidden="true" />
                <h3>Dữ liệu trong phòng</h3>
              </div>
              <p style={{ fontSize: "0.9rem" }}>
                Xem lịch phòng, tình trạng thiết bị và thông tin trưng bày. Khi dữ liệu chưa sẵn sàng, màn hình sẽ báo rõ.
              </p>
            </div>

            <div className="twin-pillar">
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--accent-primary)" }}>
                <Compass size={18} aria-hidden="true" />
                <h3>Thông tin từng đối tượng</h3>
              </div>
              <p style={{ fontSize: "0.9rem" }}>
                Mỗi đối tượng có một mã riêng. Dùng mã này để phân biệt các thiết bị cùng tên trong phòng.
              </p>
            </div>

            <div className="twin-pillar">
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--accent-primary)" }}>
                <Eye size={18} aria-hidden="true" />
                <h3>Ghi phiên tự nguyện</h3>
              </div>
              <p style={{ fontSize: "0.9rem" }}>
                Bạn có thể xem phòng mà không ghi phiên. Chỉ bắt đầu ghi khi đã đọc thông báo và đồng ý trong mục Phiên.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
