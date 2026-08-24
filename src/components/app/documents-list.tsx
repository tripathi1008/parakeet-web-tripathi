import { CheckCircle2, FileText, Star, Trash2, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui";
import { deleteDocumentAction, setDefaultResumeAction } from "@/app/(app)/actions";
import { formatBytes, formatRelative } from "@/lib/utils";

export type DocumentRow = {
  id: string;
  name: string;
  kind: string;
  status: string;
  error: string | null;
  sizeBytes: number;
  isDefault: boolean;
  createdAt: Date;
  _count: { chunks: number };
};

function StatusBadge({ status }: { status: string }) {
  if (status === "ready")
    return (
      <Badge tone="brand">
        <CheckCircle2 className="h-3 w-3" />
        Indexed
      </Badge>
    );
  if (status === "failed")
    return (
      <Badge tone="danger">
        <TriangleAlert className="h-3 w-3" />
        Failed
      </Badge>
    );
  return <Badge tone="muted">Pending</Badge>;
}

export function DocumentsList({ documents }: { documents: DocumentRow[] }) {
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
      {documents.map((doc) => (
        <li key={doc.id} className="flex items-start gap-3 p-4">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
            <FileText className="h-4 w-4" />
          </span>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-[14px] font-medium text-foreground">
                {doc.name}
              </span>
              {doc.isDefault ? (
                <Badge tone="amber">
                  <Star className="h-3 w-3" />
                  Default
                </Badge>
              ) : null}
              <StatusBadge status={doc.status} />
            </div>

            <p className="mt-1 text-[12.5px] text-muted-foreground">
              {formatBytes(doc.sizeBytes)}
              {doc.status === "ready" ? ` · ${doc._count.chunks} chunks` : ""} ·{" "}
              {formatRelative(doc.createdAt)}
            </p>

            {doc.error ? (
              <p className="mt-1.5 rounded-lg border border-error/25 bg-error/5 px-2.5 py-1.5 text-[12.5px] text-error">
                {doc.error}
              </p>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {doc.kind === "resume" && !doc.isDefault && doc.status === "ready" ? (
              <form action={setDefaultResumeAction}>
                <input type="hidden" name="id" value={doc.id} />
                <button
                  type="submit"
                  title="Use as default CV"
                  aria-label={`Use ${doc.name} as default CV`}
                  className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-hover hover:text-amber-600"
                >
                  <Star className="h-4 w-4" />
                </button>
              </form>
            ) : null}

            <form action={deleteDocumentAction}>
              <input type="hidden" name="id" value={doc.id} />
              <button
                type="submit"
                title="Delete"
                aria-label={`Delete ${doc.name}`}
                className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-error/10 hover:text-error"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </form>
          </div>
        </li>
      ))}
    </ul>
  );
}
