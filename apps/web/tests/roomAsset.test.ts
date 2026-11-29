import assert from 'node:assert/strict'
import { test } from 'node:test'

import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Texture } from 'three'

import { disposeRoom, fetchVerifiedRoomAsset, parseVerifiedRoom } from '../src/app/roomAsset.ts'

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
  await assert.rejects(load({ ...asset, bytes: 50_000_001 }), /size budget/)
  assert.equal(fetchMock.mock.callCount(), 4)
  controller.abort()
  await assert.rejects(load(), { name: 'AbortError' })
  assert.equal(fetchMock.mock.callCount(), 4)
})

test('aborting an active asset stream cancels its reader', async (t) => {
  Object.defineProperty(globalThis, 'location', { configurable: true, value: new URL('https://airc.test') })
  t.after(() => Reflect.deleteProperty(globalThis, 'location'))
  const controller = new AbortController()
  let cancelled = false
  let started!: () => void
  const reading = new Promise<void>(resolve => { started = resolve })
  t.mock.method(globalThis, 'fetch', async () => new Response(new ReadableStream({
    pull() { started() },
    cancel() { cancelled = true },
  })))
  const pending = fetchVerifiedRoomAsset(new URL('https://airc.test/'), {
    file: 'room.glb', bytes: 3, sha256: '0'.repeat(64),
  }, controller.signal)
  await reading
  controller.abort()
  await assert.rejects(pending, { name: 'AbortError' })
  assert.equal(cancelled, true)
})

test('one room disposes shared mesh resources once even if cleanup is requested twice', () => {
  const model = new Group()
  const texture = new Texture()
  const material = new MeshBasicMaterial({ map: texture })
  const geometry = new BoxGeometry()
  model.add(new Mesh(geometry, material), new Mesh(geometry, material))
  const counts = [0, 0, 0]
  ;[geometry, material, texture].forEach((resource, index) => {
    resource.addEventListener('dispose', () => { counts[index]++ })
  })
  disposeRoom(model)
  disposeRoom(model)
  assert.deepEqual(counts, [1, 1, 1])
})

test('room parsing rejects aborted and invalid input and propagates validation failure', async () => {
  const bundle = new URL('https://airc.test/')
  const content = new TextEncoder().encode(JSON.stringify({ asset: { version: '2.0' }, scenes: [{}] }))
  const controller = new AbortController()
  controller.abort()
  const unexpected = () => assert.fail('validation must not run')
  await assert.rejects(parseVerifiedRoom(content.buffer, bundle, controller.signal, unexpected), { name: 'AbortError' })
  await assert.rejects(parseVerifiedRoom(new ArrayBuffer(0), bundle, undefined, unexpected))
  await assert.rejects(parseVerifiedRoom(content.buffer, bundle, undefined, () => {
    throw new Error('package validation rejected the scene')
  }), /package validation rejected the scene/)
})

test('a late decoded scene is disposed after cancellation', async (t) => {
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
  const controller = new AbortController()
  const scene = new Group()
  const geometry = new BoxGeometry()
  scene.add(new Mesh(geometry, new MeshBasicMaterial()))
  let disposals = 0
  geometry.addEventListener('dispose', () => { disposals++ })
  let decoded!: (value: Awaited<ReturnType<GLTFLoader['parseAsync']>>) => void
  let started!: () => void
  const processing = new Promise<void>(resolve => { started = resolve })
  t.mock.method(GLTFLoader.prototype, 'parseAsync', () => {
    started()
    return new Promise(resolve => { decoded = resolve })
  })
  const pending = parseVerifiedRoom(new ArrayBuffer(0), new URL('https://airc.test/'), controller.signal,
    () => assert.fail('cancelled scene must never be validated'))
  await processing
  controller.abort()
  decoded({ scene } as Awaited<ReturnType<GLTFLoader['parseAsync']>>)
  await assert.rejects(pending, { name: 'AbortError' })
  assert.equal(disposals, 1)
})
