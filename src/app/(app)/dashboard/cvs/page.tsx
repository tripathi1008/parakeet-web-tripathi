import type { Metadata } from "next";
import { UserRound } from "lucide-react";
import { EmptyState } from "@/components/ui";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { DocumentUploader } from "@/components/app/document-uploader";
import { DocumentsList, type DocumentRow } from "@/components/app/documents-list";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "CVs & Resumes" };

export default async function CvsPage() {
  const user = await requireUser();

  const documents = await db.document.findMany({
    where: { userId: user.id, kind: "resume" },
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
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
        title="CVs & Resumes"
        description="The CV attached to a session is what answers draw on for your actual experience, employers and numbers."
      />

      <PageBody className="max-w-3xl space-y-5">
        <DocumentUploader kind="resume" />

        {documents.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card">
            <EmptyState
              icon={<UserRound className="h-5 w-5" />}
              title="No CVs yet"
              description="Without one, behavioural answers stay generic — the model has nothing specific to draw on."
            />
          </div>
        ) : (
          <DocumentsList documents={documents as DocumentRow[]} />
        )}
      </PageBody>
    </>
  );
}
