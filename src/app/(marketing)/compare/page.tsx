import type { Metadata } from "next";
import { Button, Card, Container } from "@/components/ui";

export const metadata: Metadata = {
  title: "Compare",
  description:
    "How this tool differs from a chat window in another tab, a browser extension, or preparing on your own.",
};

/* Deliberately compares approaches rather than named products. A table of
   ticks against competitors ages into misinformation within a release or two,
   and the interesting differences here are architectural anyway. */

type Approach = {
  name: string;
  what: string;
  goodAt: string[];
  badAt: string[];
};

const APPROACHES: Approach[] = [
  {
    name: "Preparing on your own",
    what:
      "Rehearsed answers, a STAR sheet, and a notes document open on a second screen.",
    goodAt: [
      "Nothing to install, nothing to consent to, no rules to check.",
      "Rehearsal builds recall you keep for every future interview.",
      "Free.",
    ],
    badAt: [
      "A static document does not answer the question you were actually asked.",
      "Scanning a page for the relevant paragraph takes longer than the pause you have.",
      "No transcript afterwards, so you rely on memory to work out what went badly.",
    ],
  },
  {
    name: "A chat window in another tab",
    what: "Typing the question into a general-purpose assistant while the call runs.",
    goodAt: [
      "You already have it, and it is a strong model.",
      "Good for a question you can afford to think about for thirty seconds.",
    ],
    badAt: [
      "You must type the question, which is the part you do not have time for.",
      "It has never read your CV, so the answer is about the topic rather than about you.",
      "No transcript, no question log, nothing to review afterwards.",
      "Typing during an interview is visible and audible.",
    ],
  },
  {
    name: "A browser extension",
    what: "An overlay injected into the meeting page itself.",
    goodAt: [
      "Nothing to position: it sits on top of the call.",
      "Usually a single click to start.",
    ],
    badAt: [
      "It breaks whenever the meeting provider ships a UI change.",
      "It needs read access to page content on the sites it runs on.",
      "Overlaid on the call window means overlaid on your camera view — you are visibly reading.",
      "Confined to whatever the page exposes; a native desktop meeting client is out of reach.",
    ],
  },
  {
    name: "This build",
    what:
      "A tab that captures the meeting's audio through the browser's own share dialog, transcribes locally, and answers from your documents.",
    goodAt: [
      "Question detection is automatic — nothing to type mid-sentence.",
      "Answers are grounded in the CV and documents you uploaded, so they are about your experience.",
      "Audio is transcribed on your machine; no recording is stored or uploaded.",
      "Lives on a second screen or your phone, away from the camera.",
      "Full transcript, every detected question, and AI Notes afterwards.",
      "Works with any meeting that runs in a browser tab, because it reads the tab's audio rather than its markup.",
    ],
    badAt: [
      "Hearing the other participant requires the local transcription sidecar to be running.",
      "A native desktop meeting client cannot be captured — the meeting must be in a browser tab.",
      "First-time setup is a Python dependency install and a model download.",
      "It does not hide itself from anything, including screen shares and proctoring software.",
    ],
  },
];

type Row = { label: string; ours: string; typical: string };

const DIFFERENCES: Row[] = [
  {
    label: "Where audio is transcribed",
    ours: "On your machine, by a local process",
    typical: "Uploaded to a hosted transcription service",
  },
  {
    label: "Audio retention",
    ours: "None — converted to text, then discarded",
    typical: "Often recorded and retained",
  },
  {
    label: "How the question arrives",
    ours: "Detected from the transcript automatically",
    typical: "Detected automatically, or typed by you",
  },
  {
    label: "Answer grounding",
    ours: "Your CV and documents, retrieved per question",
    typical: "Varies; often the job title only",
  },
  {
    label: "Meeting compatibility",
    ours: "Any meeting in a browser tab",
    typical: "A fixed list of supported providers",
  },
  {
    label: "Second screen",
    ours: "Built in — a phone view of the same call",
    typical: "Rare",
  },
  {
    label: "Coding rounds",
    ours: "Screenshot the shared tab and answer from the image",
    typical: "Sometimes a separate product",
  },
  {
    label: "After the call",
    ours: "Transcript, question log, AI Notes, Markdown/JSON export",
    typical: "Transcript, sometimes a summary",
  },
  {
    label: "Billing",
    ours: "0.5 credit per started 30 minutes, or a subscription",
    typical: "Subscription only",
  },
  {
    label: "Hiding from detection",
    ours: "Not attempted",
    typical: "Frequently advertised",
  },
];

