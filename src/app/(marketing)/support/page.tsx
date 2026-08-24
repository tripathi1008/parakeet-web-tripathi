import type { Metadata } from "next";
import Link from "next/link";
import { Button, Card, Container } from "@/components/ui";
import { FAQ } from "@/lib/content";

export const metadata: Metadata = {
  title: "Support",
  description: "Fixes for the things that actually go wrong, and how to get help.",
};

/* The troubleshooting list is ordered by how often each thing bites, not by how
   interesting it is. Tab audio is first because it is nearly every report. */
const TROUBLESHOOTING = [
  {
    problem: "The other participant is not being transcribed",
    cause:
      "Either the tab was shared without audio, or the transcription sidecar is not running.",
    fix: [
      'Re-share and pick the "Chrome Tab" option — screen and window shares often carry no audio.',
      'Tick "Also share tab audio" in the share dialog. It is off by default.',
      "Start the sidecar with `npm run sidecar`, wait for it to say the model is ready, then press Retry on the Them pill.",
      "A browser on its own can only transcribe your microphone. Hearing the other side always needs the sidecar.",
    ],
  },
  {
    problem: "Answers are generic and ignore my experience",
    cause: "No CV is attached to the session, or the upload failed to extract text.",
    fix: [
      "Upload a CV under CVs and make sure its status reads Ready, not Failed.",
      "A Failed status usually means a scanned PDF with no text layer. Export a text-based PDF or paste the content into a document instead.",
      "Pick the CV in the session dialog — the default is used only when you do not choose one.",
    ],
  },
  {
    problem: "Answers take too long",
    cause: "The deep model is selected, or the first request of the session is warming up.",
    fix: [
      "Switch the model selector in the control bar to Fast. It returns a first word in about a second.",
      "Set answer length to Concise in Settings — a shorter answer starts and finishes sooner.",
      "Leave the deep model for AI Notes after the call, where a ten-second wait costs nothing.",
    ],
  },
  {
    problem: "Questions are missed, or ordinary sentences get answered",
    cause: "The detector is a heuristic with a model as a tie-breaker; it is not perfect.",
    fix: [
      'Press "Answer last" to force an answer for the most recent line.',
      "Type the question into the control bar to answer something that was never transcribed cleanly.",
      "Turn off Auto answer if false positives are more annoying than misses, and drive it manually.",
    ],
  },
  {
    problem: "The call ended on its own",
    cause: "The credit balance reached zero. A call cannot run unbilled.",
    fix: [
      "Top up under Credits & plans. The transcript up to that point is saved.",
      "The header shows remaining credit time during a call, and warns under five minutes.",
    ],
  },
  {
    problem: "Nothing at all is transcribed, including my own voice",
    cause: "Microphone permission was denied, or another application holds the device.",
    fix: [
      "Check the browser's site permissions and allow the microphone, then reload.",
      "Close other applications using the microphone — some hold it exclusively.",
      "Use Chrome or Edge. Firefox and Safari have no built-in speech recognition to fall back on.",
    ],
  },
];

export default function SupportPage() {
  const faqCount = FAQ.reduce((total, group) => total + group.items.length, 0);

  return (
    <Container className="py-14 sm:py-20">
      <div className="mx-auto max-w-3xl">
        <p className="text-[12.5px] font-medium tracking-wider text-brand-700 uppercase dark:text-brand-400">
          Support
        </p>
        <h1 className="mt-2 font-display text-3xl leading-tight font-semibold text-foreground sm:text-4xl">
          Something not working?
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
          Start here — the six problems below account for nearly everything people
          report. The{" "}
          <Link href="/#faq" className="underline hover:text-foreground">
            {faqCount} FAQs on the home page
          </Link>{" "}
          cover how the product works; this page covers when it does not.
        </p>

        <div className="mt-10 space-y-4">
          {TROUBLESHOOTING.map((item) => (
            <Card key={item.problem} className="p-5">
              <h2 className="text-[15.5px] font-semibold text-foreground">
                {item.problem}
              </h2>
              <p className="mt-1.5 text-[13.5px] text-muted-foreground">
                <span className="font-medium text-foreground/70">Usually: </span>
                {item.cause}
              </p>
              <ol className="mt-3 space-y-2">
                {item.fix.map((step, index) => (
                  <li key={step} className="flex gap-2.5 text-[14px] text-foreground/85">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[11px] font-semibold text-brand-800 dark:bg-brand-900/50 dark:text-brand-300">
                      {index + 1}
                    </span>
                    <span className="min-w-0">{step}</span>
                  </li>
                ))}
              </ol>
            </Card>
          ))}
        </div>

        <Card className="mt-10 p-6">
          <h2 className="font-display text-xl font-semibold text-foreground">
            Still stuck
          </h2>
          <p className="mt-2 text-[14.5px] leading-relaxed text-foreground/85">
            Send the session name, roughly when it happened, and what you expected
            instead. If it is a transcription problem, say which browser you used and
            whether the sidecar was running — that pair answers most of it.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button href="mailto:support@example.com">Email support</Button>
            <Button href="/tutorials" variant="outline">
              Read the tutorials
            </Button>
          </div>
        </Card>
      </div>
    </Container>
  );
}
