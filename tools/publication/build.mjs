import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "../../apps/web/node_modules/playwright/index.mjs";
import { publicationMetadata } from "./metadata.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const [toolsArg, outputArg, plantumlArg] = process.argv.slice(2);
assert.ok(toolsArg && outputArg && plantumlArg, "Usage: node tools/publication/build.mjs <toolchain> <output> <plantuml.jar>");
const tools = resolve(toolsArg);
const output = resolve(outputArg);
const plantuml = resolve(plantumlArg);
const diagrams = join(output, "diagrams");
const python = process.env.PUBLICATION_PYTHON || "python";
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const commit = git("rev-parse", "HEAD");
const dirty = Boolean(git("status", "--porcelain", "--untracked-files=no"));
const technicalCheckpoint = process.env.PUBLICATION_TECHNICAL_HEAD ?? null;
assert.ok(!dirty, "Publication requires a clean tracked source commit");
assert.ok(technicalCheckpoint, "Set PUBLICATION_TECHNICAL_HEAD to the verified product SHA");
if (technicalCheckpoint) {
  assert.match(technicalCheckpoint, /^[0-9a-f]{40}$/, "Use a full verified technical SHA");
  git("merge-base", "--is-ancestor", technicalCheckpoint, commit);
}
const buildDate = new Date().toISOString();
const date = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date());
const branchUrl = "https://github.com/duyanhtr130905/DATN-AIRC-WebXR/blob/" + commit + "/";
const project = "Xây dựng bản sao số không gian AIRC trên nền tảng WebXR hỗ trợ tham quan tương tác và lưu vết trải nghiệm";
const load = (path) => readFile(join(root, path), "utf8");
const toolPackage = async (name) => JSON.parse(await readFile(join(tools, "node_modules", name, "package.json"), "utf8")).version;
const { marked } = await import(pathToFileURL(join(tools, "node_modules/marked/lib/marked.esm.js")).href);
assert.equal(await toolPackage("marked"), "15.0.12");
assert.equal(await toolPackage("mermaid"), "12.4.0");
const javaInfo = execFileSync("java", ["-jar", plantuml, "-version"], { encoding: "utf8" });
assert.match(javaInfo, /PlantUML version 1\.2025\.10\b/);

