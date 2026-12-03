import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { publicationMetadata } from "./metadata.mjs";

const documents = Object.fromEntries(Array.from({ length: 9 }, (_, index) => {
  const id = `D0${index + 1}`;
  return [id, `# ${id} — Hồ sơ\r\n\r\n**Phiên bản 1.3 · 02/12/2026 · IN_REVIEW**\r\n\r\nMốc tích hợp PR #39.\r\n`];
}));

test("canonical headers support Windows checkout and separate integration history", () => {
  assert.deepEqual(publicationMetadata(documents), { version: "1.3", date: "02/12/2026", status: "IN_REVIEW" });
});

test("the canonical source documents share valid publication metadata", async () => {
  const docs = new URL("../../docs/", import.meta.url);
  const index = await readFile(new URL("README.md", docs), "utf8");
  const entries = await Promise.all([...index.matchAll(/^\| (D0[1-9]) \| \[[^\]]+\]\(([^)]+)\)/gm)].map(
    async ([, id, source]) => [id, await readFile(new URL(source, docs), "utf8")],
  ));
  publicationMetadata(Object.fromEntries(entries));
});

test("integrating a PR cannot replace the document status", () => {
  assert.throws(() => publicationMetadata({ ...documents, D01: documents.D01.replace("IN_REVIEW", "Tích hợp qua PR #39") }), /D01: expected/);
});

test("reject impossible dates, duplicate and mixed metadata", () => {
  assert.throws(() => publicationMetadata({ ...documents, D09: documents.D09.replace("02/12", "30/02") }), /invalid update date/);
  assert.throws(() => publicationMetadata({ ...documents, D09: documents.D09 + "**Phiên bản 1.3 · 02/12/2026 · IN_REVIEW**" }), /D09: expected/);
  assert.throws(() => publicationMetadata({ ...documents, D09: documents.D09.replace("1.3", "1.2") }), /must share/);
});
