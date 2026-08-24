"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "./utils";

/* ---------------------------------------------------------------------------
   Markdown renderer for answer text.

   Hand-rolled rather than react-markdown because of one requirement the
   libraries handle badly: this renders *while the answer is still streaming*.
   Input is therefore always potentially truncated mid-token — an unclosed
   fence, a half-written `**bold` — and every case has to render as something
   reasonable on the very next frame rather than throwing or flashing raw
   syntax. The model is also prompted to emit a deliberately small subset
   (paragraphs, bullets, bold, inline code, fenced code), so a full CommonMark
   parser would be dead weight on the latency-critical path.
   --------------------------------------------------------------------------- */

type Block =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "code"; lang: string; code: string; open: boolean }
  | { type: "quote"; text: string }
  | { type: "hr" };

export function parseMarkdown(input: string): Block[] {
  const lines = input.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];

  let paragraph: string[] = [];
  let list: { type: "ul" | "ol"; items: string[] } | null = null;
  let quote: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ type: "p", text: paragraph.join(" ").trim() });
      paragraph = [];
    }
  };
  const flushList = () => {
    if (list?.items.length) blocks.push({ ...list });
    list = null;
  };
  const flushQuote = () => {
    if (quote.length) {
      blocks.push({ type: "quote", text: quote.join(" ").trim() });
      quote = [];
    }
  };
  const flushAll = () => {
    flushParagraph();
    flushList();
    flushQuote();
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    const fence = /^\s*```(.*)$/.exec(line);
    if (fence) {
      flushAll();
      const lang = fence[1].trim().split(/\s+/)[0] ?? "";
      const body: string[] = [];
      let closed = false;
      i++;
      for (; i < lines.length; i++) {
        if (/^\s*```/.test(lines[i])) {
          closed = true;
          break;
        }
        body.push(lines[i]);
      }
      blocks.push({
        type: "code",
        lang,
        code: body.join("\n"),
        // Still streaming: the closing fence has not arrived yet.
        open: !closed,
      });
      continue;
    }

    if (!line.trim()) {
      flushAll();
      continue;
    }

    if (/^\s*([-*_])\s*\1\s*\1[\s\-*_]*$/.test(line)) {
      flushAll();
      blocks.push({ type: "hr" });
      continue;
    }

    const bullet = /^\s*[-*•]\s+(.*)$/.exec(line);
    if (bullet) {
      flushParagraph();
      flushQuote();
      if (list?.type !== "ul") {
        flushList();
        list = { type: "ul", items: [] };
      }
      list.items.push(bullet[1]);
      continue;
    }

    const numbered = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    if (numbered) {
      flushParagraph();
      flushQuote();
      if (list?.type !== "ol") {
        flushList();
        list = { type: "ol", items: [] };
      }
      list.items.push(numbered[1]);
      continue;
    }

    // Continuation of the current list item, e.g. a wrapped bullet.
    if (list && /^\s{2,}\S/.test(line)) {
      list.items[list.items.length - 1] += ` ${line.trim()}`;
      continue;
    }

    const blockquote = /^\s*>\s?(.*)$/.exec(line);
    if (blockquote) {
      flushParagraph();
      flushList();
      quote.push(blockquote[1]);
      continue;
    }

    // Headings are prompted against, but a stray one should not render as `##`.
    const heading = /^\s*#{1,6}\s+(.*)$/.exec(line);
    if (heading) {
      flushAll();
      blocks.push({ type: "p", text: `**${heading[1].trim()}**` });
      continue;
    }

    flushList();
    flushQuote();
    paragraph.push(line.trim());
  }

  flushAll();
  return blocks;
}

/* --- inline ---------------------------------------------------------------- */

/**
 * `code`, **bold**, *italic* and links, in one pass. Unterminated markers are
 * left as literal text, which is what makes a half-streamed `**bold` render as
 * `**bold` rather than swallowing the rest of the answer.
 */