export default function ComparePage() {
  return (
    <Container className="py-14 sm:py-20">
      <div className="mx-auto max-w-4xl">
        <p className="text-[12.5px] font-medium tracking-wider text-brand-700 uppercase dark:text-brand-400">
          Compare
        </p>
        <h1 className="mt-2 font-display text-3xl leading-tight font-semibold text-foreground sm:text-4xl">
          Four ways to get help in an interview
        </h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
          Approaches rather than brand names — a table of ticks against named
          competitors is out of date by the next release, and the differences worth
          knowing about here are structural.
        </p>

        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {APPROACHES.map((approach, index) => (
            <Card
              key={approach.name}
              className={
                index === APPROACHES.length - 1
                  ? "border-brand-300 p-6 dark:border-brand-800"
                  : "p-6"
              }
            >
              <h2 className="font-display text-lg font-semibold text-foreground">
                {approach.name}
              </h2>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">
                {approach.what}
              </p>

              <p className="mt-5 text-[12px] font-semibold tracking-wider text-foreground/60 uppercase">
                Works well
              </p>
              <ul className="mt-2 space-y-1.5">
                {approach.goodAt.map((item) => (
                  <li
                    key={item}
                    className="flex gap-2 text-[13.5px] leading-relaxed text-foreground/85"
                  >
                    <span aria-hidden className="mt-px text-brand-600 dark:text-brand-400">
                      +
                    </span>
                    <span className="min-w-0">{item}</span>
                  </li>
                ))}
              </ul>

              <p className="mt-4 text-[12px] font-semibold tracking-wider text-foreground/60 uppercase">
                Falls down
              </p>
              <ul className="mt-2 space-y-1.5">
                {approach.badAt.map((item) => (
                  <li
                    key={item}
                    className="flex gap-2 text-[13.5px] leading-relaxed text-foreground/85"
                  >
                    <span aria-hidden className="mt-px text-muted-foreground">
                      &minus;
                    </span>
                    <span className="min-w-0">{item}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>

        <h2 className="mt-14 font-display text-2xl font-semibold text-foreground">
          Where this build differs from the category
        </h2>
        <p className="mt-2 text-[14.5px] text-muted-foreground">
          &ldquo;Typical&rdquo; describes what interview-assistant tools commonly do, as
          a group.
        </p>

        <Card className="mt-6 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[13.5px]">
              <thead>
                <tr className="border-b border-landing-line dark:border-border">
                  <th className="px-5 py-3 font-medium text-muted-foreground">&nbsp;</th>
                  <th className="px-5 py-3 font-semibold text-foreground">This build</th>
                  <th className="px-5 py-3 font-medium text-muted-foreground">Typical</th>
                </tr>
              </thead>
              <tbody>
                {DIFFERENCES.map((row) => (
                  <tr
                    key={row.label}
                    className="border-b border-landing-line last:border-0 dark:border-border"
                  >
                    <th
                      scope="row"
                      className="px-5 py-3 align-top font-medium text-foreground/70"
                    >
                      {row.label}
                    </th>
                    <td className="px-5 py-3 align-top text-foreground">{row.ours}</td>
                    <td className="px-5 py-3 align-top text-muted-foreground">
                      {row.typical}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="mt-8 border-promo-line bg-promo-surface p-6 dark:border-amber-900 dark:bg-amber-950/30">
          <h2 className="text-[15.5px] font-semibold text-promo-text dark:text-amber-200">
            One difference worth being explicit about
          </h2>
          <p className="mt-2 text-[14px] leading-relaxed text-promo-text/90 dark:text-amber-100/85">
            Tools in this category often advertise being invisible to screen recording,
            to process lists, or to proctoring software. This build does none of that. It
            is an ordinary browser tab: it shows up in a screen share, it shows up in a
            recording, and it will show up to a proctor. Using it in an assessment that
            forbids assistance is a breach of that assessment&rsquo;s rules, and no
            feature here is going to change that.
          </p>
        </Card>

        <div className="mt-10 flex flex-wrap gap-3">
          <Button href="/auth/signup">Create an account</Button>
          <Button href="/tutorials" variant="outline">
            Read the tutorials
          </Button>
          <Button href="/#pricing" variant="ghost">
            See pricing
          </Button>
        </div>
      </div>
    </Container>
  );
}
