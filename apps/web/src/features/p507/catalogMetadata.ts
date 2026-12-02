import p507Package from "../../../../../docs/m6/p507-r5-room-package.json" with { type: "json" };
import r4Mapping from "../../app/p507-mapping.json" with { type: "json" };
import r5Mapping from "../../app/p507-r5-mapping.json" with { type: "json" };
import { p507RoomIdentity } from "../rooms/registry.ts";

const p507Ids = Object.keys(p507Package.catalog);

export type ObjectCategory = "equipment" | "exhibit" | "furniture" | "architecture";

export interface SpacePlaceholder {
  code: string;
  name: string;
  description: string;
  dimensionsLabel: string;
  availability: "unverified";
  availabilityNote: string;
}

export const P507_ROOM_ID = p507RoomIdentity.roomId;
export const P507_ROOM_CODE = p507RoomIdentity.catalogCode;
export const P507_PACKAGE_CODE = p507RoomIdentity.packageCode;
export const P507_PACKAGE_REVISION = p507RoomIdentity.packageRevision;
export const P507_ASSET_REVISION = p507RoomIdentity.assetRevision;
export const P507_R5_DIMENSIONS_LABEL = "7,26 × 10,76 × 3,50 m";

export const R4_EVIDENCE_REF = r4Mapping.evidence_ref;
export const R5_EVIDENCE_REF = r5Mapping.evidence_ref;

export const P507_PLACED_IDS: readonly string[] = p507Ids;
export const P507_PLACED_ID_SET = new Set<string>(p507Ids);
export const P507_CATALOG_UUID_MAP: Record<string, string> = p507Package.catalog;
export const P507_UNPLACED_IDS: readonly string[] = r5Mapping.unplaced;
export const P507_UNPLACED_SET = new Set<string>(r5Mapping.unplaced);
export const R5_ADDITION_SPECS: Record<string, { id: string; type: string }> = r5Mapping.additions;

export const UNSURVEYED_AIRC_SPACES: SpacePlaceholder[] = [
  {
    code: "AIRC-R02",
    name: "Không gian nghiên cứu AIRC #2 (Chưa khảo sát)",
    description:
      "Chỗ dành sẵn theo yêu cầu mở rộng tối thiểu 3 phòng thực tại mốc nghiệm thu M6. Chưa có dữ liệu khảo sát hình học và danh mục đối tượng.",
    dimensionsLabel: "Chưa khảo sát thực địa",
    availability: "unverified",
    availabilityNote: "Issue #1 · Chờ khảo sát hình học, ảnh tham chiếu và xác nhận quyền sử dụng dữ liệu từ AIRC.",
  },
  {
    code: "AIRC-R03",
    name: "Không gian trưng bày / lab AIRC #3 (Chưa khảo sát)",
    description:
      "Chỗ dành sẵn cho phòng thực thứ ba theo KPI MT1-01 (≥ 3 phòng). Không dựng mô hình giả hoặc nhân bản P507.",
    dimensionsLabel: "Chưa khảo sát thực địa",
    availability: "unverified",
    availabilityNote: "Issue #1 · Chờ khảo sát hình học, ảnh tham chiếu và xác nhận quyền sử dụng dữ liệu từ AIRC.",
  },
];

export function categorizeLogicalId(logicalId: string): ObjectCategory {
  if (
    /^P507-(AC|CAMERA|COMPUTER|DOOR-LEAF|FAN|FRIDGE|LIGHT|PRINTER|PROJECTOR|TV|WATER-DISPENSER|COFFEE-MAKER|CLOCK)/.test(
      logicalId,
    )
  ) {
    return "equipment";
  }
  if (
    /^P507-(DISPLAY|FRAME|HEX-GROUP|LOGO-SILHOUETTE|POSTER|ORCHID|TEA-SET)/.test(logicalId)
  ) {
    return "exhibit";
  }
  if (/^P507-(WINDOW|BLIND|DOOR)/.test(logicalId)) {
    return "architecture";
  }
  return "furniture";
}