function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const pattern =
    /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(__[^_\n]+__)|(\*[^*\n]+\*)|(\[[^\]\n]+\]\([^)\s]+\))/g;

  let last = 0;
  let match: RegExpExecArray | null;
  let n = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) out.push(text.slice(last, match.index));
    const token = match[0];
    const key = `${keyPrefix}-i${n++}`;

    if (token.startsWith("`")) {
      out.push(
        <code
          key={key}
          className="rounded-[5px] border border-border/70 bg-muted px-1 py-px font-mono text-[0.86em] text-foreground"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("**") || token.startsWith("__")) {
      out.push(
        <strong key={key} className="font-semibold text-foreground">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith("[")) {
      const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(token);
      out.push(
        link ? (
          <a
            key={key}
            href={link[2]}
            target="_blank"
            rel="noreferrer noopener"
            className="text-brand-600 underline underline-offset-2 dark:text-brand-400"
          >
            {link[1]}
          </a>
        ) : (
          token
        ),
      );
    } else {
      out.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    }
    last = match.index + token.length;
  }

  if (last < text.length) out.push(text.slice(last));
  return out;
}

/* --- code block ------------------------------------------------------------ */

function CodeBlock({
  code,
  lang,
  streaming,
}: {
  code: string;
  lang: string;
  streaming: boolean;
}) {
  const [copied, setCopied] = React.useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard denied (insecure origin, or the user said no) — the code is
      // still selectable, so there is nothing useful to report here.
    }
  };

  return (
    <div className="group relative my-2.5 overflow-hidden rounded-xl border border-border bg-zinc-950">
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5">
        <span className="font-mono text-[11px] tracking-wide text-zinc-500 uppercase">
          {lang || "code"}
        </span>
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 font-mono text-[11px] text-zinc-400 transition-colors hover:bg-white/10 hover:text-zinc-200"
          aria-label="Copy code"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3" /> Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" /> Copy
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto px-3 py-2.5 text-[12.5px] leading-relaxed">
        <code className="font-mono text-zinc-100">
          {code}
          {streaming ? (
            <span className="ml-0.5 inline-block h-3.5 w-1.5 translate-y-px animate-blink bg-brand-400 align-middle" />
          ) : null}
        </code>
      </pre>
    </div>
  );
}

/* --- entry point ----------------------------------------------------------- */

export function Markdown({
  text,
  className,
  streaming = false,
}: {
  text: string;
  className?: string;
  /** Draws a caret after the last block while tokens are still arriving. */
  streaming?: boolean;
}) {
  const blocks = React.useMemo(() => parseMarkdown(text), [text]);

  return (
    <div className={cn("text-[14.5px] leading-[1.65] text-foreground/90", className)}>
      {blocks.map((block, index) => {
        const key = `b${index}`;
        const isLast = index === blocks.length - 1;

        switch (block.type) {
          case "code":
            return (
              <CodeBlock
                key={key}
                code={block.code}
                lang={block.lang}
                streaming={streaming && block.open}
              />
            );

          case "ul":
            return (
              <ul key={key} className="my-2 space-y-1.5 pl-1">
                {block.items.map((item, j) => (
                  <li key={`${key}-${j}`} className="flex gap-2.5">
                    <span
                      aria-hidden
                      className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500"
                    />
                    <span className="min-w-0">{renderInline(item, `${key}-${j}`)}</span>
                  </li>
                ))}
              </ul>
            );

          case "ol":
            return (
              <ol key={key} className="my-2 space-y-1.5 pl-1">
                {block.items.map((item, j) => (
                  <li key={`${key}-${j}`} className="flex gap-2.5">
                    <span className="mt-px shrink-0 font-mono text-[12px] text-brand-600 dark:text-brand-400">
                      {j + 1}.
                    </span>
                    <span className="min-w-0">{renderInline(item, `${key}-${j}`)}</span>
                  </li>
                ))}
              </ol>
            );

          case "quote":
            return (
              <blockquote
                key={key}
                className="my-2 border-l-2 border-brand-500/50 pl-3 text-muted-foreground italic"
              >
                {renderInline(block.text, key)}
              </blockquote>
            );

          case "hr":
            return <hr key={key} className="my-3 border-border" />;

          default:
            return (
              <p key={key} className="my-2 first:mt-0 last:mb-0">
                {renderInline(block.text, key)}
                {streaming && isLast ? (
                  <span className="ml-0.5 inline-block h-3.5 w-1.5 translate-y-px animate-blink bg-brand-500 align-middle" />
                ) : null}
              </p>
            );
        }
      })}
    </div>
  );
}
