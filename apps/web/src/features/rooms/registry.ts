import p507Package from "../../../../../docs/m6/p507-r5-room-package.json" with { type: "json" };

export interface RoomIdentity {
  roomId: string;
  catalogCode: string;
  packageCode: string;
  slug: string;
  packageRevision: string;
  assetRevision: string;
  manifestDigest: string;
}

export const p507RoomIdentity: RoomIdentity = {
  roomId: p507Package.room.id,
  catalogCode: p507Package.routing.catalog_code,
  packageCode: p507Package.room.code,
  slug: p507Package.routing.slug,
  packageRevision: p507Package.revision,
  assetRevision: p507Package.asset_revision,
  manifestDigest: p507Package.manifest.sha256,
};

export function roomHref(slug: string): string {
  return `/visit/${slug}`;
}

export function visitSlug(pathname: string): string | null {
  return /^\/visit\/([a-z0-9][a-z0-9-]{0,63})$/.exec(pathname)?.[1] ?? null;
}
