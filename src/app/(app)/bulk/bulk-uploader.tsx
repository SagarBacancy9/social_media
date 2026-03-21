"use client";

import Papa from "papaparse";
import { useMemo, useState, useTransition } from "react";
import { UploadCloud, AlertTriangle, CheckCircle2, Download } from "lucide-react";
import { normalizeHeader } from "@/lib/bulk/csv";

type BulkCsvRow = {
  platform: string;
  content: string;
  media_url: string;
  scheduled_time: string;
  hashtags: string;
};

type ResultRow = {
  index: number;
  status: "scheduled" | "failed";
  message: string;
  post_id?: string;
};

function downloadText(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function buildSampleCsv() {
  const now = new Date();
  const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const rows: BulkCsvRow[] = [
    {
      platform: "instagram",
      content: "A quick update from the studio — shipping something new this week.",
      media_url: "https://images.unsplash.com/photo-1520975958225-6bcd3c32b9b4",
      scheduled_time: iso(new Date(now.getTime() + 2 * 60 * 60 * 1000)),
      hashtags: "launch, behindthescenes",
    },
    {
      platform: "linkedin",
      content: "3 lessons we learned while scaling our content calendar across teams.",
      media_url: "https://images.unsplash.com/photo-1521737604893-d14cc237f11d",
      scheduled_time: iso(new Date(now.getTime() + 6 * 60 * 60 * 1000)),
      hashtags: "#marketing #workflow",
    },
    {
      platform: "twitter",
      content: "New feature drop: faster approvals + cleaner scheduler.",
      media_url: "",
      scheduled_time: iso(new Date(now.getTime() + 10 * 60 * 60 * 1000)),
      hashtags: "product,updates",
    },
    {
      platform: "facebook",
      content: "Community spotlight: thank you for the feedback — more coming soon.",
      media_url: "https://images.unsplash.com/photo-1520975693411-8b1d4bb7f657",
      scheduled_time: iso(new Date(now.getTime() + 24 * 60 * 60 * 1000)),
      hashtags: "community",
    },
    {
      platform: "tiktok",
      content: "Quick tutorial: how we plan a week of posts in 10 minutes.",
      media_url: "https://images.unsplash.com/photo-1521737604893-d14cc237f11d",
      scheduled_time: iso(new Date(now.getTime() + 36 * 60 * 60 * 1000)),
      hashtags: "tips, creator",
    },
  ];

  const header = ["platform", "content", "media_url", "scheduled_time", "hashtags"];
  const escape = (v: string) => {
    const s = String(v ?? "");
    if (s.includes(",") || s.includes("\"") || s.includes("\n")) return `"${s.replaceAll("\"", "\"\"")}"`;
    return s;
  };
  const lines = [header.join(",")];
  for (const r of rows) {
    lines.push(
      [r.platform, r.content, r.media_url, r.scheduled_time, r.hashtags].map(escape).join(",")
    );
  }
  return lines.join("\n");
}

export function BulkUploader({
  organizationId,
  onSubmit,
}: {
  organizationId: string;
  onSubmit: (payload: { organization_id: string; filename?: string; rows: BulkCsvRow[] }) => Promise<{
    bulk_import_id: string;
    created: number;
    failed: number;
    results: ResultRow[];
  }>;
}) {
  const [pending, startTransition] = useTransition();
  const [rows, setRows] = useState<BulkCsvRow[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    bulk_import_id: string;
    created: number;
    failed: number;
    results: ResultRow[];
  } | null>(null);
  const [filename, setFilename] = useState<string | undefined>(undefined);

  const structuralErrors = useMemo(() => {
    if (rows.length === 0) return [];
    const errors: { index: number; message: string }[] = [];
    rows.forEach((r, idx) => {
      if (!r.platform?.trim()) errors.push({ index: idx, message: "Missing platform" });
      if (!r.content?.trim()) errors.push({ index: idx, message: "Missing content" });
      if (!r.scheduled_time?.trim()) errors.push({ index: idx, message: "Missing scheduled_time" });
    });
    return errors;
  }, [rows]);

  const mergedResults = useMemo(() => {
    if (!result) return null;
    const byIndex = new Map(result.results.map((r) => [r.index, r]));
    return rows.map((r, idx) => ({
      idx,
      row: r,
      res: byIndex.get(idx) || null,
    }));
  }, [rows, result]);

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <div className="text-sm font-semibold text-white">Bulk upload via CSV</div>
            <div className="mt-1 text-xs text-slate-400">
              Required columns: <span className="text-slate-200">platform</span>,{" "}
              <span className="text-slate-200">content</span>,{" "}
              <span className="text-slate-200">media_url</span>,{" "}
              <span className="text-slate-200">scheduled_time</span>,{" "}
              <span className="text-slate-200">hashtags</span>.
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              className="pill bg-white/10 px-3 text-xs text-white hover:bg-white/15"
              type="button"
              onClick={() => downloadText("bulk_sample.csv", buildSampleCsv())}
            >
              <Download size={14} className="mr-1 inline-block" />
              Download sample CSV
            </button>
            <label className="pill cursor-pointer bg-white/10 px-3 text-xs text-white hover:bg-white/15">
              <UploadCloud size={14} className="mr-1 inline-block" />
              Upload CSV
              <input
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  setParseError(null);
                  setResult(null);
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setFilename(file.name);

                  Papa.parse(file, {
                    header: true,
                    skipEmptyLines: true,
                    transformHeader: normalizeHeader,
                    complete: (res) => {
                      if (res.errors.length) {
                        setParseError(res.errors[0]?.message || "CSV parse failed");
                        setRows([]);
                        return;
                      }
                      const data = (res.data as unknown as Record<string, unknown>[]).slice(0, 500);
                      const mapped: BulkCsvRow[] = data.map((r) => ({
                        platform: String(r.platform || "").trim(),
                        content: String(r.content || ""),
                        media_url: String(r.media_url || "").trim(),
                        scheduled_time: String(r.scheduled_time || "").trim(),
                        hashtags: String(r.hashtags || "").trim(),
                      }));
                      setRows(mapped);
                    },
                  });
                }}
              />
            </label>
          </div>
        </div>

        {parseError && (
          <div className="mt-3 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-100">
            {parseError}
          </div>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-slate-300">Rows</div>
            <div className="text-xs text-slate-400">{rows.length}</div>
          </div>

          {rows.length === 0 ? (
            <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-slate-300">
              Download the sample CSV, edit it, then upload to schedule posts in bulk.
            </div>
          ) : (
            <div className="mt-3 max-h-[520px] overflow-y-auto rounded-xl border border-white/10">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-slate-950/90 text-slate-300">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Platform</th>
                    <th className="px-3 py-2">Scheduled</th>
                    <th className="px-3 py-2">Content</th>
                    <th className="px-3 py-2">Media</th>
                    <th className="px-3 py-2">Hashtags</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="text-slate-200">
                  {(mergedResults ?? rows.map((row, idx) => ({ idx, row, res: null }))).map(({ idx, row, res }) => (
                    <tr key={idx} className="border-t border-white/10 align-top">
                      <td className="px-3 py-2 text-slate-400">{idx + 1}</td>
                      <td className="px-3 py-2">{row.platform || "-"}</td>
                      <td className="px-3 py-2">{row.scheduled_time || "-"}</td>
                      <td className="px-3 py-2">
                        <div className="line-clamp-2 max-w-[520px]">{row.content || "-"}</div>
                      </td>
                      <td className="px-3 py-2">
                        <div className="line-clamp-1 max-w-[220px]">{row.media_url || "-"}</div>
                      </td>
                      <td className="px-3 py-2">
                        <div className="line-clamp-1 max-w-[220px]">{row.hashtags || "-"}</div>
                      </td>
                      <td className="px-3 py-2">
                        {!res ? (
                          <span className="text-slate-500">—</span>
                        ) : res.status === "scheduled" ? (
                          <span className="pill bg-emerald-500/15 px-2 text-[11px] text-emerald-100">
                            scheduled
                          </span>
                        ) : (
                          <span className="pill bg-rose-500/15 px-2 text-[11px] text-rose-100">
                            failed
                          </span>
                        )}
                        {res?.status === "failed" && (
                          <div className="mt-1 max-w-[240px] text-[11px] text-rose-100/80">
                            {res.message}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="text-sm text-slate-300">Run</div>
          <div className="mt-2 text-xs text-slate-400">
            Ready: <span className="text-white">{rows.length}</span> · Issues:{" "}
            <span className="text-rose-200">{structuralErrors.length}</span>
          </div>

          {structuralErrors.length > 0 && (
            <div className="mt-3 max-h-56 overflow-y-auto rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-slate-200">
              {structuralErrors.slice(0, 30).map((e) => (
                <div key={`${e.index}-${e.message}`} className="flex items-start gap-2">
                  <AlertTriangle size={14} className="mt-0.5 text-amber-200" />
                  <div>
                    <span className="text-slate-400">Row {e.index + 1}:</span> {e.message}
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            disabled={pending || rows.length === 0 || structuralErrors.length > 0}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-400 px-4 py-2 text-sm font-semibold text-white shadow-lg hover:opacity-90 disabled:opacity-50"
            onClick={() => {
              setResult(null);
              startTransition(async () => {
                const res = await onSubmit({
                  organization_id: organizationId,
                  filename,
                  rows,
                });
                setResult(res);
              });
            }}
          >
            <UploadCloud size={16} />
            Import & schedule
          </button>

          {result && (
            <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-slate-200">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-emerald-300" />
                Created: <span className="font-semibold text-white">{result.created}</span>
                <span className="text-slate-500">·</span>
                Failed: <span className="font-semibold text-rose-200">{result.failed}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
