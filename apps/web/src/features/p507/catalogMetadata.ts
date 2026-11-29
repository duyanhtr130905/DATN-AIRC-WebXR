import mapping from "../../app/p507-mapping.json" with { type: "json" };

export type ObjectCategory = "equipment" | "exhibit" | "furniture" | "architecture";

export interface SpacePlaceholder {
  code: string;
  name: string;
  description: string;
  dimensionsLabel: string;
  availability: "unverified";
  availabilityNote: string;
}

export const P507_ROOM_ID = mapping.room_id;
export const P507_ROOM_CODE = "DEMO-P507";
export const P507_MAPPING_REVISION = mapping.revision;
export const P507_EVIDENCE_REF = mapping.evidence_ref;
export const R4_LOGICAL_TO_UUID: Record<string, string> = mapping.objects;
export const R4_UUID_TO_LOGICAL: Record<string, string> = Object.fromEntries(
  Object.entries(mapping.objects).map(([logicalId, uuid]) => [uuid, logicalId]),
);
export const UNPLACED_R4_IDS = ["P507-CHAIR-C-09", "P507-CHAIR-C-10"] as const;

export const R5_NEW_LOGICAL_IDS = [
  "P507-COMPUTER-01",
  "P507-COMPUTER-02",
  "P507-COMPUTER-03",
  "P507-COMPUTER-04",
  "P507-COMPUTER-05",
  "P507-COMPUTER-06",
  "P507-PRINTER-01",
  "P507-TEA-SET-01",
  "P507-ORCHID-01",
  "P507-POSTER-01",
  "P507-POSTER-02",
  "P507-POSTER-03",
  "P507-POSTER-04",
  "P507-POSTER-05",
  "P507-CLOCK-01",
  "P507-COFFEE-MAKER-01",
  "P507-SPRAY-BOTTLE-01",
  "P507-SHELF-CANISTER-01",
  "P507-SHELF-BASKET-01",
  "P507-SHELF-DISHES-01",
  "P507-SHELF-BOX-01",
  "P507-SHELF-DETERGENT-01",
  "P507-SHELF-DETERGENT-02",
  "P507-SHELF-UTENSILS-01",
  "P507-SHELF-BOTTLE-01",
  "P507-WATER-JUG-01",
  "P507-WATER-JUG-02",
  "P507-WATER-JUG-03",
  "P507-WATER-JUG-04",
] as const;

export const R5_NEW_ID_SET = new Set<string>(R5_NEW_LOGICAL_IDS);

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

export function catalogUuidForLogical(logicalId: string): string | null {
  return R4_LOGICAL_TO_UUID[logicalId] ?? null;
}

export function isNewR5UnmappedId(logicalId: string): boolean {
  return R5_NEW_ID_SET.has(logicalId);
}
