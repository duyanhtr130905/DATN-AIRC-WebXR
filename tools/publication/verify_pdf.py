"""Verify the structure, text, fonts and content of a documentation publication."""
import hashlib
import json
from pathlib import Path
import re
import sys

from pypdf import PdfReader, __version__ as pypdf_version

ROOT = Path(__file__).resolve().parents[2]
ID = re.compile(r"\b(?:[DF]R|NFR|UC|TC|MT[123]|DIA)-\d{2}\b")


def inspect_fonts(resources):
    fonts = {}
    for reference in resources.get("/Font", {}).get_object().values() if "/Font" in resources else []:
        font = reference.get_object()
        descriptor = font.get("/FontDescriptor")
        if descriptor is None and "/DescendantFonts" in font:
            descriptor = font["/DescendantFonts"][0].get_object().get("/FontDescriptor")
        name = str(font.get("/BaseFont"))
        fonts[name] = bool(descriptor and any(
            key in descriptor.get_object() for key in ("/FontFile", "/FontFile2", "/FontFile3")
        ))
    return fonts


def main(manifest_path):
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    assert len(manifest["documents"]) == 5, "Expected all five volumes"
    manifest["toolchain"]["python"] = sys.version.split()[0]
    manifest["toolchain"]["pypdf"] = pypdf_version
    quality = []
    for record in manifest["documents"]:
        pdf = manifest_path.parent / record["filename"]
        binary = pdf.read_bytes()
        assert len(binary) == record["bytes"] and hashlib.sha256(binary).hexdigest() == record["sha256"]
        reader = PdfReader(pdf, strict=True)
        assert not reader.is_encrypted, pdf
        assert len(reader.pages) >= 5, pdf
        assert reader.outline, f"Missing outline: {pdf}"
        font_report = {}
        pages = []
        links = 0
        for number, page in enumerate(reader.pages, 1):
            content = page.extract_text()
            assert content and len(content.strip()) > 48, f"Empty body: {pdf} page {number}"
            assert not re.search(r"\?\?|\ufffd|\(cid:\d+\)", content), f"Missing glyph/reference: {pdf} page {number}"
            pages.append(content)
            font_report.update(inspect_fonts(page["/Resources"]))
            for ref in page.get("/Annots", []):
                annotation = ref.get_object()
                if annotation.get("/Subtype") == "/Link" and "/Dest" in annotation:
                    links += 1
                    target = annotation["/Dest"]
                    if isinstance(target, str):
                        assert target in reader.named_destinations, (pdf, target)
                    else:
                        assert len(target) >= 2, (pdf, target)
        text = "\n".join(pages)
        assert links and "Mục lục" in text and "Tài liệu tham khảo" in text and "Xây dựng bản sao số" in text
        product = manifest.get("presentation") == "product"
        if product:
            assert re.search(r"Ấn bản\s+" + re.escape(manifest["content"]["version"]), text), pdf
            # The API chapter uses 64 zeroes as its illustrative SHA-256 input.
            assert not re.search(r"\b(?!0{64}\b)[0-9a-f]{40,64}\b|\bPR\s*#\d+", text), f"Internal provenance in {pdf}"
        else:
            assert manifest["source_commit"] in text, f"Wrong source commit in {pdf}"
        assert font_report and all(font_report.values()), (pdf, font_report)
        assert any("TimesNewRoman" in font or "LiberationSerif" in font for font in font_report), (pdf, font_report)
        expected_ids = set(record["diagrams"])
        for source in record["sources"]:
            source_text = (ROOT / source).read_text(encoding="utf-8-sig")
            if product:
                source_text = source_text.split("<!-- publication:internal -->", 1)[0]
            expected_ids.update(ID.findall(source_text))
        missing = expected_ids.difference(ID.findall(text))
        assert not missing, f"Missing IDs in {pdf}: {sorted(missing)}"
        assert all(doc in text for doc in record["expected_text"]), pdf
        if manifest["technical_checkpoint"] and not product:
            assert manifest["technical_checkpoint"] in text, f"Wrong technical checkpoint in {pdf}"
        record["pages"] = len(reader.pages)
        (manifest_path.parent / (pdf.stem + ".txt")).write_text(text, encoding="utf-8")
        quality.append({
            "document": record["document_id"], "pages": len(reader.pages), "embedded_fonts": font_report,
            "internal_links": links, "checked_ids": len(expected_ids), "text_extraction": "PASS",
        })
        print(f'{record["document_id"]}: {record["pages"]} pages, {len(expected_ids)} IDs, {links} internal links')
    manifest["technical_verification"] = {"status": "PASS", "report": "pdf-technical-report.json"}
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (manifest_path.parent / "pdf-technical-report.json").write_text(
        json.dumps(quality, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )


if __name__ == "__main__":
    if sys.argv[1] == "--destinations":
        reader = PdfReader(sys.argv[2], strict=True)
        print(json.dumps({
            name.removeprefix("/"): reader.get_destination_page_number(destination) + 1
            for name, destination in reader.named_destinations.items()
        }))
    else:
        main(Path(sys.argv[1]))
