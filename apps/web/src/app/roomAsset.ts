export interface RoomAssetIdentity {
  file: string
  bytes: number
  sha256: string
}

/** Fetch approved same-origin bundle bytes before passing them to GLTFLoader.parse. */
export async function fetchVerifiedRoomAsset(
  bundle: URL,
  identity: RoomAssetIdentity,
  signal: AbortSignal,
): Promise<ArrayBuffer> {
  if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,95}$/.test(identity.file)
      || !/^[0-9a-f]{64}$/.test(identity.sha256)
      || !Number.isSafeInteger(identity.bytes) || identity.bytes <= 0
      || bundle.origin !== globalThis.location.origin || !bundle.pathname.endsWith('/')) {
    throw new Error('Invalid room asset descriptor')
  }
  const response = await fetch(new URL(identity.file, bundle), { signal, redirect: 'error' })
  if (!response.ok) throw new Error('Room asset unavailable')
  const bytes = await response.arrayBuffer()
  if (bytes.byteLength !== identity.bytes) throw new Error('Room asset size mismatch')
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  signal.throwIfAborted()
  const hash = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
  if (hash !== identity.sha256) throw new Error('Room asset digest mismatch')
  return bytes
}
