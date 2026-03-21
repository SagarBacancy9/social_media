import { getActiveOrgId } from "@/lib/org";
import { UploadCloud } from "lucide-react";
import { BulkUploader } from "@/app/(app)/bulk/bulk-uploader";
import { bulkImportFromCsv } from "@/lib/actions/bulk";

export default async function BulkPage() {
  const orgId = await getActiveOrgId();

  if (!orgId) {
    return (
      <div className="glass rounded-3xl border border-white/10 p-6 text-sm text-slate-200 shadow-xl">
        No workspace found for this account.
      </div>
    );
  }

  return (
    <div className="glass rounded-3xl border border-white/10 p-6 shadow-xl">
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-slate-300">
          <UploadCloud size={18} className="text-cyan-300" />
          Bulk Upload
        </div>
        <div className="pill bg-white/10 px-3 text-xs text-white">CSV</div>
      </div>

      <BulkUploader
        organizationId={orgId}
        onSubmit={async (payload) => {
          "use server";
          return await bulkImportFromCsv(payload);
        }}
      />
    </div>
  );
}