const volumes = [
  ["01", "Báo cáo khảo sát và đặc tả yêu cầu phần mềm", "01-khao-sat-va-dac-ta-yeu-cau", ["D01", "D02"], ["SWEBOK", "SRS"]],
  ["02", "Tài liệu phân tích và thiết kế hệ thống", "02-phan-tich-va-thiet-ke-he-thong", ["D03", "D04", "D05", "D06"], ["SWEBOK", "UML", "C4", "ARCH", "SDD", "POSTGRES", "OAS"]],
  ["03", "Tài liệu thiết kế giao diện và tương tác", "03-thiet-ke-giao-dien-va-tuong-tac", ["D07"], ["UML", "WCAG"]],
  ["04", "Kế hoạch kiểm thử và ma trận truy vết yêu cầu", "04-ke-hoach-kiem-thu-va-rtm", ["D08"], ["SWEBOK", "TEST", "WCAG"]],
  ["05", "Tài liệu triển khai và hướng dẫn sử dụng", "05-trien-khai-va-huong-dan-su-dung", ["D09"], ["POSTGRES", "WCAG"]],
];
const refs = {
  SWEBOK: ["IEEE Computer Society, SWEBOK Guide, v4.0a", "https://www.computer.org/education/bodies-of-knowledge/software-engineering/resources/"],
  SRS: ["ISO/IEC/IEEE 29148:2018, Requirements engineering", "https://www.iso.org/standard/72089.html"],
  ARCH: ["ISO/IEC/IEEE 42010:2022, Architecture description", "https://www.iso.org/standard/74393.html"],
  SDD: ["IEEE 1016-2009, Software Design Descriptions (Inactive–Reserved)", "https://standards.ieee.org/ieee/1016/4502/"],
  TEST: ["ISO/IEC/IEEE 29119-3:2021, Test documentation", "https://www.iso.org/standard/79429.html"],
  UML: ["Object Management Group, Unified Modeling Language, v2.5.1", "https://www.omg.org/spec/UML/About-UML"],
  C4: ["S. Brown, C4 notation", "https://c4model.com/diagrams/notation"],
  POSTGRES: ["PostgreSQL Global Development Group, PostgreSQL 18 Documentation", "https://www.postgresql.org/docs/18/"],
  OAS: ["OpenAPI Initiative, OpenAPI Specification, v3.1", "https://spec.openapis.org/oas/v3.1"],
  WCAG: ["W3C, Web Content Accessibility Guidelines, 2.2", "https://www.w3.org/TR/WCAG22/"],
};
const placements = {
  D01: [["Phạm vi và tính khả thi", [31]]],
  D03: [["Nhóm Use Case và actor", [3, 4, 5, 6]], ["UC-01 · Mở P507", [7]], ["UC-04 · Tương tác ghế", [8]], ["UC-03 · Chọn và xem vật thể", [19]], ["UC-17 · Gửi câu hỏi hoặc phản hồi", [33]], ["Mô hình nghiệp vụ", [11]]],
  D04: [["AS-IS — Context và ranh giới", [1, 2, 9, 10, 13]], ["WebXR và vòng đời asset", [12, 17, 28]], ["Luồng Viewer và Admin", [18, 30]]],
  D05: [["Từ khái niệm đến lược đồ logic", [14]], ["Transactions, lịch sử và phục hồi", [34, 35]]],
  D06: [["Quyền, dữ liệu trả về và các lỗi tại runtime", [20, 21, 24, 25, 26, 27, 29]], ["Vòng đời stream và giao dịch CLI", [15, 16, 22, 23]]],
  D07: [["Sơ đồ điều hướng và bố cục", [32]]],
};
const terms = {
  SRS: "Software Requirements Specification, đặc tả yêu cầu phần mềm",
  SDD: "Software Design Description, mô tả thiết kế phần mềm",
  UML: "Unified Modeling Language, ngôn ngữ mô hình hóa thống nhất",
  ERD: "Entity–Relationship Diagram, biểu đồ thực thể và quan hệ",
  RTM: "Requirements Traceability Matrix, ma trận truy vết yêu cầu",
  WebXR: "Giao diện trình duyệt cho thực tế tăng cường (AR) và thực tế ảo (VR)",
  "Digital Twin": "Bản sao số, kết nối biểu diễn đối tượng và trạng thái theo nguồn",
  GLB: "Tệp nhị phân glTF đóng gói cảnh và tài nguyên",
  Catalog: "Danh mục phòng/vật thể cùng định danh và metadata",
  CAS: "Compare-and-set, ghi có điều kiện theo phiên bản kỳ vọng",
  Outbox: "Bản ghi sự kiện bền vững gắn với cùng giao dịch cập nhật",
  "Snapshot/delta": "Ảnh chụp trạng thái tại một mốc và thay đổi sau mốc đó",
  ACK: "Xác nhận nhận hoặc lưu dữ liệu theo quy định của giao diện",
  Idempotency: "Thực hiện lại cùng yêu cầu cho kết quả tương ứng mà không nhân bản hiệu ứng",
};
const esc = (value) => value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const index = await load("docs/README.md");
const sources = Object.fromEntries([...index.matchAll(/^\| (D0[1-9]) \| \[[^\]]+\]\(([^)]+)\)/gm)].map(([, id, path]) => [id, "docs/" + path]));
const documents = Object.fromEntries(await Promise.all(
  Object.entries(sources).map(async ([id, path]) => [id, await load(path)]),
));
const { version, date: contentDate, status } = publicationMetadata(documents);
execFileSync(python, ["tools/verify_repository.py", "--test-system-docs"], { cwd: root, stdio: "inherit" });
await mkdir(output, { recursive: true });
execFileSync(process.execPath, ["tools/render_system_diagrams.mjs", join(tools, "node_modules/mermaid/dist/mermaid.min.js"), diagrams, plantuml], {
  cwd: root, stdio: "inherit",
});
const diagramSource = await load("docs/design/DIAGRAMS.md");
const diagramCatalog = Object.fromEntries([...diagramSource.matchAll(/^## (DIA-\d+) · (.+?)\r?\n\s*([^\r\n]+)/gm)].map(([, id, title, explanation]) => [id, { title, explanation }]));
const css = await readFile(new URL("./layout.css", import.meta.url), "utf8");

const captureDirectory = process.env.PUBLICATION_UI_EVIDENCE;
const captures = [];
let captureProvenance;
if (captureDirectory) {
  const reportBytes = await readFile(resolve(captureDirectory, "report.json"));
  const report = JSON.parse(reportBytes);
  if (report.format === "airc-publication-ui-v1") {
    assert.equal(report.technical_checkpoint, technicalCheckpoint);
    assert.ok(Array.isArray(report.screenshots) && report.screenshots.length);
    for (const entry of report.screenshots) {
      assert.match(entry.file, /^[a-z0-9-]+\.png$/);
      assert.match(entry.source_commit, /^[0-9a-f]{40}$/);
      git("merge-base", "--is-ancestor", entry.source_commit, technicalCheckpoint);
      assert.ok(entry.title && entry.profile && entry.renderer && entry.captured_at);
      const image = await readFile(resolve(captureDirectory, entry.file));
      assert.equal(image.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", entry.file);
      assert.equal(createHash("sha256").update(image).digest("hex"), entry.sha256, entry.file);
      captures.push({ ...entry, image, width: image.readUInt32BE(16), height: image.readUInt32BE(20) });
    }
    captureProvenance = { report_sha256: createHash("sha256").update(reportBytes).digest("hex") };
  } else {
  assert.match(report.head, /^[0-9a-f]{40}$/);
  git("merge-base", "--is-ancestor", report.head, commit);
  assert.equal(report.frontend, "vite-preview:p507-local");
  captureProvenance = {
    source_commit: report.head,
    tracked_changes: report.trackedChanges,
    captured_at: report.executedAt,
    renderer: report.rendererMode,
    report_sha256: createHash("sha256").update(reportBytes).digest("hex"),
    ...(report.testScriptSha256 && { test_script_sha256: report.testScriptSha256 }),
  };
  if (report.testScriptSha256) {
    const runner = "apps/web/tests/product-ui-real-e2e.mjs";
    const observed = execFileSync("git", ["show", report.head + ":" + runner], { cwd: root });
    const windowsCheckout = observed.toString("utf8").replace(/\r?\n/g, "\r\n");
    const allowedHashes = [observed, windowsCheckout].map(source =>
      createHash("sha256").update(source).digest("hex"));
    assert.ok(allowedHashes.includes(report.testScriptSha256), "Screenshot runner differs from its Git checkpoint");
  }
  for (const [file, title, gate] of [
    ["product-viewer.png", "Viewer P507 R5 và Catalog", "Real PG Catalog gates:"],
    ["viewer-testroom.png", "Viewer chung với TESTROOM synthetic", "Shared Viewer:"],
    ["admin-product-analytics.png", "Admin Analytics trên dữ liệu synthetic", "Product analytics,"],
  ]) {
    assert.ok(report.checks.some(check => check.name.startsWith(gate) && check.status === "PASS"), gate);
    const image = await readFile(resolve(captureDirectory, file));
    assert.equal(image.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", file);
    captures.push({
      title, file, image, sha256: createHash("sha256").update(image).digest("hex"),
      width: image.readUInt32BE(16), height: image.readUInt32BE(20),
    });
  }
  }
}

const browser = await chromium.launch({ ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {}) });
const manifest = {
  source_commit: commit,
  tracked_changes: dirty,
  technical_checkpoint: technicalCheckpoint,
  content: { version, date: contentDate, status },
  build_date: buildDate,
  publication_date: date,
  toolchain: { node: process.version, chromium: browser.version(), mermaid: "12.4.0", marked: "15.0.12", plantuml: "1.2025.10" },
  ...(captureProvenance && { ui_evidence: { ...captureProvenance, screenshots: captures.map(({ image, ...info }) => info) } }),
  documents: [],
};
try {
  assert.equal(new Set(Object.values(placements).flat(3).filter(Number.isInteger)).size, Object.keys(diagramCatalog).length, "Each figure must be placed");
  for (const [id, title, stem, docs, references] of volumes) {
    const records = [];
    const usedFigures = [];
    for (const doc of docs) {
      const source = sources[doc];
      const tokens = marked.lexer(documents[doc]);
      const sections = new Map(placements[doc] ?? []);
      const items = [];
      const insertFigures = (numbers = []) => {
        for (const number of numbers) {
          const dia = "DIA-" + String(number).padStart(2, "0");
          const diagram = diagramCatalog[dia];
          assert.ok(diagram, `Missing ${dia}`);
          usedFigures.push(dia);
          items.push({ dia, ...diagram });
        }
      };
      let previous;
      for (const token of tokens) {
        if (token.type === "heading") {
          insertFigures(sections.get(previous));
          if ((doc === "D07" && previous === "Ảnh giao diện từ bản chạy kiểm chứng") ||
              (doc === "D09" && previous === "Hướng dẫn sử dụng cho khách và Admin")) {
            const selected = doc === "D07" ? captures : captures.filter(capture => capture.user_guide);
            items.push(...selected.map((capture, index) => ({ capture, screenshotId: `UI-capture-${index + 1}` })));
          }
          sections.delete(previous);
          previous = token.text;
        }
        items.push(token);
      }
      insertFigures(sections.get(previous));
      sections.delete(previous);
      assert.equal(sections.size, 0, JSON.stringify([...sections.keys()]));
      records.push({ source, items, links: tokens.links });
    }

    let figureNo = 0;
    const body = [];
    for (const { source, items, links } of records) {
      body.push('<section class="section" data-source="' + source + '">');
      let buffer = [];
      const flush = () => {
        if (!buffer.length) return;
        buffer.links = links;
        body.push(marked.parser(buffer, { gfm: true }));
        buffer = [];
      };
      for (const item of items) {
        if (item.capture) {
          flush();
          const { image, title, file, width, height } = item.capture;
          const { renderer, source_commit: sourceCommit, profile } = { ...captureProvenance, ...item.capture };
          const caption = `Chrome Windows · ${width} × ${height} · ${profile ?? "local preview"} · ${renderer} · ${sourceCommit.slice(0, 7)} · ${file}`;
          body.push(`<figure class="capture" id="${item.screenshotId}"><img src="data:image/png;base64,${image.toString("base64")}" alt="${esc(title)}"><figcaption>${esc(`Hình ${++figureNo}. ${title}`)}</figcaption><p>${esc(caption)}</p></figure>`);
          continue;
        }
        if (!item.dia) {
          buffer.push(item);
          continue;
        }
        flush();
        const image = await readFile(join(diagrams, item.dia + ".svg"));
        const figureTitle = `Hình ${++figureNo}. ${item.dia} · ${item.title}`;
        body.push(`<figure id="${item.dia}"><img src="data:image/svg+xml;base64,${image.toString("base64")}" alt="${esc(item.title)}"><figcaption>${esc(figureTitle)}</figcaption><p>${esc(item.explanation)}</p></figure>`);
      }
      flush();
      body.push("</section>");
    }
    const refItems = references.map((ref) => {
      const [name, url] = refs[ref];
      return `<li><a href="${esc(url)}">${esc(name)}</a>.</li>`;
    }).join("");
    const glossary = Object.entries(terms).filter(([key]) => body.join("").includes(key)).map(([key, value]) => `<li><strong>${esc(key)}.</strong> ${esc(value)}.</li>`).join("");
    const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${title}</title><style>${css}</style></head><body>
      <section class="cover"><p class="label">Hồ sơ phân tích và thiết kế · Tập ${id} / 05</p><h1>${title}</h1><p class="project">${project}</p>
      <dl><dt>Phiên bản</dt><dd>${version}</dd><dt>Cập nhật nội dung</dt><dd>${contentDate}</dd><dt>Ngày xuất</dt><dd>${date}</dd><dt>Trạng thái</dt><dd>${status}${dirty ? " · bản dựng kiểm tra" : ""}</dd></dl></section>
      <section class="control"><h1>Thông tin tài liệu</h1><p><strong>Nguồn xuất bản.</strong> <code>${commit}</code></p>
      ${technicalCheckpoint ? `<p><strong>Checkpoint kỹ thuật.</strong> <code>${technicalCheckpoint}</code></p>` : ""}
      <p><strong>Nguồn nội dung.</strong> ${docs.join(", ")}.</p>
      <p><strong>Phạm vi áp dụng.</strong> P507 R5 Compact, Visual Alignment và các luồng local/synthetic có trong baseline kỹ thuật.</p>
      <p><strong>Lịch sử sửa đổi.</strong> 1.1 lập bộ hồ sơ canonical. 1.2 đồng bộ tích hợp P507 qua PR #39. 1.3 đối chiếu PR #40–#41 và chuẩn hóa quy trình xuất bản.</p>
      <p><strong>Quy cách.</strong> A4, Times New Roman hoặc Liberation Serif khi môi trường dùng font thay thế.</p>
      ${glossary ? `<h2>Thuật ngữ và viết tắt</h2><ul>${glossary}</ul>` : ""}</section>
      <nav class="contents" aria-label="Mục lục"><h1>Mục lục</h1><ol id="toc"></ol><div id="lists"></div></nav>
      ${body.join("\n")}
      <section class="refs" id="references"><h1>Tài liệu tham khảo</h1><ol>${refItems}<li><a href="${branchUrl}docs/research/sources.md">Sổ nguồn và phương pháp dự án</a>.</li><li><a href="${branchUrl}docs/evidence/RESTRUCTURE.md">Baseline và chỉ mục bằng chứng</a>.</li></ol></section>
      </body></html>`;
    const page = await browser.newPage();
    try {
      await page.setViewportSize({ width: 1123, height: 900 });
      await page.setContent(html);
      const check = await page.evaluate(({ branchUrl }) => {
        const slug = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, "").trim().replace(/\s+/g, "-");
        const toc = document.querySelector("#toc");
        const links = new Map();
        const headings = document.querySelectorAll(".section h1, .section h2, .section h3, .refs h1");
        function append(list, href, label, className = "") {
          const item = document.createElement("li");
          item.className = className;
          const link = document.createElement("a");
          link.href = "#" + href;
          link.textContent = label;
          item.append(link);
          list.append(item);
        }
        for (const heading of headings) {
          const source = heading.closest("[data-source]")?.dataset.source;
          const key = source ? source + "#" + slug(heading.textContent) : "#references";
          heading.id = source ? "sec-" + links.size : "references-heading";
          links.set(key, heading.id);
          if (heading.tagName !== "H3") append(toc, heading.id, heading.textContent, heading.tagName === "H1" ? "" : "sub");
        }
        const sectionFor = (node) => node.closest("section[data-source]");
        for (const link of document.querySelectorAll(".section a")) {
          const href = link.getAttribute("href");
          if (/^[a-z]+:/i.test(href)) continue;
          const url = new URL(href, "https://doc.invalid/" + sectionFor(link).dataset.source);
          const path = url.pathname.slice(1);
          const hash = decodeURIComponent(url.hash.slice(1));
          const mapped = links.get(path + "#" + hash);
          link.setAttribute("href", mapped ? "#" + mapped : branchUrl + path + url.hash);
        }
        const identifiers = /\b(?:[DF]R|NFR|MT[123]|UC|TC|DIA)-\d{2}\b/g;
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        const texts = [];
        while (walker.nextNode()) {
          const node = walker.currentNode;
          if (!node.parentElement.closest("script, style") && node.data.match(identifiers)) texts.push(node);
        }
        for (const node of texts) {
          const parts = document.createDocumentFragment();
          let previous = 0;
          for (const match of node.data.matchAll(identifiers)) {
            parts.append(node.data.slice(previous, match.index));
            const identifier = document.createElement("span");
            identifier.className = "stable-id";
            identifier.textContent = match[0];
            parts.append(identifier);
            previous = match.index + match[0].length;
          }
          parts.append(node.data.slice(previous));
          node.replaceWith(parts);
        }
        const figures = [...document.querySelectorAll("figure")];
        document.querySelector("#DIA-14")?.classList.add("wide");
        const tables = [...document.querySelectorAll(".section table")];
        for (const [index, table] of tables.entries()) {
          table.classList.toggle("dense", table.rows[0].cells.length >= 6);
          const columnNames = [...table.rows[0].cells].map((cell) => cell.textContent);
          table.classList.toggle("wide", columnNames.includes("Approval") || columnNames[0] === "Requirement");
          table.classList.toggle("api-contract", ["Method / path", "Operation"].includes(columnNames[0]) &&
            ["Profile", "Đầu vào và điều kiện"].includes(columnNames[1]));
          table.classList.toggle("api-catalog", columnNames[0] === "Method / path");
          table.id = "table-" + (index + 1);
          let previous = table.previousElementSibling;
          while (previous && !/^H[1-4]$/.test(previous.tagName)) previous = previous.previousElementSibling;
          const preceding = previous ?? sectionFor(table)?.querySelector("h1");
          table.createCaption().textContent = "Bảng " + (index + 1) + ". " + (preceding?.textContent ?? "Danh mục");
        }
        for (const [selector, name, values] of [["figcaption", "Danh mục hình", figures], ["caption", "Danh mục bảng", tables]]) {
          if (!values.length) continue;
          const title = document.createElement("h2");
          title.textContent = name;
          const list = document.createElement("ol");
          list.className = "list-content";
          for (const item of values) append(list, item.id, item.querySelector(selector).textContent);
          document.querySelector("#lists").append(title, list);
        }
        return { figures: figures.length, tables: tables.length };
      }, { branchUrl });
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map((image) => image.decode()));
      });
      const overflow = await page.evaluate(() => {
        const width = document.documentElement.clientWidth;
        return [...document.querySelectorAll("table, pre, figure")].filter((element) => element.getBoundingClientRect().right > width + 1).map((element) => element.id || element.tagName);
      });
      assert.deepEqual(overflow, [], stem + " horizontal overflow");
      const captureCount = records.flatMap(record => record.items).filter(item => item.capture).length;
      assert.equal(check.figures, usedFigures.length + captureCount);
      const filename = stem + ".pdf";
      const pdfOptions = {
        format: "A4", preferCSSPageSize: true, printBackground: true, outline: true, tagged: true,
        displayHeaderFooter: true,
        headerTemplate: "<div></div>",
        footerTemplate: `<div style="font:9px Arial;color:#49556a;width:100%;margin:0 19mm;display:flex;justify-content:space-between"><span>AIRC WebXR · Tập ${id}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
        margin: { top: "17mm", right: "16mm", bottom: "18mm", left: "20mm" },
      };
      const pdfPath = join(output, filename);
      await page.pdf({ ...pdfOptions, path: pdfPath });
      const destinationPages = () => JSON.parse(execFileSync(python, ["tools/publication/verify_pdf.py", "--destinations", pdfPath], { cwd: root, encoding: "utf8" }));
      let destinations = destinationPages();
      let stable = false;
      let buffer;
      for (let attempt = 0; attempt < 4; attempt++) {
        await page.evaluate((pages) => {
          for (const link of document.querySelectorAll(".contents a")) {
            const destination = link.getAttribute("href").slice(1);
            if (!pages[destination]) throw new Error(`Missing PDF destination: ${destination}`);
            let number = link.querySelector(".toc-page");
            if (!number) {
              number = document.createElement("span");
              number.className = "toc-page";
              link.append(number);
            }
            number.textContent = String(pages[destination]);
          }
        }, destinations);
        buffer = await page.pdf({ ...pdfOptions, path: pdfPath });
        const observed = destinationPages();
        stable = Object.entries(destinations).every(([key, value]) => observed[key] === value);
        if (stable) break;
        destinations = observed;
      }
      assert.ok(stable, `${stem}: table of contents did not converge`);
      manifest.documents.push({
        document_id: "PDF-" + id, filename, title, sources: docs.map((doc) => sources[doc]),
        diagrams: usedFigures, figures: check.figures, tables: check.tables, bytes: buffer.length,
        sha256: createHash("sha256").update(buffer).digest("hex"),
        expected_text: docs,
      });
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
const manifestPath = join(output, "publication-manifest.json");
await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
execFileSync(python, ["tools/publication/verify_pdf.py", manifestPath], { cwd: root, stdio: "inherit" });
console.log(relative(root, manifestPath));
