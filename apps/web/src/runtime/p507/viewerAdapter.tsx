import { useState } from "react";
import { labels as chairActionLabels } from "./chairs.ts";
import {
  categorizeLogicalId, describeLogicalId, P507_PLACED_IDS, P507_UNPLACED_SET,
} from "../../features/p507/catalogMetadata.ts";
import { reconcileP507CatalogRows } from "../../features/p507/mappingAdapter.ts";
import { p507RoomIdentity } from "../../features/rooms/registry.ts";
import type { RoomViewerAdapter, ViewerRuntime } from "../viewerAdapter.ts";
import { P507Canvas, useP507Runtime, type P507RuntimeController } from "./P507Stage.tsx";

export const p507Viewer: RoomViewerAdapter<P507RuntimeController & ViewerRuntime> = {
  room: p507RoomIdentity,
  name: "P507",
  heading: "P507 · R5 Compact (150 ID)",
  assetLabel: "R5 Compact",
  geometryLabel: "R5 Compact (150 ID bố trí)",
  geometryEvidence: "E0 PASS",
  legacyVisitor: import.meta.env.MODE !== "guest-preview",
  geometryHeading: "E0",
  interactionHelp: <li><strong>Tương tác ghế (R5):</strong> Chọn ghế <code>P507-CHAIR-*</code> để kéo ghế, ngồi thử hoặc cất ghế (34 ghế bố trí).</li>,
  ObjectActions: P507ChairActions,
  immersiveBlocked: (runtime) => Boolean(runtime.chairRoom?.seat || runtime.chairRoom?.moving),
  xrAvailable: true,
  unplaced: P507_UNPLACED_SET,
  describe: describeLogicalId,
  categorize: categorizeLogicalId,
  catalog: {
    room: p507RoomIdentity,
    name: "P507",
    expectedCount: P507_PLACED_IDS.length,
    unplaced: P507_UNPLACED_SET,
    reconcile: reconcileP507CatalogRows,
  },
  useRuntime(options) {
    const runtime = useP507Runtime(options);
    return { ...runtime, canvasAvailable: Boolean(runtime.xr.store) };
  },
  Canvas: P507Canvas,
};

function P507ChairActions({ runtime, id, disabled }: { runtime: P507RuntimeController; id: string; disabled: boolean }) {
  const [chairMessage, setChairMessage] = useState("");
  const chairs = runtime.chairRoom;
  const chairState = chairs?.state(id);
  if (!chairs || !chairState) return null;
  return (
    <div
      className="panel-subtle"
      style={{ padding: "12px", display: "flex", flexDirection: "column", gap: "8px" }}
      data-testid="chair-actions"
      data-state={chairState}
      data-moving={chairs.moving === id}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <strong style={{ fontSize: "0.84rem" }}>Tương tác ghế R5</strong>
        <span className="badge badge-neutral">
          {chairs.moving === id
            ? "Đang di chuyển"
            : { stored: "Đã cất", "pulled-out": "Đã kéo ra", occupied: "Đang ngồi" }[chairState]}
        </span>
      </div>
      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
        {chairs.actions(id, "web").map((action) => (
          <button
            key={action}
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={disabled || Boolean(chairs.moving)}
            onClick={() => {
              const res = runtime.chairCommandRef.current?.(id, action);
              setChairMessage(res ?? "");
            }}
          >
            {chairActionLabels[action]}
          </button>
        ))}
      </div>
      {chairMessage && (
        <p role="status" style={{ fontSize: "0.8rem", color: "var(--status-warn-fg)" }}>
          {chairMessage}
        </p>
      )}
    </div>
  );
}
