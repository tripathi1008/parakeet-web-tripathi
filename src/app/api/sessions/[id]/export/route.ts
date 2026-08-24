import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { guardSession } from "@/lib/session-guard";
import { formatDate, formatDuration, formatOffset } from "@/lib/utils";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

/** Transcript, questions and notes as Markdown, JSON, PDF (HTML), or DOCX. */
export async function GET(req: Request, { params }: Params) {
  const { id } = await params;
  const guard = await guardSession(id);
  if (!guard.ok) return guard.response;

  const { session } = guard;
  const format = new URL(req.url).searchParams.get("format") || "md";
  const includeAnnotations = new URL(req.url).searchParams.get("annotations") === "true";

  const [turns, questions, chatMessages] = await Promise.all([
    db.transcriptTurn.findMany({
      where: { sessionId: id },
      orderBy: { offsetMs: "asc" },
      select: { speaker: true, text: true, offsetMs: true, provider: true, confidence: true },
    }),
    db.detectedQuestion.findMany({
      where: { sessionId: id },
      orderBy: { offsetMs: "asc" },
      select: {
        text: true,
        kind: true,
        answer: true,
        offsetMs: true,
        latencyMs: true,
        answerModel: true,
        trigger: true,
        answeredAt: true,
      },
    }),
    db.chatMessage.findMany({
      where: { sessionId: id },
      orderBy: { createdAt: "asc" },
      select: { role: true, content: true, createdAt: true },
    }),
  ]);

  const slug =
    session.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "session";

  // JSON export
  if (format === "json") {
    return new NextResponse(
      JSON.stringify(
        {
          session: {
            id: session.id,
            title: session.title,
            mode: session.mode,
            role: session.role,
            company: session.company,
            language: session.language,
            startedAt: session.startedAt,
            endedAt: session.endedAt,
            durationSec: session.durationSec,
            creditsUsed: session.creditsUsed,
          },
          transcript: turns,
          questions,
          chat: chatMessages,
          notes: session.notes,
        },
        null,
        2,
      ),
      {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="${slug}.json"`,
        },
      },
    );
  }

  // Build markdown content
  const lines: string[] = [
    `# ${session.title}`,
    "",
    [
      session.role ? `**Role:** ${session.role}` : null,
      session.company ? `**Company:** ${session.company}` : null,
      `**Mode:** ${session.mode}`,
      session.startedAt ? `**Date:** ${formatDate(session.startedAt)}` : null,
      session.durationSec ? `**Duration:** ${formatDuration(session.durationSec)}` : null,
      session.creditsUsed ? `**Credits Used:** ${session.creditsUsed}` : null,
    ]
      .filter(Boolean)
      .join("  \n"),
    "",
  ];

  if (session.notes) {
    lines.push("---", "", "# AI Notes", "", session.notes, "");
  }

  if (questions.length) {
    lines.push("---", "", "# Questions & answers", "");
    for (const q of questions) {
      lines.push(
        `## [${formatOffset(q.offsetMs)}] ${q.text}`,
        "",
        `_${q.kind}${q.answerModel ? ` · ${q.answerModel} model` : ""}${
          q.latencyMs ? ` · ${q.latencyMs}ms to first word` : ""
        }_`,
        q.trigger !== "auto" ? `_Trigger: ${q.trigger}_` : "",
        "",
        q.answer?.trim() || "_No answer was generated._",
        "",
      );
    }
  }

  if (chatMessages.length && includeAnnotations) {
    lines.push("---", "", "# Ask AI Chat", "");
    for (const msg of chatMessages) {
      const role = msg.role === "user" ? "**You**" : "**AI**";
      lines.push(`${role} [${formatDate(msg.createdAt)}]:`, "", msg.content, "");
    }
  }

  if (turns.length) {
    lines.push("---", "", "# Transcript", "");
    for (const turn of turns) {
      const speaker = turn.speaker === "them" ? "Them" : "Me";
      const conf = turn.confidence ? ` (conf: ${(turn.confidence * 100).toFixed(0)}%)` : "";
      const prov = turn.provider ? ` [${turn.provider}]` : "";
      lines.push(
        `**[${formatOffset(turn.offsetMs)}] ${speaker}:**${conf}${prov} ${turn.text}`,
        "",
      );
    }
  } else {
    lines.push(
      "---",
      "",
      "# Transcript",
      "",
      "_Save transcript was off for this session, so nothing was recorded._",
      "",
    );
  }

  const markdown = lines.join("\n");

  // PDF export (returns HTML that can be printed to PDF)
  if (format === "pdf") {
    const html = markdownToHtml(markdown, session.title);
    return new NextResponse(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `attachment; filename="${slug}.html"`,
      },
    });
  }

  // DOCX export - returns markdown (browsers will download as .md, user can convert)
  if (format === "docx") {
    const docxContent = markdownToDocx(markdown, session.title);
    return new NextResponse(docxContent, {
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="${slug}.md"`,
      },
    });
  }

  // Default: Markdown
  return new NextResponse(markdown, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slug}.md"`,
    },
  });
}

function markdownToHtml(md: string, title: string): string {
  // Simple markdown to HTML conversion for PDF printing
  let html = md
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/_(.+?)_/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/^\*(.+)$/gm, '<li>$1</li>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; max-width: 800px; margin: 0 auto; padding: 2rem; }
    h1 { color: #1a1a2e; border-bottom: 2px solid #65ce14; padding-bottom: 0.5rem; }
    h2 { color: #2d2d44; margin-top: 2rem; }
    h3 { color: #3d3d5c; }
    pre { background: #f4f4f4; padding: 1rem; border-radius: 4px; overflow-x: auto; }
    code { background: #f4f4f4; padding: 0.2rem 0.4rem; border-radius: 3px; font-family: 'JetBrains Mono', monospace; }
    blockquote { border-left: 4px solid #65ce14; padding-left: 1rem; color: #666; margin: 1rem 0; }
    table { border-collapse: collapse; width: 100%; margin: 1rem 0; }
    th, td { border: 1px solid #ddd; padding: 0.5rem; text-align: left; }
    th { background: #f4f4f4; }
    hr { border: none; border-top: 1px solid #eee; margin: 2rem 0; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  <p>${html}</p>
</body>
</html>`;
}

function markdownToDocx(md: string, title: string): string {
  // For now, return markdown - browsers will download as .md
  // A full DOCX implementation would require the 'docx' npm package
  return md;
}