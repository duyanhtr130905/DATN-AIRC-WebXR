import type { Mode } from "./p507/session.ts";
import type { ComponentType, ReactNode } from "react";
import type { RoomIdentity } from "../features/rooms/registry.ts";
import type { RoomCatalogProfile } from "../features/p507/useP507DigitalTwin.ts";
import type { ObjectCategory } from "../features/p507/catalogMetadata.ts";
import type { P507RuntimeController } from "./p507/P507Stage.tsx";

export interface ViewerRuntime extends Pick<
  P507RuntimeController,
  "assetError" | "retryAsset" | "ids" | "details" | "dimensionsLabel" |
  "controlsRef"
> {
  revision: string;
  asset?: { hash: string; geometry: { placedIDs: number } };
  canvasAvailable: boolean;
  xr: Pick<P507RuntimeController["xr"], "active" | "contextLost" | "status" | "support" |
    "exit" | "restoredContext"> & { enter(mode: Mode): void };
}

export interface ViewerCanvasProps<T extends ViewerRuntime> {
  runtime: T;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onBlocked: (reason: string | null) => void;
  onFirstRender?: (calls: number) => void;
  onAttachRenderer?: (ready: boolean) => void;
}

export interface RoomViewerAdapter<T extends ViewerRuntime> {
  room: RoomIdentity;
  catalog: RoomCatalogProfile;
  name: string;
  heading: string;
  assetLabel: string;
  geometryLabel: string;
  geometryEvidence: string;
  unplaced: ReadonlySet<string>;
  legacyVisitor?: boolean;
  geometryHeading?: string;
  interactionHelp?: ReactNode;
  ObjectActions?: ComponentType<{ runtime: T; id: string; disabled: boolean }>;
  immersiveBlocked?: (runtime: T) => boolean;
  xrAvailable: boolean;
  describe(id: string): string;
  categorize(id: string): ObjectCategory;
  useRuntime(options: { onClearSelection: () => void }): T;
  Canvas: ComponentType<ViewerCanvasProps<T>>;
}
