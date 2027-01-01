import { normalizeObjectSearch } from "../features/rooms/objectSearch.ts";
import { useMemo, useState, type MouseEvent } from "react";
import { ArrowRight, Lock, Search } from "lucide-react";
import { RoomAvailabilityBadge, RoomScheduleBadge } from "../components/StatusBadge.tsx";
import {
  P507_PLACED_IDS,
  P507_R5_DIMENSIONS_LABEL,
  P507_ROOM_CODE,
  P507_ROOM_ID,
  UNSURVEYED_AIRC_SPACES,
} from "../features/p507/catalogMetadata.ts";
import { formatTimestampVi } from "../features/p507/timeFormat.ts";
import { useSpacesSummary } from "../features/p507/useP507DigitalTwin.ts";
import { p507RoomIdentity, roomHref } from "../features/rooms/registry.ts";

interface SpacesPageProps {
  onNavigate: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
}

interface SpaceEntry {
  id: string;
  code: string;
  name: string;
  description: string;
  dimensionsLabel: string;
  available: boolean;
  visitHref?: string;
  availabilityNote: string;
  objectCountLabel: string;
  updatedAtLabel: string;
  sourceKind: string;
  scheduleStatus?: string;
  scheduleActivity?: string;
}

export function SpacesPage({ onNavigate }: SpacesPageProps) {
  const summary = useSpacesSummary();
  const [filter, setFilter] = useState<"all" | "available" | "unverified">("all");
  const [query, setQuery] = useState("");

  const spaces = useMemo<SpaceEntry[]>(() => {
    const scheduleVal = summary.p507Schedule?.value as
      | { status?: string; activity?: string }
      | undefined;

    const p507Api = summary.p507Room;
    const p507AvailabilityNote =
      summary.status === "ready"
        ? "Đã đối chiếu 150 đối tượng với mô hình R5. Dữ liệu mô phỏng."
        : summary.status === "invalid_mapping"
          ? summary.errorMessage
          : summary.status === "unseeded"
            ? summary.errorMessage
            : summary.status === "loading"
              ? "Đang kiểm tra kết nối Catalog API…"
              : "Chưa kết nối dữ liệu phòng. Bạn vẫn có thể mở cảnh 3D.";

    const p507Entry: SpaceEntry = {
      id: p507Api?.id ?? P507_ROOM_ID,
      code: p507Api?.code ?? P507_ROOM_CODE,
      name: p507Api?.name ?? "Phòng nghiên cứu P507 (R5 Compact)",
      description:
        "Tham quan phòng thí nghiệm bằng trình duyệt hoặc thiết bị WebXR. Chọn một trong 34 ghế mô phỏng để thử ngồi.",
      dimensionsLabel: P507_R5_DIMENSIONS_LABEL,
      available: true,
      visitHref: roomHref(p507RoomIdentity.slug),
      availabilityNote: p507AvailabilityNote,
      objectCountLabel:
        summary.status === "ready" && summary.p507ObjectCount !== null
          ? `${summary.p507ObjectCount} đối tượng Catalog đã kiểm chứng (R5)`
          : `${P507_PLACED_IDS.length} đối tượng bố trí trong gói R5 cục bộ`,
      updatedAtLabel: p507Api?.updated_at ? formatTimestampVi(p507Api.updated_at) : "Chưa đồng bộ API",
      sourceKind: p507Api?.source_kind ?? "synthetic / provisional",
      scheduleStatus: scheduleVal?.status,
      scheduleActivity: scheduleVal?.activity,
    };

    if (import.meta.env.MODE === "guest-preview") return [p507Entry];

    const extraCatalogRooms: SpaceEntry[] = summary.rooms
      .filter((r) => r.id !== P507_ROOM_ID)
      .map((r) => ({
        id: r.id,
        code: r.code,
        name: r.name,
        description: r.metadata.description ?? "Không gian từ Catalog API (synthetic).",
        dimensionsLabel: "Theo Catalog API",
        available: false,
        availabilityNote: "Không gian thử nghiệm Catalog, chưa có scene P507/WebXR riêng.",
        objectCountLabel: "Xem qua M1-C Vertical Slice",
        updatedAtLabel: formatTimestampVi(r.updated_at),
        sourceKind: r.source_kind,
      }));

    const placeholders: SpaceEntry[] = UNSURVEYED_AIRC_SPACES.map((item) => ({
      id: item.code,
      code: item.code,
      name: item.name,
      description: item.description,
      dimensionsLabel: item.dimensionsLabel,
      available: false,
      availabilityNote: item.availabilityNote,
      objectCountLabel: "Chưa có dữ liệu khảo sát",
      updatedAtLabel: "Chưa khảo sát",
      sourceKind: "unverified",
    }));

    return [p507Entry, ...extraCatalogRooms, ...placeholders];
  }, [summary]);

  const filteredRooms = useMemo(() => {
    const q = normalizeObjectSearch(query.trim());
    return spaces.filter((room) => {
      if (filter === "available" && !room.available) return false;
      if (filter === "unverified" && room.available) return false;
      if (!q) return true;
      return (
        normalizeObjectSearch(room.name).includes(q) ||
        normalizeObjectSearch(room.code).includes(q) ||
        normalizeObjectSearch(room.description).includes(q)
      );
    });
  }, [spaces, filter, query]);

  return (
    <main>
      <section className="page-header-band">
        <div className="container">
          <h1>Lựa chọn không gian AIRC</h1>
          <p className="prose-measure" style={{ marginTop: "8px" }}>
            Mở <strong>P507</strong> để tham quan. Các phòng chưa khảo sát sẽ được đánh dấu riêng.
          </p>
        </div>
      </section>

      <section className="container" style={{ paddingBottom: "48px" }}>
        <div className="spaces-toolbar">
          <div className="filter-tabs" role="group" aria-label="Lọc trạng thái không gian">
            <button
              type="button"
              className="filter-tab"
              aria-pressed={filter === "all"}
              onClick={() => setFilter("all")}
            >
              Tất cả ({spaces.length})
            </button>
            <button
              type="button"
              className="filter-tab"
              aria-pressed={filter === "available"}
              onClick={() => setFilter("available")}
            >
              Khả dụng ({spaces.filter((r) => r.available).length})
            </button>
            <button
              type="button"
              className="filter-tab"
              aria-pressed={filter === "unverified"}
              onClick={() => setFilter("unverified")}
            >
              Chưa khảo sát ({spaces.filter((r) => !r.available).length})
            </button>
          </div>

          <div className="field" style={{ width: "min(340px, 100%)" }}>
            <label htmlFor="spaces-search" className="sr-only">
              Tìm kiếm phòng theo tên hoặc mã
            </label>
            <div style={{ position: "relative" }}>
              <Search
                size={16}
                aria-hidden="true"
                style={{
                  position: "absolute",
                  left: "12px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--ink-muted)",
                }}
              />
              <input
                id="spaces-search"
                type="search"
                className="input"
                style={{ paddingLeft: "36px", paddingRight: query ? "56px" : "12px" }}
                placeholder="Tìm mã phòng hoặc mô tả…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && <button type="button" className="search-reset" aria-label="Xóa từ khóa phòng"
                onClick={()=>{setQuery("");document.getElementById("spaces-search")?.focus()}}>Xóa</button>}
            </div>
          </div>
        </div>

        <p className="space-count" role="status">{filteredRooms.length} / {spaces.length} không gian
          <span> · Có thể mở {filteredRooms.filter(room=>room.available).length} phòng trong danh sách này</span>
        </p>
        {filteredRooms.length === 0 ? (
          <div className="panel" style={{ padding: "32px", textAlign: "center" }}>
            <p style={{ fontWeight: 600, color: "var(--ink-primary)" }}>
              Không tìm thấy không gian phù hợp với bộ lọc hiện tại.
            </p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ marginTop: "12px" }}
              onClick={() => {
                setFilter("all");
                setQuery("");
              }}
            >
              Đặt lại bộ lọc
            </button>
          </div>
        ) : (
          <div className="spaces-list">
            {filteredRooms.map(({ visitHref, ...room }) => (
              <article
                key={room.id}
                className="space-row"
                data-available={room.available}
                data-room-code={room.code}
              >
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "8px" }}>
                    <span className="badge badge-neutral mono">{room.code}</span>
                    <RoomAvailabilityBadge available={room.available} />
                    {room.available && <RoomScheduleBadge status={room.scheduleStatus} />}
                  </div>

                  <h2>{room.name}</h2>
                  <p style={{ marginTop: "6px", maxWidth: "66ch", fontSize: "0.92rem" }}>
                    {room.description}
                  </p>

                  <div className="space-meta-list">
                    <div>
                      <span style={{ color: "var(--ink-muted)" }}>Kích thước: </span>
                      <strong style={{ color: "var(--ink-primary)" }}>{room.dimensionsLabel}</strong>
                    </div>
                    <div>
                      <span style={{ color: "var(--ink-muted)" }}>Đối tượng: </span>
                      <strong className="tabular" style={{ color: "var(--ink-primary)" }}>
                        {room.objectCountLabel}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: "var(--ink-muted)" }}>Cập nhật: </span>
                      <span className="tabular">{room.updatedAtLabel}</span>
                    </div>
                  </div>

                  {room.available && room.scheduleActivity && (
                    <p style={{ marginTop: "8px", fontSize: "0.86rem", color: "var(--accent-primary)", fontWeight: 500 }}>
                      Lịch hiện tại: {room.scheduleActivity}
                    </p>
                  )}

                  <p style={{ marginTop: "8px", fontSize: "0.83rem", color: "var(--ink-muted)" }}>
                    {room.availabilityNote}
                  </p>
                </div>

                <div className="space-actions">
                  {visitHref ? (
                    <a
                      href={visitHref}
                      className="btn btn-primary btn-lg"
                      onClick={(e) => onNavigate(e, visitHref)}
                    >
                      <span>Mở không gian 3D {room.code === P507_ROOM_CODE ? p507RoomIdentity.packageCode : room.code}</span>
                      <ArrowRight size={17} aria-hidden="true" />
                    </a>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        disabled
                        aria-disabled="true"
                        title={room.availabilityNote}
                      >
                        <Lock size={15} aria-hidden="true" />
                        <span>Chưa khả dụng</span>
                      </button>
                      <span style={{ fontSize: "0.78rem", color: "var(--ink-muted)", textAlign: "right" }}>
                        Chờ khảo sát &amp; xác nhận quyền
                      </span>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
