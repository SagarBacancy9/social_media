"use client";

import { useRef, useState, useTransition } from "react";
import { UploadCloud } from "lucide-react";

export function MediaUploader({ organizationId }: { organizationId: string }) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  const onUpload = (file: File) => {
    setMessage(null);
    startTransition(async () => {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("organization_id", organizationId);

      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(json.error || "Upload failed");
        return;
      }
      setMessage("Uploaded");
      window.location.reload();
    });
  };

  return (
    <div className="flex items-center gap-3">
      <input
        ref={fileRef}
        type="file"
        className="hidden"
        accept="image/*,video/*"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onUpload(file);
        }}
      />
      <button
        className="pill bg-white/10 px-3 text-xs text-white hover:bg-white/15 disabled:opacity-50"
        onClick={() => fileRef.current?.click()}
        disabled={pending}
      >
        <UploadCloud size={14} className="inline-block mr-1" /> Upload
      </button>
      {message && <div className="text-xs text-slate-300">{message}</div>}
    </div>
  );
}