export function describeLogicalId(logicalId: string): string {
  if (logicalId === "P507-TV-LARGE") return "Màn hình trình chiếu chính (TV lớn)";
  if (logicalId === "P507-TV-LARGE-MOUNT") return "Giá treo màn hình TV lớn";
  if (logicalId === "P507-TV-SMALL") return "Màn hình phụ trên kệ tiện ích";
  if (logicalId === "P507-PROJECTOR-01") return "Máy chiếu trần";
  if (logicalId === "P507-LOGO-SILHOUETTE") return "Tường nhận diện AIRC";
  if (logicalId === "P507-FRIDGE") return "Tủ lạnh khu tiện ích";
  if (logicalId === "P507-CABINET-FILES") return "Tủ hồ sơ cao tường Tây";
  if (logicalId === "P507-CABINET-LOW") return "Tủ thấp cạnh màn hình";
  if (logicalId === "P507-UTILITY-SHELF") return "Kệ tiện ích bốn tầng";
  if (logicalId === "P507-WHITEBOARD") return "Bảng viết thảo luận";
  if (logicalId === "P507-SHOE-RACK") return "Kệ giày gần cửa vào";
  if (logicalId === "P507-WASTE-BIN") return "Thùng rác khu tiện ích";
  if (logicalId === "P507-WATER-DISPENSER") return "Cây nước nóng lạnh";
  if (logicalId === "P507-CAMERA-01") return "Camera quan sát trần";
  if (logicalId === "P507-PRINTER-01") return "Máy in bắc cầu A03–A06";
  if (logicalId === "P507-ORCHID-01") return "Chậu hoa lan trang trí";
  if (logicalId === "P507-TEA-SET-01") return "Bộ ấm trà tiếp khách";
  if (logicalId === "P507-CLOCK-01") return "Đồng hồ treo tường";
  if (logicalId === "P507-COFFEE-MAKER-01") return "Máy pha cà phê tầng 1";
  if (logicalId === "P507-SPRAY-BOTTLE-01") return "Bình xịt vệ sinh trên kệ";
  if (logicalId === "P507-SHELF-CANISTER-01") return "Hộp đựng trên kệ tiện ích";
  if (logicalId === "P507-SHELF-BASKET-01") return "Giỏ đựng trên kệ tiện ích";
  if (logicalId === "P507-SHELF-DISHES-01") return "Khay bát đĩa trên kệ";
  if (logicalId === "P507-SHELF-BOX-01") return "Hộp vật tư trên kệ";
  if (logicalId === "P507-SHELF-UTENSILS-01") return "Hộp dụng cụ trên kệ";
  if (logicalId === "P507-SHELF-BOTTLE-01") return "Chai đựng trên kệ tiện ích";
  if (logicalId.startsWith("P507-SHELF-DETERGENT-")) return `Chai dung dịch kệ ${logicalId.slice(-2)}`;
  if (logicalId.startsWith("P507-AC-")) return `Điều hòa không khí ${logicalId.slice(-2)}`;
  if (logicalId.startsWith("P507-FAN-")) return `Quạt trần ${logicalId.slice(-2)}`;
  if (logicalId.startsWith("P507-LIGHT-")) return `Đèn trần ${logicalId.slice(-2)}`;
  if (logicalId.startsWith("P507-WINDOW-")) return `Cửa sổ tường Đông ${logicalId.slice(-2)}`;
  if (logicalId.startsWith("P507-BLIND-")) return `Rèm cửa sổ ${logicalId.slice(-2)}`;
  if (logicalId.startsWith("P507-DOOR-LEAF-")) return `Cánh cửa ra vào ${logicalId.slice(-2)}`;
  if (logicalId.startsWith("P507-DESK-")) return `Bàn làm việc ${logicalId.slice(10)}`;
  if (logicalId.startsWith("P507-CHAIR-")) return `Ghế làm việc ${logicalId.slice(11)}`;
  if (logicalId.startsWith("P507-COMPUTER-")) return `Bộ máy tính ${logicalId.slice(-2)}`;
  if (logicalId.startsWith("P507-POSTER-")) return `Tranh treo tường ${logicalId.slice(-2)}`;
  if (logicalId.startsWith("P507-DISPLAY-")) return `Khu trưng bày ${logicalId.slice(-2)}`;
  if (logicalId.startsWith("P507-WATER-JUG-")) return `Bình nước đáy kệ ${logicalId.slice(-2)}`;
  if (logicalId.startsWith("P507-FRAME-")) return `Khung ảnh ${logicalId.slice(11)}`;
  if (logicalId.startsWith("P507-HEX-GROUP-")) return `Cụm lục giác ${logicalId.slice(-1)}`;
  return logicalId;
}

export function expectedCatalogUuidForLogical(logicalId: string): string | null {
  return P507_CATALOG_UUID_MAP[logicalId] ?? null;
}
