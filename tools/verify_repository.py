"""Validate repository resources, local Markdown links and system documentation."""
from pathlib import Path
import re
import sys
import struct
import subprocess
from html.parser import HTMLParser
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
EXCLUDED = {'.git', '.local', 'node_modules', '__pycache__', '.venv'}
# Inspect all tracked and non-ignored new files, including a tracked file even if a later ignore rule matches it.
listing = subprocess.check_output(['git', 'ls-files', '--cached', '--others', '--exclude-standard', '-z'], cwd=ROOT).decode('utf-8')
files = sorted({ROOT / name for name in listing.split('\0') if name and (ROOT / name).is_file()})
errors = []
links = 0
patterns = [r'gh[pousr]_[A-Za-z0-9]{30,}', r'github_pat_[A-Za-z0-9_]{40,}', r'AKIA[0-9A-Z]{16}', r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----']
for path in files:
    if path.name == '.env' or (path.name.startswith('.env.') and path.name != '.env.example'):
        errors.append(f'Environment secrets must stay ignored: {path.relative_to(ROOT)}')
        continue
    if any(part in {'node_modules', '.venv', 'dist', '.pytest_cache', '.ruff_cache'} for part in path.relative_to(ROOT).parts):
        errors.append(f'Generated dependency/build/cache file: {path.relative_to(ROOT)}')
        continue
    if '.iwsdk' in path.relative_to(ROOT).parts or path.name == 'command-credential.json':
        errors.append(f'SDK runtime credentials/metadata must stay ignored: {path.relative_to(ROOT)}')
        continue
    if path.suffix.lower() == '.png':
        data = path.read_bytes()
        if path.relative_to(ROOT).as_posix() != 'docs/evidence/checker-390.png':
            errors.append(f'Unexpected binary asset: {path.relative_to(ROOT)}')
        elif len(data) > 200_000 or data[:8] != b'\x89PNG\r\n\x1a\n' or len(data) < 24:
            errors.append('Checker screenshot invalid or larger than 200 KB')
        elif struct.unpack('>I', data[16:20])[0] != 390:
            errors.append('Checker screenshot must be 390 pixels wide')
        continue
    try:
        content = path.read_text(encoding='utf-8-sig')
    except UnicodeDecodeError:
        errors.append(f'Non UTF-8 file: {path.relative_to(ROOT)}')
        continue
    for pattern in patterns:
        if re.search(pattern, content):
            errors.append(f'Possible secret: {path.relative_to(ROOT)} (value omitted)')
    if path.suffix == '.md':
        content = re.sub(r'```.*?```', '', content, flags=re.S)
        for target in re.findall(r'!?\[[^\]]*\]\(([^)]+)\)', content):
            target = target.strip('<>')
            parsed = urlsplit(target)
            if parsed.scheme or target.startswith('#'):
                continue
            links += 1
            local = (path.parent / unquote(parsed.path)).resolve()
            if not local.is_relative_to(ROOT) or not local.exists():
                errors.append(f'Broken/escaping local link: {path.relative_to(ROOT)} -> {target}')

def validate_system_docs():
    docs = ROOT / "docs"
    index = (docs / "README.md").read_text(encoding="utf-8-sig")
    entries = re.findall(r"^\| (D0[1-9]) \| \[[^]]+\]\(([^)]+)\)", index, re.M)
    if sorted(doc_id for doc_id, _ in entries) != [f"D{i:02d}" for i in range(1, 10)]:
        errors.append("Docs index must list D01–D09 once each")
        return
    sources = {}
    for doc_id, target in entries:
        path = (docs / target).resolve()
        if not path.is_relative_to(docs) or not path.is_file():
            errors.append(f"Missing official document: {doc_id}")
            continue
        sources[doc_id] = path.read_text(encoding="utf-8-sig")
    if len(sources) != 9:
        return

    def catalog(content, pattern, name):
        ids = re.findall(r"^\| (" + pattern + r") \|", content, re.M)
        if not ids or len(set(ids)) != len(ids):
            errors.append(f"{name} has missing or duplicate IDs")
        return set(ids)

    req = r"(?:FR|DR|NFR)-[0-9]{2}"
    kpi = r"MT[123]-[0-9]{2}"
    use_case = r"UC-[0-9]{2}"
    test = r"TC-[0-9]{2}"
    requirements = catalog(sources["D02"], req, "SRS")
    kpis = catalog((docs / "02-requirements-kpi.md").read_text(encoding="utf-8-sig"), kpi, "KPI")
    cases = catalog(sources["D03"], use_case, "Use Case catalog")
    tests = catalog(sources["D08"], test, "Test Case catalog")
    traced = catalog(sources["D08"], rf"(?:{req}|{kpi})", "RTM")
    if traced != requirements | kpis:
        errors.append(f"RTM requirement mismatch: missing {sorted((requirements | kpis) - traced)}, unknown {sorted(traced - requirements - kpis)}")
    traced_cases, traced_tests = set(), set()
    for line in sources["D08"].splitlines():
        cells = [cell.strip() for cell in line.strip("|").split("|")]
        if not cells or cells[0] not in traced:
            continue
        if len(cells) != 6:
            errors.append(f"Malformed RTM row: {cells[0]}")
            continue
        case_refs = set(re.findall(use_case, cells[1]))
        test_refs = set(re.findall(test, cells[4]))
        if not case_refs or not case_refs <= cases or not test_refs or not test_refs <= tests or cells[2] not in sources:
            errors.append(f"Invalid RTM reference: {cells[0]}")
        traced_cases.update(case_refs)
        traced_tests.update(test_refs)
    if traced_cases != cases or traced_tests != tests:
        errors.append("A cataloged use case or test case has no RTM reference")

    diagrams = (docs / "design/DIAGRAMS.md").read_text(encoding="utf-8-sig")
    listed = catalog(diagrams, r"DIA-[0-9]{2}", "Diagram catalog")
    definitions = re.findall(r"^## (DIA-[0-9]{2}) ", diagrams, re.M)
    fences = re.findall(r"^```mermaid\n([\s\S]+?)^```$", diagrams, re.M)
    if set(definitions) != listed or len(definitions) != len(listed) or len(fences) != len(listed):
        errors.append("Diagram catalog, headings and Mermaid block count differ")
    if any(not re.match(r"(?:flowchart |sequenceDiagram\n|classDiagram\n|erDiagram\n|stateDiagram-v2\n)", diagram) for diagram in fences):
        errors.append("A Mermaid block uses an unrecognized diagram type")
    print(f"Checked D01–D09, {len(requirements)} SRS IDs, {len(kpis)} KPIs, {len(cases)} use cases, {len(tests)} test cases and {len(listed)} Mermaid block declarations.")


validate_system_docs()


class Resources(HTMLParser):
    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key in ('src', 'href') and value and not value.startswith('data:'):
                if urlsplit(value).scheme or value.startswith('//'):
                    errors.append('Checker uses remote resource')
                elif not (ROOT / 'tools/webxr-capability-check' / value).exists():
                    errors.append(f'Missing checker resource: {value}')
Resources().feed((ROOT / 'tools/webxr-capability-check/index.html').read_text(encoding='utf-8'))
js = (ROOT / 'tools/webxr-capability-check/checker.js').read_text(encoding='utf-8')
for forbidden in [r'\bfetch\s*\(', r'\bXMLHttpRequest\b', r'\bWebSocket\s*\(', r'\brequestSession\s*\(', r'\bgetUserMedia\s*\(', r'\bsendBeacon\s*\(', r'\b(?:localStorage|sessionStorage)\b']:
    if re.search(forbidden, js):
        errors.append('Checker contains prohibited side-effect API')
print(f'Checked {len(files)} repository files (UTF-8 or allowlisted PNG) and {links} local Markdown links; secret patterns and checker resources inspected.')
if errors:
    print('\n'.join(errors))
    sys.exit(1)
print('PASS — limited pattern scan, not a full security audit; external URLs checked separately in source research.')
