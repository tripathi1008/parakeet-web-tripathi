import type { Metadata } from "next";
import { FileText } from "lucide-react";
import { EmptyState } from "@/components/ui";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { DocumentUploader } from "@/components/app/document-uploader";
import { DocumentsList, type DocumentRow } from "@/components/app/documents-list";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Documents" };

export default async function DocumentsPage() {
  const user = await requireUser();

  const documents = await db.document.findMany({
    where: { userId: user.id, kind: "document" },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      kind: true,
      status: true,
      error: true,
      sizeBytes: true,
      isDefault: true,
      createdAt: true,
      _count: { select: { chunks: true } },
    },
  });

  return (
    <>
      <PageHeader
        title="Documents"
        description="Job descriptions, product notes, past write-ups. Every session searches all of them, so there is no need to attach anything per call."
      />

      <PageBody className="max-w-3xl space-y-5">
        <DocumentUploader kind="document" />

        {documents.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card">
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title="No documents yet"
              description="Upload the job description before an interview — answers start matching the language the role is written in."
            />
          </div>
        ) : (
          <DocumentsList documents={documents as DocumentRow[]} />
        )}
      </PageBody>
    </>
  );
}
