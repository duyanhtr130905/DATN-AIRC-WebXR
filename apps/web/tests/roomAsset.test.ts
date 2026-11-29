import assert from 'node:assert/strict'
import { test } from 'node:test'

import { fetchVerifiedRoomAsset } from '../src/app/roomAsset.ts'

test('room asset checks origin, bytes and digest and honors cancellation', async (t) => {
  const origin = 'https://airc.test'
  Object.defineProperty(globalThis, 'location', { configurable: true, value: new URL(origin) })
  t.after(() => Reflect.deleteProperty(globalThis, 'location'))
  const data = new Uint8Array([1, 2, 3])
  const digest = await crypto.subtle.digest('SHA-256', data)
  const asset = { file: 'room.glb', bytes: 3, sha256: Buffer.from(digest).toString('hex') }
  const bundle = new URL('/room-packages/one/r1/', origin)
  const controller = new AbortController()
  const fetchMock = t.mock.method(globalThis, 'fetch', async (url: RequestInfo | URL, options?: RequestInit) => {
    assert.equal(String(url), new URL(asset.file, bundle).href)
    assert.equal(options?.redirect, 'error')
    assert.equal(options?.credentials, 'omit')
    assert.equal(options?.signal, controller.signal)
    return new Response(data)
  })
  const load = (identity = asset, url = bundle) => fetchVerifiedRoomAsset(url, identity, controller.signal)
  assert.deepEqual(new Uint8Array(await load()), data)
  await assert.rejects(load({ ...asset, bytes: 4 }), /size mismatch/)
  await assert.rejects(load({ ...asset, sha256: '0'.repeat(64) }), /digest mismatch/)
  await assert.rejects(load({ ...asset, file: '../room.glb' }), /descriptor/)
  await assert.rejects(load(asset, new URL('https://other.test/')), /descriptor/)
  await assert.rejects(load({ ...asset, bytes: 2 }), /size mismatch/)
  assert.equal(fetchMock.mock.callCount(), 4)
  controller.abort()
  await assert.rejects(load(), { name: 'AbortError' })
  assert.equal(fetchMock.mock.callCount(), 4)
})
