import assert from "node:assert/strict";
import test from "node:test";
import { normalizeObjectSearch } from "../src/features/rooms/objectSearch.ts";

test("Vietnamese object search treats accented, unaccented and decomposed text alike", () => {
  for (const input of ["Điều hòa", "DIEU HOA", "ĐIỀU HÒA", "Điều hòa".normalize("NFD")]) {
    assert.equal(normalizeObjectSearch(input), "dieu hoa");
  }
});
