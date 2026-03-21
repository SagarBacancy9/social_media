export function parseDateToIso(value: string) {
  const v = value.trim();
  if (!v) return null;
  const normalized = v.includes("T") ? v : v.replace(" ", "T");
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

export function normalizeHeader(header: string) {
  return header.trim().toLowerCase().replaceAll(" ", "_");
}

