const metadata = /^\*\*Phiên bản (\d+\.\d+) · (\d{2}\/\d{2}\/\d{4}) · (IN_REVIEW|APPROVED)\*\*$/;

export function publicationMetadata(documents) {
  const headers = Object.entries(documents).map(([id, text]) => {
    const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
    const match = metadata.exec(lines[2] ?? "");
    if (!lines[0].startsWith(`# ${id} `) || !match || lines.filter(line => line.startsWith("**Phiên bản ")).length !== 1) {
      throw new Error(`${id}: expected one metadata line after the document title and blank line`);
    }
    const [, version, date, status] = match;
    const [day, month, year] = date.split("/");
    const isoDate = `${year}-${month}-${day}`;
    const parsed = new Date(isoDate);
    if (!Number.isFinite(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== isoDate) {
      throw new Error(`${id}: invalid update date ${date}`);
    }
    return { version, date, status };
  });
  if (headers.length !== 9 || headers.some(header => JSON.stringify(header) !== JSON.stringify(headers[0]))) {
    throw new Error("D01–D09 must share publication metadata");
  }
  return headers[0];
}
