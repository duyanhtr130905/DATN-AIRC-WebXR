import labels from "../../../../../docs/m6/p507-labels.json" with { type: "json" };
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
  return Object.hasOwn(labels, logicalId) ? labels[logicalId as keyof typeof labels] : logicalId;
}

export function expectedCatalogUuidForLogical(logicalId: string): string | null {
  return P507_CATALOG_UUID_MAP[logicalId] ?? null;
}
