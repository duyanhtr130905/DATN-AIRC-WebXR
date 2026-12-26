import type { Object3D, Texture } from "three"
import { readCredentials } from "../shared/readCredentials.ts";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js"

const maxRoomAssetBytes = 50_000_000

export interface RoomAssetIdentity {
  file: string
  bytes: number
  sha256: string
}

/** Fetch approved same-origin bundle bytes before passing them to GLTFLoader.parse. */
export async function fetchVerifiedRoomAsset(
  bundle: URL,
  identity: RoomAssetIdentity,
  signal?: AbortSignal,
): Promise<ArrayBuffer> {
  if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,95}$/.test(identity.file)
      || !/^[0-9a-f]{64}$/.test(identity.sha256)
      || !Number.isSafeInteger(identity.bytes) || identity.bytes <= 0
      || bundle.origin !== globalThis.location.origin || !bundle.pathname.endsWith('/')) {
    throw new Error('Invalid room asset descriptor')
  }
  if (identity.bytes > maxRoomAssetBytes) throw new Error('Room asset exceeds size budget')
  signal?.throwIfAborted()
  const response = await fetch(new URL(identity.file, bundle), { signal, redirect: 'error', credentials: readCredentials })
  if (!response.ok || !response.body) throw new Error('Room asset unavailable (HTTP ' + response.status + ')')
  const reader = response.body.getReader()
  const cancel = () => { void reader.cancel(signal?.reason).catch(() => {}) }
  signal?.addEventListener('abort', cancel, { once: true })
  const bytes = new Uint8Array(identity.bytes)
  let offset = 0
  try {
    signal?.throwIfAborted()
    for (;;) {
      const { done, value } = await reader.read()
      signal?.throwIfAborted()
      if (done) break
      if (value.length > bytes.length - offset) throw new Error('Room asset SHA-256/size mismatch')
      bytes.set(value, offset)
      offset += value.length
    }
  } finally {
    signal?.removeEventListener('abort', cancel)
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
  if (offset !== bytes.length) throw new Error('Room asset SHA-256/size mismatch')
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  signal?.throwIfAborted()
  const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
  if (hash !== identity.sha256) throw new Error('Room asset SHA-256 digest mismatch')
  return bytes.buffer
}

const disposedRooms = new WeakSet<Object3D>()

// Each loaded GLTF owns its resources. Meshes within that GLTF can share them.
export function disposeRoom(room: Object3D) {
    if (disposedRooms.has(room)) return;
    disposedRooms.add(room);
    const resources = new Set<{ dispose(): void }>();
    room.traverse(node => {
        if (!("isMesh" in node) || !("geometry" in node) || !("material" in node)) return;
        resources.add(node.geometry as { dispose(): void });
        for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
            resources.add(material);
            for (const value of Object.values(material)) {
                if (value && (value as Texture).isTexture) resources.add(value as Texture);
            }
        }
    });
    resources.forEach(resource => resource.dispose());
}

export async function parseVerifiedRoom<T>(
  bytes: ArrayBuffer,
  bundle: URL,
  signal: AbortSignal | undefined,
  validate: (gltf: GLTF) => T,
): Promise<T> {
  signal?.throwIfAborted()
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
  signal?.throwIfAborted()
  const gltf = await new GLTFLoader().parseAsync(bytes, bundle.href)
  try {
    signal?.throwIfAborted()
    return validate(gltf)
  } catch (error) {
    disposeRoom(gltf.scene)
    throw error
  }
}

function requireGlb(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}

export function validateEmbeddedGlb(bytes: ArrayBuffer, label: string) {
    requireGlb(bytes.byteLength >= 20, `${label} GLB is truncated`);
    const header = new DataView(bytes);
    const jsonLength = header.getUint32(12, true);
    requireGlb(header.getUint32(0, true) === 0x46546c67 && header.getUint32(4, true) === 2 &&
        header.getUint32(8, true) === bytes.byteLength && header.getUint32(16, true) === 0x4e4f534a &&
        jsonLength <= bytes.byteLength - 20, `Invalid ${label} GLB header`);
    const content = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 20, jsonLength)));
    for (const embedded of [...(content.buffers ?? []), ...(content.images ?? [])]) {
        requireGlb(embedded.uri === undefined, `${label} GLB declares an external or URI resource`);
    }
}
