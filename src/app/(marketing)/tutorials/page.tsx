import type { Metadata } from "next";
import { Button, Card, Container } from "@/components/ui";

export const metadata: Metadata = {
  title: "Tutorials",
  description: "Five walkthroughs: setup, a live interview, coding rounds, CVs, and mock practice.",
};

type Tutorial = {
  slug: string;
  title: string;
  minutes: number;
  summary: string;
  steps: { title: string; body: string }[];
};

const TUTORIALS: Tutorial[] = [
  {
    slug: "setup",
    title: "First-time setup",
    minutes: 6,
    summary:
      "Get transcription working before you need it. Do this the day before an interview, not ten minutes before.",
    steps: [
      {
        title: "Install and start the app",
        body: "Run `npm install`, then `npm run db:push` to create the database, then `npm run dev`. The app comes up on http://localhost:3000.",
      },
      {
        title: "Start the transcription sidecar",
        body: "In a second terminal, `pip install -r stt-sidecar/requirements.txt` and then `npm run sidecar`. The first run downloads a Whisper model of about 75 MB. Wait for it to log that the model is ready.",
      },
      {
        title: "Upload a CV",
        body: "Go to CVs and drop in a text-based PDF or DOCX. Wait for the status to read Ready — that means the text was extracted and indexed. A Failed status means a scanned image with no text layer.",
      },
      {
        title: "Do a dry run",
        body: "Create a session, open a YouTube video in another tab, and share that tab with audio ticked. If lines appear under Them, everything works. Two minutes now saves a real call later.",
      },
    ],
  },
  {
    slug: "live-interview",
    title: "Running a live interview",
    minutes: 5,
    summary:
      "The layout matters more than the settings: where you put the two windows decides whether this helps or distracts.",
    steps: [
      {
        title: "Create the session with real context",
        body: "Fill in the role and company, and paste the job description into the context box. This goes into every answer request ahead of your CV, and it is the single biggest lever on answer quality.",
      },
      {
        title: "Share the meeting tab, not the screen",
        body: 'Press Start, choose the "Chrome Tab" tab in the share dialog, pick your meeting, and tick "Also share tab audio". Window and screen shares frequently carry no audio at all.',
      },
      {
        title: "Position the windows",
        body: "Put the meeting on your camera monitor and this app on a second monitor or your phone. Reading from a window directly beside the camera looks like reading. Better still: use the phone view and glance down.",
      },
      {
        title: "Read the first line, not the whole answer",
        body: "Answers are written so the first sentence is a usable opening. Take that, then talk from your own memory. Reading three paragraphs verbatim sounds exactly like what it is.",
      },
      {
        title: "Generate notes afterwards",
        body: "Open the session and press Generate AI Notes. The deep model reads the whole transcript and produces a summary, every question you were asked, and what to follow up on. Takes ten to thirty seconds.",
      },
    ],
  },
  {
    slug: "coding-rounds",
    title: "Coding rounds and shared editors",
    minutes: 4,
    summary:
      "Spoken transcription cannot see a problem written on a screen. The Screenshot button exists for exactly this.",
    steps: [
      {
        title: "Share the tab with the editor in it",
        body: "CoderPad, HackerRank, CodeSignal — share that tab, not the video call. You need its pixels more than its audio.",
      },
      {
        title: "Press Screenshot when the problem appears",
        body: "A frame of the shared tab goes to the model along with the last thing the interviewer said. It reads the problem statement, the signature, and any examples.",
      },
      {
        title: "Ask follow-ups by typing",
        body: 'Use the control bar to type things like "what is the complexity of that" or "handle the empty input case". These do not need to have been spoken aloud.',
      },
      {
        title: "Talk through the approach before you type",
        body: "The answer includes reasoning, not just code. Interviewers score the reasoning. Say it in your own words first, then write.",
      },
    ],
  },
  {
    slug: "cv-grounding",
    title: "Making answers sound like you",
    minutes: 4,
    summary:
      "Generic answers are a document problem, not a model problem. What you upload is what comes back.",
    steps: [
      {
        title: "Upload the CV you actually sent",
        body: "Answers cite the experience in the document. If it does not match the CV the interviewer is reading, the mismatch is audible.",
      },
      {
        title: "Add supporting documents",
        body: "Under Documents, add a STAR-story sheet, a project write-up, or notes on the company. These are searched alongside your CV and used when relevant to the question.",
      },
      {
        title: "Use the context box for what is not written down",
        body: 'Session context is sent ahead of retrieved chunks, so it wins. "I am pivoting from backend to platform work" or "do not mention the contract role" changes every answer in the call.',
      },
      {
        title: "Check the CV context badge",
        body: "An answer that used your documents shows a CV context badge. If it never appears, the retrieval found nothing relevant — usually a sign the document failed to extract.",
      },
    ],
  },
  {
    slug: "mock-practice",
    title: "Practising with the mock interviewer",
    minutes: 3,
    summary:
      "The model plays interviewer, asks out loud, and suggests an answer next to it. Nobody else is on the call.",
    steps: [
      {
        title: "Create a mock session",
        body: "Pick Mock interview in the new-session dialog. No screen share is needed — only your microphone.",
      },
      {
        title: "Answer out loud",
        body: "Your speech is transcribed as Me. Speaking the answer, rather than reading it, is the whole point of practising.",
      },
      {
        title: "Compare, then move on",
        body: 'The suggested answer sits beside the question. Read it after you have answered, not before. Press "Next question" when you are ready.',
      },
      {
        title: "Review the transcript",
        body: "Afterwards, read your own words in the transcript tab. Filler words and circular sentences are far more obvious written down than they felt out loud.",
      },
    ],
  },
];

