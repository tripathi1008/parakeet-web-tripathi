"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CloudUpload, FileText, TriangleAlert } from "lucide-react";
import { Spinner } from "@/components/ui";
import { cn, formatBytes } from "@/lib/utils";

const ACCEPT = ".pdf,.docx,.doc,.txt,.md,.csv";
const MAX_BYTES = 10 * 1024 * 1024;

type Upload = {
  name: string;
  size: number;
  state: "uploading" | "done" | "error";
  message?: string;
};

export function DocumentUploader({
  kind,
  className,
}: {
  kind: "resume" | "document";
  className?: string;
}) {
  const router = useRouter();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const [uploads, setUploads] = React.useState<Upload[]>([]);

  const send = React.useCallback(
    async (files: File[]) => {
      const accepted = files.filter((f) => f.size > 0);
      if (accepted.length === 0) return;

      setUploads((prev) => [
        ...accepted.map((f) => ({
          name: f.name,
          size: f.size,
          state: "uploading" as const,
        })),
        ...prev,
      ]);

      // Sequential rather than parallel: each upload embeds its chunks, and
      // three CVs at once would just contend on the same rate limit.
      for (const file of accepted) {
        const settle = (state: Upload["state"], message?: string) =>
          setUploads((prev) =>
            prev.map((u) =>
              u.name === file.name && u.state === "uploading"
                ? { ...u, state, message }
                : u,
            ),
          );

        if (file.size > MAX_BYTES) {
          settle("error", `Over the ${MAX_BYTES / 1024 / 1024}MB limit`);
          continue;
        }

        try {
          const body = new FormData();
          body.append("file", file);
          body.append("kind", kind);

          const res = await fetch("/api/documents", { method: "POST", body });
          const json = (await res.json()) as {
            error?: string;
            status?: string;
            warning?: string;
          };

          if (!res.ok) {
            settle("error", json.error ?? `Upload failed (${res.status})`);
          } else if (json.status === "failed") {
            settle("error", json.error ?? "Could not read any text from that file");
          } else {
            settle("done", json.warning);
          }
        } catch {
          settle("error", "Network error — check the dev server is still running");
        }
      }

      router.refresh();
    },
    [kind, router],
  );

  return (
    <div className={className}>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void send(Array.from(e.dataTransfer.files));
        }}
        className={cn(
          "rounded-2xl border-2 border-dashed p-6 text-center transition-colors",
          dragging
            ? "border-brand-500 bg-brand-50/60 dark:bg-brand-900/20"
            : "border-border bg-card hover:border-brand-300",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          multiple
          className="sr-only"
          onChange={(e) => {
            void send(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />

        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-100 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
          <CloudUpload className="h-5 w-5" />
        </div>

        <p className="text-[14.5px] font-medium text-foreground">
          {kind === "resume" ? "Add a CV or resume" : "Add a document"}
        </p>
        <p className="mx-auto mt-1 max-w-md text-[13px] text-muted-foreground">
          {kind === "resume"
            ? "Answers cite your real experience instead of inventing it. PDF, DOCX, TXT or MD, up to 10MB."
            : "Job descriptions, product docs, notes — anything the call might touch on."}
        </p>

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-4 inline-flex h-9 items-center gap-2 rounded-xl bg-brand-500 px-4 text-sm font-medium text-white transition-colors hover:bg-brand-600"
        >
          Choose file
        </button>
        <p className="mt-2 text-[12px] text-muted-foreground">or drop it here</p>
      </div>

      {uploads.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {uploads.map((upload, i) => (
            <li
              key={`${upload.name}-${i}`}
              className={cn(
                "flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-[13px]",
                upload.state === "error"
                  ? "border-error/30 bg-error/5"
                  : "border-border bg-card",
              )}
            >
              {upload.state === "uploading" ? (
                <Spinner className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              ) : upload.state === "error" ? (
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-error" />
              ) : (
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-foreground">
                  {upload.name}
                </span>
                <span
                  className={cn(
                    "block text-[12px]",
                    upload.state === "error" ? "text-error" : "text-muted-foreground",
                  )}
                >
                  {upload.message ??
                    (upload.state === "uploading"
                      ? `Reading and indexing · ${formatBytes(upload.size)}`
                      : `Indexed · ${formatBytes(upload.size)}`)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
