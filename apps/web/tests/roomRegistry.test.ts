import assert from "node:assert/strict";
import test from "node:test";
import { p507RoomIdentity, roomHref, visitSlug } from "../src/features/rooms/registry.ts";

test("visit routes preserve distinct package, Catalog and route identities", () => {
  assert.equal(p507RoomIdentity.packageCode, "P507");
  assert.equal(p507RoomIdentity.catalogCode, "DEMO-P507");
  assert.equal(visitSlug(roomHref(p507RoomIdentity.slug)), "p507");
  assert.equal(visitSlug("/visit/fixture-b"), "fixture-b");
  for (const path of ["/spaces", "/visit", "/visit/P507", "/visit/p507/other", "/visit/%2F"]) {
    assert.equal(visitSlug(path), null);
  }
});