export default function TutorialsPage() {
  return (
    <Container className="py-14 sm:py-20">
      <div className="mx-auto max-w-3xl">
        <p className="text-[12.5px] font-medium tracking-wider text-brand-700 uppercase dark:text-brand-400">
          Tutorials
        </p>
        <h1 className="mt-2 font-display text-3xl leading-tight font-semibold text-foreground sm:text-4xl">
          Five walkthroughs
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
          Read the first one before your first call. The rest when you need them.
        </p>

        <nav className="mt-8 flex flex-wrap gap-2">
          {TUTORIALS.map((tutorial) => (
            <a
              key={tutorial.slug}
              href={`#${tutorial.slug}`}
              className="rounded-full border border-landing-line bg-landing-raised px-3 py-1.5 text-[13px] font-medium text-foreground/80 transition-colors hover:border-brand-300 hover:text-foreground dark:border-border dark:bg-card"
            >
              {tutorial.title}
            </a>
          ))}
        </nav>

        <div className="mt-10 space-y-6">
          {TUTORIALS.map((tutorial) => (
            <Card key={tutorial.slug} className="scroll-mt-24 p-6" id={tutorial.slug}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-xl font-semibold text-foreground">
                  {tutorial.title}
                </h2>
                <span className="text-[12.5px] text-muted-foreground">
                  {tutorial.minutes} min read
                </span>
              </div>
              <p className="mt-2 text-[14.5px] leading-relaxed text-foreground/85">
                {tutorial.summary}
              </p>

              <ol className="mt-5 space-y-4">
                {tutorial.steps.map((step, index) => (
                  <li key={step.title} className="flex gap-3">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[12px] font-semibold text-brand-800 dark:bg-brand-900/50 dark:text-brand-300">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14.5px] font-semibold text-foreground">
                        {step.title}
                      </p>
                      <p className="mt-0.5 text-[14px] leading-relaxed text-foreground/80">
                        {step.body}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </Card>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Button href="/auth/signup">Create an account</Button>
          <Button href="/support" variant="outline">
            Something not working?
          </Button>
        </div>
      </div>
    </Container>
  );
}
